// main.js — the boot and the one loop: input every frame, the cave advancing in fixed 1/60 s steps,
// the camera following the keeper, and the title, play, win and lost scenes.
//
// ?seed=N replays the same cave. ?shot=start|play|grow|end stages that scene, paints it twice and
// sets window.__shotReady for a screenshot.

import {
  DIRT,
  MAX_SPORES,
  MOSS,
  MUSHROOM,
  SPORE_SECONDS,
  STONE,
  TILE,
  VIEW,
  WORLD,
  createWorld,
} from './world.js';
import { KEEPER, createKeeper } from './player.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;
const W = VIEW.width;
const H = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : Math.floor(Math.random() * 1_000_000_000);

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const audio = createAudio();
const world = createWorld(seed);
const keeper = createKeeper(world);

const camera = { x: 0, y: 0 };
const mouse = { x: W / 2, y: H / 2 };
const view = { x: 0, y: 0 };

const run = {
  mode: 'title',
  time: 0,
  hearts: 3,
  spores: MAX_SPORES,
  sporeClock: 0,
  collected: 0,
  carried: 0,
  lit: 0,
  blocks: { [MOSS]: 6, [DIRT]: 5, [STONE]: 3 },
  slot: MOSS,
  aim: null,
  mining: null,
  mineTick: 0,
  particles: [],
  message: '',
  messageT: 0,
  reason: '',
  shake: 0,
  flash: 0,
};

const game = { world, keeper, run, camera: view, mouse, clock: 0 };

// A small handle for play-testing a run from the console (?debug=1); nothing else reads it.
if (params.get('debug') === '1') window.__sporebound = { run, world, keeper, game };

/* --------------------------------------------------------------------- state */

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function cameraTarget(bias = 0) {
  const b = keeper.body;
  return {
    x: clamp(b.x * TILE + (KEEPER.width * TILE) / 2 - W / 2, 0, WORLD.width * TILE - W),
    y: clamp(b.y * TILE + (KEEPER.height * TILE) / 2 - H / 2 + bias, 0, WORLD.height * TILE - H),
  };
}

function snapCamera(bias = 0) {
  const t = cameraTarget(bias);
  camera.x = t.x;
  camera.y = t.y;
}

function pushMessage(text, seconds = 1.8) {
  run.message = text;
  run.messageT = seconds;
}

function burst(tx, ty, color, count, spread = 3) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const s = Math.random() * spread;
    run.particles.push({
      x: tx + 0.5 + Math.cos(a) * 0.3,
      y: ty + 0.5 + Math.sin(a) * 0.3,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 1,
      life: 0.4 + Math.random() * 0.5,
      max: 0.9,
      color,
      size: Math.random() < 0.4 ? 3 : 2,
    });
  }
}

function beginRun() {
  world.generate();
  keeper.placeAt(world.state.start.x, world.state.start.y);
  run.mode = 'play';
  run.time = 0;
  run.hearts = 3;
  run.spores = MAX_SPORES;
  run.sporeClock = 0;
  run.collected = 0;
  run.carried = 0;
  run.lit = 0;
  run.blocks = { [MOSS]: 6, [DIRT]: 5, [STONE]: 3 };
  run.slot = MOSS;
  run.aim = null;
  run.mining = null;
  run.particles.length = 0;
  run.message = '';
  run.messageT = 0;
  run.reason = '';
  run.shake = 0;
  run.flash = 0;
  snapCamera();
}

function winRun() {
  if (run.mode !== 'play') return;
  run.mode = 'win';
  run.lit = 5;
  run.mining = null;
  audio.win();
}

function loseRun(reason) {
  if (run.mode !== 'play') return;
  run.mode = 'lose';
  run.reason = reason;
  run.mining = null;
  audio.lose();
}

/* --------------------------------------------------------------------- input */

const keys = new Set();
const held = { left: false, right: false };

function aimCell() {
  return {
    x: Math.floor((mouse.x + camera.x) / TILE),
    y: Math.floor((mouse.y + camera.y) / TILE),
  };
}

