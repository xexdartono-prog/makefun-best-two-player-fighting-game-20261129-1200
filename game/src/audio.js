// Synthesized sound effects with WebAudio: no audio files to load.
// Sounds are short oscillator and noise bursts shaped per event.

let context = null;
let muted = false;

export function unlockAudio() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) context = new AudioCtor();
  }
  if (context && context.state === 'suspended') context.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freqStart, freqEnd, seconds, type, gainPeak) {
  if (!context || muted) return;
  const now = context.currentTime;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + seconds);
  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain).connect(context.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

function noiseBurst(seconds, filterFreq, gainPeak) {
  if (!context || muted) return;
  const now = context.currentTime;
  const length = Math.max(1, Math.floor(context.sampleRate * seconds));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = context.createGain();
  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  source.connect(filter).connect(gain).connect(context.destination);
  source.start(now);
}

export function playSound(name) {
  if (!context || muted) return;
  switch (name) {
    case 'swing':
      noiseBurst(0.08, 2400, 0.12);
      break;
    case 'hit':
      noiseBurst(0.14, 900, 0.5);
      tone(160, 60, 0.12, 'sine', 0.4);
      break;
    case 'heavyHit':
      noiseBurst(0.2, 700, 0.65);
      tone(120, 45, 0.2, 'sine', 0.55);
      break;
    case 'block':
      tone(620, 420, 0.07, 'square', 0.14);
      break;
    case 'jump':
      tone(240, 520, 0.12, 'sine', 0.1);
      break;
    case 'wave':
      tone(300, 900, 0.25, 'sawtooth', 0.12);
      break;
    case 'ko':
      tone(500, 40, 0.7, 'sawtooth', 0.3);
      noiseBurst(0.5, 500, 0.4);
      break;
    case 'bell':
      tone(880, 880, 0.35, 'triangle', 0.22);
      tone(1320, 1320, 0.25, 'triangle', 0.1);
      break;
    case 'select':
      tone(520, 780, 0.09, 'triangle', 0.16);
      break;
    default:
      break;
  }
}
