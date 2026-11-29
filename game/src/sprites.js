// sprites.js — every mark on screen is drawn from code: tile variants baked once into small
// canvases, the lantern-keeper, a spore at each stage of its life, the glowcap, and the shrine's
// stone arch with its five sockets. No image files are loaded.

import { DIRT, MOSS, MUSHROOM, STONE, TILE, VIEW } from './world.js';

function hash(x, y, salt) {
  let h = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 1442695041, 2246822519) ^ salt;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function rand(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasOf(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

/* ---------------------------------------------------------------- tile art */

function paintMoss(g, r) {
  g.fillStyle = '#2c453a';
  g.fillRect(0, 0, TILE, TILE);
  for (let y = 0; y < TILE; y += 4) {
    for (let x = 0; x < TILE; x += 4) {
      const n = r();
      if (n < 0.28) g.fillStyle = '#334f41';
      else if (n < 0.5) g.fillStyle = '#263c33';
      else if (n < 0.62) g.fillStyle = '#3d5c48';
      else continue;
      g.fillRect(x, y, 4, 4);
    }
  }
  // the living skin on top
  g.fillStyle = '#4f7c50';
  g.fillRect(0, 0, TILE, 7);
  g.fillStyle = '#5f9159';
  g.fillRect(0, 0, TILE, 3);
  for (let i = 0; i < 5; i += 1) {
    const tx = Math.floor(r() * 28);
    const len = 3 + Math.floor(r() * 6);
    g.fillStyle = r() < 0.5 ? '#68a061' : '#457049';
    g.fillRect(tx, 6, 3, len);
  }
  g.fillStyle = '#22362e';
  g.fillRect(0, TILE - 3, TILE, 3);
  g.fillStyle = 'rgba(10, 20, 16, 0.45)';
  g.fillRect(TILE - 3, 0, 3, TILE);
}

function paintDirt(g, r) {
  g.fillStyle = '#4a3729';
  g.fillRect(0, 0, TILE, TILE);
  for (let i = 0; i < 26; i += 1) {
    const x = Math.floor(r() * 28) * 4;
    const y = Math.floor(r() * 8) * 4;
    const n = r();
    g.fillStyle = n < 0.4 ? '#55402f' : n < 0.7 ? '#3b2b20' : '#614a36';
    g.fillRect(x, y, 4, 4);
  }
  for (let i = 0; i < 4; i += 1) {
    g.fillStyle = '#6b5340';
    g.fillRect(Math.floor(r() * 26), Math.floor(r() * 26), 5, 4);
  }
  g.fillStyle = 'rgba(20, 12, 8, 0.4)';
  g.fillRect(0, TILE - 3, TILE, 3);
}

function paintStone(g, r) {
  g.fillStyle = '#242c47';
  g.fillRect(0, 0, TILE, TILE);
  for (let y = 0; y < TILE; y += 8) {
    for (let x = 0; x < TILE; x += 8) {
      const n = r();
      g.fillStyle = n < 0.3 ? '#2c3555' : n < 0.55 ? '#1e2439' : n < 0.75 ? '#333d61' : '#242c47';
      g.fillRect(x, y, 8, 8);
    }
  }
  // veins of colder rock
  for (let i = 0; i < 3; i += 1) {
    let x = Math.floor(r() * TILE);
    let y = Math.floor(r() * TILE);
    g.fillStyle = '#3c4770';
    for (let step = 0; step < 5; step += 1) {
      g.fillRect(x, y, 3, 2);
      x += Math.floor(r() * 7) - 3;
      y += 4;
      if (x < 0 || x > TILE - 3 || y > TILE - 2) break;
    }
  }
  g.fillStyle = 'rgba(6, 8, 18, 0.4)';
  g.fillRect(0, TILE - 3, TILE, 3);
  g.fillStyle = 'rgba(90, 110, 170, 0.12)';
  g.fillRect(0, 0, TILE, 2);
}

function paintMushroom(g, r) {
  // A grown cap: cyan flesh, a pale stalk, dark seams so it reads as a solid block.
  g.fillStyle = '#13323a';
  g.fillRect(0, 0, TILE, TILE);
  g.fillStyle = '#1d4a4c';
  g.fillRect(1, 1, TILE - 2, TILE - 2);
  // stalk
  g.fillStyle = '#d7f6e9';
  g.fillRect(11, 15, 10, 15);
  g.fillStyle = '#a9d9cb';
  g.fillRect(11, 24, 10, 6);
  g.fillStyle = '#8fc4b6';
  g.fillRect(18, 15, 3, 15);
  // cap
  g.fillStyle = '#2f8f8d';
  g.fillRect(4, 5, 24, 13);
  g.fillStyle = '#45c2b4';
  g.fillRect(3, 7, 26, 9);
  g.fillStyle = '#69e6d3';
  g.fillRect(5, 6, 22, 4);
  g.fillStyle = '#9dfbe9';
  g.fillRect(7, 6, 10, 2);
  // spots
  for (let i = 0; i < 5; i += 1) {
    const x = 6 + Math.floor(r() * 20);
    const y = 7 + Math.floor(r() * 8);
    g.fillStyle = r() < 0.6 ? '#d6fff5' : '#b8f4e8';
    g.fillRect(x, y, 3, 3);
  }
  // gills under the cap
  g.fillStyle = '#1a5a5c';
  g.fillRect(4, 17, 24, 2);
  g.fillStyle = 'rgba(8, 26, 30, 0.55)';
  g.fillRect(TILE - 3, 0, 3, TILE);
  g.fillRect(0, TILE - 2, TILE, 2);
}

const PAINTERS = {
  [MOSS]: paintMoss,
  [DIRT]: paintDirt,
  [STONE]: paintStone,
  [MUSHROOM]: paintMushroom,
};

function bakeBackdrop() {
  const c = canvasOf(256);
  const g = c.getContext('2d');
  const r = rand(9001);
  g.fillStyle = '#080b1e';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 12) {
    const tone = 14 + Math.floor(r() * 10);
    g.fillStyle = `rgba(${tone + 10}, ${tone + 12}, ${tone + 38}, 0.9)`;
    g.fillRect(0, y, 256, 7 + Math.floor(r() * 6));
  }
  for (let i = 0; i < 110; i += 1) {
    const x = Math.floor(r() * 64) * 4;
    const y = Math.floor(r() * 64) * 4;
    const w = 4 + Math.floor(r() * 6) * 4;
    const h = 4 + Math.floor(r() * 4) * 4;
    g.fillStyle = r() < 0.5 ? 'rgba(24, 28, 62, 0.7)' : 'rgba(9, 12, 30, 0.72)';
    g.fillRect(x, y, w, h);
  }
  g.lineWidth = 1;
  for (let i = 0; i < 16; i += 1) {
    let x = r() * 256;
    let y = r() * 256;
    g.strokeStyle = 'rgba(44, 56, 100, 0.3)';
    g.beginPath();
    g.moveTo(x, y);
    for (let s = 0; s < 5; s += 1) {
      x += (r() - 0.5) * 26;
      y += 10 + r() * 14;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  return c;
}

function bakeTiles() {
  const bank = new Map();
  for (const id of [MOSS, DIRT, STONE, MUSHROOM]) {
    const variants = [];
    for (let v = 0; v < 6; v += 1) {
      const c = canvasOf(TILE);
      const g = c.getContext('2d');
      PAINTERS[id](g, rand(id * 977 + v * 131 + 17));
      variants.push(c);
    }
    bank.set(id, variants);
  }
  return bank;
}

/* -------------------------------------------------------------- characters */

function drawKeeper(g, x, y, w, h, facing, walk, clock) {
  const cx = Math.round(x + w / 2);
  const feet = Math.round(y + h);
  g.save();
  g.translate(cx, feet);
  g.scale(facing < 0 ? -1 : 1, 1);
  const step = Math.sin(walk * 10) * 2;
  const bob = Math.abs(Math.sin(walk * 10)) * 1.4;

  // shadow under the boots
  g.fillStyle = 'rgba(0, 0, 0, 0.28)';
  g.fillRect(-Math.round(w * 0.5), -2, w, 3);

  // legs
  g.fillStyle = '#1b2c38';
  g.fillRect(-5, -12 + step * 0.2, 4, 11);
  g.fillRect(1, -12 - step * 0.2, 4, 11);
  g.fillStyle = '#0f1b24';
  g.fillRect(-6, -3 + step * 0.2, 6, 3);
  g.fillRect(1, -3 - step * 0.2, 6, 3);

  // cloak
  g.fillStyle = '#274c52';
  g.beginPath();
  g.moveTo(-9, -18 - bob);
  g.lineTo(9, -18 - bob);
  g.lineTo(11, -12);
  g.lineTo(-11, -12);
  g.closePath();
  g.fill();
  g.fillStyle = '#1d3b45';
  g.fillRect(-8, -30 - bob, 16, 14);
  // a warm sash
  g.fillStyle = '#c88a4a';
  g.fillRect(-8, -22 - bob, 16, 3);

  // hood and face
  g.fillStyle = '#2f5d63';
  g.fillRect(-8, -42 - bob, 16, 14);
  g.fillStyle = '#244a52';
  g.fillRect(-9, -40 - bob, 18, 4);
  g.fillStyle = '#f0c58c';
  g.fillRect(-5, -38 - bob, 10, 8);
  g.fillStyle = '#232020';
  g.fillRect(1, -36 - bob, 2, 2);
  g.fillStyle = '#232020';
  g.fillRect(-3, -36 - bob, 2, 2);
  g.fillStyle = '#37474b';
  g.fillRect(-8, -44 - bob, 16, 3);

  // lantern arm and lantern
  const swing = Math.sin(walk * 10 + 1) * 1.6;
  g.fillStyle = '#274c52';
  g.fillRect(6, -27 - bob, 4, 10);
  const lx = 10;
  const ly = -20 - bob + swing;
  g.strokeStyle = '#6d5334';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(lx + 2, ly - 7);
  g.lineTo(lx + 2, ly - 3);
  g.stroke();
  g.fillStyle = '#4a3a26';
  g.fillRect(lx - 1, ly - 4, 7, 2);
  g.fillStyle = '#ffbe68';
  g.fillRect(lx, ly - 2, 5, 6);
  g.fillStyle = '#fff2c4';
  g.fillRect(lx + 1, ly, 3, 3);
  g.fillStyle = '#4a3a26';
  g.fillRect(lx - 1, ly + 4, 7, 2);

  // breath of light around the flame
  const pulse = 0.16 + Math.sin(clock * 6) * 0.03;
  const glow = g.createRadialGradient(lx + 2, ly + 1, 0, lx + 2, ly + 1, 17);
  glow.addColorStop(0, `rgba(255, 216, 140, ${pulse + 0.25})`);
  glow.addColorStop(1, 'rgba(255, 190, 100, 0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(lx + 2, ly + 1, 17, 0, Math.PI * 2);
  g.fill();

  g.restore();
}

/* ----------------------------------------------------------------- growth */

function drawGrowth(g, px, py, t, clock) {
  const size = TILE;
  const cx = px + size / 2;
  const base = py + size - 4;
  const sway = Math.sin(clock * 2.4 + px * 0.03) * 2;
  g.save();
  if (t < 2.4) {
    // sprout: a stem and two small leaves
    g.strokeStyle = '#7fe7c8';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx, base);
    g.quadraticCurveTo(cx + sway * 0.4, base - 7, cx + sway, base - 12);
    g.stroke();
    g.fillStyle = '#9ff5d8';
    g.beginPath();
    g.ellipse(cx + sway - 5, base - 12, 5, 3, -0.5, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(cx + sway + 5, base - 13, 5, 3, 0.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#c9fff0';
    g.fillRect(cx + sway - 1, base - 13, 3, 3);
  } else if (t < 5.2) {
    // stalk: taller, with a swelling bud
    const hgt = 16 + ((t - 2.4) / 2.8) * 8;
    g.strokeStyle = '#8cedd2';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(cx, base);
    g.quadraticCurveTo(cx + sway * 0.5, base - hgt * 0.5, cx + sway, base - hgt);
    g.stroke();
    g.fillStyle = '#5fe0c0';
    g.beginPath();
    g.ellipse(cx + sway, base - hgt - 2, 6, 5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#b5ffef';
    g.fillRect(cx + sway - 2, base - hgt - 4, 4, 3);
  } else {
    // cap: nearly a block, still soft at the edges
    const p = Math.min(1, (t - 5.2) / 2.8);
    const w = 10 + p * 14;
    const hgt = 20 + p * 6;
    g.strokeStyle = '#a8f7e0';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(cx, base);
    g.lineTo(cx, base - hgt + 4);
    g.stroke();
    g.fillStyle = '#54dcc4';
    g.beginPath();
    g.ellipse(cx, base - hgt + 4, w / 2, 6 + p * 2, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#c6fff2';
    g.fillRect(cx - w / 4, base - hgt, 3, 3);
    g.fillRect(cx + w / 5, base - hgt + 2, 3, 3);
    const halo = g.createRadialGradient(cx, base - hgt + 4, 2, cx, base - hgt + 4, 24);
    halo.addColorStop(0, `rgba(122, 247, 224, ${0.18 + p * 0.16})`);
    halo.addColorStop(1, 'rgba(122, 247, 224, 0)');
    g.fillStyle = halo;
    g.fillRect(px - 16, py - 16, size + 32, size + 32);
  }
  g.restore();
}

function drawGlowcap(g, px, py, clock) {
  const cx = px + TILE / 2;
  const base = py + TILE - 6 + Math.sin(clock * 2 + px * 0.05) * 2;
  const pulse = 0.55 + Math.sin(clock * 3 + px * 0.1) * 0.25;
  const halo = g.createRadialGradient(cx, base - 8, 2, cx, base - 8, 30);
  halo.addColorStop(0, `rgba(150, 255, 238, ${0.34 * pulse + 0.1})`);
  halo.addColorStop(0.5, 'rgba(90, 226, 230, 0.12)');
  halo.addColorStop(1, 'rgba(90, 226, 230, 0)');
  g.fillStyle = halo;
  g.fillRect(px - 22, py - 22, TILE + 44, TILE + 44);

  g.fillStyle = '#d8fbf1';
  g.fillRect(cx - 2, base - 9, 4, 9);
  g.fillStyle = '#7ef0e0';
  g.beginPath();
  g.ellipse(cx, base - 11, 9, 6, 0, Math.PI, 0);
  g.fill();
  g.fillStyle = '#4fd6cf';
  g.fillRect(cx - 9, base - 12, 18, 3);
  g.fillStyle = '#eafffa';
  g.fillRect(cx - 4, base - 14, 3, 2);
  g.fillRect(cx + 2, base - 13, 2, 2);
  g.fillStyle = '#b9fff4';
  g.fillRect(cx - 1, base - 10, 2, 2);
}

function drawShrine(g, px, baseY, lit, clock) {
  const w = TILE * 3;
  const left = px;
  const top = baseY - TILE * 4.4;
  const cx = left + w / 2;

  function arch(x, y, width, height) {
    g.beginPath();
    g.moveTo(x, y + height);
    g.lineTo(x, y + height * 0.36);
    g.quadraticCurveTo(cx, y - height * 0.16, x + width, y + height * 0.36);
    g.lineTo(x + width, y + height);
    g.closePath();
  }

  g.save();
  if (lit > 0) {
    const halo = g.createRadialGradient(cx, baseY - 92, 8, cx, baseY - 92, 190);
    halo.addColorStop(0, `rgba(255, 212, 150, ${0.04 + lit * 0.05})`);
    halo.addColorStop(0.45, `rgba(255, 190, 120, ${0.02 + lit * 0.02})`);
    halo.addColorStop(1, 'rgba(255, 180, 110, 0)');
    g.fillStyle = halo;
    g.fillRect(cx - 190, baseY - 282, 380, 380);
  }
  if (lit >= 5) {
    // the finished shrine throws a column of warm light into the ceiling
    const beam = g.createLinearGradient(cx, top - 220, cx, top + 60);
    beam.addColorStop(0, 'rgba(255, 225, 160, 0)');
    beam.addColorStop(1, `rgba(255, 225, 160, ${0.26 + Math.sin(clock * 2) * 0.05})`);
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(cx - 14, top - 220);
    g.lineTo(cx + 14, top - 220);
    g.lineTo(cx + 58, baseY);
    g.lineTo(cx - 58, baseY);
    g.closePath();
    g.fill();
  }

  // the stone arch: a dark rim, a pale face, then the void inside
  g.fillStyle = '#39436a';
  arch(left, top, w, TILE * 4.4);
  g.fill();
  g.fillStyle = '#7d8bb2';
  arch(left + 4, top + 5, w - 8, TILE * 4.4 - 5);
  g.fill();
  g.fillStyle = '#a9b6d8';
  arch(left + 8, top + 9, w - 16, TILE * 4.4 - 9);
  g.fill();
  g.fillStyle = '#0c1229';
  arch(left + 18, top + 20, w - 36, TILE * 4.4 - 20);
  g.fill();

  // light pooling inside once sockets wake
  if (lit > 0) {
    const inner = g.createLinearGradient(0, baseY - 96, 0, baseY);
    inner.addColorStop(0, `rgba(255, 210, 140, ${0.05 + lit * 0.055})`);
    inner.addColorStop(1, 'rgba(255, 190, 120, 0)');
    g.fillStyle = inner;
    g.fillRect(left + 18, baseY - 96, w - 36, 96);
  }

  // five sockets set in an arc across the face
  const baseArc = top + 96;
  const spread = w / 2 - 18;
  for (let i = 0; i < 5; i += 1) {
    const t = (i - 2) / 2;
    const sx = cx + t * spread;
    const sy = baseArc - Math.cos(t * 1.15) * 22;
    const on = i < lit;
    g.fillStyle = '#202a48';
    g.fillRect(sx - 7, sy - 7, 14, 14);
    g.fillStyle = on ? '#ffdf9c' : '#4a5478';
    g.fillRect(sx - 5, sy - 5, 10, 10);
    g.fillStyle = on ? '#fffbe8' : '#39436a';
    g.fillRect(sx - 2, sy - 2, 4, 4);
    if (on) {
      const halo = g.createRadialGradient(sx, sy, 1, sx, sy, 22 + Math.sin(clock * 3 + i) * 3);
      halo.addColorStop(0, 'rgba(255, 228, 160, 0.55)');
      halo.addColorStop(1, 'rgba(255, 210, 120, 0)');
      g.fillStyle = halo;
      g.fillRect(sx - 26, sy - 26, 52, 52);
    }
  }

  // a mossy footing
  g.fillStyle = '#3d5c48';
  g.fillRect(left - 2, baseY - 8, w + 4, 8);
  g.fillStyle = '#5f9159';
  g.fillRect(left - 2, baseY - 8, w + 4, 3);
  g.restore();
}

/* ------------------------------------------------------------------ icons */

function drawHeart(g, x, y, filled, clock) {
  g.save();
  g.translate(x, y);
  const warm = filled ? '#ffb066' : '#2a2f45';
  const edge = filled ? '#ffe0a8' : '#3b4260';
  // a lantern-heart: a small glass cage with a flame
  g.fillStyle = edge;
  g.fillRect(1, 3, 14, 12);
  g.fillStyle = warm;
  g.fillRect(3, 5, 10, 8);
  g.fillStyle = filled ? '#fff3cc' : '#3f4767';
  g.fillRect(6, 7, 4, 4);
  g.fillStyle = edge;
  g.fillRect(4, 1, 8, 2);
  g.fillRect(6, 0, 4, 1);
  g.fillRect(6, 15, 4, 2);
  if (filled) {
    const a = 0.1 + Math.sin(clock * 4 + x) * 0.04;
    const halo = g.createRadialGradient(8, 9, 1, 8, 9, 16);
    halo.addColorStop(0, `rgba(255, 190, 110, ${a})`);
    halo.addColorStop(1, 'rgba(255, 190, 110, 0)');
    g.fillStyle = halo;
    g.fillRect(-8, -7, 32, 32);
  }
  g.restore();
}

function drawSporePip(g, x, y, filled) {
  g.save();
  g.translate(x, y);
  g.fillStyle = filled ? '#a8fff0' : '#2b3a4e';
  g.beginPath();
  g.arc(0, 0, 5, 0, Math.PI * 2);
  g.fill();
  if (filled) {
    g.fillStyle = '#e6fff9';
    g.beginPath();
    g.arc(-1, -1, 2, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

function drawCapIcon(g, x, y, filled) {
  g.save();
  g.translate(x, y);
  g.fillStyle = filled ? '#7cf7e0' : '#2b3a4e';
  g.beginPath();
  g.ellipse(0, 0, 6, 4, 0, Math.PI, 0);
  g.fill();
  g.fillRect(-6, 0, 12, 2);
  g.fillStyle = filled ? '#d8fff8' : '#1f2c40';
  g.fillRect(-1, 2, 2, 4);
  g.restore();
}

export function createSprites() {
  const bank = bakeTiles();
  const backdrop = bakeBackdrop();

  function tile(g, id, sx, sy, tx, ty) {
    const variants = bank.get(id);
    if (!variants) return;
    const v = Math.floor(hash(tx, ty, 7) * variants.length) % variants.length;
    g.drawImage(variants[v], sx, sy);
  }

  /** The rock behind everything: a tiled, barely-parallaxed cave wall that fills the void. */
  function drawBackdrop(g, cam, alpha = 0.92) {
    const ox = -((cam.x * 0.86) % 256) - 256;
    const oy = -((cam.y * 0.86) % 256) - 256;
    g.globalAlpha = alpha;
    for (let y = oy; y < VIEW.height + 256; y += 256) {
      for (let x = ox; x < VIEW.width + 256; x += 256) {
        g.drawImage(backdrop, Math.round(x), Math.round(y));
      }
    }
    g.globalAlpha = 1;
  }

  return { tile, drawBackdrop, drawKeeper, drawGrowth, drawGlowcap, drawShrine, drawHeart, drawSporePip, drawCapIcon };
}

// recorded final pass: sprites.js
// recorded final pass 2: sprites.js

