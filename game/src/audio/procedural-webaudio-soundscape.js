// 100% offline procedural WebAudio synthesizer for open-world ambience:
// 4x4 rover engine RPM hum, tire gravel/pavement roll, high-altitude wind,
// weighted footstep impacts, and harmonic landmark relay calibration chimes.

export class ProceduralOpenWorldAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.started = false;
    this.masterGain = null;
    this.engineOscA = null;
    this.engineOscB = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.tireFilter = null;
    this.tireGain = null;
    this.windFilter = null;
    this.windGain = null;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.34, this.ctx.currentTime, 0.06);
    }
    return !this.muted;
  }
}

export function startAmbientSoundscapeOnGesture(audio) {
  if (audio.started) {
    if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  const ctx = new AudioCtx();
  audio.ctx = ctx;
  audio.started = true;

  const master = ctx.createGain();
  master.gain.value = audio.muted ? 0 : 0.34;
  master.connect(ctx.destination);
  audio.masterGain = master;

  // Dual-oscillator low-pass 4x4 rover engine purr
  const engFilter = ctx.createBiquadFilter();
  engFilter.type = 'lowpass';
  engFilter.frequency.value = 130;

  const engGain = ctx.createGain();
  engGain.gain.value = 0.0;

  const oscA = ctx.createOscillator();
  oscA.type = 'sawtooth';
  oscA.frequency.value = 54;

  const oscB = ctx.createOscillator();
  oscB.type = 'triangle';
  oscB.frequency.value = 81;

  oscA.connect(engFilter);
  oscB.connect(engFilter);
  engFilter.connect(engGain);
  engGain.connect(master);
  oscA.start();
  oscB.start();

  audio.engineOscA = oscA;
  audio.engineOscB = oscB;
  audio.engineFilter = engFilter;
  audio.engineGain = engGain;

  // Shared 2-second white noise buffer for tire gravel & alpine horizon wind
  const bufLen = ctx.sampleRate * 2;
  const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
  const ch = noiseBuf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) {
    ch[i] = Math.random() * 2 - 1;
  }

  // Tire roll / sandbar splash filtered noise
  const tireSrc = ctx.createBufferSource();
  tireSrc.buffer = noiseBuf;
  tireSrc.loop = true;
  const tireFilter = ctx.createBiquadFilter();
  tireFilter.type = 'bandpass';
  tireFilter.frequency.value = 420;
  tireFilter.Q.value = 1.2;
  const tireGain = ctx.createGain();
  tireGain.gain.value = 0.0;
  tireSrc.connect(tireFilter);
  tireFilter.connect(tireGain);
  tireGain.connect(master);
  tireSrc.start();
  audio.tireFilter = tireFilter;
  audio.tireGain = tireGain;

  // Open-world coastal & alpine breeze
  const windSrc = ctx.createBufferSource();
  windSrc.buffer = noiseBuf;
  windSrc.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.frequency.value = 280;
  windFilter.Q.value = 3.2;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.04;
  windSrc.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(master);
  windSrc.start();
  audio.windFilter = windFilter;
  audio.windGain = windGain;
}

