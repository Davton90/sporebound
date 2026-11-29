// render.js — all the drawing: the parallax cave behind the tiles, the tide, the keeper's lantern
// light, floating spores, the mining aim, the HUD (hearts, spore pips, glowcaps, height, the tide
// warning and the three carried blocks) and the title, win and lost overlays.

import {
  AIR,
  DIRT,
  GLOWCAP,
  MAX_SPORES,
  MOSS,
  SHRINE_TILE,
  START_ROW,
  STONE,
  TIDE_WARN_TILES,
  TILE,
  VIEW,
} from './world.js';
import { KEEPER } from './player.js';
import { createSprites } from './sprites.js';

const W = VIEW.width;
const H = VIEW.height;
const FONT = "'Consolas', 'Lucida Console', 'Courier New', monospace";
const INK = '#eaf6ff';
const DIM = '#8fa3c8';
const CYAN = '#7cf7e0';
const WARM = '#ffc078';
const RED = '#ff5f7e';

function fmtTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function hash1(i, salt) {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453123;
  return v - Math.floor(v);
}

export function createRenderer(canvas) {
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  const sprites = createSprites();

  /* ------------------------------------------------------------- background */

  function rockLayer(cam, factor, color, seed, count, offset) {
    const band = 520;
    const py = cam.y * factor;
    const first = Math.floor(py / band) - 1;
    g.fillStyle = color;
    for (let i = first; i < first + 4; i += 1) {
      for (let j = 0; j < count; j += 1) {
        const a = hash1(i * 13 + j, seed);
        const b = hash1(i * 13 + j + 5, seed + 1);
        const c = hash1(i * 13 + j + 9, seed + 2);
        const x = a * (W + 500) - 250 - cam.x * factor * 0.55 + offset;
        const y = i * band + b * band - py;
        const rx = 150 + c * 260;
        const ry = 220 + a * 320;
        g.beginPath();
        g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  function background(cam, clock) {
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#070a1a');
    grd.addColorStop(0.42, '#0b1030');
    grd.addColorStop(1, '#150f2e');
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);

    // the rock the cave is cut into
    sprites.drawBackdrop(g, cam);

    // distant bioluminescence, far behind everything
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i += 1) {
      const x = hash1(i, 3) * W;
      const y = ((hash1(i, 8) * 900 + cam.y * 0.06 + clock * 4) % (H + 300)) - 150;
      const r = 110 + hash1(i, 12) * 160;
      const glow = g.createRadialGradient(x, y, 4, x, y, r);
      glow.addColorStop(0, 'rgba(70, 210, 220, 0.10)');
      glow.addColorStop(1, 'rgba(70, 210, 220, 0)');
      g.fillStyle = glow;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.restore();

    rockLayer(cam, 0.12, 'rgba(19, 22, 52, 0.55)', 2, 4, -120);
    rockLayer(cam, 0.26, 'rgba(23, 26, 60, 0.45)', 5, 3, 160);
    rockLayer(cam, 0.42, 'rgba(14, 17, 40, 0.6)', 9, 3, -40);

    // floating spores drifting up through the dark
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 54; i += 1) {
      const speed = 8 + hash1(i, 21) * 22;
      const x = (hash1(i, 4) * W + Math.sin(clock * 0.4 + i) * 26 - cam.x * 0.2 + W) % W;
      const y = (hash1(i, 6) * H - (clock * speed + cam.y * 0.2) + H * 4) % H;
      const a = 0.16 + hash1(i, 31) * 0.3 + Math.sin(clock * 1.4 + i) * 0.08;
      g.fillStyle = `rgba(150, 255, 236, ${Math.max(0.04, a)})`;
      const s = hash1(i, 44) > 0.85 ? 3 : 2;
      g.fillRect(Math.round(x), Math.round(y), s, s);
    }
    g.restore();
  }

  /* ------------------------------------------------------------------ tiles */

  function drawTiles(cam) {
    const x0 = Math.floor(cam.x / TILE) - 1;
    const y0 = Math.floor(cam.y / TILE) - 1;
    const cols = Math.ceil(W / TILE) + 2;
    const rows = Math.ceil(H / TILE) + 2;
    for (let ty = y0; ty < y0 + rows; ty += 1) {
      for (let tx = x0; tx < x0 + cols; tx += 1) {
        const id = game.world.get(tx, ty);
        if (id === AIR || id === GLOWCAP || id === SHRINE_TILE) continue;
        const sx = Math.round(tx * TILE - cam.x);
        const sy = Math.round(ty * TILE - cam.y);
        sprites.tile(g, id, sx, sy, tx, ty);
      }
    }
  }

  /* ------------------------------------------------------------------- tide */

  function drawTide(cam, clock) {
    const world = game.world;
    const ty = world.state.tideY * TILE - cam.y;
    if (ty > H + 8) return;
    const surface = (x) => ty + Math.sin(x * 0.011 + clock * 1.5) * 6 + Math.sin(x * 0.027 - clock * 0.8) * 3;

    g.save();
    g.beginPath();
    g.moveTo(0, H + 2);
    for (let x = 0; x <= W; x += 12) g.lineTo(x, surface(x));
    g.lineTo(W, H + 2);
    g.closePath();
    const grd = g.createLinearGradient(0, Math.max(0, ty), 0, H);
    grd.addColorStop(0, 'rgba(255, 92, 128, 0.62)');
    grd.addColorStop(0.18, 'rgba(186, 46, 106, 0.55)');
    grd.addColorStop(1, 'rgba(52, 10, 54, 0.82)');
    g.fillStyle = grd;
    g.fill();

    // the bright meniscus
    g.beginPath();
    for (let x = 0; x <= W; x += 12) {
      const y = surface(x);
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokeStyle = 'rgba(255, 156, 188, 0.85)';
    g.lineWidth = 2;
    g.stroke();

    // embers of what the tide has eaten
    for (let i = 0; i < 26; i += 1) {
      const px = (hash1(i, 51) * W * 1.3 - cam.x * 0.4 + clock * (5 + hash1(i, 61) * 10)) % W;
      const py = surface(px) + 10 + hash1(i, 71) * Math.max(20, H - ty);
      if (py > H) continue;
      g.fillStyle = `rgba(255, 150, 130, ${0.18 + hash1(i, 81) * 0.3})`;
      g.fillRect(Math.round(px), Math.round(py), 2, 2);
    }
    g.restore();
  }

  /* ---------------------------------------------------------------- objects */

  function drawGlowcaps(cam, clock) {
    for (const c of game.world.state.glowcaps) {
      if (c.taken) continue;
      const px = c.x * TILE - cam.x;
      const py = c.y * TILE - cam.y;
      if (px < -64 || px > W + 64 || py < -64 || py > H + 64) continue;
      sprites.drawGlowcap(g, px, py, clock);
    }
  }

  function drawGrowth(cam, clock) {
    for (const s of game.world.state.growth) {
      const px = s.x * TILE - cam.x;
      const py = s.y * TILE - cam.y;
      if (px < -64 || px > W + 64 || py < -64 || py > H + 64) continue;
      sprites.drawGrowth(g, px, py, s.t, clock);
    }
  }

  function drawShrine(cam, clock) {
    const shrine = game.world.state.shrine;
    const px = shrine.x * TILE - cam.x;
    const baseY = (shrine.y + 1) * TILE - cam.y;
    if (px < -160 || px > W + 160) return;
    sprites.drawShrine(g, px, baseY, game.run.lit, clock);
  }

  function drawKeeper(cam, clock) {
    const b = game.keeper.body;
    const px = b.x * TILE - cam.x;
    const py = b.y * TILE - cam.y;

    // the warm lantern light pools around the keeper
    const lx = px + KEEPER.width * TILE * 0.72;
    const ly = py + KEEPER.height * TILE * 0.58;
    g.save();
    g.globalCompositeOperation = 'lighter';
    const glow = g.createRadialGradient(lx, ly, 10, lx, ly, 210);
    glow.addColorStop(0, 'rgba(255, 196, 120, 0.30)');
    glow.addColorStop(0.35, 'rgba(255, 160, 96, 0.12)');
    glow.addColorStop(1, 'rgba(255, 140, 80, 0)');
    g.fillStyle = glow;
    g.fillRect(lx - 210, ly - 210, 420, 420);
    g.restore();

    sprites.drawKeeper(g, px, py, KEEPER.width * TILE, KEEPER.height * TILE, b.facing, b.walk, clock);
  }

  function drawParticles(cam) {
    for (const p of game.run.particles) {
      const px = p.x * TILE - cam.x;
      const py = p.y * TILE - cam.y;
      if (px < -20 || px > W + 20 || py < -20 || py > H + 20) continue;
      g.globalAlpha = Math.max(0, Math.min(1, p.life / p.max));
      g.fillStyle = p.color;
      g.fillRect(Math.round(px), Math.round(py), p.size, p.size);
    }
    g.globalAlpha = 1;
  }

  function drawAim(cam) {
    const aim = game.run.aim;
    if (!aim) return;
    const px = aim.x * TILE - cam.x;
    const py = aim.y * TILE - cam.y;
    const inReach = game.keeper.reaches(aim.x, aim.y);
    g.save();
    const color = !inReach ? 'rgba(150, 170, 200, 0.35)' : aim.mine ? '#ffffff' : CYAN;
    g.strokeStyle = color;
    g.lineWidth = 2;
    const len = 7;
    // corner brackets
    g.beginPath();
    g.moveTo(px + 1, py + 1 + len);
    g.lineTo(px + 1, py + 1);
    g.lineTo(px + 1 + len, py + 1);
    g.moveTo(px + TILE - 2 - len, py + 1);
    g.lineTo(px + TILE - 2, py + 1);
    g.lineTo(px + TILE - 2, py + 1 + len);
    g.moveTo(px + TILE - 2, py + TILE - 2 - len);
    g.lineTo(px + TILE - 2, py + TILE - 2);
    g.lineTo(px + TILE - 2 - len, py + TILE - 2);
    g.moveTo(px + 1 + len, py + TILE - 2);
    g.lineTo(px + 1, py + TILE - 2);
    g.lineTo(px + 1, py + TILE - 2 - len);
    g.stroke();
    if (aim.progress > 0) {
      g.fillStyle = 'rgba(255, 255, 255, 0.22)';
      g.fillRect(px + 2, py + TILE - 2 - Math.round((TILE - 4) * aim.progress), TILE - 4, Math.round((TILE - 4) * aim.progress));
      g.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      g.lineWidth = 1;
      g.strokeRect(px + 3.5, py + 3.5, TILE - 7, TILE - 7);
    }
    g.restore();
  }

  function vignette() {
    const vig = g.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.95);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(0.7, 'rgba(2, 2, 12, 0.32)');
    vig.addColorStop(1, 'rgba(1, 1, 8, 0.82)');
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);
  }

  /* -------------------------------------------------------------------- text */

  function label(text, x, y, size, color, align = 'left', weight = 'bold') {
    g.font = `${weight} ${size}px ${FONT}`;
    g.textAlign = align;
    g.textBaseline = 'alphabetic';
    g.fillStyle = color;
    g.fillText(text, x, y);
  }

  /* --------------------------------------------------------------------- HUD */

  function drawHud() {
    const run = game.run;
    const body = game.keeper.body;

    // hearts
    for (let i = 0; i < 3; i += 1) {
      sprites.drawHeart(g, 26 + i * 26, 24, i < run.hearts, game.clock);
    }
    label('LANTERN', 26, 64, 11, DIM);

    // spores
    label('SPORES', 26, 92, 11, DIM);
    for (let i = 0; i < MAX_SPORES; i += 1) {
      sprites.drawSporePip(g, 34 + i * 17, 108, i < run.spores);
    }
    if (run.spores < MAX_SPORES) {
      const fill = 1 - run.sporeClock / 6;
      g.fillStyle = 'rgba(120, 200, 220, 0.28)';
      g.fillRect(26, 120, 118, 3);
      g.fillStyle = 'rgba(168, 255, 240, 0.8)';
      g.fillRect(26, 120, 118 * Math.max(0, Math.min(1, fill)), 3);
    }

    // glowcaps
    label('GLOWCAPS', W - 26, 34, 11, DIM, 'right');
    for (let i = 0; i < 5; i += 1) {
      sprites.drawCapIcon(g, W - 150 + i * 26, 54, i < run.collected);
    }
    label(`${run.collected}/5`, W - 26, 60, 18, run.collected >= 5 ? CYAN : INK, 'right');

    // height and clock
    const metres = Math.max(0, Math.round((START_ROW - body.y) * 0.5));
    label('HEIGHT', W / 2 - 58, 30, 11, DIM, 'right');
    label(`${metres} m`, W / 2 - 46, 32, 20, INK, 'left');
    label(fmtTime(run.time), W / 2 + 60, 30, 13, DIM, 'left');

    // the tide warning, kept up top where the hotbar cannot hide it
    const gap = game.world.state.tideY - (body.y + KEEPER.height);
    if (gap < TIDE_WARN_TILES && run.mode === 'play') {
      const heat = 1 - Math.max(0, gap) / TIDE_WARN_TILES;
      const pulse = 0.45 + Math.abs(Math.sin(game.clock * 4)) * 0.55;
      label('THE TIDE IS CLOSE', W / 2, 66, 15 + Math.round(heat * 5), `rgba(255, 120, 150, ${pulse})`, 'center');
      label('PLANT YOUR WAY UP', W / 2, 86, 11, `rgba(255, 170, 190, ${0.5 + heat * 0.4})`, 'center');
    }

    // the carried blocks
    const slotW = 58;
    const startX = W / 2 - (slotW * 3 + 16) / 2;
    for (let i = 0; i < 3; i += 1) {
      const id = [MOSS, DIRT, STONE][i];
      const x = startX + i * (slotW + 8);
      const y = H - 78;
      g.fillStyle = i === run.slot ? 'rgba(124, 247, 224, 0.12)' : 'rgba(6, 10, 24, 0.55)';
      g.fillRect(x, y, slotW, slotW);
      g.strokeStyle = i === run.slot ? CYAN : 'rgba(140, 160, 200, 0.35)';
      g.lineWidth = i === run.slot ? 2 : 1;
      g.strokeRect(x + 0.5, y + 0.5, slotW - 1, slotW - 1);
      sprites.tile(g, id, x + 13, y + 10, 3 + i, 9);
      label(String(i + 1), x + 6, y + 16, 11, i === run.slot ? CYAN : DIM);
      label(String(run.blocks[id] ?? 0), x + slotW - 6, y + slotW - 6, 13, INK, 'right');
    }

    if (run.messageT > 0 && run.message) {
      g.globalAlpha = Math.min(1, run.messageT * 2);
      label(run.message, W / 2, gap < TIDE_WARN_TILES ? 112 : 84, 15, CYAN, 'center');
      g.globalAlpha = 1;
    }
  }

  /* ---------------------------------------------------------------- overlays */

  function titleScreen() {
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, 'rgba(4, 6, 18, 0.86)');
    grd.addColorStop(0.55, 'rgba(6, 8, 22, 0.7)');
    grd.addColorStop(1, 'rgba(10, 6, 24, 0.86)');
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);

    // a drifting spore behind the name
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i += 1) {
      const x = 180 + hash1(i, 2) * 920;
      const y = 60 + hash1(i, 5) * 600 + Math.sin(game.clock * 0.7 + i) * 14;
      const r = 40 + hash1(i, 7) * 90;
      const glow = g.createRadialGradient(x, y, 1, x, y, r);
      glow.addColorStop(0, 'rgba(110, 240, 220, 0.07)');
      glow.addColorStop(1, 'rgba(110, 240, 220, 0)');
      g.fillStyle = glow;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.restore();

    g.save();
    g.textAlign = 'center';
    g.font = `bold 96px ${FONT}`;
    if ('letterSpacing' in g) g.letterSpacing = '12px';
    g.shadowColor = 'rgba(124, 247, 224, 0.65)';
    g.shadowBlur = 34;
    g.fillStyle = '#c9fff4';
    g.fillText('SPOREBOUND', W / 2, 178);
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(124, 247, 224, 0.35)';
    g.fillRect(W / 2 - 300, 200, 600, 2);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.restore();

    label('a lantern-keeper, a living cave, and five lights to carry home', W / 2, 232, 17, DIM, 'center', 'normal');

    const rows = [
      ['A / D  or  \u2190 \u2192', 'walk'],
      ['W  or  SPACE', 'jump'],
      ['LEFT CLICK (hold)', 'mine the block under the cursor'],
      ['RIGHT CLICK', 'place the chosen block'],
      ['E', 'plant a spore on moss or dirt'],
      ['1 / 2 / 3', 'moss  \u00b7  dirt  \u00b7  stone'],
    ];
    rows.forEach(([keys, what], i) => {
      const y = 318 + i * 30;
      label(keys, W / 2 - 40, y, 16, CYAN, 'right');
      label(what, W / 2 - 16, y, 16, INK, 'left', 'normal');
    });

    label('A spore becomes a mushroom in eight seconds. Stand on what you grow.', W / 2, 534, 15, DIM, 'center', 'normal');
    label('Five glowcaps light the shrine at the top. The tide takes the bottom.', W / 2, 558, 15, DIM, 'center', 'normal');

    const blink = 0.55 + Math.sin(game.clock * 3.4) * 0.45;
    label('Press Enter', W / 2, 628, 26, `rgba(255, 200, 130, ${blink})`, 'center');
    label(`seed ${game.world.state.seed}`, W / 2, 670, 12, 'rgba(140, 160, 200, 0.55)', 'center', 'normal');
  }

  function scoreLines(y) {
    const run = game.run;
    const metres = Math.max(0, Math.round((START_ROW - game.keeper.body.y) * 0.5));
    const lines = [
      ['GLOWCAPS', `${run.collected} / 5`],
      ['HEIGHT', `${metres} m`],
      ['TIME', fmtTime(run.time)],
    ];
    lines.forEach(([k, v], i) => {
      label(k, W / 2 - 150, y + i * 34, 17, DIM);
      label(v, W / 2 + 150, y + i * 34, 17, INK, 'right');
    });
  }

  function endScreen() {
    const won = game.run.mode === 'win';
    g.fillStyle = 'rgba(4, 6, 18, 0.8)';
    g.fillRect(0, 0, W, H);

    // a bottom panel, so the lit shrine (or the tide) still shows above the score
    const pw = 680;
    const ph = 384;
    const px = W / 2 - pw / 2;
    const py = 306;
    g.fillStyle = 'rgba(8, 11, 28, 0.88)';
    g.fillRect(px, py, pw, ph);
    g.strokeStyle = won ? 'rgba(255, 224, 160, 0.35)' : 'rgba(255, 110, 140, 0.3)';
    g.lineWidth = 2;
    g.strokeRect(px + 1, py + 1, pw - 2, ph - 2);
    g.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    g.lineWidth = 1;
    g.strokeRect(px + 7, py + 7, pw - 14, ph - 14);

    const glowColor = won ? 'rgba(255, 224, 160, 0.55)' : 'rgba(255, 90, 130, 0.45)';
    g.save();
    g.textAlign = 'center';
    g.font = `bold 48px ${FONT}`;
    g.shadowColor = glowColor;
    g.shadowBlur = 26;
    g.fillStyle = won ? '#ffeec4' : '#ff9db2';
    g.fillText(won ? 'THE SHRINE IS LIT' : 'THE CAVE KEEPS YOU', W / 2, 384);
    g.shadowBlur = 0;
    g.restore();

    label(
      won ? 'five sockets burn, and the dark lets go of the stairs' : game.run.reason || 'the tide took you',
      W / 2,
      418,
      16,
      DIM,
      'center',
      'normal',
    );

    g.fillStyle = 'rgba(160, 180, 220, 0.18)';
    g.fillRect(W / 2 - 170, 446, 340, 1);
    scoreLines(486);

    label(won ? 'R to restart' : 'R to try again', W / 2, 624, 20, CYAN, 'center');
    const blink = 0.4 + Math.sin(game.clock * 3) * 0.3;
    label('the cave grows back the same way', W / 2, 654, 13, `rgba(143, 163, 200, ${blink})`, 'center', 'normal');
  }

  /* ------------------------------------------------------------------- frame */

  let game = null;

  function draw(next) {
    game = next;
    const { camera, clock } = game;

    background(camera, clock);
    drawTiles(camera);
    drawGlowcaps(camera, clock);
    drawShrine(camera, clock);
    drawGrowth(camera, clock);
    drawTide(camera, clock);
    drawParticles(camera);
    drawKeeper(camera, clock);
    if (game.run.mode === 'play' || game.run.mode === 'paused') drawAim(camera);

    // a red breath at the edge of the screen when the tide is close
    if (game.run.mode === 'play') {
      const gap = game.world.state.tideY - (game.keeper.body.y + KEEPER.height);
      if (gap < TIDE_WARN_TILES) {
        const heat = 1 - Math.max(0, gap) / TIDE_WARN_TILES;
        const vig = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H);
        vig.addColorStop(0, 'rgba(255, 40, 80, 0)');
        vig.addColorStop(1, `rgba(255, 40, 80, ${0.1 + heat * 0.22})`);
        g.fillStyle = vig;
        g.fillRect(0, 0, W, H);
      }
    }

    vignette();

    if (game.run.mode === 'title') titleScreen();
    else if (game.run.mode === 'win' || game.run.mode === 'lose') endScreen();
    else drawHud();
  }

  return { draw };
}

// recorded final pass: render.js
// recorded final pass 2: render.js

