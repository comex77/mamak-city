class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.055);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playCash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [987.77, 1318.51]; // B5 -> E6 bright chime
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playWokSizzle() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2800, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playClean() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [659.25, 880, 1174.66];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playPlace() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playOrderPop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.08);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playLevelUp() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playFever() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playCrate() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 880, 1174.66];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playMeow() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(510, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playStamp(isGood: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Stamp thud
    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(160, now);
    thud.frequency.exponentialRampToValueAtTime(55, now + 0.09);
    tGain.gain.setValueAtTime(0.16, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    thud.connect(tGain);
    tGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.11);

    // Grade chime
    const notes = isGood ? [587.33, 880, 1174.66] : [392, 311.13];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.09 + i * 0.08;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playGuitarStrum() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Warm acoustic G-major arpeggio strum
    const chord = [196.0, 246.94, 293.66, 392.0, 493.88];
    chord.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  public playTapauPack() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.07);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playPowerRestore() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.25);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  private musicInterval: number | null = null;
  private musicStep = 0;
  private musicStation: 'lofi' | 'rock_kapak' | 'festive' = 'lofi';

  public setMusicStation(station: 'lofi' | 'rock_kapak' | 'festive') {
    if (this.musicStation === station) return;
    this.musicStation = station;
    if (this.musicInterval !== null) {
      this.setMusicEnabled(false);
      this.setMusicEnabled(true);
    }
  }

  public setMusicEnabled(enabled: boolean) {
    if (typeof window === 'undefined') return;
    if (!enabled || this.muted) {
      if (this.musicInterval !== null) {
        window.clearInterval(this.musicInterval);
        this.musicInterval = null;
      }
      return;
    }
    if (this.musicInterval !== null) return;

    const stations = {
      lofi: {
        chords: [
          [261.63, 329.63, 392.0, 493.88],
          [220.0, 261.63, 329.63, 392.0],
          [174.61, 220.0, 261.63, 329.63],
          [196.0, 246.94, 293.66, 392.0],
        ],
        melody: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0],
        chordWave: 'sine' as OscillatorType,
        melWave: 'triangle' as OscillatorType,
        intervalMs: 1650,
      },
      rock_kapak: {
        chords: [
          [164.81, 246.94, 329.63], // E5
          [196.0, 293.66, 392.0], // G5
          [146.83, 220.0, 293.66], // D5
          [220.0, 329.63, 440.0], // A5
        ],
        melody: [329.63, 392.0, 440.0, 493.88, 587.33, 493.88, 440.0, 392.0],
        chordWave: 'triangle' as OscillatorType,
        melWave: 'sawtooth' as OscillatorType,
        intervalMs: 1280,
      },
      festive: {
        chords: [
          [293.66, 369.99, 440.0, 587.33], // Dmaj
          [246.94, 293.66, 369.99, 493.88], // Bm7
          [196.0, 246.94, 293.66, 392.0], // Gmaj
          [220.0, 277.18, 329.63, 440.0], // Amaj
        ],
        melody: [587.33, 659.25, 739.99, 880.0, 739.99, 659.25, 587.33, 493.88],
        chordWave: 'triangle' as OscillatorType,
        melWave: 'sine' as OscillatorType,
        intervalMs: 1380,
      },
    };
    const stationCfg = stations[this.musicStation] ?? stations.lofi;

    const playBar = () => {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const chord = stationCfg.chords[this.musicStep % stationCfg.chords.length];
      chord.forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = this.musicStation === 'rock_kapak' ? 1200 : 900;
        osc.type = stationCfg.chordWave;
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.0005, now);
        gain.gain.linearRampToValueAtTime(0.017, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 1.35);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.4);
      });

      const note = stationCfg.melody[this.musicStep % stationCfg.melody.length];
      const mOsc = ctx.createOscillator();
      const mGain = ctx.createGain();
      const mFilter = ctx.createBiquadFilter();
      mFilter.type = 'lowpass';
      mFilter.frequency.value = 1400;
      mOsc.type = stationCfg.melWave;
      mOsc.frequency.setValueAtTime(note, now + 0.38);
      mGain.gain.setValueAtTime(0.0005, now + 0.38);
      mGain.gain.linearRampToValueAtTime(this.musicStation === 'rock_kapak' ? 0.012 : 0.022, now + 0.42);
      mGain.gain.exponentialRampToValueAtTime(0.0005, now + 1.05);
      mOsc.connect(mFilter);
      mFilter.connect(mGain);
      mGain.connect(ctx.destination);
      mOsc.start(now + 0.38);
      mOsc.stop(now + 1.1);

      this.musicStep += 1;
    };

    playBar();
    this.musicInterval = window.setInterval(playBar, stationCfg.intervalMs);
  }

  // Authentic Mamak Shop Ambience (chatter murmur, wok sizzle, spatula clank, cup clinks, teh tarik pour)
  private ambienceInterval: number | null = null;
  private chatterSource: AudioBufferSourceNode | null = null;
  private chatterGain: GainNode | null = null;

  public setAmbienceEnabled(enabled: boolean) {
    if (!enabled || this.muted) {
      if (this.ambienceInterval !== null) {
        window.clearInterval(this.ambienceInterval);
        this.ambienceInterval = null;
      }
      if (this.chatterSource) {
        try {
          this.chatterSource.stop();
        } catch {
          // ignore
        }
        this.chatterSource.disconnect();
        this.chatterSource = null;
      }
      if (this.chatterGain) {
        this.chatterGain.disconnect();
        this.chatterGain = null;
      }
      return;
    }

    if (this.ambienceInterval !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // 1. Continuous soft warm kopitiam crowd murmur (bandpass-filtered brown noise)
    const bufLen = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 2.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 420;
    band.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0.035;

    src.connect(band);
    band.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    this.chatterSource = src;
    this.chatterGain = gain;

    // 2. Periodic authentic Mamak sounds: wok sizzle, metal spatula clank, cup clink, teh tarik pour
    const playMamakCue = () => {
      if (this.muted) return;
      const c = this.ensureContext();
      if (!c) return;
      const now = c.currentTime;
      const r = Math.random();

      if (r < 0.35) {
        // Wok sizzle burst ("tssshhh!")
        const nLen = Math.floor(c.sampleRate * 0.45);
        const nBuf = c.createBuffer(1, nLen, c.sampleRate);
        const nd = nBuf.getChannelData(0);
        for (let i = 0; i < nLen; i++) nd[i] = (Math.random() * 2 - 1) * Math.sin((i / nLen) * Math.PI);
        const sSrc = c.createBufferSource();
        sSrc.buffer = nBuf;
        const hp = c.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 2800;
        const g = c.createGain();
        g.gain.setValueAtTime(0.025, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
        sSrc.connect(hp);
        hp.connect(g);
        g.connect(c.destination);
        sSrc.start(now);
      } else if (r < 0.65) {
        // Metal wok spatula clank ("tink-tink!")
        for (let k = 0; k < 2; k++) {
          const t = now + k * 0.14;
          const osc = c.createOscillator();
          const g = c.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(1650 + k * 210, t);
          osc.frequency.exponentialRampToValueAtTime(980, t + 0.07);
          g.gain.setValueAtTime(0.022, t);
          g.gain.exponentialRampToValueAtTime(0.0005, t + 0.08);
          osc.connect(g);
          g.connect(c.destination);
          osc.start(t);
          osc.stop(t + 0.085);
        }
      } else if (r < 0.85) {
        // Porcelain kopitiam cup & saucer clink!
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2480, now);
        g.gain.setValueAtTime(0.018, now);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.11);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.12);
      } else {
        // Teh Tarik foamy pour swoosh
        const nLen = Math.floor(c.sampleRate * 0.55);
        const nBuf = c.createBuffer(1, nLen, c.sampleRate);
        const nd = nBuf.getChannelData(0);
        for (let i = 0; i < nLen; i++) nd[i] = (Math.random() * 2 - 1) * Math.sin((i / nLen) * Math.PI);
        const pSrc = c.createBufferSource();
        pSrc.buffer = nBuf;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(650, now);
        bp.frequency.linearRampToValueAtTime(1350, now + 0.5);
        bp.Q.value = 2.2;
        const g = c.createGain();
        g.gain.setValueAtTime(0.03, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
        pSrc.connect(bp);
        bp.connect(g);
        g.connect(c.destination);
        pSrc.start(now);
      }
    };

    playMamakCue();
    this.ambienceInterval = window.setInterval(playMamakCue, 2400);
  }

  public playHonk() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Classic Malaysian double car horn: PIN! PIN!
    [0, 0.2].forEach((offset) => {
      [415, 523].forEach((freq) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1400;
        osc.frequency.setValueAtTime(freq, now + offset);
        g.gain.setValueAtTime(0.045, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
        osc.connect(lp);
        lp.connect(g);
        g.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.15);
      });
    });
  }

  public playGoalCheer() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Referee whistle + joyful fanfare triad
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playSwat() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.07);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  public playRotiSpin(heightLevel = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const base = 320 + heightLevel * 95;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.65, now + 0.14);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playSplash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.1);
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playShutter() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const nLen = Math.floor(ctx.sampleRate * 0.08);
    const nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
    const nd = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nLen);
    const src = ctx.createBufferSource();
    src.buffer = nBuf;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    src.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  }

  // Cozy Malaysian rain-on-zinc-roof continuous sound for Ribut Petir!
  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;

  public setRainSoundEnabled(enabled: boolean) {
    if (!enabled || this.muted) {
      if (this.rainSource) {
        try {
          this.rainSource.stop();
        } catch {
          // ignore
        }
        this.rainSource.disconnect();
        this.rainSource = null;
      }
      if (this.rainGain) {
        this.rainGain.disconnect();
        this.rainGain = null;
      }
      return;
    }
    if (this.rainSource) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * 0.45;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    // Bandpass gives that unmistakable metallic zinc-roof rain patter!
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    bp.Q.value = 0.65;

    const g = ctx.createGain();
    g.gain.value = 0.038;

    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start();
    this.rainSource = src;
    this.rainGain = g;
  }

  public playThunder() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 1.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04;
      ch[i] = last * 3.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 150;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.38);
    src.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  }
}

export const sound = new SoundEngine();