function refreshAim() {
  const cell = aimCell();
  const id = world.get(cell.x, cell.y);
  const inReach = keeper.reaches(cell.x, cell.y);
  const mine = inReach && id !== 0 && world.solid(cell.x, cell.y);
  const place = inReach && id === 0 && !keeper.overlaps(cell.x, cell.y) && (run.blocks[run.slot] ?? 0) > 0;
  const plant = inReach && (id === MOSS || id === DIRT || (id === 0 && (world.get(cell.x, cell.y + 1) === MOSS || world.get(cell.x, cell.y + 1) === DIRT)));
  run.aim = { x: cell.x, y: cell.y, mine, place, plant, progress: run.mining && run.mining.x === cell.x && run.mining.y === cell.y ? run.mining.progress : 0 };
  return run.aim;
}

function plantSpore() {
  if (run.mode !== 'play') return;
  const aim = refreshAim();
  if (!aim.plant) return;
  if (run.spores <= 0) {
    pushMessage('no spores yet');
    return;
  }
  const id = world.get(aim.x, aim.y);
  const tx = id === MOSS || id === DIRT ? aim.x : aim.x;
  const ty = id === MOSS || id === DIRT ? aim.y - 1 : aim.y;
  if (!world.plant(tx, ty)) {
    pushMessage('needs moss or dirt beneath');
    return;
  }
  run.spores -= 1;
  run.sporeClock = 0;
  audio.plant();
  burst(tx, ty, 'rgba(150, 255, 230, 0.9)', 8, 2);
}

function tryPlace() {
  if (run.mode !== 'play') return;
  const aim = refreshAim();
  if (!keeper.reaches(aim.x, aim.y)) return;
  if ((run.blocks[run.slot] ?? 0) <= 0) {
    pushMessage('no blocks of that kind');
    return;
  }
  if (keeper.overlaps(aim.x, aim.y)) return;
  if (!world.place(aim.x, aim.y, run.slot)) return;
  run.blocks[run.slot] -= 1;
  audio.place();
  burst(aim.x, aim.y, 'rgba(190, 210, 240, 0.8)', 6, 2);
}

function mineStep(dt) {
  const aim = refreshAim();
  if (!held.left || !aim.mine) {
    run.mining = null;
    return;
  }
      const id = world.get(aim.x, aim.y);
    if (!run.mining || run.mining.x !== aim.x || run.mining.y !== aim.y) {
      run.mining = { x: aim.x, y: aim.y, progress: 0 };
      run.mineTick = 0;
    }
    const seconds = id === STONE ? 1.1 : id === MUSHROOM ? 0.25 : id === DIRT ? 0.4 : 0.55;
    run.mining.progress += dt / seconds;
  run.mineTick -= dt;
  if (run.mineTick <= 0) {
    run.mineTick = 0.16;
    audio.mine(id === STONE ? 0.8 : 0.3);
    burst(aim.x, aim.y, id === DIRT ? 'rgba(120, 90, 64, 0.9)' : 'rgba(150, 190, 180, 0.9)', 2, 1.5);
  }
  if (run.mining.progress >= 1) {
    const drop = world.dig(aim.x, aim.y);
    if (drop >= 0) {
      run.blocks[drop] = (run.blocks[drop] ?? 0) + 1;
      burst(aim.x, aim.y, 'rgba(210, 235, 230, 0.9)', 7, 3);
    }
    run.mining = null;
    audio.mine(id === STONE ? 0.8 : 0.3);
  }
}

/* ------------------------------------------------------------------ the step */

