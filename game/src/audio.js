// Tiny synthesised sound effects (WebAudio, no audio files). Everything is
// guarded: if the browser has no audio, the game simply plays silent.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, dur, type, vol, when = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      const t = ac.currentTime + when;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    } catch {
      // Sound is garnish; never let it break the game.
    }
  }

  function unlock() {
    const ac = ensure();
    if (ac && ac.state === 'suspended') {
      try {
        void ac.resume();
      } catch {
        // Ignore.
      }
    }
  }

  return {
    unlock,
    setMuted(value) {
      muted = value;
    },
    isMuted() {
      return muted;
    },
    click() {
      tone(660, 0.06, 'sine', 0.08);
    },
    plant() {
      tone(220, 0.12, 'triangle', 0.12);
      tone(330, 0.1, 'triangle', 0.08, 0.05);
    },
    water() {
      tone(520, 0.16, 'sine', 0.07);
      tone(380, 0.2, 'sine', 0.06, 0.08);
    },
    harvest() {
      tone(523, 0.09, 'triangle', 0.1);
      tone(659, 0.09, 'triangle', 0.1, 0.07);
      tone(784, 0.14, 'triangle', 0.1, 0.14);
    },
    coin() {
      tone(988, 0.1, 'sine', 0.09);
      tone(1319, 0.16, 'sine', 0.08, 0.07);
    },
    error() {
      tone(160, 0.16, 'square', 0.05);
    },
    shoo() {
      tone(880, 0.05, 'square', 0.05);
      tone(1174, 0.07, 'square', 0.05, 0.05);
    },
    season() {
      tone(523, 0.12, 'triangle', 0.1);
      tone(659, 0.12, 'triangle', 0.1, 0.1);
      tone(784, 0.12, 'triangle', 0.1, 0.2);
      tone(1047, 0.22, 'triangle', 0.1, 0.3);
    },
  };
}
