// Sundulan — 5v5 street soccer. One file, one job: every sound the game
// makes, synthesized with WebAudio — no audio files, nothing downloaded.

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    enabled: false,
  };
  audio.unlock = () => {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audio.ctx = new Ctx();
      audio.enabled = true;
    } catch {
      audio.enabled = false;
    }
  };
  function tone(freq, dur, type, gain, slideTo) {
    if (!audio.enabled || audio.muted || !audio.ctx) return;
    const t0 = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const g = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(audio.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  function noise(dur, gain, filterFreq) {
    if (!audio.enabled || audio.muted || !audio.ctx) return;
    const t0 = audio.ctx.currentTime;
    const len = Math.floor(audio.ctx.sampleRate * dur);
    const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = audio.ctx.createBufferSource();
    src.buffer = buf;
    const filter = audio.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const g = audio.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(audio.ctx.destination);
    src.start(t0);
  }
  audio.kick = () => {
    tone(150, 0.09, 'sine', 0.5, 55);
    noise(0.05, 0.18, 900);
  };
  audio.pass = () => tone(220, 0.07, 'triangle', 0.22, 330);
  audio.whistle = (blasts) => {
    for (let i = 0; i < blasts; i++) {
      setTimeout(() => tone(2350, 0.22, 'square', 0.12), i * 280);
    }
  };
  audio.cheer = () => {
    noise(1.4, 0.5, 1200);
    noise(1.1, 0.3, 2400);
  };
  audio.click = () => tone(660, 0.05, 'triangle', 0.15);
  audio.toggleMute = () => {
    audio.muted = !audio.muted;
    return audio.muted;
  };
  return audio;
}