export function updateEngineGravelAndWindAudio(audio, state) {
  if (!audio.started || !audio.ctx || audio.muted) return;
  const now = audio.ctx.currentTime;
  const { traversalMode, rover, skiff, glider, explorer } = state;

  if (traversalMode === 'rover') {
    const absSpeed = Math.abs(rover.speed);
    const rpmNorm = Math.min(1.25, absSpeed / 22 + (rover.isBoosting ? 0.25 : 0));
    audio.engineOscA.frequency.setTargetAtTime(52 + rpmNorm * 82, now, 0.08);
    audio.engineOscB.frequency.setTargetAtTime(78 + rpmNorm * 122, now, 0.08);
    audio.engineFilter.frequency.setTargetAtTime(140 + rpmNorm * 360, now, 0.08);
    audio.engineGain.gain.setTargetAtTime(0.08 + rpmNorm * 0.14, now, 0.08);

    const surfaceRough = rover.currentSurface.surfaceType === 'highway' ? 0.55 : 1.15;
    audio.tireFilter.frequency.setTargetAtTime(340 + absSpeed * 22, now, 0.1);
    audio.tireGain.gain.setTargetAtTime(Math.min(0.16, absSpeed * 0.006 * surfaceRough), now, 0.1);
  } else if (traversalMode === 'skiff') {
    // Hull water wake wash & billowing canvas breeze
    const kts = Math.abs(skiff.speed);
    audio.engineGain.gain.setTargetAtTime(0.0, now, 0.12);
    audio.tireFilter.frequency.setTargetAtTime(250 + kts * 28, now, 0.12);
    audio.tireGain.gain.setTargetAtTime(Math.min(0.18, 0.02 + kts * 0.013), now, 0.12);
  } else if (traversalMode === 'glider') {
    // Soaring wingsail airflow & warm harmonic thermal hum
    const air = glider.airspeed;
    audio.engineOscA.frequency.setTargetAtTime(glider.inThermal ? 196 : 110, now, 0.15);
    audio.engineOscB.frequency.setTargetAtTime(glider.inThermal ? 294 : 165, now, 0.15);
    audio.engineGain.gain.setTargetAtTime(glider.inThermal ? 0.065 : 0.012, now, 0.15);
    audio.tireFilter.frequency.setTargetAtTime(480 + air * 18, now, 0.12);
    audio.tireGain.gain.setTargetAtTime(Math.min(0.14, air * 0.0055), now, 0.12);
  } else {
    audio.engineGain.gain.setTargetAtTime(0.008, now, 0.15);
    audio.tireGain.gain.setTargetAtTime(0.0, now, 0.12);
  }

  const altitude =
    traversalMode === 'rover'
      ? rover.position.y
      : traversalMode === 'glider'
        ? glider.position.y
        : explorer.position.y;
  const altFactor = Math.max(0, Math.min(1, altitude / 110));
  audio.windFilter.frequency.setTargetAtTime(240 + altFactor * 360, now, 0.2);
  audio.windGain.gain.setTargetAtTime(0.03 + altFactor * 0.11, now, 0.2);
}

ProceduralOpenWorldAudio.prototype.playFootstepImpact = function playFootstepImpact(isJump) {
  if (!this.started || !this.ctx || this.muted) return;
  const now = this.ctx.currentTime;
  const osc = this.ctx.createOscillator();
  const gain = this.ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(isJump ? 135 : 96, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
  gain.gain.setValueAtTime(isJump ? 0.18 : 0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
  osc.connect(gain);
  gain.connect(this.masterGain);
  osc.start(now);
  osc.stop(now + 0.1);
};

ProceduralOpenWorldAudio.prototype.playCacheDiscoveryChime = function playCacheDiscoveryChime() {
  if (!this.started || !this.ctx || this.muted) return;
  const notes = [523.25, 659.25, 783.99];
  notes.forEach((freq, i) => {
    const t = this.ctx.currentTime + i * 0.08;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.45);
  });
};

export function playRelayCalibrationHarmonic(audio) {
  if (!audio.started || !audio.ctx || audio.muted) return;
  const chord = [523.25, 783.99, 987.77, 1174.66, 1567.98];
  chord.forEach((freq, idx) => {
    const t = audio.ctx.currentTime + idx * 0.09;
    const osc = audio.ctx.createOscillator();
    const g = audio.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
    osc.connect(g);
    g.connect(audio.masterGain);
    osc.start(t);
    osc.stop(t + 1.0);
  });
}

ProceduralOpenWorldAudio.prototype.playRelayCalibrationHarmonic = function triggerHarmonic() {
  playRelayCalibrationHarmonic(this);
};

ProceduralOpenWorldAudio.prototype.playSurveyPulseResonance = function playSurveyPulseResonance() {
  if (!this.started || !this.ctx || this.muted) return;
  const now = this.ctx.currentTime;
  // Expanding astrolabe frequency sweep + crystalline triad
  const sweep = this.ctx.createOscillator();
  const sg = this.ctx.createGain();
  sweep.type = 'sine';
  sweep.frequency.setValueAtTime(196, now);
  sweep.frequency.exponentialRampToValueAtTime(784, now + 0.42);
  sg.gain.setValueAtTime(0.18, now);
  sg.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
  sweep.connect(sg);
  sg.connect(this.masterGain);
  sweep.start(now);
  sweep.stop(now + 0.5);

  for (const [idx, freq] of [587.33, 880.0, 1174.66].entries()) {
    const t = now + 0.06 + idx * 0.05;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.58);
  }
};
