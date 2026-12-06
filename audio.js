"use strict";

const MUSIC_TRACKS = {
  pop: {
    tempo: 116,
    lead: "triangle",
    bars: [
      { bass: 45, chord: [57, 60, 64], melody: [76, 0, 79, 81, 0, 79, 76, 72] },
      { bass: 41, chord: [57, 60, 65], melody: [77, 0, 76, 72, 0, 72, 74, 76] },
      { bass: 48, chord: [55, 60, 64], melody: [79, 0, 76, 84, 0, 81, 79, 76] },
      { bass: 43, chord: [55, 59, 62], melody: [74, 0, 79, 81, 79, 76, 0, 74] },
    ],
    bassSteps: [0, null, 0, 12, null, 7, 0, null],
    chords: [0, 3, 6],
    kick: [0, 4, 6],
    hats: [0, 2, 3, 4, 6, 7],
    snare: [2, 6],
    energy: 0.9,
  },
  disco: {
    tempo: 124,
    lead: "square",
    bars: [
      { bass: 43, chord: [55, 58, 62, 65], melody: [74, 77, 79, 0, 82, 79, 0, 77] },
      { bass: 48, chord: [55, 60, 63, 67], melody: [75, 79, 84, 0, 82, 79, 75, 0] },
      { bass: 41, chord: [57, 60, 65, 69], melody: [77, 81, 84, 81, 0, 79, 81, 0] },
      { bass: 46, chord: [57, 62, 65, 70], melody: [82, 0, 84, 86, 84, 82, 79, 77] },
    ],
    bassSteps: [0, 12, 0, 7, 0, 12, 0, 7],
    chords: [1, 3, 5, 7],
    kick: [0, 2, 4, 6],
    hats: [1, 3, 5, 7],
    snare: [2, 6],
    energy: 1,
  },
  chill: {
    tempo: 98,
    lead: "sine",
    bars: [
      { bass: 48, chord: [55, 59, 64, 67], melody: [76, 0, 79, 0, 83, 81, 79, 0] },
      { bass: 45, chord: [55, 59, 60, 64], melody: [76, 0, 72, 76, 79, 0, 76, 0] },
      { bass: 41, chord: [57, 60, 64, 67], melody: [77, 0, 81, 0, 84, 83, 81, 79] },
      { bass: 43, chord: [57, 62, 65, 69], melody: [77, 0, 74, 77, 81, 79, 0, 74] },
    ],
    bassSteps: [0, null, null, 7, 0, null, null, null],
    chords: [0, 4],
    kick: [0, 5],
    hats: [2, 4, 6, 7],
    snare: [4],
    energy: 0.57,
  },
};

class SpinAudio {
  constructor(enabled) {
    this.enabled = enabled;
    this.context = null;
    this.music = null;
    this.effects = null;
    this.lastTick = -Infinity;
  }

  unlock() {
    if (!this.enabled) return false;
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) return false;

    try {
      if (!this.context) {
        this.context = new AudioEngine();
        this.master = this.context.createGain();
        this.master.gain.value = 0.65;
        this.master.connect(this.context.destination);

        this.noise = this.context.createBuffer(1, Math.ceil(this.context.sampleRate * 0.2), this.context.sampleRate);
        const samples = this.noise.getChannelData(0);
        for (let i = 0; i < samples.length; i += 1) {
          samples[i] = Math.random() * 2 - 1;
        }
      }
      if (this.context.state !== "running") {
        this.context.resume().catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) this.silence();
    if (this.context && this.master) {
      this.master.gain.setTargetAtTime(enabled ? 0.65 : 0, this.context.currentTime, 0.014);
    }
  }

