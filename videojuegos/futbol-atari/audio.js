/**
 * Sintetizador de audio retro 8-bit Atari basado en Web Audio API.
 */
export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  /** Inicializa o reanuda el contexto de audio tras una interacción del usuario. */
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
      // Silencioso si el navegador bloquea Web Audio.
    }
  }

  /**
   * Alterna el estado de silencio y devuelve el nuevo estado activo.
   * @returns {boolean}
   */
  toggleMute() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.playClick();
    }
    return this.enabled;
  }

  /**
   * Emite un tono retro corto.
   * @param {number} freq
   * @param {number} duration
   * @param {OscillatorType} type
   * @param {number} volume
   * @param {number} delay
   */
  playTone(freq, duration = 0.08, type = 'square', volume = 0.08, delay = 0) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;

    try {
      const start = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(start);
      osc.stop(start + duration + 0.01);
    } catch {
      // Ignora fallos puntuales de nodo de audio.
    }
  }

  playKick() {
    this.playTone(220, 0.06, 'square', 0.09);
    this.playTone(330, 0.05, 'triangle', 0.06, 0.02);
  }

  playWall() {
    this.playTone(150, 0.05, 'square', 0.06);
  }

  playPost() {
    this.playTone(620, 0.12, 'triangle', 0.1);
  }

  playWhistle() {
    this.playTone(1180, 0.11, 'sine', 0.08);
    this.playTone(1240, 0.14, 'sine', 0.08, 0.12);
  }

  playGoal() {
    const notes = [392, 523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.12, 'square', 0.09, idx * 0.09);
    });
  }

  playVictory() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((freq, idx) => {
      this.playTone(freq, 0.18, 'square', 0.09, idx * 0.12);
    });
  }

  playGameOver() {
    const melody = [392, 349.23, 311.13, 261.63];
    melody.forEach((freq, idx) => {
      this.playTone(freq, 0.18, 'sawtooth', 0.07, idx * 0.13);
    });
  }

  playClick() {
    this.playTone(540, 0.04, 'square', 0.05);
  }
}
