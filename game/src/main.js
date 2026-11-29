// Tidal Clash game loop and match state machine: title, round intro,
// fighting, K.O., winner. Wires input, fighters, combat, CPU, audio and
// rendering together, and sets up fixed scenes for screenshots (?shot=).

import { ARENA, CONTROLS, FIGHTERS, ROUND } from './config.js';
import { attachInput, endInputFrame, readIntent, takeClick, wasPressed } from './input.js';
import { createFighter, resetForRound, separateBodies, stepFighter } from './fighter.js';
import { addProjectile, createCombatState, resolveMelee, spawnHitSparks, stepEffects, stepProjectiles } from './combat.js';
import { aiIntent, createAi } from './ai.js';
import { isMuted, playSound, toggleMute, unlockAudio } from './audio.js';
import { BUTTONS, drawBanner, drawEffects, drawFighter, drawHud, drawMoveLegend, drawPauseScreen, drawProjectiles, drawStage, drawTitleScreen, drawWinnerScreen } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = ARENA.width;
canvas.height = ARENA.height;
attachInput(canvas);

const game = {
  phase: 'title',
  mode: 'cpu',
  fighters: [createFighter(FIGHTERS[0], 300, 1), createFighter(FIGHTERS[1], 660, -1)],
  combat: createCombatState(),
  ai: createAi(),
  roundNumber: 1,
  timerFrames: ROUND.seconds * 60,
  timerSeconds: ROUND.seconds,
  phaseFrame: 0,
  roundWinner: null,
  matchWinner: null,
  banner: '',
  bannerSub: '',
  hover: null,
  time: 0,
  paused: false,
};

function startMatch(mode) {
  game.mode = mode;
  game.fighters[0].wins = 0;
  game.fighters[1].wins = 0;
  game.fighters[0].meter = 25;
  game.fighters[1].meter = 25;
  game.roundNumber = 1;
  game.matchWinner = null;
  game.ai = createAi();
  startRound();
  playSound('select');
}

function startRound() {
  resetForRound(game.fighters[0], 300, 1);
  resetForRound(game.fighters[1], 660, -1);
  game.combat = createCombatState();
  game.timerFrames = ROUND.seconds * 60;
  game.timerSeconds = ROUND.seconds;
  game.roundWinner = null;
  game.phase = 'intro';
  game.phaseFrame = 0;
  game.banner = `ROUND ${game.roundNumber}`;
  game.bannerSub = 'First to win 2 rounds takes the match';
  playSound('bell');
}

function endRound(winner, reason) {
  game.roundWinner = winner;
  winner.wins += 1;
  game.phase = 'ko';
  game.phaseFrame = 0;
  game.banner = reason === 'time' ? 'TIME UP' : 'K.O.';
  game.bannerSub = `${winner.def.name} takes round ${game.roundNumber}`;
  playSound('ko');
}

function handleFighterEvents(events) {
  for (const event of events) {
    if (event.type === 'swing') playSound('swing');
    if (event.type === 'jump') playSound('jump');
    if (event.type === 'wave') {
      addProjectile(game.combat, event.fighter, event.x, event.y, event.dir);
      playSound('wave');
    }
  }
}

function handleHitResults(results) {
  for (const result of results) {
    if (result.blocked) playSound('block');
    else playSound(result.move === 'heavy' ? 'heavyHit' : 'hit');
  }
}

function stepFight() {
  if (game.combat.hitstop > 0) {
    game.combat.hitstop -= 1;
    stepEffects(game.combat);
    return;
  }

  const intentA = readIntent(CONTROLS[0]);
  const intentB = game.mode === 'cpu' ? aiIntent(game.ai, game.fighters[1], game.fighters[0]) : readIntent(CONTROLS[1]);

  handleFighterEvents(stepFighter(game.fighters[0], intentA, game.fighters[1]));
  handleFighterEvents(stepFighter(game.fighters[1], intentB, game.fighters[0]));
  separateBodies(game.fighters[0], game.fighters[1]);

  handleHitResults(resolveMelee(game.combat, game.fighters));
  handleHitResults(stepProjectiles(game.combat, game.fighters));
  stepEffects(game.combat);

  game.timerFrames -= 1;
  game.timerSeconds = Math.max(0, Math.ceil(game.timerFrames / 60));

  const [a, b] = game.fighters;
  if (a.health <= 0 && b.health <= 0) endRound(a.health >= b.health ? a : b, 'ko');
  else if (a.health <= 0) endRound(b, 'ko');
  else if (b.health <= 0) endRound(a, 'ko');
  else if (game.timerFrames <= 0) endRound(a.health >= b.health ? a : b, 'time');
}

function pointInButton(point, button) {
  return point && point.x >= button.x && point.x <= button.x + button.w && point.y >= button.y && point.y <= button.y + button.h;
}

function handleClicks() {
  const click = takeClick();
  if (!click) return;
  unlockAudio();
  if (game.phase === 'title') {
    if (pointInButton(click, BUTTONS.cpuMode)) startMatch('cpu');
    else if (pointInButton(click, BUTTONS.versusMode)) startMatch('versus');
  } else if (game.phase === 'winner') {
    if (pointInButton(click, BUTTONS.rematch)) startMatch(game.mode);
    else if (pointInButton(click, BUTTONS.backToTitle)) {
      game.phase = 'title';
      game.phaseFrame = 0;
    }
  } else if (pointInButton(click, BUTTONS.pause)) {
    game.paused = !game.paused;
  }
}

