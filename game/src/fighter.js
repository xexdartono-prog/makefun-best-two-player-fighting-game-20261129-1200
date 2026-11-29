// One fighter: position, physics, action state machine, and hurtbox.
// Combat resolution (who got hit) lives in combat.js; this file only
// advances a single fighter through its own states.

import { ARENA, BODY, MOVES } from './config.js';

export function createFighter(definition, startX, facing) {
  return {
    def: definition,
    x: startX,
    y: ARENA.floorY,
    vx: 0,
    vy: 0,
    facing,
    health: BODY.maxHealth,
    meter: 25,
    state: 'idle',
    stateFrame: 0,
    move: null,
    moveHasHit: false,
    crouching: false,
    blocking: false,
    walkPhase: 0,
    flash: 0,
    wins: 0,
  };
}

export function resetForRound(fighter, startX, facing) {
  fighter.x = startX;
  fighter.y = ARENA.floorY;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.health = BODY.maxHealth;
  fighter.state = 'idle';
  fighter.stateFrame = 0;
  fighter.move = null;
  fighter.moveHasHit = false;
  fighter.crouching = false;
  fighter.blocking = false;
  fighter.flash = 0;
}

export function isGrounded(fighter) {
  return fighter.y >= ARENA.floorY;
}

export function bodyHeight(fighter) {
  return fighter.crouching ? BODY.crouchHeight : BODY.height;
}

export function hurtbox(fighter) {
  const h = bodyHeight(fighter);
  return { x: fighter.x - BODY.width / 2, y: fighter.y - h, w: BODY.width, h };
}

// The active hitbox of the current move, or null outside active frames.
export function hitbox(fighter) {
  if (fighter.state !== 'attack' || !fighter.move) return null;
  const move = MOVES[fighter.move];
  if (fighter.stateFrame < move.startup || fighter.stateFrame >= move.startup + move.active) return null;
  const front = fighter.x + fighter.facing * (BODY.width / 2);
  const x = fighter.facing > 0 ? front : front - move.range;
  const baseY = move.low ? fighter.y - 34 : fighter.y - bodyHeight(fighter) + 34;
  return { x, y: baseY, w: move.range, h: move.height };
}

function startAttack(fighter, moveName, events) {
  fighter.state = 'attack';
  fighter.stateFrame = 0;
  fighter.move = moveName;
  fighter.moveHasHit = false;
  fighter.vx = 0;
  events.push({ type: 'swing', fighter, move: moveName });
}

// Advance one fighter by one frame under the given intent.
// Returns events (swing, wave fired, landed) for combat and audio to use.
export function stepFighter(fighter, intent, opponent) {
  const events = [];
  fighter.stateFrame += 1;
  if (fighter.flash > 0) fighter.flash -= 1;

  if (fighter.state === 'ko') {
    fighter.vx *= 0.9;
    fighter.x += fighter.vx;
    return events;
  }

  if (fighter.state === 'hit' || fighter.state === 'blockstun') {
    const stun = fighter.state === 'hit' ? fighter.stunFrames : fighter.blockFrames;
    fighter.x += fighter.vx;
    fighter.vx *= 0.82;
    applyGravity(fighter);
    if (fighter.stateFrame >= stun) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
    }
    clampToArena(fighter);
    return events;
  }

  if (fighter.state === 'attack') {
    const move = MOVES[fighter.move];
    if (fighter.move === 'wave' && fighter.stateFrame === move.startup && !fighter.moveHasHit) {
      fighter.moveHasHit = true;
      events.push({
        type: 'wave',
        fighter,
        x: fighter.x + fighter.facing * 44,
        y: fighter.y - 78,
        dir: fighter.facing,
      });
    }
    if (fighter.stateFrame >= move.startup + move.active + move.recovery) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
      fighter.move = null;
    }
    applyGravity(fighter);
    clampToArena(fighter);
    return events;
  }

  // Free states: idle, walk, crouch, block, air.
  fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  fighter.crouching = intent.crouch && isGrounded(fighter);
  fighter.blocking = intent.block && isGrounded(fighter) && !fighter.crouching;
  const crouchBlocking = intent.block && fighter.crouching;
  fighter.blocking = fighter.blocking || crouchBlocking;

  if (intent.special && fighter.meter >= MOVES.wave.meterCost && isGrounded(fighter)) {
    fighter.meter -= MOVES.wave.meterCost;
    startAttack(fighter, 'wave', events);
    return events;
  }
  if (intent.light) {
    startAttack(fighter, 'light', events);
    return events;
  }
  if (intent.heavy) {
    startAttack(fighter, fighter.crouching ? 'sweep' : 'heavy', events);
    return events;
  }

  if (intent.jump && isGrounded(fighter) && !fighter.crouching) {
    fighter.vy = BODY.jumpVelocity;
    fighter.state = 'air';
    fighter.stateFrame = 0;
    events.push({ type: 'jump', fighter });
  }

  let moveX = 0;
  if (!fighter.crouching && !fighter.blocking) {
    if (intent.left) moveX -= BODY.walkSpeed;
    if (intent.right) moveX += BODY.walkSpeed;
  }
  fighter.vx = moveX;
  fighter.x += moveX;
  if (moveX !== 0 && isGrounded(fighter)) fighter.walkPhase += 0.24;
  if (isGrounded(fighter)) {
    fighter.state = fighter.blocking ? 'block' : fighter.crouching ? 'crouch' : moveX !== 0 ? 'walk' : 'idle';
  }

  applyGravity(fighter);
  clampToArena(fighter);
  return events;
}

function applyGravity(fighter) {
  if (fighter.y < ARENA.floorY || fighter.vy < 0) {
    fighter.y += fighter.vy;
    fighter.vy += BODY.gravity;
    if (fighter.y >= ARENA.floorY) {
      fighter.y = ARENA.floorY;
      fighter.vy = 0;
      if (fighter.state === 'air') fighter.state = 'idle';
    }
  }
}

function clampToArena(fighter) {
  fighter.x = Math.max(ARENA.leftWall, Math.min(ARENA.rightWall, fighter.x));
}

// Keep the two bodies from overlapping: push each one half the overlap.
export function separateBodies(a, b) {
  const overlap = BODY.width - Math.abs(a.x - b.x);
  if (overlap <= 0) return;
  if (Math.abs(a.y - b.y) > 60) return;
  const push = overlap / 2;
  if (a.x < b.x) {
    a.x -= push;
    b.x += push;
  } else {
    a.x += push;
    b.x -= push;
  }
  clampToArena(a);
  clampToArena(b);
}
