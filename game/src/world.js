// world.js — SPOREBOUND's cave: a seeded vertical cavern of mossy stone, dirt and hard rock, the
// terraces a climb is built on, the five glowcaps, the spores that grow into mushroom blocks, and
// the red tide rising out of the bottom of the world.

export const TILE = 32;
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 120, height: 200 };
export const SHAFT = { left: 42, right: 78 };
export const START_ROW = 192;
export const TOP_ROW = 8;
export const TIDE_SECONDS = 12; // one tile of rise every twelve seconds
export const GROW_SECONDS = 8; // a spore's whole life: sprout, stalk, cap, block
export const GROW_STALK = 2.4;
export const GROW_CAP = 5.2;
export const MAX_SPORES = 5;
export const SPORE_SECONDS = 6;
export const TIDE_WARN_TILES = 22;

export const AIR = 0;
export const MOSS = 1;
export const DIRT = 2;
export const STONE = 3;
export const MUSHROOM = 4;
export const GLOWCAP = 5;
export const SHRINE_TILE = 6;

export const BLOCKS = [];
BLOCKS[AIR] = { name: 'air', solid: false, hardness: 0, drop: -1 };
BLOCKS[MOSS] = { name: 'moss', solid: true, hardness: 0.5, drop: MOSS };
BLOCKS[DIRT] = { name: 'dirt', solid: true, hardness: 0.38, drop: DIRT };
BLOCKS[STONE] = { name: 'stone', solid: true, hardness: 1.15, drop: STONE };
BLOCKS[MUSHROOM] = { name: 'mushroom', solid: true, hardness: 0.28, drop: AIR };
BLOCKS[GLOWCAP] = { name: 'glowcap', solid: false, hardness: 0, drop: -1 };
BLOCKS[SHRINE_TILE] = { name: 'shrine', solid: false, hardness: 0, drop: -1 };

export const HOTBAR = [MOSS, DIRT, STONE];

