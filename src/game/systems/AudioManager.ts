/**
 * Fully procedural audio (WebAudio). No audio files: everything is synthesised,
 * so there are no licensing concerns and nothing to download.
 */
class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;

  private sfxOn = true;
  private musicOn = true;
  private sfxVol = 0.8;
  private musicVol = 0.5;

  // engine
  private engOsc1: OscillatorNode | null = null;
  private engOsc2: OscillatorNode | null = null;
  private engFilter: BiquadFilterNode | null = null;
  private engGain: GainNode | null = null;
  private engineRunning = false;

  // noise-based loops
  private noiseBuf: AudioBuffer | null = null;
  private nitroSrc: AudioBufferSourceNode | null = null;
  private nitroGain: GainNode | null = null;
  private screechSrc: AudioBufferSourceNode | null = null;
  private screechGain: GainNode | null = null;
  private screechFilter: BiquadFilterNode | null = null;

  // horn
  private hornOscs: OscillatorNode[] = [];
  private hornGain: GainNode | null = null;

  // music
  private musicTimer: number | null = null;
  private musicStep = 0;
  private nextNoteTime = 0;
  private musicPlaying = false;

  get ready() {
    return !!this.ctx;
  }

  /** Must be called from a user gesture (click / key / touch). Safe to call repeatedly. */
  init() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      this.sfxBus.connect(this.master);
      this.musicBus.connect(this.master);
      this.applyVolumes();
      this.makeNoise();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  private makeNoise() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
  }

  private applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfxBus.gain.setTargetAtTime(this.sfxOn && !this.platformMuted ? this.sfxVol : 0, t, 0.05);
    this.musicBus.gain.setTargetAtTime(this.musicOn && !this.platformMuted ? this.musicVol * 0.55 : 0, t, 0.1);
  }

  /** Host platform (CrazyGames) asked for silence; wins over the in-game toggles. */
  private platformMuted = false;
  setPlatformMuted(muted: boolean) {
    this.platformMuted = muted;
    this.applyVolumes();
  }

  setSfx(on: boolean, volume: number) {
    this.sfxOn = on;
    this.sfxVol = volume;
    this.applyVolumes();
  }

  setMusic(on: boolean, volume: number) {
    this.musicOn = on;
    this.musicVol = volume;
    this.applyVolumes();
  }

  // ------------------------------------------------------------------ one-shots
  private tone(freq: number, dur: number, type: OscillatorType, vol: number, when = 0, slideTo?: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noiseBurst(dur: number, vol: number, freq: number, q = 1, type: BiquadFilterType = "lowpass") {
    if (!this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.sfxBus);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  click() {
    this.tone(880, 0.06, "square", 0.08);
    this.tone(1320, 0.05, "square", 0.05, 0.03);
  }

  confirm() {
    this.tone(660, 0.09, "triangle", 0.16);
    this.tone(990, 0.14, "triangle", 0.16, 0.07);
  }

  denied() {
    this.tone(200, 0.16, "sawtooth", 0.12, 0, 120);
  }

  coin(pitch = 1) {
    this.tone(988 * pitch, 0.08, "square", 0.1);
    this.tone(1319 * pitch, 0.18, "square", 0.1, 0.06);
  }

  crash(intensity: number) {
    const k = Math.min(1, Math.max(0.2, intensity));
    this.noiseBurst(0.35 + k * 0.3, 0.5 * k + 0.2, 1400, 0.7);
    this.tone(110, 0.3, "sawtooth", 0.35 * k + 0.1, 0, 38);
    this.noiseBurst(0.12, 0.3 * k, 3500, 1, "highpass");
  }

  scrape() {
    this.noiseBurst(0.12, 0.12, 4200, 2, "bandpass");
  }

  nearMiss() {
    this.noiseBurst(0.25, 0.14, 1800, 3, "bandpass");
    this.tone(520, 0.12, "triangle", 0.08, 0, 780);
  }

  checkpoint() {
    this.tone(784, 0.1, "square", 0.12);
    this.tone(988, 0.1, "square", 0.12, 0.09);
    this.tone(1319, 0.2, "square", 0.12, 0.18);
  }

  countdownBeep(go: boolean) {
    this.tone(go ? 1175 : 587, go ? 0.5 : 0.18, "square", 0.16);
  }

  finish(win: boolean) {
    if (win) {
      [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.28, "triangle", 0.18, i * 0.11));
    } else {
      [392, 330, 262].forEach((f, i) => this.tone(f, 0.3, "triangle", 0.16, i * 0.16));
    }
  }

  // ----------------------------------------------------------------- horn
  horn(on: boolean) {
    if (!this.ctx) return;
    if (on) {
      if (this.hornOscs.length) return;
      const g = this.ctx.createGain();
      const f = this.ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 1800;
      g.gain.value = 0.0001;
      g.gain.setTargetAtTime(0.16, this.ctx.currentTime, 0.015);
      for (const freq of [392, 494]) {
        const o = this.ctx.createOscillator();
        o.type = "square";
        o.frequency.value = freq;
        o.connect(f);
        o.start();
        this.hornOscs.push(o);
      }
      f.connect(g).connect(this.sfxBus);
      this.hornGain = g;
    } else if (this.hornOscs.length && this.hornGain) {
      const t = this.ctx.currentTime;
      this.hornGain.gain.setTargetAtTime(0.0001, t, 0.03);
      const oscs = this.hornOscs;
      this.hornOscs = [];
      window.setTimeout(() => oscs.forEach((o) => o.stop()), 180);
    }
  }

  /** Short distant honk of other traffic: bikes and rickshaws beep high, buses and trucks blare low. */
  honk(type: string, dist: number) {
    if (!this.ctx || !this.sfxOn) return;
    const base = type === "bus" || type === "truck" ? 220 : type === "rickshaw" || type === "chingchi" ? 620 : type === "bike" ? 760 : 420;
    const vol = Math.max(0.015, 0.07 * (1 - Math.min(1, dist / 50)));
    const beeps = type === "rickshaw" || type === "bike" ? 2 : 1;
    for (let i = 0; i < beeps; i++) {
      this.tone(base, 0.16, "square", vol, i * 0.22);
      this.tone(base * 1.25, 0.16, "square", vol * 0.8, i * 0.22);
    }
  }

  // ---------------------------------------------------------------- engine
  startEngine() {
    if (!this.ctx || this.engineRunning) return;
    const c = this.ctx;
    this.engOsc1 = c.createOscillator();
    this.engOsc2 = c.createOscillator();
    this.engOsc1.type = "sawtooth";
    this.engOsc2.type = "square";
    this.engFilter = c.createBiquadFilter();
    this.engFilter.type = "lowpass";
    this.engFilter.frequency.value = 600;
    this.engFilter.Q.value = 2.5;
    this.engGain = c.createGain();
    this.engGain.gain.value = 0.0001;
    this.engOsc1.connect(this.engFilter);
    this.engOsc2.connect(this.engFilter);
    this.engFilter.connect(this.engGain).connect(this.sfxBus);
    this.engOsc1.start();
    this.engOsc2.start();

    // nitro whoosh
    if (this.noiseBuf) {
      this.nitroSrc = c.createBufferSource();
      this.nitroSrc.buffer = this.noiseBuf;
      this.nitroSrc.loop = true;
      const nf = c.createBiquadFilter();
      nf.type = "bandpass";
      nf.frequency.value = 1100;
      nf.Q.value = 0.8;
      this.nitroGain = c.createGain();
      this.nitroGain.gain.value = 0;
      this.nitroSrc.connect(nf).connect(this.nitroGain).connect(this.sfxBus);
      this.nitroSrc.start();

      // tyre screech
      this.screechSrc = c.createBufferSource();
      this.screechSrc.buffer = this.noiseBuf;
      this.screechSrc.loop = true;
      this.screechFilter = c.createBiquadFilter();
      this.screechFilter.type = "bandpass";
      this.screechFilter.frequency.value = 2200;
      this.screechFilter.Q.value = 6;
      this.screechGain = c.createGain();
      this.screechGain.gain.value = 0;
      this.screechSrc.connect(this.screechFilter).connect(this.screechGain).connect(this.sfxBus);
      this.screechSrc.start();
    }
    this.engineRunning = true;
  }

  /**
   * @param rpm 0..1 position within the current gear
   * @param gear 1..6
   * @param load 0..1 throttle
   * @param speed 0..1 of top speed
   */
  updateEngine(rpm: number, gear: number, load: number, speed: number, nitro: boolean, screech: number, paused: boolean) {
    if (!this.ctx || !this.engineRunning) return;
    const t = this.ctx.currentTime;
    const base = 48 + gear * 7 + rpm * (95 + gear * 9) + (nitro ? 22 : 0);
    this.engOsc1?.frequency.setTargetAtTime(base, t, 0.04);
    this.engOsc2?.frequency.setTargetAtTime(base * 0.503, t, 0.04);
    this.engFilter?.frequency.setTargetAtTime(380 + rpm * 900 + load * 700 + speed * 400, t, 0.05);
    const vol = paused ? 0.0001 : 0.045 + load * 0.075 + rpm * 0.03;
    this.engGain?.gain.setTargetAtTime(vol, t, 0.06);
    this.nitroGain?.gain.setTargetAtTime(paused ? 0 : nitro ? 0.2 : 0, t, 0.08);
    this.screechGain?.gain.setTargetAtTime(paused ? 0 : screech * 0.1, t, 0.05);
    this.screechFilter?.frequency.setTargetAtTime(1800 + screech * 1400, t, 0.1);
  }

  stopEngine() {
    if (!this.ctx || !this.engineRunning) return;
    const t = this.ctx.currentTime;
    this.engGain?.gain.setTargetAtTime(0.0001, t, 0.05);
    this.nitroGain?.gain.setTargetAtTime(0, t, 0.05);
    this.screechGain?.gain.setTargetAtTime(0, t, 0.05);
    const nodes = [this.engOsc1, this.engOsc2, this.nitroSrc, this.screechSrc];
    window.setTimeout(() => {
      nodes.forEach((n) => {
        try {
          n?.stop();
        } catch {
          /* already stopped */
        }
      });
    }, 300);
    this.engOsc1 = this.engOsc2 = null;
    this.nitroSrc = this.screechSrc = null;
    this.engineRunning = false;
    this.horn(false);
  }

  // ----------------------------------------------------------------- music
  // 16-step loop, A minor, ~118 BPM: bass, arpeggio lead and a simple drum groove.
  private static BASS = [45, 0, 45, 0, 45, 0, 48, 0, 43, 0, 43, 0, 43, 0, 47, 0];
  private static ARP = [69, 72, 76, 72, 69, 72, 76, 81, 67, 71, 74, 71, 67, 71, 74, 79];
  private static ARP2 = [65, 69, 72, 69, 65, 69, 72, 77, 64, 67, 71, 67, 64, 67, 71, 76];

  private mtof(n: number) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  private musicNote(freq: number, t: number, dur: number, type: OscillatorType, vol: number) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.musicBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private drum(kind: "kick" | "hat" | "snare", t: number) {
    if (!this.ctx) return;
    if (kind === "kick") {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(this.musicBus);
      o.start(t);
      o.stop(t + 0.2);
    } else if (this.noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = "highpass";
      f.frequency.value = kind === "hat" ? 7000 : 1800;
      const g = this.ctx.createGain();
      const d = kind === "hat" ? 0.04 : 0.12;
      g.gain.setValueAtTime(kind === "hat" ? 0.12 : 0.3, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      src.connect(f).connect(g).connect(this.musicBus);
      src.start(t, Math.random());
      src.stop(t + d + 0.02);
    }
  }

  private scheduleMusic = () => {
    if (!this.ctx || !this.musicPlaying) return;
    const stepDur = 60 / 118 / 4;
    while (this.nextNoteTime < this.ctx.currentTime + 0.18) {
      const i = this.musicStep % 16;
      const bar = Math.floor(this.musicStep / 16) % 4;
      const t = this.nextNoteTime;
      const bass = AudioManager.BASS[i];
      if (bass) this.musicNote(this.mtof(bass - (bar === 3 ? 2 : 0)), t, stepDur * 1.6, "sawtooth", 0.16);
      const arp = bar % 2 === 0 ? AudioManager.ARP : AudioManager.ARP2;
      if (bar >= 1) this.musicNote(this.mtof(arp[i]), t, stepDur * 0.9, "square", 0.05);
      if (i % 4 === 0) this.drum("kick", t);
      if (i % 8 === 4) this.drum("snare", t);
      if (i % 2 === 0) this.drum("hat", t);
      this.nextNoteTime += stepDur;
      this.musicStep++;
    }
  };

  startMusic() {
    if (!this.ctx || this.musicPlaying) return;
    this.musicPlaying = true;
    this.musicStep = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.musicTimer = window.setInterval(this.scheduleMusic, 40);
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  suspend() {
    if (this.ctx && this.ctx.state === "running") void this.ctx.suspend();
  }

  resume() {
    if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume();
  }
}

export const audio = new AudioManager();
