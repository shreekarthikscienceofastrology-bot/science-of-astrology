/**
 * AUREA CELESTIA - SCIENCE OF ASTROLOGY
 * Web Audio Harmonic Synthesizer (432Hz & 528Hz Sacred Resonances)
 */

class CosmicSoundEngine {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.oscillators = [];
    this.gainNode = null;
    this.masterGain = null;
    this.filterNode = null;
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
  }

  toggle() {
    this.init();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    if (this.isPlaying) {
      this.stop();
      return false;
    } else {
      this.playSacredDrone();
      return true;
    }
  }

  playSacredDrone() {
    if (!this.ctx) this.init();
    this.stop();

    const now = this.ctx.currentTime;
    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.setValueAtTime(0.001, now);
    this.gainNode.gain.exponentialRampToValueAtTime(0.2, now + 3);

    // Warm Low-pass Filter
    this.filterNode = this.ctx.createBiquadFilter();
    this.filterNode.type = 'lowpass';
    this.filterNode.frequency.setValueAtTime(650, now);

    // 432 Hz Harmonics & Celestial Chord (A4 = 432, E5 = 648, C#5 = 544.3)
    const freqs = [108, 216, 432, 540, 648];

    this.oscillators = freqs.map((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      // Subtle detune for rich celestial shimmer
      osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * (idx * 2.5), now);

      const amp = 0.3 / (idx + 1);
      oscGain.gain.setValueAtTime(amp, now);

      osc.connect(oscGain);
      oscGain.connect(this.filterNode);
      osc.start(now);
      return osc;
    });

    this.filterNode.connect(this.gainNode);
    this.gainNode.connect(this.masterGain);
    this.isPlaying = true;
  }

  stop() {
    if (!this.isPlaying) return;
    const now = this.ctx ? this.ctx.currentTime : 0;
    if (this.gainNode) {
      this.gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
    }
    setTimeout(() => {
      this.oscillators.forEach(osc => {
        try { osc.stop(); osc.disconnect(); } catch (e) {}
      });
      this.oscillators = [];
      this.isPlaying = false;
    }, 1500);
  }

  playSingingBowlChime(freq = 528) {
    if (!this.ctx) this.init();
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Bell envelope: sharp strike, long exponential decay
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 3.3);
  }
}

const cosmicAudio = new CosmicSoundEngine();
