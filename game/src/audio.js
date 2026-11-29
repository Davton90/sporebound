// audio.js — every sound in SPOREBOUND is an oscillator with a short envelope: a pick on stone, a
// thud of a placed block, the chime of a spore opening, the glowcap's two-note pickup, and the
// stings for the shrine and the tide. Nothing is loaded; the context is opened on the first input.

export function createAudio() {
  let ctx = null;
  let master = null;
  let live = true;

  function ensure() {
    if (!live) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      live = false;
      return null;
    }
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.2;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(opts) {
    const ac = ensure();
    if (!ac) return;
    const {
      freq = 440,
      to = freq,
      type = 'sine',
      dur = 0.14,
      gain = 0.6,
      delay = 0,
      attack = 0.006,
      glide = 'exp',
    } = opts;
    const start = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), start);
    if (to !== freq) {
      if (glide === 'lin') osc.frequency.linearRampToValueAtTime(Math.max(20, to), start + dur);
      else osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + dur);
    }
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(amp);
    amp.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  function noiseBurst(dur, gain, filterFreq) {
    const ac = ensure();
    if (!ac) return;
    const frames = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, frames, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;
    const amp = ac.createGain();
    amp.gain.value = gain;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    src.start();
  }

  return {
    unlock: ensure,
    /** A pick against stone: short, dry, pitched by how hard the block is. */
    mine(hard) {
      tone({ freq: 260 - hard * 90, to: 180 - hard * 60, type: 'square', dur: 0.05, gain: 0.16 });
      noiseBurst(0.03, 0.05, 1800 + hard * 400);
    },
    /** A block set down: a low wooden thud. */
    place() {
      tone({ freq: 150, to: 70, type: 'triangle', dur: 0.12, gain: 0.4 });
      noiseBurst(0.05, 0.08, 420);
    },
    /** A spore pressed into the soil. */
    plant() {
      tone({ freq: 380, to: 520, type: 'sine', dur: 0.16, gain: 0.22 });
    },
    /** The cap opening: a small rising chime. */
    grow() {
      tone({ freq: 520, to: 780, type: 'sine', dur: 0.2, gain: 0.24 });
      tone({ freq: 780, to: 1040, type: 'triangle', dur: 0.22, gain: 0.12, delay: 0.08 });
    },
    /** A glowcap lifted: two bright notes. */
    pickup() {
      tone({ freq: 880, type: 'triangle', dur: 0.12, gain: 0.26 });
      tone({ freq: 1320, type: 'sine', dur: 0.2, gain: 0.2, delay: 0.09 });
    },
    /** A hard landing. */
    hurt() {
      tone({ freq: 220, to: 90, type: 'sawtooth', dur: 0.24, gain: 0.3 });
      noiseBurst(0.12, 0.1, 700);
    },
    /** A socket taking a glowcap. */
    socket() {
      tone({ freq: 660, to: 990, type: 'sine', dur: 0.3, gain: 0.22 });
      tone({ freq: 990, to: 1320, type: 'triangle', dur: 0.34, gain: 0.14, delay: 0.1 });
    },
    /** Five sockets lit: the win sting. */
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((f, i) => {
        tone({ freq: f, type: 'triangle', dur: 0.5, gain: 0.24, delay: i * 0.12 });
        tone({ freq: f * 2, type: 'sine', dur: 0.3, gain: 0.09, delay: i * 0.12 });
      });
    },
    /** The tide takes you: a long fall. */
    lose() {
      [392, 311, 247, 175, 110].forEach((f, i) => {
        tone({ freq: f, to: f * 0.82, type: 'sawtooth', dur: 0.4, gain: 0.2, delay: i * 0.12 });
      });
      noiseBurst(0.6, 0.06, 240);
    },
  };
}

// recorded final pass: audio.js
// recorded final pass 2: audio.js
