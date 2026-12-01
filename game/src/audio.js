// Tiny synthesised sounds, made with the Web Audio API — no audio files, no network.
// A short blip for a pickup, a low buzz for a sting, a warm chord for a build, a chime at dawn.
export function createAudio() {
  let context = null;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freq, dur, type, gain, when = 0) {
    const ctx = ensure();
    if (ctx === null) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    pickup() { tone(660, 0.12, 'sine', 0.12); tone(880, 0.14, 'sine', 0.10, 0.07); },
    build() { tone(392, 0.16, 'triangle', 0.14); tone(523, 0.16, 'triangle', 0.12, 0.09); tone(659, 0.22, 'triangle', 0.12, 0.18); },
    hit() { tone(140, 0.25, 'sawtooth', 0.16); tone(90, 0.3, 'sawtooth', 0.14, 0.05); },
    storm() { tone(70, 0.8, 'sawtooth', 0.08); tone(110, 0.7, 'sawtooth', 0.05, 0.2); },
    dawn() { tone(523, 0.3, 'sine', 0.08); tone(784, 0.4, 'sine', 0.07, 0.15); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, i * 0.14)); },
  };
}
