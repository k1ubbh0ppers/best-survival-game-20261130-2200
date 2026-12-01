// Tiny synthesised sound effects, made with the Web Audio API only: no audio
// files, no network. Everything is guarded so a browser without audio (or a
// player who never interacts) simply stays silent.
export function createAudio() {
  let context = null;
  let enabled = true;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function blip(frequency, duration, type, volume, slideTo) {
    if (!enabled) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') {
      if (ctx) ctx.resume().catch(() => {});
      if (!ctx || ctx.state === 'suspended') return;
    }
    try {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
      if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + duration);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    chop() { blip(190, 0.09, 'triangle', 0.16, 90); },
    pickup() { blip(660, 0.12, 'sine', 0.14, 990); },
    craft() { blip(330, 0.16, 'square', 0.08, 520); blip(520, 0.18, 'sine', 0.1, 780); },
    hurt() { blip(140, 0.22, 'sawtooth', 0.16, 70); },
    wolfDie() { blip(320, 0.3, 'sawtooth', 0.12, 60); },
    eat() { blip(440, 0.1, 'sine', 0.12, 560); },
    dawn() { blip(392, 0.4, 'sine', 0.08, 784); },
    toggle() { enabled = !enabled; return enabled; },
  };
}
