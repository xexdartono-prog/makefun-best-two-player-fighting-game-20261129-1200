// The CPU opponent: a small state machine that reads distance and the
// opponent's action, then answers with the same intent a human produces.
// It walks in, pokes at jab range, roundhouses at longer range, blocks
// some attacks, sweeps crouchers, and spends meter on tide waves.

import { MOVES } from './config.js';
import { emptyIntent } from './input.js';

export function createAi() {
  return {
    plan: 'approach',
    planFrames: 0,
    cooldown: 0,
    blockFrames: 0,
    seed: 7,
  };
}

// Tiny deterministic random source so CPU behaviour is stable to test.
function nextRandom(ai) {
  ai.seed = (ai.seed * 1103515245 + 12345) % 2147483648;
  return ai.seed / 2147483648;
}

export function aiIntent(ai, me, opponent) {
  const intent = emptyIntent();
  const distance = Math.abs(opponent.x - me.x);
  const toward = opponent.x > me.x ? 'right' : 'left';
  const away = toward === 'right' ? 'left' : 'right';

  ai.planFrames -= 1;
  if (ai.cooldown > 0) ai.cooldown -= 1;

  // React to an incoming attack: block often, sometimes crouch-block.
  const incoming = opponent.state === 'attack' && distance < 150;
  if (incoming && ai.blockFrames <= 0 && nextRandom(ai) < 0.62) {
    ai.blockFrames = 12 + Math.floor(nextRandom(ai) * 8);
  }
  if (ai.blockFrames > 0) {
    ai.blockFrames -= 1;
    intent.block = true;
    intent.crouch = opponent.move === 'sweep' || nextRandom(ai) < 0.2;
    return intent;
  }

  if (ai.planFrames <= 0) {
    const roll = nextRandom(ai);
    if (distance > 190) ai.plan = roll < 0.85 ? 'approach' : 'wave';
    else if (distance > 105) ai.plan = roll < 0.55 ? 'approach' : roll < 0.8 ? 'heavy' : 'jumpin';
    else ai.plan = roll < 0.5 ? 'jab' : roll < 0.7 ? 'sweep' : roll < 0.85 ? 'retreat' : 'heavy';
    ai.planFrames = 14 + Math.floor(nextRandom(ai) * 18);
  }

  if (me.state === 'attack' || me.state === 'hit' || me.state === 'blockstun') return intent;

  switch (ai.plan) {
    case 'approach':
      intent[toward] = true;
      if (distance < 96 && ai.cooldown === 0) {
        intent.light = true;
        ai.cooldown = 16;
        ai.planFrames = 6;
      }
      break;
    case 'retreat':
      intent[away] = true;
      break;
    case 'jab':
      if (distance > 92) intent[toward] = true;
      else if (ai.cooldown === 0) {
        intent.light = true;
        ai.cooldown = 14;
      }
      break;
    case 'heavy':
      if (distance > 128) intent[toward] = true;
      else if (ai.cooldown === 0) {
        intent.heavy = true;
        ai.cooldown = 24;
      }
      break;
    case 'sweep':
      if (distance > 112) intent[toward] = true;
      else if (ai.cooldown === 0) {
        intent.crouch = true;
        intent.heavy = true;
        ai.cooldown = 22;
      }
      break;
    case 'jumpin':
      intent.jump = true;
      intent[toward] = true;
      ai.plan = 'approach';
      ai.planFrames = 20;
      break;
    case 'wave':
      if (me.meter >= MOVES.wave.meterCost && ai.cooldown === 0) {
        intent.special = true;
        ai.cooldown = 30;
      } else {
        intent[toward] = true;
      }
      break;
    default:
      intent[toward] = true;
  }
  return intent;
}
