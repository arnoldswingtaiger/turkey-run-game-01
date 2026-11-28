// Every sound is synthesised live with WebAudio: no audio files, no network.
// A gobble for the jump, a thud for a hit, a chime for corn, a little fanfare
// for escaping, and a low wobble for getting caught. Mute toggles the master gain.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** One oscillator blip: frequency slides from `from` to `to` over `seconds`. */
  function blip(type, from, to, seconds, volume, when = 0) {
    if (!ensure() || muted) return;
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  /** A short burst of filtered noise, for thuds and footsteps. */
  function noise(seconds, volume, frequency, when = 0) {
    if (!ensure() || muted) return;
    const start = context.currentTime + when;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    /** The turkey's gobble: three quick descending clucks. */
    gobble() {
      blip('square', 620, 380, 0.09, 0.16);
      blip('square', 520, 300, 0.09, 0.16, 0.1);
      blip('square', 420, 240, 0.12, 0.16, 0.2);
    },
    jump() {
      blip('sine', 300, 620, 0.16, 0.2);
    },
    slide() {
      noise(0.18, 0.12, 900);
    },
    pickup() {
      blip('sine', 880, 880, 0.07, 0.18);
      blip('sine', 1318, 1318, 0.12, 0.18, 0.07);
    },
    feather() {
      blip('sine', 1046, 1046, 0.08, 0.2);
      blip('sine', 1318, 1318, 0.08, 0.2, 0.08);
      blip('sine', 1760, 1760, 0.16, 0.2, 0.16);
    },
    hit() {
      noise(0.25, 0.4, 320);
      blip('sawtooth', 180, 60, 0.3, 0.3);
    },
    stumble() {
      noise(0.15, 0.2, 500);
    },
    escape() {
      const notes = [523, 659, 784, 1046, 1318];
      notes.forEach((note, i) => blip('triangle', note, note, 0.22, 0.22, i * 0.13));
    },
    caught() {
      blip('sawtooth', 392, 370, 0.25, 0.2);
      blip('sawtooth', 370, 349, 0.25, 0.2, 0.25);
      blip('sawtooth', 349, 311, 0.4, 0.2, 0.5);
      blip('sawtooth', 311, 233, 0.6, 0.22, 0.9);
    },
    click() {
      blip('sine', 700, 700, 0.05, 0.14);
    },
  };
}
