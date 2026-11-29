// Combat resolution: hitboxes against hurtboxes, blocking and chip damage,
// projectiles, hitstop, and round endings. Pure state in, events out.

import { ARENA, BODY, MOVES } from './config.js';
import { hitbox, hurtbox, isGrounded } from './fighter.js';

export function createCombatState() {
  return {
    projectiles: [],
    particles: [],
    floaters: [],
    hitstop: 0,
    shake: 0,
  };
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function spawnHitSparks(combat, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.4;
    const speed = 2 + (i % 4);
    combat.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 14 + (i % 5) * 2,
      maxLife: 22,
      color,
      size: 4 + (i % 3) * 1.6,
    });
  }
}

function addFloater(combat, x, y, text, color) {
  combat.floaters.push({ x, y, text, color, life: 42 });
}

// Apply one connecting attack from attacker onto defender.
// A low move must be blocked crouching; a standing block only stops highs.
export function applyHit(combat, attacker, defender, moveName, atX, atY) {
  const move = MOVES[moveName];
  const blocked = defender.blocking && (!move.low || defender.crouching) && isGrounded(defender);
  const dir = attacker.facing;
  if (blocked) {
    defender.health = Math.max(0, defender.health - move.chip);
    defender.state = 'blockstun';
    defender.stateFrame = 0;
    defender.blockFrames = move.blockstun;
    defender.vx = dir * move.push * 0.7;
    defender.meter = Math.min(BODY.maxMeter, defender.meter + 4);
    spawnHitSparks(combat, atX, atY, '#9be7ff', 8);
    addFloater(combat, defender.x, defender.y - 150, 'BLOCK', '#9be7ff');
    combat.hitstop = Math.max(combat.hitstop, 3);
    return { blocked: true, damage: move.chip };
  }
  defender.health = Math.max(0, defender.health - move.damage);
  defender.state = defender.health <= 0 ? 'ko' : 'hit';
  defender.stateFrame = 0;
  defender.stunFrames = move.hitstun;
  defender.vx = dir * move.push;
  defender.flash = 6;
  attacker.meter = Math.min(BODY.maxMeter, attacker.meter + move.meterGain);
  defender.meter = Math.min(BODY.maxMeter, defender.meter + 5);
  spawnHitSparks(combat, atX, atY, '#ffd23f', moveName === 'heavy' ? 16 : 11);
  addFloater(combat, defender.x, defender.y - 152, `-${move.damage}`, '#ffd23f');
  combat.hitstop = Math.max(combat.hitstop, moveName === 'heavy' ? 6 : 4);
  combat.shake = Math.max(combat.shake, moveName === 'heavy' ? 7 : 4);
  return { blocked: false, damage: move.damage };
}

// Check both fighters' active hitboxes against the other fighter.
export function resolveMelee(combat, fighters) {
  const results = [];
  for (let i = 0; i < 2; i += 1) {
    const attacker = fighters[i];
    const defender = fighters[1 - i];
    if (attacker.moveHasHit || defender.state === 'ko') continue;
    const box = hitbox(attacker);
    if (!box) continue;
    if (overlaps(box, hurtbox(defender))) {
      attacker.moveHasHit = true;
      const hitX = defender.x - attacker.facing * 22;
      const hitY = box.y + box.h / 2;
      const result = applyHit(combat, attacker, defender, attacker.move, hitX, hitY);
      results.push({ attacker, defender, move: attacker.move, ...result });
    }
  }
  return results;
}

export function addProjectile(combat, owner, x, y, dir) {
  combat.projectiles.push({ owner, x, y, dir, life: 220, radius: 17 });
}

export function stepProjectiles(combat, fighters) {
  const results = [];
  combat.projectiles = combat.projectiles.filter((p) => {
    p.x += p.dir * MOVES.wave.projectileSpeed;
    p.life -= 1;
    if (p.life <= 0 || p.x < ARENA.leftWall - 30 || p.x > ARENA.rightWall + 30) return false;
    const defender = fighters.find((f) => f !== p.owner);
    if (defender.state === 'ko') return true;
    const box = { x: p.x - p.radius, y: p.y - p.radius, w: p.radius * 2, h: p.radius * 2 };
    if (overlaps(box, hurtbox(defender))) {
      const savedFacing = p.owner.facing;
      p.owner.facing = p.dir;
      const result = applyHit(combat, p.owner, defender, 'wave', p.x, p.y);
      p.owner.facing = savedFacing;
      results.push({ attacker: p.owner, defender, move: 'wave', ...result });
      return false;
    }
    return true;
  });
  return results;
}

export function stepEffects(combat) {
  combat.particles = combat.particles.filter((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.18;
    p.life -= 1;
    return p.life > 0;
  });
  combat.floaters = combat.floaters.filter((f) => {
    f.y -= 0.7;
    f.life -= 1;
    return f.life > 0;
  });
  if (combat.shake > 0) combat.shake = Math.max(0, combat.shake - 0.6);
}
