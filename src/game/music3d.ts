/**
 * Procedural multi-layer Web Audio API adaptive soundtrack engine for ASTRA.
 * Zero external audio files — smoothly ramps arrangement layers from:
 *  0 = ambient menu pulse
 *  1 = Round 1 groove (sub bass + pulse kick + hats)
 *  2 = Round 2 escalation (driving bassline + snare + tense arpeggio)
 *  3 = Final Round / Rage Overdrive / Boss Phase-2 (full industrial synth lead)
 */

export type MusicIntensity = 0 | 1 | 2 | 3;

const BASS_NOTES_HZ = [55, 55, 65.41, 55, 58.27, 55, 73.42, 65.41]; // A1-centered dark Phrygian
const ARP_NOTES_HZ = [220, 261.63, 329.63, 293.66, 233.08, 329.63, 392.0, 349.23];
const LEAD_NOTES_HZ = [440, 0, 523.25, 493.88, 466.16, 0, 440, 392.0, 440, 0, 587.33, 523.25, 466.16, 440, 392.0, 329.63];

export class AstraMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private intensity: MusicIntensity = 0;
  private muted = false;
  private volume = 0.36;
  private unlocked = false;
  private noiseBuf: AudioBuffer | null = null;

  unlock(): void {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.52;
        this.masterGain.connect(this.ctx.destination);
        this.noiseBuf = this.buildNoiseBuffer(this.ctx);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.unlocked = true;
      this.startScheduler();
    } catch {
      // Ignore autoplay blocks until next gesture
    }
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  setIntensity(level: MusicIntensity): void {
    this.intensity = level;
  }

  getIntensity(): MusicIntensity {
    return this.intensity;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : this.volume * 0.52, this.ctx.currentTime, 0.08);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.52, this.ctx.currentTime, 0.08);
    }
  }

  getVolume(): number {
    return this.volume;
  }

  private startScheduler(): void {
    if (this.timer !== null) return;
    const tick = () => {
      if (!this.ctx || !this.masterGain || !this.unlocked) return;
      if (this.ctx.state === 'running' && !this.muted && this.volume > 0.01) {
        this.playStep(this.step);
      }
      this.step = (this.step + 1) % 16;
      const bpm = this.intensity === 3 ? 152 : this.intensity === 2 ? 138 : this.intensity === 1 ? 124 : 96;
      const stepMs = (60000 / bpm) / 4;
      this.timer = window.setTimeout(tick, stepMs);
    };
    tick();
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private playStep(s: number): void {
    const ctx = this.ctx!;
    const out = this.masterGain!;
    const now = ctx.currentTime;
    const lvl = this.intensity;

    // Layer 0: Dark atmospheric sub pulse on downbeats
    if (s % 4 === 0) {
      const barIdx = Math.floor(s / 2) % BASS_NOTES_HZ.length;
      this.playBass(ctx, out, now, BASS_NOTES_HZ[barIdx], lvl === 0 ? 0.16 : 0.24, lvl === 0 ? 0.42 : 0.19);
    }

    if (lvl === 0) {
      // Sparse ambient menu ping
      if (s === 0 || s === 10) {
        this.playArp(ctx, out, now, ARP_NOTES_HZ[s % ARP_NOTES_HZ.length], 0.06, 0.35);
      }
      return;
    }

    // Layer 1+: Punchy kick + offbeat hi-hat
    if (s % 4 === 0 || (lvl >= 2 && s === 14)) {
      this.playKick(ctx, out, now, lvl >= 3 ? 0.56 : 0.44);
    }
    if (s % 2 === 1 && (lvl >= 2 || s % 4 === 3)) {
      this.playHat(ctx, out, now, lvl >= 3 ? 0.095 : 0.06);
    }
    // Driving bass 8ths
    if (s % 2 === 0 && (lvl >= 2 || s % 4 !== 0)) {
      const idx = Math.floor(s / 2) % BASS_NOTES_HZ.length;
      this.playBass(ctx, out, now, BASS_NOTES_HZ[idx] * (lvl >= 3 && s % 4 === 2 ? 2 : 1), lvl >= 2 ? 0.22 : 0.15, 0.14);
    }

    // Layer 2+: Snare crack + dark minor arpeggio
    if (lvl >= 2) {
      if (s === 4 || s === 12) {
        this.playSnare(ctx, out, now, lvl >= 3 ? 0.26 : 0.19);
      }
      if (s % 2 === 0 || lvl >= 3) {
        const arpNote = ARP_NOTES_HZ[(s + (lvl >= 3 ? 2 : 0)) % ARP_NOTES_HZ.length];
        this.playArp(ctx, out, now, arpNote, lvl >= 3 ? 0.085 : 0.065, 0.12);
      }
    }

    // Layer 3: Final Round / Rage / Boss Phase-2 soaring synth lead
    if (lvl >= 3) {
      const lead = LEAD_NOTES_HZ[s % LEAD_NOTES_HZ.length];
      if (lead > 0) {
        this.playLead(ctx, out, now, lead, 0.095, 0.18);
      }
    }
  }

  private playKick(ctx: AudioContext, out: GainNode, t: number, amp: number): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.11);
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  private playSnare(ctx: AudioContext, out: GainNode, t: number, amp: number): void {
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1850;
    filter.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    src.connect(filter);
    filter.connect(g);
    g.connect(out);
    src.start(t);
    src.stop(t + 0.12);
  }

  private playHat(ctx: AudioContext, out: GainNode, t: number, amp: number): void {
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    src.connect(filter);
    filter.connect(g);
    g.connect(out);
    src.start(t);
    src.stop(t + 0.05);
  }

  private playBass(ctx: AudioContext, out: GainNode, t: number, freq: number, amp: number, dur: number): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, t);
    filter.frequency.exponentialRampToValueAtTime(110, t + dur);
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private playArp(ctx: AudioContext, out: GainNode, t: number, freq: number, amp: number, dur: number): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, t);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, t);
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private playLead(ctx: AudioContext, out: GainNode, t: number, freq: number, amp: number, dur: number): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, t);
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
}

export const musicEngine = new AstraMusicEngine();