  playMusic(id) {
    this.silence();
    const track = MUSIC_TRACKS[id];
    if (!track || !this.unlock()) return false;

    const bus = this.context.createGain();
    bus.gain.value = 0.76;
    bus.connect(this.master);
    const interval = 30 / track.tempo;
    const music = { bus, step: 0, next: this.context.currentTime + 0.045, timer: null };
    this.music = music;

    const schedule = () => {
      if (this.context.state !== "running") return;
      const now = this.context.currentTime;
      // Skip catch-up bursts after the tab resumes.
      if (music.next < now) music.next = now + 0.02;
      while (music.next < now + 0.14) {
        this.playBeat(track, music, interval);
        music.next += interval;
        music.step += 1;
      }
    };

    schedule();
    music.timer = window.setInterval(schedule, 55);
    return true;
  }

  stopMusic() {
    if (!this.music) return;
    const { bus, timer } = this.music;
    this.music = null;
    window.clearInterval(timer);
    bus.disconnect();
  }

  startEffects() {
    this.silence();
    if (!this.unlock()) return;

    this.effects = this.context.createGain();
    this.effects.connect(this.master);
    this.lastTick = -Infinity;
  }

  silence() {
    this.stopMusic();
    if (!this.effects) return;

    this.effects.disconnect();
    this.effects = null;
  }

  playBeat(track, music, interval) {
    const { bus, next, step } = music;
    const beat = step % 8;
    const bar = track.bars[Math.floor(step / 8) % track.bars.length];
    const bass = track.bassSteps[beat];
    if (bass !== null) {
      this.tone(bar.bass + bass, next, interval * 1.1, 0.18, bus, "triangle", 0.013);
    }
    if (track.chords.includes(beat)) {
      for (const note of bar.chord) {
        this.tone(note, next, interval * (track.energy < 0.7 ? 2.7 : 1.3), 0.041, bus, "sine", 0.03);
      }
    }
    if (bar.melody[beat]) {
      this.tone(bar.melody[beat], next + 0.009, interval * 1.4, track.lead === "square" ? 0.055 : 0.12, bus, track.lead, 0.012);
    }
    if (track.kick.includes(beat)) this.kick(next, 0.32 * track.energy, bus);
    if (track.hats.includes(beat)) this.percussion(next, 0.055, 0.09 * track.energy, 6400, "highpass", bus);
    if (track.snare.includes(beat)) this.percussion(next, 0.115, 0.12 * track.energy, 1900, "bandpass", bus);
  }

  tone(note, when, length, volume, destination, type, attack) {
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = 440 * Math.pow(2, (note - 69) / 12);
    envelope.gain.setValueAtTime(0.0001, when);
    envelope.gain.exponentialRampToValueAtTime(volume, when + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + length);
    oscillator.connect(envelope).connect(destination);
    oscillator.start(when);
    oscillator.stop(when + length + 0.01);
  }

  kick(when, volume, bus) {
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.frequency.setValueAtTime(135, when);
    oscillator.frequency.exponentialRampToValueAtTime(43, when + 0.115);
    envelope.gain.setValueAtTime(volume, when);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + 0.18);
    oscillator.connect(envelope).connect(bus);
    oscillator.start(when);
    oscillator.stop(when + 0.19);
  }

  percussion(when, length, volume, frequency, type, bus) {
    const noise = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    noise.buffer = this.noise;
    filter.type = type;
    filter.frequency.value = frequency;
    envelope.gain.setValueAtTime(volume, when);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + length);
    noise.connect(filter).connect(envelope).connect(bus);
    noise.start(when);
    noise.stop(when + length);
  }

  tick() {
    if (!this.effects || this.context.state !== "running") return;
    const now = this.context.currentTime;
    if (now - this.lastTick < 0.057) return;
    this.lastTick = now;
    this.tone(87, now + 0.006, 0.039, 0.07, this.effects, "triangle", 0.003);
  }

  celebrate() {
    if (!this.effects || this.context.state !== "running") return;
    const now = this.context.currentTime + 0.02;
    const notes = [72, 76, 79, 84];
    notes.forEach((note, index) => {
      this.tone(note, now + index * 0.105, 0.52, 0.16, this.effects, "triangle", 0.015);
    });
  }
}