function step() {
  game.time += 1;
  game.phaseFrame += 1;
  handleClicks();

  if (wasPressed('KeyM')) toggleMute();
  if (wasPressed('KeyP') || wasPressed('Escape')) {
    if (game.phase === 'fight' || game.phase === 'intro') game.paused = !game.paused;
  }

  if (game.phase === 'title') {
    if (wasPressed('Digit1') || wasPressed('Enter')) startMatch('cpu');
    if (wasPressed('Digit2')) startMatch('versus');
    game.fighters[0].walkPhase += 0.02;
    game.fighters[1].walkPhase += 0.02;
  } else if (game.paused) {
    // Frozen while paused; clicks and P above still work.
  } else if (game.phase === 'intro') {
    if (game.phaseFrame === Math.floor(ROUND.introFrames * 0.55)) {
      game.banner = 'FIGHT!';
      game.bannerSub = '';
      playSound('bell');
    }
    if (game.phaseFrame >= ROUND.introFrames) {
      game.phase = 'fight';
      game.phaseFrame = 0;
      game.banner = '';
    }
  } else if (game.phase === 'fight') {
    stepFight();
  } else if (game.phase === 'ko') {
    for (const fighter of game.fighters) {
      if (fighter.state === 'ko') {
        fighter.x += fighter.vx;
        fighter.vx *= 0.9;
      }
    }
    stepEffects(game.combat);
    if (game.phaseFrame >= ROUND.koFrames) {
      if (game.roundWinner.wins >= ROUND.winsNeeded) {
        game.matchWinner = game.roundWinner;
        game.phase = 'winner';
        game.phaseFrame = 0;
      } else {
        game.roundNumber += 1;
        startRound();
      }
    }
  } else if (game.phase === 'winner') {
    if (wasPressed('Enter')) startMatch(game.mode);
    if (wasPressed('KeyR')) startMatch(game.mode);
  }

  endInputFrame();
}

function draw() {
  ctx.save();
  if (game.combat.shake > 0) {
    const s = game.combat.shake;
    ctx.translate(Math.sin(game.time * 2.3) * s * 0.4, Math.cos(game.time * 1.9) * s * 0.3);
  }
  drawStage(ctx, game.time);
  drawFighter(ctx, game.fighters[0], game.time);
  drawFighter(ctx, game.fighters[1], game.time);
  drawProjectiles(ctx, game.combat, game.time);
  drawEffects(ctx, game.combat);
  ctx.restore();

  if (game.phase !== 'title') drawHud(ctx, game);
  if (game.phase === 'intro' || game.phase === 'ko') drawBanner(ctx, game.banner, game.bannerSub);
  if (game.phase === 'fight') drawMoveLegend(ctx);
  if (game.phase === 'title') drawTitleScreen(ctx, game);
  if (game.phase === 'winner') drawWinnerScreen(ctx, game);
  if (game.paused && game.phase !== 'title') drawPauseScreen(ctx);
  if (isMuted()) {
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('MUTED (M)', ARENA.width - 16, ARENA.height - 12);
  }
}

// Fixed scenes for the maker's screenshots: real game state, posed once.
function setupShotScene(name) {
  const [a, b] = game.fighters;
  game.mode = 'versus';
  if (name === 'cover') {
    game.phase = 'fight';
    a.x = 400; b.x = 508;
    a.health = 74; b.health = 58;
    a.meter = 62; b.meter = 38;
    a.state = 'attack'; a.move = 'heavy'; a.stateFrame = 14;
    b.state = 'hit'; b.stateFrame = 2; b.flash = 0; b.vx = 4;
    spawnHitSparks(game.combat, 484, 392, '#ffd23f', 20);
    game.combat.floaters.push({ x: b.x + 26, y: b.y - 178, text: '-12', color: '#ffd23f', life: 40 });
    game.timerSeconds = 63;
    game.roundNumber = 2;
    a.wins = 1;
  } else if (name === 'block') {
    game.phase = 'fight';
    a.x = 300; b.x = 620;
    a.health = 88; b.health = 81;
    a.meter = 12; b.meter = 55;
    b.state = 'block'; b.blocking = true;
    addProjectile(game.combat, a, 560, 384, 1);
    spawnHitSparks(game.combat, 584, 384, '#9be7ff', 8);
    game.timerSeconds = 78;
    game.roundNumber = 1;
  } else if (name === 'ko') {
    game.phase = 'ko';
    a.x = 430; b.x = 560;
    a.health = 46; b.health = 0;
    a.meter = 80; b.meter = 20;
    b.state = 'ko'; b.vx = 2;
    a.wins = 1; b.wins = 1;
    game.roundNumber = 3;
    game.timerSeconds = 21;
    game.banner = 'K.O.';
    game.bannerSub = 'SOLEN takes round 3';
    spawnHitSparks(game.combat, 536, 402, '#ffd23f', 18);
  } else if (name === 'winner') {
    game.phase = 'winner';
    a.x = 380; b.x = 590;
    a.health = 46; b.health = 0;
    b.state = 'ko';
    a.wins = 2; b.wins = 1;
    game.matchWinner = a;
    game.roundNumber = 3;
    game.timerSeconds = 21;
  } else if (name === 'title') {
    game.phase = 'title';
    a.x = 300; b.x = 660;
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  setupShotScene(shot);
  draw();
} else {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    accumulator += Math.min(100, now - last);
    last = now;
    while (accumulator >= 1000 / 60) {
      step();
      accumulator -= 1000 / 60;
    }
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('keydown', unlockAudio);