function step(dt) {
  game.clock += dt;

  if (run.messageT > 0) run.messageT = Math.max(0, run.messageT - dt);
  if (run.shake > 0) run.shake = Math.max(0, run.shake - dt * 26);
  if (run.flash > 0) run.flash = Math.max(0, run.flash - dt * 2.4);

  for (let i = run.particles.length - 1; i >= 0; i -= 1) {
    const p = run.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 8 * dt;
    if (p.life <= 0) run.particles.splice(i, 1);
  }

  if (run.mode === 'play') {
    run.time += dt;

    // spores come back one every six seconds, up to five
    if (run.spores < MAX_SPORES) {
      run.sporeClock += dt;
      if (run.sporeClock >= SPORE_SECONDS) {
        run.sporeClock = 0;
        run.spores += 1;
      }
    } else {
      run.sporeClock = 0;
    }

    const move = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    const jump = keys.has('w') || keys.has(' ') || keys.has('arrowup');
    const fell = keeper.update(dt, move, jump);

    if (fell > 7) {
      run.hearts -= 1;
      run.shake = 9;
      run.flash = 0.6;
      audio.hurt();
      pushMessage('the lantern cracks', 1.6);
      if (run.hearts <= 0) {
        loseRun('your lantern went dark on the rocks');
        return;
      }
    }

    const got = world.collectGlowcaps(keeper.body.x, keeper.body.y, KEEPER.width, KEEPER.height);
    if (got > 0) {
      run.collected += got;
      run.carried += got;
      run.spores = Math.min(MAX_SPORES, run.spores + 1);
      run.flash = 0.35;
      audio.pickup();
      pushMessage(got > 1 ? `${got} glowcaps gathered` : 'a glowcap gathered', 1.4);
      burst(keeper.body.x + KEEPER.width / 2, keeper.body.y + KEEPER.height / 2, 'rgba(160, 255, 240, 0.95)', 14, 4);
    }

    // the shrine takes what the keeper carries
    const sh = world.state.shrine;
    const dx = Math.abs(keeper.body.x + KEEPER.width / 2 - (sh.x + 0.5));
    const dy = Math.abs(keeper.body.y + KEEPER.height - (sh.y + 1));
    if (dx < 2.4 && dy < 2.8 && run.carried > 0) {
      const take = Math.min(5 - run.lit, run.carried);
      if (take > 0) {
        run.lit += take;
        run.carried -= take;
        world.state.sockets = run.lit;
        audio.socket();
        run.flash = 0.5;
        burst(sh.x + 0.5, sh.y + 0.5, 'rgba(255, 225, 160, 0.95)', 18, 5);
        pushMessage(`${run.lit} of 5 sockets lit`, 2.2);
        if (run.lit >= 5) {
          camera.x = cameraTarget().x;
          winRun();
          return;
        }
      }
    }

    const bottom = keeper.body.y + KEEPER.height;
    if (bottom >= world.state.tideY) {
      loseRun('the tide took you');
      return;
    }
    if (keeper.body.y > WORLD.height + 3) {
      loseRun('you fell out of the world');
      return;
    }

    world.updateTide(dt);
    const grown = world.updateGrowth(dt, (cx, cy) => keeper.overlaps(cx, cy));
    if (grown > 0) audio.grow();

    mineStep(dt);
    refreshAim();
  }

  const t = cameraTarget();
  const k = 1 - Math.pow(0.0018, dt);
  camera.x += (t.x - camera.x) * k;
  camera.y += (t.y - camera.y) * k;
}

/* -------------------------------------------------------------------- input */

function unlock() {
  audio.unlock();
}

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
  unlock();
  if (!keys.has(key)) {
    if (key === 'enter') {
      if (run.mode === 'title') beginRun();
    } else if (key === 'r') {
      if (run.mode === 'win' || run.mode === 'lose' || run.mode === 'title') beginRun();
    } else if (key === '1') run.slot = MOSS;
    else if (key === '2') run.slot = DIRT;
    else if (key === '3') run.slot = STONE;
    else if (key === 'e') plantSpore();
  }
  keys.add(key);
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
});

window.addEventListener('blur', () => {
  keys.clear();
  held.left = false;
  held.right = false;
});

function updateMouse(e) {
  const r = canvas.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return;
  mouse.x = clamp(((e.clientX - r.left) / r.width) * W, 0, W);
  mouse.y = clamp(((e.clientY - r.top) / r.height) * H, 0, H);
}

canvas.addEventListener('mousedown', (e) => {
  unlock();
  updateMouse(e);
  if (e.button === 0) held.left = true;
  if (e.button === 2) {
    held.right = true;
    tryPlace();
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) held.left = false;
  if (e.button === 2) held.right = false;
});

canvas.addEventListener('mousemove', updateMouse);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

/* --------------------------------------------------------------------- frame */

const screen = canvas.getContext('2d');

function paint() {
  const shakeX = run.shake > 0 ? (Math.random() - 0.5) * run.shake : 0;
  const shakeY = run.shake > 0 ? (Math.random() - 0.5) * run.shake : 0;
  view.x = camera.x + shakeX;
  view.y = camera.y + shakeY;
  renderer.draw(game);
  if (run.flash > 0) {
    screen.fillStyle = `rgba(255, 230, 190, ${run.flash * 0.14})`;
    screen.fillRect(0, 0, W, H);
  }
}

