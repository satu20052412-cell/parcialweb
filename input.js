const PREVENT_SCROLL_CODES = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

/**
 * Gestor centralizado de teclado y controles táctiles sin fugas de memoria.
 */
export class InputManager {
  /**
   * @param {{ onPauseToggle?: () => void, onRestart?: () => void, onMuteToggle?: () => void, onFirstInteraction?: () => void }} handlers
   */
  constructor(handlers = {}) {
    this.keys = Object.create(null);
    this.handlers = handlers;
    this.touchBindings = [];
    this.destroyed = false;

    this._onKeyDown = this.handleKeyDown.bind(this);
    this._onKeyUp = this.handleKeyUp.bind(this);
    this._onResetKeys = this.clearKeys.bind(this);
    this._onVisibilityChange = () => {
      if (document.hidden) this.clearKeys();
    };

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onResetKeys);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
  }

  /**
   * Registra los botones táctiles en pantalla usando Pointer Events.
   * @param {NodeListOf<HTMLElement>|HTMLElement[]} buttons
   */
  bindTouchControls(buttons) {
    buttons.forEach((btn) => {
      const code = btn.dataset.touchCode;
      if (!code) return;

      const press = (e) => {
        e.preventDefault();
        this.handlers.onFirstInteraction?.();
        this.keys[code] = true;
        btn.classList.add('active');
      };

      const release = (e) => {
        e.preventDefault();
        this.keys[code] = false;
        btn.classList.remove('active');
      };

      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);

      this.touchBindings.push({ btn, press, release });
    });
  }

  /**
   * @param {KeyboardEvent} e
   */
  handleKeyDown(e) {
    if (PREVENT_SCROLL_CODES.has(e.code)) {
      e.preventDefault();
    }

    this.handlers.onFirstInteraction?.();

    if (!e.repeat) {
      if (e.code === 'KeyP' || e.code === 'Escape') {
        this.handlers.onPauseToggle?.();
      } else if (e.code === 'KeyR') {
        this.handlers.onRestart?.();
      } else if (e.code === 'KeyM') {
        this.handlers.onMuteToggle?.();
      }
    }

    this.keys[e.code] = true;
  }

  /**
   * @param {KeyboardEvent} e
   */
  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  /** Limpia todas las teclas activas para evitar bloqueos al perder foco. */
  clearKeys() {
    for (const code of Object.keys(this.keys)) {
      this.keys[code] = false;
    }
    for (const binding of this.touchBindings) {
      binding.btn.classList.remove('active');
    }
  }

  /**
   * Obtiene el vector de movimiento normalizado para un equipo.
   * @param {'p1'|'p2'} player
   * @returns {{ x: number, y: number }}
   */
  getAxis(player) {
    let x = 0;
    let y = 0;

    if (player === 'p1') {
      if (this.keys.KeyA) x -= 1;
      if (this.keys.KeyD) x += 1;
      if (this.keys.KeyW) y -= 1;
      if (this.keys.KeyS) y += 1;
    } else {
      if (this.keys.ArrowLeft) x -= 1;
      if (this.keys.ArrowRight) x += 1;
      if (this.keys.ArrowUp) y -= 1;
      if (this.keys.ArrowDown) y += 1;
    }

    // Normaliza diagonales para mantener velocidad constante.
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }

    return { x, y };
  }

  /**
   * Devuelve el vector del jugador 1 permitiendo también flechas en modo 1P.
   * @param {boolean} allowArrowsForP1
   * @returns {{ x: number, y: number }}
   */
  getP1Axis(allowArrowsForP1 = false) {
    if (!allowArrowsForP1) {
      return this.getAxis('p1');
    }

    let x = 0;
    let y = 0;
    if (this.keys.KeyA || this.keys.ArrowLeft) x -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) x += 1;
    if (this.keys.KeyW || this.keys.ArrowUp) y -= 1;
    if (this.keys.KeyS || this.keys.ArrowDown) y += 1;

    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }

    return { x, y };
  }

  /** Libera todos los listeners registrados para evitar fugas de memoria. */
  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;

    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onResetKeys);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);

    for (const { btn, press, release } of this.touchBindings) {
      btn.removeEventListener('pointerdown', press);
      btn.removeEventListener('pointerup', release);
      btn.removeEventListener('pointercancel', release);
      btn.removeEventListener('pointerleave', release);
    }
    this.touchBindings = [];
  }
}
