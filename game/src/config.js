// Tidal Clash tuning: arena size, fighter bodies, and the move table.
// Every attack is described by startup / active / recovery frames, reach in
// pixels, damage, pushback and hitstun, so the match-up can be learned.

export const ARENA = {
  width: 960,
  height: 540,
  floorY: 462,
  leftWall: 46,
  rightWall: 914,
};

export const ROUND = {
  seconds: 99,
  winsNeeded: 2,
  introFrames: 95,
  koFrames: 150,
};

export const BODY = {
  width: 54,
  height: 128,
  crouchHeight: 88,
  walkSpeed: 3.4,
  jumpVelocity: -13.2,
  gravity: 0.62,
  maxHealth: 100,
  maxMeter: 100,
};

// startup: frames before the hitbox appears. active: frames it can connect.
// recovery: frames the attacker is stuck afterwards. range: hitbox reach
// past the fighter's front edge. low moves must be blocked crouching.
export const MOVES = {
  light: {
    label: 'Jab',
    startup: 5,
    active: 4,
    recovery: 9,
    range: 64,
    height: 30,
    damage: 6,
    chip: 1,
    push: 4,
    hitstun: 11,
    blockstun: 7,
    meterGain: 7,
    low: false,
  },
  heavy: {
    label: 'Roundhouse',
    startup: 12,
    active: 5,
    recovery: 17,
    range: 92,
    height: 34,
    damage: 12,
    chip: 2,
    push: 9,
    hitstun: 17,
    blockstun: 11,
    meterGain: 11,
    low: false,
  },
  sweep: {
    label: 'Sweep',
    startup: 10,
    active: 5,
    recovery: 15,
    range: 84,
    height: 22,
    damage: 9,
    chip: 1,
    push: 7,
    hitstun: 15,
    blockstun: 10,
    meterGain: 9,
    low: true,
  },
  wave: {
    label: 'Tide Wave',
    startup: 14,
    active: 1,
    recovery: 18,
    range: 0,
    height: 30,
    damage: 10,
    chip: 2,
    push: 6,
    hitstun: 14,
    blockstun: 10,
    meterGain: 0,
    low: false,
    meterCost: 50,
    projectileSpeed: 6.4,
  },
};

export const FIGHTERS = [
  {
    id: 'solen',
    name: 'SOLEN',
    title: 'the Sun Brawler',
    skin: '#f2b183',
    hair: '#ffb02e',
    main: '#e4572e',
    dark: '#9c3418',
    accent: '#ffd23f',
    bulk: 1.12,
    scarf: false,
  },
  {
    id: 'mira',
    name: 'MIRA',
    title: 'the Moon Dancer',
    skin: '#e8c39e',
    hair: '#3d348b',
    main: '#12808a',
    dark: '#0a5560',
    accent: '#9be7ff',
    bulk: 0.9,
    scarf: true,
  },
];

export const CONTROLS = [
  { left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS', light: 'KeyF', heavy: 'KeyG', block: 'KeyH', special: 'KeyT' },
  { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', crouch: 'ArrowDown', light: 'Comma', heavy: 'Period', block: 'Slash', special: 'KeyM' },
];

export const CONTROL_TEXT = [
  'P1: A/D move · W jump · S crouch · F jab · G roundhouse · H block · T tide wave',
  'P2: ←/→ move · ↑ jump · ↓ crouch · , jab · . roundhouse · / block · M tide wave',
];