function runGame() {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    acc += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (acc >= STEP) {
      step(STEP);
      acc -= STEP;
    }
    paint();
  }
  requestAnimationFrame(frame);
}

/* -------------------------------------------------------------------- staging */

function stageShot(name) {
  run.mode = 'play';
  const ledges = world.state.platforms.filter((p) => !p.floor);
  const at = (frac) => ledges[Math.max(0, Math.min(ledges.length - 1, Math.floor(ledges.length * frac)))];

  if (name === 'start') {
    run.mode = 'title';
    keeper.placeAt(world.state.start.x, world.state.start.y);
    world.state.tideY = 260;
    mouse.x = W / 2 + 90;
    mouse.y = H / 2 + 40;
    snapCamera(-70);
    run.aim = null;
    return;
  }

  if (name === 'play') {
    const p = at(0.52);
    const mx = Math.round((p.x0 + p.x1) / 2);
    world.set(mx, p.y - 1, MUSHROOM);
    world.set(mx - 1, p.y - 1, MUSHROOM);
    keeper.placeAt(mx, p.y - 1);
    world.state.tideY = keeper.body.y + 9.5;
    run.time = 152;
    run.hearts = 2;
    run.spores = 3;
    run.sporeClock = 2.4;
    run.collected = 2;
    run.carried = 2;
    run.lit = 0;
    run.blocks = { [MOSS]: 4, [DIRT]: 3, [STONE]: 2 };
    const low = world.state.glowcaps.filter((c) => !c.taken).slice(0, 2);
    for (const c of low) {
      c.taken = true;
      world.set(c.x, c.y, 0);
    }
    snapCamera(18);
    mouse.x = (mx + 3.5) * TILE - camera.x;
    mouse.y = (p.y - 2.5) * TILE - camera.y;
    run.aim = { x: mx + 3, y: p.y - 3, mine: false, place: false, plant: true, progress: 0 };
    return;
  }

  if (name === 'grow') {
    const p = at(0.38);
    const mx = Math.round((p.x0 + p.x1) / 2);
    world.set(mx + 1, p.y - 1, MUSHROOM);
    world.set(mx + 2, p.y - 1, MUSHROOM);
    world.set(mx + 4, p.y - 1, 0);
    world.state.growth = [{ x: mx + 4, y: p.y - 1, t: 1.3 }];
    keeper.placeAt(mx + 6, p.y);
    world.state.tideY = p.y + 26;
    run.time = 96;
    run.hearts = 3;
    run.spores = 2;
    run.collected = 1;
    run.carried = 1;
    run.blocks = { [MOSS]: 5, [DIRT]: 4, [STONE]: 2 };
    camera.x = clamp((mx + 3) * TILE - W / 2, 0, WORLD.width * TILE - W);
    camera.y = clamp((p.y - 1) * TILE - H / 2 + 50, 0, WORLD.height * TILE - H);
    mouse.x = (mx + 4.5) * TILE - camera.x;
    mouse.y = (p.y - 1.5) * TILE - camera.y;
    run.aim = { x: mx + 4, y: p.y - 1, mine: false, place: false, plant: true, progress: 0 };
    return;
  }

  if (name === 'end') {
    for (const c of world.state.glowcaps) {
      c.taken = true;
      world.set(c.x, c.y, 0);
    }
    keeper.placeAt(world.state.shrine.x, world.state.topRow);
    run.time = 284;
    run.hearts = 2;
    run.collected = 5;
    run.carried = 0;
    run.lit = 5;
    world.state.sockets = 5;
    run.mode = 'win';
    run.aim = null;
    camera.x = clamp(60 * TILE - W / 2, 0, WORLD.width * TILE - W);
    camera.y = Math.max(0, world.state.topRow * TILE - 250);
    return;
  }

  // unknown shot: fall back to a play view
  keeper.placeAt(world.state.start.x, world.state.start.y);
  snapCamera();
}

function runShot(name) {
  stageShot(name);
  let painted = 0;
  function frame() {
    paint();
    painted += 1;
    if (painted < 2) requestAnimationFrame(frame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// recorded final pass: main.js
// recorded final pass 2: main.js
