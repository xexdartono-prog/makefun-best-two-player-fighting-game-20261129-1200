// All drawing: the dusk rooftop stage, two vector fighters with distinct
// silhouettes, the HUD (health, meter, timer, round pips), hit sparks,
// banners, and the title / pause / winner screens.

import { ARENA, BODY, CONTROL_TEXT, MOVES } from './config.js';
import { bodyHeight } from './fighter.js';

export const BUTTONS = {
  cpuMode: { x: 290, y: 318, w: 380, h: 52, label: '1 PLAYER  vs  CPU' },
  versusMode: { x: 290, y: 384, w: 380, h: 52, label: '2 PLAYERS  —  SAME KEYBOARD' },
  rematch: { x: 290, y: 392, w: 380, h: 52, label: 'REMATCH  (Enter)' },
  backToTitle: { x: 350, y: 458, w: 260, h: 40, label: 'TITLE SCREEN' },
  pause: { x: 902, y: 472, w: 44, h: 32, label: 'II' },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  sky.addColorStop(0, '#241b4d');
  sky.addColorStop(0.45, '#6d2b5e');
  sky.addColorStop(0.72, '#d96f4e');
  sky.addColorStop(1, '#2b1d3a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Sun low at the horizon centre, moon rising on the right.
  ctx.fillStyle = 'rgba(255,210,63,0.22)';
  ctx.beginPath();
  ctx.arc(480, 352, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(480, 352, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath();
  ctx.arc(812, 168, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2560';
  ctx.beginPath();
  ctx.arc(826, 160, 26, 0, Math.PI * 2);
  ctx.fill();

  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 40; i += 1) {
    const sx = (i * 137) % ARENA.width;
    const sy = (i * 53) % 170;
    ctx.fillRect(sx, sy, 2, 2);
  }

  // Rooftop skyline silhouette with lit windows.
  ctx.fillStyle = '#1b1433';
  const towers = [0, 90, 210, 330, 470, 590, 720, 840];
  const heights = [150, 210, 120, 240, 160, 220, 130, 190];
  towers.forEach((tx, i) => {
    ctx.fillRect(tx, ARENA.floorY - heights[i], 110, heights[i]);
  });
  ctx.fillStyle = 'rgba(255, 214, 120, 0.85)';
  for (let i = 0; i < 72; i += 1) {
    const tower = i % towers.length;
    const wx = towers[tower] + 12 + ((i * 37) % 82);
    const wy = ARENA.floorY - heights[tower] + 16 + ((i * 53) % Math.max(20, heights[tower] - 44));
    if ((i + Math.floor(time / 50)) % 7 !== 0) ctx.fillRect(wx, wy, 5, 7);
  }

  // Arena floor: a rooftop ring with a painted centre emblem.
  ctx.fillStyle = '#3a2b52';
  ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
  ctx.fillStyle = '#4a3870';
  ctx.fillRect(0, ARENA.floorY, ARENA.width, 8);
  ctx.strokeStyle = 'rgba(155,231,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(ARENA.width / 2, ARENA.floorY + 34, 170, 20, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,210,63,0.3)';
  ctx.beginPath();
  ctx.ellipse(ARENA.width / 2, ARENA.floorY + 34, 110, 13, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Draw one fighter as an articulated vector figure. Pose comes from state:
// idle bounce, walk cycle, jab arm, roundhouse leg, sweep, block guard,
// hit recoil, and a fallen KO pose.
export function drawFighter(ctx, fighter, time) {
  const def = fighter.def;
  const f = fighter.facing;
  const bulk = def.bulk;
  const crouchDrop = fighter.crouching ? 34 : 0;
  const bounce = fighter.state === 'idle' ? Math.sin(time * 0.12 + fighter.x) * 2.5 : 0;
  const hipY = fighter.y - 62 + crouchDrop + bounce;
  const shoulderY = hipY - 44;
  const headY = shoulderY - 22;

  ctx.save();
  ctx.translate(fighter.x, fighter.y);

  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 40 * bulk, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (fighter.state === 'ko') {
    ctx.rotate(-f * 1.35);
    ctx.translate(0, -6);
  }
  // Draw the figure a touch larger than its hurtbox so silhouettes read.
  ctx.scale(1.22, 1.22);
  ctx.translate(0, -fighter.y);

  const flash = fighter.flash > 0;
  const main = flash ? '#ffffff' : def.main;
  const dark = flash ? '#ffe9a8' : def.dark;
  const skin = flash ? '#ffffff' : def.skin;

  const walkSwing = fighter.state === 'walk' ? Math.sin(fighter.walkPhase) * 14 : 0;
  let frontFoot = { x: f * 16 + walkSwing * f, y: fighter.y };
  let backFoot = { x: -f * 16 - walkSwing * f, y: fighter.y };
  let frontHand = { x: f * 24, y: shoulderY + 16 };
  let backHand = { x: -f * 10, y: shoulderY + 22 };

  if (fighter.state === 'air') {
    frontFoot = { x: f * 20, y: fighter.y - 26 };
    backFoot = { x: -f * 14, y: fighter.y - 12 };
  }
  if (fighter.state === 'attack') {
    const move = MOVES[fighter.move];
    const t = fighter.stateFrame;
    const reach = t < move.startup ? (t / move.startup) * 0.4 : 1;
    if (fighter.move === 'light') {
      frontHand = { x: f * (24 + move.range * 0.72 * reach), y: shoulderY + 8 };
    } else if (fighter.move === 'heavy') {
      frontFoot = { x: f * (16 + move.range * 0.8 * reach), y: fighter.y - 58 * reach };
    } else if (fighter.move === 'sweep') {
      frontFoot = { x: f * (16 + move.range * 0.85 * reach), y: fighter.y - 8 };
    } else if (fighter.move === 'wave') {
      frontHand = { x: f * 40, y: shoulderY + 10 };
      backHand = { x: f * 34, y: shoulderY + 22 };
    }
  }
  if (fighter.state === 'block' || fighter.state === 'blockstun') {
    frontHand = { x: f * 22, y: shoulderY + 4 };
    backHand = { x: f * 20, y: shoulderY + 20 };
  }
  if (fighter.state === 'hit') {
    frontHand = { x: -f * 20, y: shoulderY + 26 };
    backHand = { x: -f * 26, y: shoulderY + 6 };
  }

  // Legs (pants), then torso (jacket), then arms, then head.
  limb(ctx, 0, hipY, backFoot.x, backFoot.y - 4, 13 * bulk, dark);
  if (fighter.state === 'attack' && fighter.move === 'heavy') {
    // Roundhouse: thigh rises, shin snaps out level at the target.
    const knee = { x: f * 38, y: fighter.y - 78 };
    limb(ctx, 0, hipY, knee.x, knee.y, 13 * bulk, main);
    limb(ctx, knee.x, knee.y, frontFoot.x, frontFoot.y - 4, 12 * bulk, main);
  } else {
    limb(ctx, 0, hipY, frontFoot.x, frontFoot.y - 4, 13 * bulk, main);
  }
  ctx.fillStyle = '#241b2e';
  ctx.fillRect(frontFoot.x - 9, frontFoot.y - 6, 18, 6);
  ctx.fillRect(backFoot.x - 9, backFoot.y - 6, 18, 6);

  ctx.fillStyle = main;
  roundRect(ctx, -17 * bulk, shoulderY - 6, 34 * bulk, hipY - shoulderY + 14, 9);
  ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.fillRect(-17 * bulk, hipY - 2, 34 * bulk, 7);

  limb(ctx, 0, shoulderY + 4, backHand.x, backHand.y, 10 * bulk, dark);
  limb(ctx, 0, shoulderY + 4, frontHand.x, frontHand.y, 10 * bulk, main);
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(frontHand.x, frontHand.y, 7, 0, Math.PI * 2);
  ctx.arc(backHand.x, backHand.y, 7, 0, Math.PI * 2);
  ctx.fill();

  // Block guard shield arc in front of the fighter.
  if (fighter.state === 'block' || fighter.state === 'blockstun') {
    ctx.strokeStyle = 'rgba(155,231,255,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(f * 26, shoulderY + 16, 34, f > 0 ? -1.1 : Math.PI - 1.1, f > 0 ? 1.1 : Math.PI + 1.1, f < 0);
    ctx.stroke();
  }

  // Head with each fighter's hair silhouette.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(f * 3, headY, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.hair;
  if (def.scarf) {
    ctx.beginPath();
    ctx.arc(f * 1, headY - 3, 14, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    limb(ctx, -f * 8, headY - 6, -f * 30, headY + 26 + Math.sin(time * 0.15) * 4, 7, def.hair);
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-f * 6, shoulderY + 2);
    ctx.quadraticCurveTo(-f * 34, shoulderY + 12, -f * 44, shoulderY + 30 + Math.sin(time * 0.18) * 5);
    ctx.stroke();
  } else {
    for (let i = 0; i < 5; i += 1) {
      const spikeX = -12 + i * 6;
      ctx.beginPath();
      ctx.moveTo(spikeX, headY - 8);
      ctx.lineTo(spikeX + 3, headY - 26 - (i % 2) * 5);
      ctx.lineTo(spikeX + 7, headY - 8);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Eye.
  ctx.fillStyle = '#1c1430';
  ctx.fillRect(f * 9, headY - 2, 4, 4);

  ctx.restore();
  void bodyHeight;
}

export function drawProjectiles(ctx, combat, time) {
  for (const p of combat.projectiles) {
    const color = p.owner.def.accent;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + Math.sin(time * 0.4 + p.x) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(p.x - p.dir * 4, p.y - 3, p.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x - p.dir * 18, p.y + 6);
    ctx.quadraticCurveTo(p.x - p.dir * 34, p.y, p.x - p.dir * 18, p.y - 8);
    ctx.stroke();
  }
}

export function drawEffects(ctx, combat) {
  for (const p of combat.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const fl of combat.floaters) {
    ctx.globalAlpha = Math.min(1, fl.life / 24);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;
}

function drawHealthBar(ctx, fighter, side) {
  const w = 352;
  const x = side === 0 ? 34 : ARENA.width - 34 - w;
  const y = 30;
  ctx.fillStyle = 'rgba(10,6,24,0.72)';
  roundRect(ctx, x - 4, y - 4, w + 8, 34, 8);
  ctx.fill();
  const frac = Math.max(0, fighter.health / BODY.maxHealth);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, frac > 0.3 ? '#ffd23f' : '#ff5d5d');
  grad.addColorStop(1, frac > 0.3 ? '#ff9f1c' : '#e4572e');
  ctx.fillStyle = '#3a2b52';
  ctx.fillRect(x, y, w, 16);
  ctx.fillStyle = grad;
  if (side === 0) ctx.fillRect(x, y, w * frac, 16);
  else ctx.fillRect(x + w * (1 - frac), y, w * frac, 16);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, 16);

  // Meter under health; full meter glows, a wave costs half.
  const meterFrac = fighter.meter / BODY.maxMeter;
  ctx.fillStyle = '#241b3a';
  ctx.fillRect(x, y + 21, w, 8);
  ctx.fillStyle = meterFrac >= 0.5 ? '#9be7ff' : '#4a7fa5';
  if (side === 0) ctx.fillRect(x, y + 21, w * meterFrac, 8);
  else ctx.fillRect(x + w * (1 - meterFrac), y + 21, w * meterFrac, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillRect(x + w / 2 - 1, y + 20, 2, 10);

  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = side === 0 ? 'left' : 'right';
  ctx.fillText(`${fighter.def.name}  ${fighter.def.title}`, side === 0 ? x : x + w, y + 52);

  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    const px = side === 0 ? x + i * 22 : x + w - i * 22;
    ctx.beginPath();
    ctx.arc(px + (side === 0 ? 8 : -8), y + 66, 7, 0, Math.PI * 2);
    ctx.fillStyle = fighter.wins > i ? '#ffd23f' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.stroke();
  }
}

export function drawHud(ctx, game) {
  drawHealthBar(ctx, game.fighters[0], 0);
  drawHealthBar(ctx, game.fighters[1], 1);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,6,24,0.75)';
  roundRect(ctx, ARENA.width / 2 - 40, 22, 80, 52, 10);
  ctx.fill();
  ctx.fillStyle = game.timerSeconds <= 10 ? '#ff5d5d' : '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(game.timerSeconds), ARENA.width / 2, 60);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#d9d2ff';
  ctx.fillText(`ROUND ${game.roundNumber}`, ARENA.width / 2, 92);
  const modeText = game.mode === 'cpu' ? 'SOLEN vs CPU MIRA' : 'PLAYER 1 vs PLAYER 2';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(modeText, ARENA.width / 2, 110);

  const b = BUTTONS.pause;
  ctx.fillStyle = 'rgba(10,6,24,0.6)';
  roundRect(ctx, b.x, b.y, b.w, b.h, 7);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('II', b.x + b.w / 2, b.y + 21);
}

export function drawBanner(ctx, text, subtext, scale = 1) {
  ctx.textAlign = 'center';
  ctx.font = `900 ${Math.round(72 * scale)}px system-ui, sans-serif`;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,10,40,0.85)';
  ctx.strokeText(text, ARENA.width / 2, 250);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(text, ARENA.width / 2, 250);
  if (subtext) {
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(subtext, ARENA.width / 2, 290);
  }
}

function drawButton(ctx, button, hovered) {
  ctx.fillStyle = hovered ? '#ffd23f' : 'rgba(20,12,44,0.88)';
  roundRect(ctx, button.x, button.y, button.w, button.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = hovered ? '#241b3a' : '#ffffff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 7);
}

export function drawTitleScreen(ctx, game) {
  ctx.fillStyle = 'rgba(12,7,30,0.45)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(20,10,40,0.9)';
  ctx.strokeText('TIDAL CLASH', ARENA.width / 2, 150);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('TIDAL CLASH', ARENA.width / 2, 150);
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SOLEN, the Sun Brawler  vs  MIRA, the Moon Dancer', ARENA.width / 2, 192);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#d9d2ff';
  ctx.fillText('First to win 2 rounds. Jab fast, roundhouse long, sweep low — block the wave, spend meter to send one back.', ARENA.width / 2, 222);
  ctx.fillText('Click a mode, or press 1 for CPU and 2 for two players.', ARENA.width / 2, 250);
  drawButton(ctx, BUTTONS.cpuMode, game.hover === 'cpuMode');
  drawButton(ctx, BUTTONS.versusMode, game.hover === 'versusMode');
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(CONTROL_TEXT[0], ARENA.width / 2, 478);
  ctx.fillText(CONTROL_TEXT[1], ARENA.width / 2, 502);
  ctx.fillText('P pause · M mute · low sweeps must be blocked crouching', ARENA.width / 2, 526);
}

export function drawWinnerScreen(ctx, game) {
  const winner = game.matchWinner;
  ctx.fillStyle = 'rgba(12,7,30,0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(20,10,40,0.9)';
  const headline = `${winner.def.name} WINS`;
  ctx.strokeText(headline, ARENA.width / 2, 180);
  ctx.fillStyle = winner.def.accent;
  ctx.fillText(headline, ARENA.width / 2, 180);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${winner.def.name}, ${winner.def.title}, takes the match ${game.fighters[0].wins} – ${game.fighters[1].wins}`, ARENA.width / 2, 228);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#d9d2ff';
  ctx.fillText(game.mode === 'cpu' ? 'Run it back against the CPU, or bring a friend to the same keyboard.' : 'Run it back — same keyboard, new reads.', ARENA.width / 2, 262);
  drawButton(ctx, BUTTONS.rematch, game.hover === 'rematch');
  drawButton(ctx, BUTTONS.backToTitle, game.hover === 'backToTitle');
}

export function drawPauseScreen(ctx) {
  ctx.fillStyle = 'rgba(12,7,30,0.6)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  drawBanner(ctx, 'PAUSED', 'Press P or click II to resume');
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(CONTROL_TEXT[0], ARENA.width / 2, 330);
  ctx.fillText(CONTROL_TEXT[1], ARENA.width / 2, 356);
}

export function drawMoveLegend(ctx) {
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Jab: fast, short reach · Roundhouse: slow, long reach · Sweep (crouch + heavy): low, block crouching · Tide Wave: half meter', ARENA.width / 2, ARENA.height - 12);
}
