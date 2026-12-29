// Procedural Web Audio API synthesizer for G0622: Jade Commutator
const SoundFX = (() => {
  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'sine', volume = 0.15, slideTo = null) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    isEnabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    flip() {
      // Crisp jade tablet clack
      playTone(520, 0.08, 'triangle', 0.18, 280);
      setTimeout(() => playTone(780, 0.06, 'sine', 0.1, 620), 25);
    },
    circuitOn() {
      playTone(330, 0.18, 'sine', 0.12, 660);
      setTimeout(() => playTone(660, 0.22, 'triangle', 0.1, 880), 80);
    },
    circuitOff() {
      playTone(440, 0.18, 'sawtooth', 0.08, 160);
    },
    stoneCrack() {
      playTone(130, 0.16, 'sawtooth', 0.14, 55);
    },
    shadowWarn() {
      playTone(220, 0.12, 'square', 0.06, 180);
    },
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        setTimeout(() => playTone(n, 0.28, 'triangle', 0.16), idx * 110);
      });
    },
    lose() {
      const notes = [311.13, 277.18, 233.08, 174.61];
      notes.forEach((n, idx) => {
        setTimeout(() => playTone(n, 0.26, 'sawtooth', 0.12), idx * 120);
      });
    }
  };
})();
