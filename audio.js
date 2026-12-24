/**
 * ChristmasMusic — Nhạc nền hộp nhạc Giáng sinh êm dịu (Web Audio API) + hỗ trợ file MP3 tùy chọn
 */
class ChristmasMusic {
  constructor(customUrl = "") {
    this.customUrl = customUrl;
    this.audioEl = null;
    this.ctx = null;
    this.masterGain = null;
    this.reverbNode = null;
    this.isPlaying = false;
    this.timer = null;
    this.noteIdx = 0;

    if (customUrl) {
      this.audioEl = new Audio(customUrl);
      this.audioEl.loop = true;
      this.audioEl.volume = 0.65;
    }
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.reverbNode = this._createReverb(2.5, 2.7);
      const wet = this.ctx.createGain();
      wet.gain.value = 0.36;
      this.reverbNode.connect(wet);
      wet.connect(this.masterGain);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _createReverb(duration, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const buffer = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        lp = lp * 0.7 + (Math.random() * 2 - 1) * 0.3;
        data[i] = lp * env * 0.5;
      }
    }
    const conv = this.ctx.createConvolver();
    conv.buffer = buffer;
    return conv;
  }

  playKeyTap(digit = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freq = 540 + (Number(digit) || 0) * 34;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);
    osc.connect(g);
    g.connect(this.reverbNode);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  playWrong() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [220, 180].forEach((f, idx) => {
      const t = now + idx * 0.1;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  playSparkleChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [72, 76, 79, 84, 88].forEach((midi, idx) => {
      const t = now + idx * 0.075;
      this._playBell(midi, t, 1.3, 0.1);
    });
  }

  /** Tiếng chuông gió nhỏ nhẹ khi gọi sao băng trên trời đêm */
  playShootingStarPing() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [84, 88, 91];
    const pick = notes[Math.floor(Math.random() * notes.length)];
    this._playBell(pick, now, 0.95, 0.065);
    this._playBell(pick + 5, now + 0.07, 1.1, 0.045);
  }

  /** Tiếng hạt sao bay vút lên đỉnh cây thông khi thả điều ước */
  playWishLaunch() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [67, 71, 74, 79, 83, 86].forEach((midi, idx) => {
      this._playBell(midi, now + idx * 0.09, 1.15, 0.08);
    });
  }

  /** Hợp âm lấp lánh bùng nở khi điều ước chạm đỉnh ngôi sao */
  playWishBurst() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [74, 79, 83, 86, 91, 95].forEach((midi, idx) => {
      this._playBell(midi, now + idx * 0.045, 2.2, 0.11);
    });
  }

  _playBell(midi, startTime, duration = 1.6, velocity = 0.14) {
    const ctx = this.ctx;
    if (!ctx) return;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "sine";
    osc2.type = "triangle";
    osc1.frequency.setValueAtTime(freq, startTime);
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    const g2 = ctx.createGain();
    g2.gain.value = 0.12;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2800, startTime);
    filter.frequency.exponentialRampToValueAtTime(700, startTime + duration);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(velocity, startTime + 0.018);
    env.gain.exponentialRampToValueAtTime(velocity * 0.35, startTime + duration * 0.38);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    env.connect(this.reverbNode);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.05);
    osc2.stop(startTime + duration + 0.05);
  }

  start() {
    if (this.isPlaying) return true;
    this.isPlaying = true;

    if (this.audioEl) {
      this.audioEl.play().catch(() => {});
      return true;
    }

    this.ensureContext();
    this._scheduleMelody();
    return true;
  }

  stop() {
    this.isPlaying = false;
    if (this.audioEl) {
      this.audioEl.pause();
    }
    window.clearTimeout(this.timer);
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    return this.start();
  }

  _scheduleMelody() {
    // Giai điệu hộp nhạc "We Wish You a Merry Christmas" & "Silent Night" nhẹ nhàng, ấm áp
    const melody = [
      // "We Wish You a Merry Christmas" (Key of G / F soft music box)
      { m: 62, b: [55], d: 1 },
      { m: 67, b: [55, 59], d: 1 },
      { m: 67, d: 0.5 }, { m: 69, d: 0.5 }, { m: 67, d: 0.5 }, { m: 66, d: 0.5 },
      { m: 64, b: [48, 55], d: 1 }, { m: 64, d: 1 }, { m: 64, d: 1 },
      { m: 69, b: [50, 57], d: 1 },
      { m: 69, d: 0.5 }, { m: 71, d: 0.5 }, { m: 69, d: 0.5 }, { m: 67, d: 0.5 },
      { m: 66, b: [50, 54], d: 1 }, { m: 62, d: 1 }, { m: 62, d: 1 },
      { m: 71, b: [52, 59], d: 1 },
      { m: 71, d: 0.5 }, { m: 72, d: 0.5 }, { m: 71, d: 0.5 }, { m: 69, d: 0.5 },
      { m: 67, b: [48, 55], d: 1 }, { m: 64, d: 1 },
      { m: 62, d: 0.5 }, { m: 62, d: 0.5 },
      { m: 64, b: [48, 55], d: 1 }, { m: 69, b: [50, 57], d: 1 }, { m: 66, b: [50, 54], d: 1 },
      { m: 67, b: [43, 55, 59], d: 2.5 },

      // Gentle dreamy transition
      { m: 74, b: [55, 62], d: 1.5 }, { m: 76, d: 0.5 }, { m: 74, d: 1 },
      { m: 71, b: [55, 59], d: 2.5 },
      { m: 74, b: [55, 62], d: 1.5 }, { m: 76, d: 0.5 }, { m: 74, d: 1 },
      { m: 71, b: [55, 59], d: 2.5 },
      { m: 81, b: [50, 57], d: 1.8 }, { m: 81, d: 1 }, { m: 78, d: 2.4 },
      { m: 79, b: [55, 59], d: 1.8 }, { m: 79, d: 1 }, { m: 74, d: 2.6 },
    ];

    const beatMs = 460;
    const step = () => {
      if (!this.isPlaying || !this.ctx) return;
      const item = melody[this.noteIdx % melody.length];
      const now = this.ctx.currentTime + 0.03;

      if (item.b) {
        item.b.forEach((bassNote, idx) => {
          this._playBell(bassNote, now + idx * 0.05, 2.2, 0.075);
        });
      }
      if (item.m) {
        this._playBell(item.m, now, Math.max(1.2, item.d * 0.9), 0.145);
      }

      this.noteIdx++;
      this.timer = window.setTimeout(step, Math.round(item.d * beatMs));
    };

    step();
  }
}

window.ChristmasMusic = ChristmasMusic;