/** A small deterministic generator, so `?seed=N` replays the same cave. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(seed) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const wallL = new Int16Array(h);
  const wallR = new Int16Array(h);

  const state = {
    seed: seed >>> 0,
    tideY: h,
    sockets: 0,
    platforms: [],
    glowcaps: [],
    growth: [],
    start: { x: 60, y: START_ROW },
    topRow: TOP_ROW,
    shrine: { x: 60, y: TOP_ROW - 1 },
  };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  // Out of bounds: rock to the sides and above, open air below (a dug floor drops you out of the world).
  const get = (x, y) => (y >= h ? AIR : x < 0 || x >= w || y < 0 ? STONE : cells[index(x, y)]);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;

  function addGlowcap(x, y) {
    set(x, y, GLOWCAP);
    state.glowcaps.push({ x, y, taken: false });
  }

  function generate() {
    const rng = mulberry32(state.seed);
    cells.fill(AIR);
    state.growth.length = 0;
    state.glowcaps.length = 0;
    state.platforms.length = 0;
    state.sockets = 0;
    state.tideY = h;

    // The cavern's rock: two wobbly wall faces, hard stone behind a mossy skin.
    for (let y = 0; y < h; y += 1) {
      const l = SHAFT.left + Math.round(Math.sin(y * 0.13) * 1.6 + Math.sin(y * 0.37 + 2.1) * 1.1);
      const r = SHAFT.right + Math.round(Math.cos(y * 0.11 + 0.7) * 1.6 + Math.sin(y * 0.29) * 1.0);
      wallL[y] = Math.max(6, Math.min(w - 20, l));
      wallR[y] = Math.max(wallL[y] + 16, Math.min(w - 6, r));
      for (let x = 0; x < wallL[y]; x += 1) set(x, y, x >= wallL[y] - 2 ? MOSS : STONE);
      for (let x = wallR[y] + 1; x < w; x += 1) set(x, y, x <= wallR[y] + 2 ? MOSS : STONE);
    }

    // Ceiling and the rock under the floor.
    for (let x = 0; x < w; x += 1) {
      for (let y = 0; y < 3; y += 1) set(x, y, y === 2 ? MOSS : STONE);
      for (let y = h - 2; y < h; y += 1) set(x, y, STONE);
    }

    // The floor a run starts on.
    state.platforms.push({ x0: 47, x1: 73, y: START_ROW, floor: true });
    for (let x = 47; x <= 73; x += 1) {
      set(x, START_ROW, rng() < 0.18 ? DIRT : MOSS);
      set(x, START_ROW + 1, DIRT);
      if (rng() < 0.35) set(x, START_ROW + 2, DIRT);
    }

    // The terraces: a switchback of soil slabs, four rows apart, that a spore-tended mushroom can
    // bridge. Every so often a step is three rows up, a breather you can jump unaided.
    // The terraces: a switchback between two overlapping bands, four rows apart, so every ledge
    // keeps an exposed edge to plant a spore on. Every fourth step is three rows, a free hop.
    let py = START_ROW;
    let band = 0;
    let gaps = 0;
    const addShelf = (row, left, x0, x1) => {
      for (let x = x0; x <= x1; x += 1) set(x, row, rng() < 0.2 ? DIRT : MOSS);
      state.platforms.push({ x0, x1, y: row, left });
    };
    while (py - 4 > 16) {
      const step = gaps % 4 === 2 ? 3 : 4;
      py -= step;
      gaps += 1;
      band = 1 - band;
      if (band === 0) addShelf(py, true, SHAFT.left + 2 + Math.floor(rng() * 3), 57 + Math.floor(rng() * 5));
      else addShelf(py, false, 58 - Math.floor(rng() * 5), SHAFT.right - 2 - Math.floor(rng() * 3));
    }

    // The last approach: a shelf each side and the shrine terrace on the left. Every step keeps a
    // column beyond the one above it, so the keeper can rise beside a ledge and step across.
    const shelf1 = py - 4;
    const shelf2 = shelf1 - 3;
    const topRow = shelf2 - 3;
    addShelf(shelf1, false, 54, 68);
    addShelf(shelf2, false, 62, 74);

    state.topRow = topRow;
    state.shrine = { x: 56, y: topRow - 1 };
    for (let x = 46; x <= 66; x += 1) {
      set(x, topRow, MOSS);
      set(x, topRow + 1, STONE);
    }
    state.platforms.push({ x0: 46, x1: 66, y: topRow, shrine: true });
    set(state.shrine.x, state.shrine.y, SHRINE_TILE);

    // Wall spurs and mossy outcrops: texture, and stone to mine through on the way up.
    for (let i = 0; i < 90; i += 1) {
      const y = 8 + Math.floor(rng() * (h - 20));
      const side = rng() < 0.5 ? -1 : 1;
      const reach = 1 + Math.floor(rng() * 4);
      const drop = 1 + Math.floor(rng() * 3);
      for (let d = 0; d < drop; d += 1) {
        for (let r = 0; r < reach; r += 1) {
          const x = side < 0 ? wallL[y + d] + r : wallR[y + d] - r;
          if (BLOCKS[get(x, y + d)].solid) set(x, y + d, rng() < 0.5 ? MOSS : DIRT);
        }
      }
    }

    // Glowcaps: one per band of the climb, sitting in a ledge's walking cell.
    const ledges = state.platforms.filter((p) => !p.floor);
    const bands = [0.12, 0.3, 0.48, 0.66, 0.84];
    for (let i = 0; i < bands.length; i += 1) {
      const p = ledges[Math.min(ledges.length - 1, Math.round(bands[i] * (ledges.length - 1)))];
      if (!p) continue;
      const mid = Math.round((p.x0 + p.x1) / 2);
      const x = Math.max(p.x0 + 1, Math.min(p.x1 - 1, mid + (i % 2 === 0 ? -1 : 1)));
      if (get(x, p.y - 1) !== AIR || get(x, p.y) === GLOWCAP) continue;
      if (state.glowcaps.some((c) => c.x === x && c.y === p.y - 1)) continue;
      addGlowcap(x, p.y - 1);
    }
    // Safety net: if generation left fewer than five, stack the rest above the shrine path.
    let guard = 0;
    while (state.glowcaps.length < 5 && guard < 40) {
      guard += 1;
      const p = ledges[(ledges.length - 1 - guard * 2 + ledges.length) % ledges.length];
      if (!p) break;
      const x = Math.max(p.x0 + 1, Math.min(p.x1 - 1, p.x0 + 2));
      if (get(x, p.y - 1) === AIR && !state.glowcaps.some((c) => c.x === x && c.y === p.y - 1)) addGlowcap(x, p.y - 1);
    }

    state.start = { x: 60, y: START_ROW };
    state.shrine = { x: 60, y: TOP_ROW - 1 };
  }

  /** Mine a cell; returns the block id it drops, or -1 when nothing could be mined. */
  function dig(x, y) {
    if (!inside(x, y)) return -1;
    const id = get(x, y);
    const block = BLOCKS[id];
    if (!block.solid) return -1;
    set(x, y, AIR);
    return block.drop;
  }

  /** Place a carried block in an empty cell. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    if (id !== MOSS && id !== DIRT && id !== STONE) return false;
    for (let i = state.growth.length - 1; i >= 0; i -= 1) {
      const s = state.growth[i];
      if (s.x === x && s.y === y) state.growth.splice(i, 1);
    }
    set(x, y, id);
    return true;
  }

  /** Sow a spore in an empty cell that sits on moss or dirt. */
  function plant(x, y) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    const below = get(x, y + 1);
    if (below !== MOSS && below !== DIRT) return false;
    if (state.growth.some((s) => s.x === x && s.y === y)) return false;
    state.growth.push({ x, y, t: 0 });
    return true;
  }

  /** Grow every spore; `blockedAt` keeps a cap from closing around the keeper. Returns grown count. */
  function updateGrowth(dt, blockedAt) {
    let grown = 0;
    for (let i = state.growth.length - 1; i >= 0; i -= 1) {
      const s = state.growth[i];
      if (get(s.x, s.y) !== AIR) {
        state.growth.splice(i, 1);
        continue;
      }
      s.t = Math.min(GROW_SECONDS, s.t + dt);
      if (s.t >= GROW_SECONDS && !blockedAt(s.x, s.y)) {
        set(s.x, s.y, MUSHROOM);
        state.growth.splice(i, 1);
        grown += 1;
      }
    }
    return grown;
  }

  function stageOf(t) {
    if (t >= GROW_CAP) return 3;
    if (t >= GROW_STALK) return 2;
    return 1;
  }

  function updateTide(dt) {
    state.tideY = Math.max(-10, state.tideY - dt / TIDE_SECONDS);
  }

  function collectGlowcaps(x, y, width, height) {
    let got = 0;
    for (const c of state.glowcaps) {
      if (c.taken) continue;
      if (c.x + 1 > x && c.x < x + width && c.y + 1 > y && c.y < y + height) {
        c.taken = true;
        set(c.x, c.y, AIR);
        got += 1;
      }
    }
    return got;
  }

  function glowcapsLeft() {
    return state.glowcaps.reduce((n, c) => n + (c.taken ? 0 : 1), 0);
  }

  generate();

  return {
    state,
    width: w,
    height: h,
    get,
    set,
    solid,
    inside,
    dig,
    place,
    plant,
    stageOf,
    updateGrowth,
    updateTide,
    collectGlowcaps,
    glowcapsLeft,
    generate,
  };
}

// recorded final pass: world.js
// recorded final pass 2: world.js
