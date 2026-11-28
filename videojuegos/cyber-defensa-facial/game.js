import { AudioSystem } from './modules/audio.js';
import { StorageManager } from './modules/storage.js';
import { FaceTracker } from './modules/tracker.js';

const CANVAS_WIDTH = 900;
const CANVAS_HEIGHT = 540;
const MAX_DELTA_TIME = 0.05;
const FIRE_INTERVAL = 0.35;
const MAX_LIVES = 3;
const INVULN_DURATION = 1.4;
const LERP_BASE = 0.2;

export const GameState = Object.freeze({
  LOADING_MODEL: 'LOADING_MODEL',
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
});

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function renderHistoryList(listEl, history) {
  listEl.innerHTML = '';
  if (!history.length) {
    const empty = document.createElement('li');
    empty.className = 'history-empty';
    empty.textContent = 'Sin partidas registradas todavía.';
    listEl.appendChild(empty);
    return;
  }

  for (const entry of history.slice(0, 5)) {
    const li = document.createElement('li');
    li.className = 'history-item';

    const left = document.createElement('span');
    left.textContent = `${entry.mode.toUpperCase()} · ${entry.date}`;

    const right = document.createElement('strong');
    right.textContent = `${entry.score} PTS`;

    li.appendChild(left);
    li.appendChild(right);
    listEl.appendChild(li);
  }
}

class CyberDefensaGame {
  constructor() {
    this.dom = {
      canvas: document.getElementById('gameCanvas'),
      video: document.getElementById('webcamVideo'),
      trackingBadge: document.getElementById('trackingBadge'),
      btnToggleInput: document.getElementById('btnToggleInput'),
      btnAudio: document.getElementById('btnAudio'),
      btnPause: document.getElementById('btnPause'),
      pilotLabel: document.getElementById('pilotLabel'),
      hudScore: document.getElementById('hudScore'),
      hudLivesText: document.getElementById('hudLivesText'),
      shieldProgress: document.getElementById('shieldProgress'),
      shieldSegments: document.querySelectorAll('.shield-segment'),
      hudWave: document.getElementById('hudWave'),
      hudBestTop: document.getElementById('hudBestTop'),
      loadingOverlay: document.getElementById('loadingOverlay'),
      loadingStatusText: document.getElementById('loadingStatusText'),
      btnSkipLoading: document.getElementById('btnSkipLoading'),
      menuOverlay: document.getElementById('menuOverlay'),
      cameraInfoBanner: document.getElementById('cameraInfoBanner'),
      btnStart1P: document.getElementById('btnStart1P'),
      btnStart2P: document.getElementById('btnStart2P'),
      menuBestScore: document.getElementById('menuBestScore'),
      menuHistoryList: document.getElementById('menuHistoryList'),
      pauseOverlay: document.getElementById('pauseOverlay'),
      btnResume: document.getElementById('btnResume'),
      btnQuitMenu: document.getElementById('btnQuitMenu'),
      turnOverlay: document.getElementById('turnOverlay'),
      turnSummaryText: document.getElementById('turnSummaryText'),
      btnStartTurn2: document.getElementById('btnStartTurn2'),
      btnCancelTurn2: document.getElementById('btnCancelTurn2'),
      gameOverOverlay: document.getElementById('gameOverOverlay'),
      gameOverBadge: document.getElementById('gameOverBadge'),
      gameOverTitle: document.getElementById('gameOverTitle'),
      gameOverSummary: document.getElementById('gameOverSummary'),
      endScoreLabel: document.getElementById('endScoreLabel'),
      endMatchScore: document.getElementById('endMatchScore'),
      endBestScore: document.getElementById('endBestScore'),
      endHistoryList: document.getElementById('endHistoryList'),
      btnPlayAgain: document.getElementById('btnPlayAgain'),
      btnBackMenu: document.getElementById('btnBackMenu'),
      touchButtons: document.querySelectorAll('.touch-move-btn'),
    };

    this.ctx = this.dom.canvas.getContext('2d');
    this.audio = new AudioSystem();
    this.tracker = new FaceTracker(this.dom.video);

    this.state = GameState.LOADING_MODEL;
    this.mode = '1p';
    this.activePilot = 1;
    this.p1Score = 0;
    this.p2Score = 0;
    this.turnTransitionPending = false;

    this.score = 0;
    this.lives = MAX_LIVES;
    this.wave = 1;
    this.elapsedPlayTime = 0;
    this.fireTimer = 0;
    this.spawnTimer = 0.6;
    this.invulnTimer = 0;
    this.damageFlash = 0;
    this.screenShake = 0;

    this.ship = {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 64,
      targetX: CANVAS_WIDTH / 2,
      width: 56,
      height: 44,
      speed: 520,
    };

    this.lasers = [];
    this.threats = [];
    this.particles = [];
    this.stars = this.createStars(55);

    this.keys = Object.create(null);
    this.touchDir = 0;
    this.pointerActiveX = null;

    this.rafId = 0;
    this.lastTime = performance.now();
    this.cleanupFns = [];

    this.bindEvents();
    this.refreshRecordsUI();
    this.setState(GameState.LOADING_MODEL);
    this.startLoop();
    this.initializeTracking();
  }

  createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        size: Math.random() > 0.7 ? 2.5 : 1.5,
        speed: 25 + Math.random() * 65,
        alpha: 0.25 + Math.random() * 0.55,
      });
    }
    return stars;
  }

  async initializeTracking() {
    const result = await this.tracker.init((msg) => {
      this.dom.loadingStatusText.textContent = msg;
    });

    if (this.state === GameState.LOADING_MODEL) {
      if (result.ok) {
        this.dom.cameraInfoBanner.textContent =
          'Cámara AR calibrada. Mueve tu cabeza lateralmente para pilotar la nave (disparo automático activo).';
      } else {
        this.dom.cameraInfoBanner.textContent =
          `Respaldo activado (${result.reason}). Usa A/D, flechas o mouse/táctil para pilotar.`;
      }
      this.setState(GameState.MENU);
    }
    this.syncTrackingBadge();
  }

  bindEvents() {
    const addListener = (target, event, handler, options) => {
      target.addEventListener(event, handler, options);
      this.cleanupFns.push(() => target.removeEventListener(event, handler, options));
    };

    addListener(window, 'keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.audio.unlock();
      this.keys[e.code] = true;

      if (!e.repeat) {
        if (e.code === 'KeyP' || e.code === 'Escape') {
          this.togglePause();
        } else if (e.code === 'KeyM') {
          this.toggleAudio();
        }
      }
    }, { passive: false });

    addListener(window, 'keyup', (e) => {
      this.keys[e.code] = false;
    });

    addListener(window, 'blur', () => {
      for (const k of Object.keys(this.keys)) this.keys[k] = false;
      this.touchDir = 0;
    });

    // Control de respaldo con mouse sobre el canvas.
    addListener(this.dom.canvas, 'mousemove', (e) => {
      if (this.state !== GameState.PLAYING) return;
      if (this.tracker.getStatus() === 'ACTIVE') return;
      const rect = this.dom.canvas.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      const margin = this.ship.width / 2 + 12;
      this.ship.targetX = clamp(relX * CANVAS_WIDTH, margin, CANVAS_WIDTH - margin);
    });

    // Botones táctiles para móvil.
    this.dom.touchButtons.forEach((btn) => {
      const dir = btn.dataset.dir === 'left' ? -1 : 1;
      const onDown = (e) => {
        e.preventDefault();
        this.audio.unlock();
        this.touchDir = dir;
        btn.classList.add('active');
      };
      const onUp = (e) => {
        e.preventDefault();
        if (this.touchDir === dir) this.touchDir = 0;
        btn.classList.remove('active');
      };
      addListener(btn, 'pointerdown', onDown);
      addListener(btn, 'pointerup', onUp);
      addListener(btn, 'pointercancel', onUp);
      addListener(btn, 'pointerleave', onUp);
    });

    addListener(this.dom.btnSkipLoading, 'click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.tracker.cameraEnabled = false;
      this.dom.cameraInfoBanner.textContent =
        'Modo respaldo activado. Usa A/D, flechas o mouse/táctil para pilotar (puedes activar la cámara arriba).';
      this.setState(GameState.MENU);
      this.syncTrackingBadge();
    });

    addListener(this.dom.btnToggleInput, 'click', async () => {
      this.audio.unlock();
      this.audio.playClick();
      this.dom.btnToggleInput.disabled = true;
      await this.tracker.toggleCameraMode();
      this.dom.btnToggleInput.disabled = false;
      this.syncTrackingBadge();
      document.activeElement?.blur?.();
    });

    addListener(this.dom.btnAudio, 'click', () => {
      this.toggleAudio();
      document.activeElement?.blur?.();
    });

    addListener(this.dom.btnPause, 'click', () => {
      this.togglePause();
      document.activeElement?.blur?.();
    });

    addListener(this.dom.btnStart1P, 'click', () => this.startGame('1p'));
    addListener(this.dom.btnStart2P, 'click', () => this.startGame('2p'));
    addListener(this.dom.btnResume, 'click', () => this.togglePause());
    addListener(this.dom.btnQuitMenu, 'click', () => this.returnToMenu());

    addListener(this.dom.btnStartTurn2, 'click', () => {
      this.audio.playClick();
      this.turnTransitionPending = false;
      this.activePilot = 2;
      this.resetRoundEntities();
      this.setState(GameState.PLAYING);
    });

    addListener(this.dom.btnCancelTurn2, 'click', () => {
      this.turnTransitionPending = false;
      this.returnToMenu();
    });

    addListener(this.dom.btnPlayAgain, 'click', () => this.startGame(this.mode));
    addListener(this.dom.btnBackMenu, 'click', () => this.returnToMenu());

    addListener(window, 'pagehide', () => this.destroy(), { once: true });
  }

  toggleAudio() {
    const active = this.audio.toggleMute();
    this.dom.btnAudio.textContent = active ? '🔊 AUDIO: ON' : '🔇 AUDIO: OFF';
  }

  setState(nextState) {
    this.state = nextState;

    const isLoading = nextState === GameState.LOADING_MODEL;
    const isMenu = nextState === GameState.MENU;
    const isPaused = nextState === GameState.PAUSED;
    const isGameOver = nextState === GameState.GAME_OVER;

    this.dom.loadingOverlay.classList.toggle('hidden', !isLoading);
    this.dom.menuOverlay.classList.toggle('hidden', !isMenu);
    this.dom.pauseOverlay.classList.toggle('hidden', !(isPaused && !this.turnTransitionPending));
    this.dom.turnOverlay.classList.toggle('hidden', !(isPaused && this.turnTransitionPending));
    this.dom.gameOverOverlay.classList.toggle('hidden', !isGameOver);

    this.dom.btnPause.disabled = !(nextState === GameState.PLAYING || (isPaused && !this.turnTransitionPending));
    this.dom.btnPause.textContent = isPaused ? '▶ REANUDAR' : '⏸ PAUSA';

    this.syncHud();
  }

  startGame(mode) {
    this.audio.unlock();
    this.audio.playClick();
    document.activeElement?.blur?.();

    this.mode = mode === '2p' ? '2p' : '1p';
    this.activePilot = 1;
    this.p1Score = 0;
    this.p2Score = 0;
    this.turnTransitionPending = false;

    this.resetRoundEntities();
    this.setState(GameState.PLAYING);
  }

  resetRoundEntities() {
    this.score = 0;
    this.lives = MAX_LIVES;
    this.wave = 1;
    this.elapsedPlayTime = 0;
    this.fireTimer = 0.1;
    this.spawnTimer = 0.65;
    this.invulnTimer = 0.8;
    this.damageFlash = 0;
    this.screenShake = 0;

    this.ship.x = CANVAS_WIDTH / 2;
    this.ship.targetX = CANVAS_WIDTH / 2;
    this.lasers = [];
    this.threats = [];
    this.particles = [];
    this.syncHud();
  }

  togglePause() {
    if (this.turnTransitionPending) return;
    if (this.state === GameState.PLAYING) {
      this.audio.playClick();
      this.setState(GameState.PAUSED);
    } else if (this.state === GameState.PAUSED) {
      this.audio.playClick();
      this.setState(GameState.PLAYING);
    }
  }

  returnToMenu() {
    this.audio.playClick();
    this.turnTransitionPending = false;
    this.resetRoundEntities();
    this.refreshRecordsUI();
    this.setState(GameState.MENU);
  }

  syncTrackingBadge() {
    const status = this.tracker.getStatus();
    const badge = this.dom.trackingBadge;
    badge.classList.remove('status-active', 'status-searching', 'status-fallback');

    if (status === 'ACTIVE') {
      badge.textContent = 'TRACKING ACTIVO';
      badge.classList.add('status-active');
      this.dom.btnToggleInput.textContent = '⌨ USAR TECLADO';
    } else if (status === 'SEARCHING') {
      badge.textContent = 'BUSCANDO ROSTRO';
      badge.classList.add('status-searching');
      this.dom.btnToggleInput.textContent = '⌨ USAR TECLADO';
    } else {
      badge.textContent = 'MODO TECLADO';
      badge.classList.add('status-fallback');
      this.dom.btnToggleInput.textContent = '📷 USAR CÁMARA';
    }
  }

  syncHud() {
    this.dom.pilotLabel.textContent = this.mode === '2p' ? `PILOTO ${this.activePilot}` : 'PILOTO 1';
    this.dom.hudScore.textContent = String(this.score);
    this.dom.hudLivesText.textContent = `${this.lives} / ${MAX_LIVES}`;
    this.dom.hudWave.textContent = String(this.wave);
    this.dom.shieldProgress.setAttribute('aria-valuenow', String(this.lives));

    this.dom.shieldSegments.forEach((seg, index) => {
      seg.classList.toggle('active', index < this.lives);
    });
  }

  refreshRecordsUI() {
    const record = StorageManager.getGameRecord();
    this.dom.hudBestTop.textContent = String(record.bestScore);
    this.dom.menuBestScore.textContent = `${record.bestScore} PTS`;
    this.dom.endBestScore.textContent = `${record.bestScore} PTS`;
    renderHistoryList(this.dom.menuHistoryList, record.history);
    renderHistoryList(this.dom.endHistoryList, record.history);
  }

  startLoop() {
    const tick = (timestamp) => {
      const dt = Math.min(Math.max((timestamp - this.lastTime) / 1000, 0), MAX_DELTA_TIME);
      this.lastTime = timestamp;

      this.syncTrackingBadge();
      this.update(dt);
      this.render();

      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  update(dt) {
    // Fondo de estrellas animado siempre suave.
    for (const star of this.stars) {
      star.y += star.speed * dt;
      if (star.y > CANVAS_HEIGHT) {
        star.y = -4;
        star.x = Math.random() * CANVAS_WIDTH;
      }
    }

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 30);
    }
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);
    }

    this.updateParticles(dt);

    if (this.state !== GameState.PLAYING) {
      return;
    }

    this.elapsedPlayTime += dt;
    this.wave = 1 + Math.floor(this.score / 350);

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    // 1. Control de la nave (Head-Tracking AR o fallback teclado/táctil).
    this.updateShipMovement(dt);

    // 2. Disparo automático cadenciado cada 0.35s.
    this.fireTimer -= dt;
    if (this.fireTimer <= 0) {
      this.fireTimer = FIRE_INTERVAL;
      this.fireLaser();
    }

    // 3. Generación progresiva de meteoritos y drones enemigos.
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnThreat();
      const baseInterval = Math.max(0.32, 1.08 - (this.wave - 1) * 0.085);
      this.spawnTimer = baseInterval * (0.8 + Math.random() * 0.4);
    }

    // 4. Actualizar proyectiles láser.
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const bolt = this.lasers[i];
      bolt.y += bolt.vy * dt;
      if (bolt.y + bolt.height < -10) {
        this.lasers.splice(i, 1);
      }
    }

    // 5. Actualizar amenazas y verificar colisiones.
    this.updateThreatsAndCollisions(dt);
    this.syncHud();
  }

  updateShipMovement(dt) {
    const margin = this.ship.width / 2 + 12;
    const status = this.tracker.getStatus();

    let keyMove = 0;
    if (this.keys.KeyA || this.keys.ArrowLeft) keyMove -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) keyMove += 1;
    if (this.touchDir !== 0) keyMove = this.touchDir;

    if (status === 'ACTIVE' && keyMove === 0) {
      this.ship.targetX = margin + this.tracker.normalizedX * (CANVAS_WIDTH - margin * 2);
    } else if (keyMove !== 0) {
      this.ship.targetX = clamp(
        this.ship.targetX + keyMove * this.ship.speed * dt,
        margin,
        CANVAS_WIDTH - margin
      );
    }

    // Suavizado exponencial (Lerp ~0.2 a 60Hz) independiente del framerate.
    const smoothFactor = 1 - Math.pow(1 - LERP_BASE, dt * 60);
    this.ship.x += (this.ship.targetX - this.ship.x) * smoothFactor;
    this.ship.x = clamp(this.ship.x, margin, CANVAS_WIDTH - margin);
  }

  fireLaser() {
    this.audio.playLaser();
    this.lasers.push({
      x: this.ship.x,
      y: this.ship.y - this.ship.height / 2 - 4,
      width: 5,
      height: 18,
      vy: -680,
    });
  }

  spawnThreat() {
    const isDrone = Math.random() < Math.min(0.55, 0.25 + (this.wave - 1) * 0.06);
    const speedScale = 1 + (this.wave - 1) * 0.14;

    if (isDrone) {
      const radius = 19;
      this.threats.push({
        type: 'drone',
        x: clamp(40 + Math.random() * (CANVAS_WIDTH - 80), 40, CANVAS_WIDTH - 40),
        y: -radius - 10,
        baseX: 0,
        radius,
        vy: (165 + Math.random() * 80) * speedScale,
        swayAmp: 38 + Math.random() * 35,
        swayFreq: 2.2 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        hp: this.wave >= 4 ? 2 : 1,
        maxHp: this.wave >= 4 ? 2 : 1,
        points: 50,
        rotation: 0,
        rotSpeed: 0,
      });
      const last = this.threats[this.threats.length - 1];
      last.baseX = last.x;
    } else {
      const isLarge = Math.random() < Math.min(0.45, 0.18 + (this.wave - 1) * 0.05);
      const radius = isLarge ? 26 : 16;
      const sides = 6 + Math.floor(Math.random() * 3);
      const offsets = [];
      for (let i = 0; i < sides; i++) {
        offsets.push(0.78 + Math.random() * 0.35);
      }

      this.threats.push({
        type: 'meteor',
        x: clamp(40 + Math.random() * (CANVAS_WIDTH - 80), 40, CANVAS_WIDTH - 40),
        y: -radius - 10,
        radius,
        vy: (140 + Math.random() * 95) * speedScale,
        hp: isLarge ? 2 : 1,
        maxHp: isLarge ? 2 : 1,
        points: isLarge ? 40 : 25,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 3.2,
        sides,
        offsets,
      });
    }
  }

  updateThreatsAndCollisions(dt) {
    const shipLeft = this.ship.x - this.ship.width * 0.42;
    const shipRight = this.ship.x + this.ship.width * 0.42;
    const shipTop = this.ship.y - this.ship.height * 0.42;
    const shipBottom = this.ship.y + this.ship.height * 0.42;

    for (let i = this.threats.length - 1; i >= 0; i--) {
      const threat = this.threats[i];
      threat.y += threat.vy * dt;
      threat.rotation += threat.rotSpeed * dt;

      if (threat.type === 'drone') {
        threat.phase += threat.swayFreq * dt;
        threat.x = clamp(
          threat.baseX + Math.sin(threat.phase) * threat.swayAmp,
          threat.radius + 12,
          CANVAS_WIDTH - threat.radius - 12
        );
      }

      if (threat.y - threat.radius > CANVAS_HEIGHT + 16) {
        this.threats.splice(i, 1);
        continue;
      }

      // Colisión Proyectil (AABB) vs Amenaza (Círculo).
      let destroyed = false;
      for (let j = this.lasers.length - 1; j >= 0; j--) {
        const bolt = this.lasers[j];
        const boltLeft = bolt.x - bolt.width / 2;
        const boltTop = bolt.y;
        const closestX = clamp(threat.x, boltLeft, boltLeft + bolt.width);
        const closestY = clamp(threat.y, boltTop, boltTop + bolt.height);
        const dx = threat.x - closestX;
        const dy = threat.y - closestY;

        if (dx * dx + dy * dy <= threat.radius * threat.radius) {
          this.lasers.splice(j, 1);
          threat.hp -= 1;

          this.spawnParticles(closestX, closestY, ['#ff1a40', '#ffffff'], 6);
          if (threat.hp <= 0) {
            this.score += threat.points;
            this.audio.playExplosion();
            this.screenShake = Math.max(this.screenShake, 3);
            this.spawnParticles(
              threat.x,
              threat.y,
              threat.type === 'drone' ? ['#72e6ff', '#ff1a40', '#ffffff'] : ['#ff1a40', '#ff8599', '#8f909a'],
              16
            );
            this.threats.splice(i, 1);
            destroyed = true;
            break;
          }
        }
      }

      if (destroyed) continue;

      // Colisión Amenaza (Círculo) vs Nave del Jugador (AABB).
      if (this.invulnTimer <= 0) {
        const closestX = clamp(threat.x, shipLeft, shipRight);
        const closestY = clamp(threat.y, shipTop, shipBottom);
        const dx = threat.x - closestX;
        const dy = threat.y - closestY;

        if (dx * dx + dy * dy <= threat.radius * threat.radius) {
          this.threats.splice(i, 1);
          this.handlePlayerHit();
        }
      }
    }
  }

  handlePlayerHit() {
    this.lives = Math.max(0, this.lives - 1);
    this.invulnTimer = INVULN_DURATION;
    this.damageFlash = 1;
    this.screenShake = 9;
    this.audio.playDamage();
    this.spawnParticles(this.ship.x, this.ship.y, ['#ff1a40', '#ffffff', '#ffbe3d'], 22);
    this.syncHud();

    if (this.lives <= 0) {
      this.handlePilotEliminated();
    }
  }

  handlePilotEliminated() {
    if (this.mode === '2p' && this.activePilot === 1) {
      this.p1Score = this.score;
      this.turnTransitionPending = true;
      this.dom.turnSummaryText.textContent =
        `Piloto 1 alcanzó ${this.p1Score} PTS. Cuando Piloto 2 esté listo frente a la cámara o teclado, inicia su ronda.`;
      this.setState(GameState.PAUSED);
      return;
    }

    let finalSavedScore = this.score;
    let title = 'MISIÓN FALLIDA';
    let badge = 'ESCUDO DESTRUIDO';
    let summary = `Puntuación final: ${this.score} PTS (Oleada ${this.wave})`;

    if (this.mode === '2p') {
      this.p2Score = this.score;
      finalSavedScore = Math.max(this.p1Score, this.p2Score);
      badge = 'FIN DEL DUELO LOCAL';
      if (this.p1Score > this.p2Score) {
        title = '¡GANA PILOTO 1!';
      } else if (this.p2Score > this.p1Score) {
        title = '¡GANA PILOTO 2!';
      } else {
        title = '¡EMPATE EN COMBATE!';
      }
      summary = `Piloto 1: ${this.p1Score} PTS  |  Piloto 2: ${this.p2Score} PTS`;
    }

    this.audio.playGameOver();
    const updatedRecord = StorageManager.saveMatch(finalSavedScore, this.mode);
    this.refreshRecordsUI();

    this.dom.gameOverBadge.textContent = badge;
    this.dom.gameOverTitle.textContent = title;
    this.dom.gameOverSummary.textContent = summary;
    this.dom.endScoreLabel.textContent = this.mode === '2p' ? 'MEJOR DEL DUELO' : 'PUNTAJE OBTENIDO';
    this.dom.endMatchScore.textContent = `${finalSavedScore} PTS`;
    this.dom.endBestScore.textContent = `${updatedRecord.bestScore} PTS`;

    this.setState(GameState.GAME_OVER);
  }

  spawnParticles(x, y, colors, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 230;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
        decay: 1.5 + Math.random() * 1.1,
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  render() {
    const { ctx } = this;
    ctx.save();

    if (this.screenShake > 0) {
      const sx = (Math.random() - 0.5) * this.screenShake * 2;
      const sy = (Math.random() - 0.5) * this.screenShake * 2;
      ctx.translate(sx, sy);
    }

    this.renderBackground();
    this.renderARReticle();
    this.renderLasers();
    this.renderThreats();
    this.renderShip();
    this.renderParticles();

    if (this.damageFlash > 0) {
      ctx.fillStyle = `rgba(230, 0, 57, ${this.damageFlash * 0.28})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    ctx.restore();
  }

  renderBackground() {
    const { ctx } = this;
    ctx.fillStyle = '#08080a';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (this.tracker.cameraEnabled && this.tracker.cameraAvailable && this.dom.video.readyState >= 2) {
      // Stream de webcam en espejo + filtro oscuro cyberpunk para alto contraste.
      ctx.save();
      ctx.translate(CANVAS_WIDTH, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(this.dom.video, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.restore();

      ctx.fillStyle = 'rgba(8, 8, 12, 0.72)';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      const vignette = ctx.createRadialGradient(
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2,
        120,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2,
        CANVAS_WIDTH * 0.62
      );
      vignette.addColorStop(0, 'rgba(230, 0, 57, 0.04)');
      vignette.addColorStop(1, 'rgba(8, 8, 10, 0.65)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    } else {
      // Campo estelar oscuro si está en modo teclado/fallback.
      ctx.fillStyle = '#e1e2e6';
      for (const star of this.stars) {
        ctx.globalAlpha = star.alpha;
        ctx.fillRect(star.x, star.y, star.size, star.size);
      }
      ctx.globalAlpha = 1;
    }

    // Rejilla táctica sutil.
    ctx.strokeStyle = 'rgba(255, 26, 64, 0.07)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= CANVAS_WIDTH; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= CANVAS_HEIGHT; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }
  }

  renderARReticle() {
    if (this.tracker.getStatus() !== 'ACTIVE' || !this.tracker.nosePoint || !this.tracker.reticleBounds) {
      return;
    }

    const { ctx } = this;
    const b = this.tracker.reticleBounds;
    const rx = b.x * CANVAS_WIDTH;
    const ry = b.y * CANVAS_HEIGHT;
    const rw = b.width * CANVAS_WIDTH;
    const rh = b.height * CANVAS_HEIGHT;
    const corner = 16;

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 242, 158, 0.6)';
    ctx.lineWidth = 1.6;

    // Esquinas del visor biométrico AR alrededor del rostro.
    ctx.beginPath();
    ctx.moveTo(rx, ry + corner); ctx.lineTo(rx, ry); ctx.lineTo(rx + corner, ry);
    ctx.moveTo(rx + rw - corner, ry); ctx.lineTo(rx + rw, ry); ctx.lineTo(rx + rw, ry + corner);
    ctx.moveTo(rx, ry + rh - corner); ctx.lineTo(rx, ry + rh); ctx.lineTo(rx + corner, ry + rh);
    ctx.moveTo(rx + rw - corner, ry + rh); ctx.lineTo(rx + rw, ry + rh); ctx.lineTo(rx + rw, ry + rh - corner);
    ctx.stroke();

    // Punto ancla en la nariz (landmark 1).
    const nx = this.tracker.nosePoint.x * CANVAS_WIDTH;
    const ny = this.tracker.nosePoint.y * CANVAS_HEIGHT;

    ctx.strokeStyle = '#ff1a40';
    ctx.beginPath();
    ctx.arc(nx, ny, 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#38f29e';
    ctx.beginPath();
    ctx.arc(nx, ny, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Línea guía vertical sutil conectando tracking facial con la nave.
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(255, 26, 64, 0.32)';
    ctx.beginPath();
    ctx.moveTo(nx, ny + 12);
    ctx.lineTo(this.ship.x, this.ship.y - 24);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(56, 242, 158, 0.85)';
    ctx.font = '700 10px "Orbitron", monospace';
    ctx.fillText('AR LOCK · L1', rx, Math.max(14, ry - 6));
    ctx.restore();
  }

  renderLasers() {
    const { ctx } = this;
    ctx.save();
    ctx.shadowColor = '#ff1a40';
    ctx.shadowBlur = 12;

    for (const bolt of this.lasers) {
      ctx.fillStyle = '#ff1a40';
      ctx.fillRect(bolt.x - bolt.width / 2, bolt.y, bolt.width, bolt.height);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bolt.x - 1, bolt.y + 2, 2, bolt.height - 4);
    }

    ctx.restore();
  }

  renderThreats() {
    const { ctx } = this;
    for (const threat of this.threats) {
      ctx.save();
      ctx.translate(threat.x, threat.y);
      ctx.rotate(threat.rotation);

      if (threat.type === 'drone') {
        ctx.shadowColor = '#72e6ff';
        ctx.shadowBlur = 10;
        ctx.fillStyle = threat.hp > 1 ? '#1c2638' : '#141824';
        ctx.strokeStyle = threat.hp > 1 ? '#72e6ff' : '#ff1a40';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(0, threat.radius);
        ctx.lineTo(threat.radius, -threat.radius * 0.4);
        ctx.lineTo(0, -threat.radius * 0.9);
        ctx.lineTo(-threat.radius, -threat.radius * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ff1a40';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.shadowColor = '#e60039';
        ctx.shadowBlur = 8;
        ctx.fillStyle = threat.hp > 1 ? '#2b141c' : '#1a1218';
        ctx.strokeStyle = threat.hp > 1 ? '#ff4d6d' : '#9a9ca6';
        ctx.lineWidth = 2;

        ctx.beginPath();
        for (let i = 0; i < threat.sides; i++) {
          const ang = (i / threat.sides) * Math.PI * 2;
          const rad = threat.radius * threat.offsets[i];
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  renderShip() {
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 0) {
      return;
    }

    const { ctx, ship } = this;
    const x = ship.x;
    const y = ship.y;
    const hw = ship.width / 2;
    const hh = ship.height / 2;

    ctx.save();
    ctx.shadowColor = '#ff1a40';
    ctx.shadowBlur = 16;

    // Propulsores inferiores.
    ctx.fillStyle = '#ff1a40';
    ctx.beginPath();
    ctx.moveTo(x - 10, y + hh - 2);
    ctx.lineTo(x, y + hh + 12 + Math.random() * 5);
    ctx.lineTo(x + 10, y + hh - 2);
    ctx.closePath();
    ctx.fill();

    // Fuselaje gótico-futurista carmesí.
    ctx.fillStyle = '#e60039';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y - hh);
    ctx.lineTo(x + hw, y + hh * 0.65);
    ctx.lineTo(x + hw * 0.45, y + hh);
    ctx.lineTo(x, y + hh * 0.55);
    ctx.lineTo(x - hw * 0.45, y + hh);
    ctx.lineTo(x - hw, y + hh * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cabina central.
    ctx.fillStyle = '#08080a';
    ctx.beginPath();
    ctx.moveTo(x, y - hh * 0.45);
    ctx.lineTo(x + 7, y + 6);
    ctx.lineTo(x - 7, y + 6);
    ctx.closePath();
    ctx.fill();

    // Arco de escudo activo alrededor de la proa.
    ctx.strokeStyle = 'rgba(255, 26, 64, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y + 4, hw + 6, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    ctx.restore();
  }

  renderParticles() {
    const { ctx } = this;
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  destroy() {
    window.cancelAnimationFrame(this.rafId);
    for (const unbind of this.cleanupFns) {
      unbind();
    }
    this.cleanupFns = [];
    this.tracker.destroy();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new CyberDefensaGame();
});
