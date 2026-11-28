/**
 * Sintetizador de audio retro cyberpunk mediante Web Audio API.
 */
export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch {
      // Ignora si el navegador bloquea AudioContext.
    }
  }

  toggleMute() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.playClick();
    }
    return this.enabled;
  }

  playTone(freq, duration = 0.08, type = 'square', volume = 0.06, delay = 0, endFreq = null) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;

    try {
      const start = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), start + duration);
      }

      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(start);
      osc.stop(start + duration + 0.01);
    } catch {
      // Silencioso ante errores puntuales de audio.
    }
  }

  playLaser() {
    this.playTone(740, 0.07, 'sawtooth', 0.035, 0, 260);
  }

  playExplosion() {
    this.playTone(190, 0.14, 'sawtooth', 0.075, 0, 45);
  }

  playDamage() {
    this.playTone(140, 0.22, 'square', 0.09, 0, 52);
    this.playTone(95, 0.25, 'sawtooth', 0.08, 0.04, 38);
  }

  playGameOver() {
    [360, 290, 220, 150].forEach((freq, idx) => {
      this.playTone(freq, 0.18, 'sawtooth', 0.07, idx * 0.12);
    });
  }

  playClick() {
    this.playTone(580, 0.04, 'square', 0.045);
  }
}
