// player.js — the lantern-keeper: a box that walks, jumps and falls through the block grid, stopped
// by solid cells on each axis in turn, with coyote time for forgiving jumps, the fall height the
// lantern has to absorb, and the reach test that decides which cell a click touches.

export const KEEPER = {
  width: 0.72,
  height: 1.75,
  speed: 6.6,
  airSpeed: 6.0,
  jump: 15,
  gravity: 32,
  fallCap: 28,
  reach: 5.4,
  coyote: 0.1,
};

export function createKeeper(world) {
  const body = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    onGround: false,
    facing: 1,
    walk: 0,
    coyote: 0,
    jumpWasDown: false,
  };
  let peak = null;

  /** Put the keeper on a tile, centred on `x` with feet on the top edge of row `y`. */
  function placeAt(x, y) {
    body.x = x + 0.5 - KEEPER.width / 2;
    body.y = y - KEEPER.height;
    body.vx = 0;
    body.vy = 0;
    body.onGround = true;
    body.coyote = KEEPER.coyote;
    peak = null;
    let guard = 0;
    while (blockedAt(body.x, body.y) && guard < 40) {
      body.y -= 0.25;
      guard += 1;
    }
  }

  function blockedAt(x, y) {
    const x0 = Math.floor(x + 0.001);
    const x1 = Math.floor(x + KEEPER.width - 0.001);
    const y0 = Math.floor(y + 0.001);
    const y1 = Math.floor(y + KEEPER.height - 0.001);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) {
        if (world.solid(cx, cy)) return true;
      }
    }
    return false;
  }

  /**
   * One step of walking and falling. `move` is -1, 0 or 1, `jump` is whether the key is held.
   * Returns the height of the fall that just ended, in tiles (0 when still airborne).
   */
  function update(dt, move, jump) {
    const onGround = body.onGround;
    body.coyote = onGround ? KEEPER.coyote : Math.max(0, body.coyote - dt);
    body.vx = move * (onGround ? KEEPER.speed : KEEPER.airSpeed);
    if (move !== 0) body.facing = move > 0 ? 1 : -1;

    if (jump && !body.jumpWasDown && body.coyote > 0) {
      body.vy = -KEEPER.jump;
      body.onGround = false;
      body.coyote = 0;
      peak = body.y;
    }
    body.jumpWasDown = jump;
    body.vy = Math.min(body.vy + KEEPER.gravity * dt, KEEPER.fallCap);

    const nx = body.x + body.vx * dt;
    if (!blockedAt(nx, body.y)) body.x = nx;
    else body.vx = 0;

    const ny = body.y + body.vy * dt;
    body.onGround = false;
    let landed = 0;
    if (!blockedAt(body.x, ny)) {
      body.y = ny;
      if (body.vy > 0 && peak !== null) peak = Math.min(peak, body.y);
    } else {
      if (body.vy > 0) {
        body.y = Math.floor(ny + KEEPER.height) - KEEPER.height - 0.001;
        body.onGround = true;
        if (peak !== null) landed = Math.max(0, body.y - peak);
        peak = null;
      } else {
        body.y = Math.ceil(ny);
      }
      body.vy = 0;
    }

    if (blockedAt(body.x, body.y)) body.y -= 1; // a cap grew or a block landed on the keeper
    body.walk += Math.abs(body.vx) * dt;
    return landed;
  }

  /** Whether a cell is within arm's reach of the keeper's middle. */
  function reaches(cx, cy) {
    const mx = body.x + KEEPER.width / 2;
    const my = body.y + KEEPER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= KEEPER.reach;
  }

  /** Whether a cell overlaps the keeper's box (no building inside yourself). */
  function overlaps(cx, cy) {
    return (
      cx + 1 > body.x &&
      cx < body.x + KEEPER.width &&
      cy + 1 > body.y &&
      cy < body.y + KEEPER.height
    );
  }

  function box() {
    return { x: body.x, y: body.y, width: KEEPER.width, height: KEEPER.height };
  }

  return { body, placeAt, update, blockedAt, reaches, overlaps, box };
}

// recorded final pass: player.js
// recorded final pass 2: player.js
