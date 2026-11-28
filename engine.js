import {
  BALL_CONFIG,
  FIELD,
  GameState,
  GOAL_CELEBRATION_DURATION,
  MAX_DELTA_TIME,
  PLAYER_CONFIG,
} from './constants.js';
import { AIController } from './ai.js';
import {
  applyBallFriction,
  clamp,
  clampPlayerToZone,
  resolveCircleRectCollision,
  resolveFieldAndGoalCollisions,
} from './physics.js';

function createPlayer(team, role, x, y, width, height, speed, bounds) {
  return {
    team,
    role,
    x,
    y,
    width,
    height,
    speed,
    vx: 0,
    vy: 0,
    bounds,
    spawnX: x,
    spawnY: y,
  };
}

/**
 * Motor de juego puro para Fútbol 2D Atari.
 * Desacoplado completamente del DOM y del renderizado en Canvas.
 */
export class GameEngine {
  /**
   * @param {{
   *   onStateChange?: (state: string, snapshot: any) => void,
   *   onScoreChange?: (score1: number, score2: number) => void,
   *   onMatchEnd?: (result: { state: string, score1: number, score2: number, matchPoints: number, mode: '1p'|'2p', reason: string }) => void,
   *   onSound?: (eventName: string) => void
   * }} callbacks
   */
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.ai = new AIController('medium');

    this.state = GameState.MENU;
    this.stateBeforePause = GameState.PLAYING;
    this.mode = '1p';
    this.difficulty = 'medium';
    this.matchDuration = 90;
    this.timeRemaining = 90;
    this.goalLimit = 5;

    this.score1 = 0;
    this.score2 = 0;
    this.lastScorer = 0;
    this.goalTimer = 0;
    this.screenShake = 0;
    this.particles = [];
    this.ballTrail = [];

    this.ball = {
      x: FIELD.CENTER_X,
      y: FIELD.CENTER_Y,
      vx: 0,
      vy: 0,
      radius: BALL_CONFIG.RADIUS,
      spinAngle: 0,
    };

    this.team1 = {
      keeper: createPlayer(
        1,
        'keeper',
        FIELD.LEFT + 22,
        FIELD.CENTER_Y - PLAYER_CONFIG.KEEPER_HEIGHT / 2,
        PLAYER_CONFIG.KEEPER_WIDTH,
        PLAYER_CONFIG.KEEPER_HEIGHT,
        PLAYER_CONFIG.KEEPER_SPEED,
        {
          minX: FIELD.LEFT + 12,
          maxX: FIELD.LEFT + 82,
          minY: FIELD.GOAL_TOP - 28,
          maxY: FIELD.GOAL_BOTTOM + 28,
        }
      ),
      striker: createPlayer(
        1,
        'striker',
        FIELD.CENTER_X - 135,
        FIELD.CENTER_Y - PLAYER_CONFIG.STRIKER_HEIGHT / 2,
        PLAYER_CONFIG.STRIKER_WIDTH,
        PLAYER_CONFIG.STRIKER_HEIGHT,
        PLAYER_CONFIG.STRIKER_SPEED,
        {
          minX: FIELD.LEFT + 94,
          maxX: FIELD.RIGHT - 108,
          minY: FIELD.TOP + 6,
          maxY: FIELD.BOTTOM - 6,
        }
      ),
    };

    this.team2 = {
      keeper: createPlayer(
        2,
        'keeper',
        FIELD.RIGHT - 22 - PLAYER_CONFIG.KEEPER_WIDTH,
        FIELD.CENTER_Y - PLAYER_CONFIG.KEEPER_HEIGHT / 2,
        PLAYER_CONFIG.KEEPER_WIDTH,
        PLAYER_CONFIG.KEEPER_HEIGHT,
        PLAYER_CONFIG.KEEPER_SPEED,
        {
          minX: FIELD.RIGHT - 82,
          maxX: FIELD.RIGHT - 12,
          minY: FIELD.GOAL_TOP - 28,
          maxY: FIELD.GOAL_BOTTOM + 28,
        }
      ),
      striker: createPlayer(
        2,
        'striker',
        FIELD.CENTER_X + 135 - PLAYER_CONFIG.STRIKER_WIDTH,
        FIELD.CENTER_Y - PLAYER_CONFIG.STRIKER_HEIGHT / 2,
        PLAYER_CONFIG.STRIKER_WIDTH,
        PLAYER_CONFIG.STRIKER_HEIGHT,
        PLAYER_CONFIG.STRIKER_SPEED,
        {
          minX: FIELD.LEFT + 108,
          maxX: FIELD.RIGHT - 94,
          minY: FIELD.TOP + 6,
          maxY: FIELD.BOTTOM - 6,
        }
      ),
    };
  }

  /**
   * Inicia o reinicia una partida con la configuración elegida.
   * @param {{ mode?: '1p'|'2p', difficulty?: 'easy'|'medium'|'hard', duration?: number, goalLimit?: number }} options
   */
  startMatch(options = {}) {
    this.mode = options.mode === '2p' ? '2p' : '1p';
    this.difficulty = options.difficulty || this.difficulty;
    this.matchDuration = Math.max(30, Number(options.duration) || this.matchDuration);
    this.goalLimit = Math.max(0, Number(options.goalLimit ?? this.goalLimit));

    this.ai.setDifficulty(this.difficulty);

    this.score1 = 0;
    this.score2 = 0;
    this.timeRemaining = this.matchDuration;
    this.lastScorer = 0;
    this.goalTimer = 0;
    this.screenShake = 0;
    this.particles = [];
    this.ballTrail = [];

    this.resetPositions(0);
    this.setState(GameState.PLAYING);
    this.callbacks.onScoreChange?.(this.score1, this.score2);
    this.callbacks.onSound?.('whistle');
  }

  /** Reinicia la partida actual manteniendo modo y configuración. */
  restartCurrentMatch() {
    this.startMatch({
      mode: this.mode,
      difficulty: this.difficulty,
      duration: this.matchDuration,
      goalLimit: this.goalLimit,
    });
  }

  /** Regresa al menú principal. */
  returnToMenu() {
    this.resetPositions(0);
    this.particles = [];
    this.ballTrail = [];
    this.setState(GameState.MENU);
  }

  /** Alterna entre pausa y juego activo. */
  togglePause() {
    if (this.state === GameState.PLAYING || this.state === GameState.GOAL_SCORED) {
      this.stateBeforePause = this.state;
      this.setState(GameState.PAUSED);
      this.callbacks.onSound?.('click');
    } else if (this.state === GameState.PAUSED) {
      this.setState(this.stateBeforePause);
      this.callbacks.onSound?.('click');
    }
  }

  /**
   * @param {string} nextState
   */
  setState(nextState) {
    this.state = nextState;
    this.callbacks.onStateChange?.(nextState, this.getSnapshot());
  }

  /**
   * Reinicia jugadores y balón al centro para el saque.
   * @param {0|1|2} kickDirectionTeam Equipo hacia el que sale un toque suave inicial (0 = neutro).
   */
  resetPositions(kickDirectionTeam = 0) {
    const allPlayers = [
      this.team1.keeper,
      this.team1.striker,
      this.team2.keeper,
      this.team2.striker,
    ];

    for (const p of allPlayers) {
      p.x = p.spawnX;
      p.y = p.spawnY;
      p.vx = 0;
      p.vy = 0;
    }

    this.ball.x = FIELD.CENTER_X;
    this.ball.y = FIELD.CENTER_Y;
    this.ballTrail = [];

    const angle = (Math.random() - 0.5) * 0.45;
    const speed = 135;
    let dirX = 0;
    if (kickDirectionTeam === 1) dirX = -1;
    else if (kickDirectionTeam === 2) dirX = 1;
    else dirX = Math.random() > 0.5 ? 1 : -1;

    this.ball.vx = dirX * speed * Math.cos(angle);
    this.ball.vy = speed * Math.sin(angle);
  }

  /**
   * Avanza la simulación un paso de tiempo `dt` (con límite máximo de 0.05s).
   * @param {number} rawDt
   * @param {{ x: number, y: number }} p1Axis
   * @param {{ x: number, y: number }} p2Axis
   */
  update(rawDt, p1Axis = { x: 0, y: 0 }, p2Axis = { x: 0, y: 0 }) {
    const dt = Math.min(Math.max(rawDt, 0), MAX_DELTA_TIME);

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 28);
    }
    this.updateParticles(dt);

    if (this.state === GameState.PAUSED || this.state === GameState.MENU || this.state === GameState.GAME_OVER || this.state === GameState.VICTORY) {
      return;
    }

    if (this.state === GameState.GOAL_SCORED) {
      // Mantiene física suave dentro de la red mientras dura la celebración.
      this.ball.x += this.ball.vx * dt;
      this.ball.y += this.ball.vy * dt;
      applyBallFriction(this.ball, dt);
      resolveFieldAndGoalCollisions(this.ball, false);

      this.goalTimer -= dt;
      if (this.goalTimer <= 0) {
        const receivingTeam = this.lastScorer === 1 ? 2 : 1;
        this.resetPositions(receivingTeam);
        this.setState(GameState.PLAYING);
        this.callbacks.onSound?.('whistle');
      }
      return;
    }

    // Estado PLAYING: actualizar reloj y entidades.
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.timeRemaining <= 0) {
      this.finishMatch('time');
      return;
    }

    const players = [
      this.team1.keeper,
      this.team1.striker,
      this.team2.keeper,
      this.team2.striker,
    ];
    const previousPositions = players.map(({ x, y }) => ({ x, y }));

    this.moveHumanTeam(this.team1, p1Axis, dt);

    if (this.mode === '2p') {
      this.moveHumanTeam(this.team2, p2Axis, dt);
    } else {
      this.moveAITeam(dt);
    }

    const nextPositions = players.map(({ x, y }) => ({ x, y }));
    const maxPlayerSpeed = Math.max(...players.map((player) => Math.hypot(player.vx, player.vy)));
    const maxRelativeTravel = (BALL_CONFIG.MAX_SPEED + maxPlayerSpeed) * dt;
    const maxStepDistance = this.ball.radius * 0.5;
    const subSteps = Math.max(1, Math.ceil(maxRelativeTravel / maxStepDistance));
    const subDt = dt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      const progress = (s + 1) / subSteps;
      players.forEach((player, index) => {
        const start = previousPositions[index];
        const end = nextPositions[index];
        player.x = start.x + (end.x - start.x) * progress;
        player.y = start.y + (end.y - start.y) * progress;
      });

      this.ball.x += this.ball.vx * subDt;
      this.ball.y += this.ball.vy * subDt;

      for (const player of players) {
        const collision = resolveCircleRectCollision(this.ball, player);
        if (collision.hit) {
          this.screenShake = Math.max(this.screenShake, 3.2);
          this.spawnParticles(
            collision.impactX,
            collision.impactY,
            player.team === 1 ? ['#ff1a40', '#ffffff'] : ['#72e6ff', '#e1e2e6'],
            8
          );
          this.callbacks.onSound?.('kick');
        }
      }

      const fieldEvent = resolveFieldAndGoalCollisions(this.ball, true);
      if (fieldEvent.postHit) {
        this.screenShake = Math.max(this.screenShake, 4.5);
        this.callbacks.onSound?.('post');
      } else if (fieldEvent.wallHit) {
        this.callbacks.onSound?.('wall');
      }

      if (fieldEvent.scoredBy !== 0) {
        this.handleGoalScored(fieldEvent.scoredBy);
        break;
      }
    }

    players.forEach((player, index) => {
      player.x = nextPositions[index].x;
      player.y = nextPositions[index].y;
    });

    applyBallFriction(this.ball, dt);
    this.ball.spinAngle += (this.ball.vx * 0.012 + this.ball.vy * 0.008) * dt;

    this.ballTrail.push({ x: this.ball.x, y: this.ball.y });
    if (this.ballTrail.length > 7) {
      this.ballTrail.shift();
    }
  }

  /**
   * Mueve portero + delantero vinculados de un equipo controlado por teclado/táctil.
   * @param {{ keeper: any, striker: any }} team
   * @param {{ x: number, y: number }} axis
   * @param {number} dt
   */
  moveHumanTeam(team, axis, dt) {
    const prevStrikerX = team.striker.x;
    const prevStrikerY = team.striker.y;

    team.striker.x += axis.x * team.striker.speed * dt;
    team.striker.y += axis.y * team.striker.speed * dt;
    clampPlayerToZone(team.striker);

    team.striker.vx = dt > 0 ? (team.striker.x - prevStrikerX) / dt : 0;
    team.striker.vy = dt > 0 ? (team.striker.y - prevStrikerY) / dt : 0;

    // El portero acompaña en Y (bloqueo de arco) y se desplaza ligeramente en X dentro de su área.
    const prevKeeperX = team.keeper.x;
    const prevKeeperY = team.keeper.y;

    team.keeper.y += axis.y * team.keeper.speed * dt;
    team.keeper.x += axis.x * (team.keeper.speed * 0.45) * dt;
    clampPlayerToZone(team.keeper);

    team.keeper.vx = dt > 0 ? (team.keeper.x - prevKeeperX) / dt : 0;
    team.keeper.vy = dt > 0 ? (team.keeper.y - prevKeeperY) / dt : 0;
  }

  /**
   * Mueve al equipo 2 mediante IA reactiva.
   * @param {number} dt
   */
  moveAITeam(dt) {
    const decision = this.ai.compute(this.team2, this.ball, dt);

    const striker = this.team2.striker;
    const prevStrikerX = striker.x;
    const prevStrikerY = striker.y;

    striker.x += decision.strikerAxisX * striker.speed * dt;
    striker.y += decision.strikerAxisY * striker.speed * dt;
    clampPlayerToZone(striker);

    striker.vx = dt > 0 ? (striker.x - prevStrikerX) / dt : 0;
    striker.vy = dt > 0 ? (striker.y - prevStrikerY) / dt : 0;

    const keeper = this.team2.keeper;
    const prevKeeperX = keeper.x;
    const prevKeeperY = keeper.y;
    const keeperCenterY = keeper.y + keeper.height / 2;
    const dy = decision.keeperTargetY - keeperCenterY;

    if (Math.abs(dy) > decision.deadzone) {
      const step = Math.sign(dy) * Math.min(Math.abs(dy), keeper.speed * decision.keeperSpeedScale * dt);
      keeper.y += step;
    }

    // Leve salida del portero CPU cuando el balón entra a su zona defensiva.
    const desiredKeeperX = this.ball.x > FIELD.RIGHT - 180
      ? keeper.bounds.minX + 12
      : keeper.spawnX;
    const dx = desiredKeeperX - keeper.x;
    if (Math.abs(dx) > 4) {
      keeper.x += Math.sign(dx) * Math.min(Math.abs(dx), keeper.speed * 0.35 * dt);
    }

    clampPlayerToZone(keeper);
    keeper.vx = dt > 0 ? (keeper.x - prevKeeperX) / dt : 0;
    keeper.vy = dt > 0 ? (keeper.y - prevKeeperY) / dt : 0;
  }

  /**
   * Procesa una anotación y decide si continúa al saque o termina el partido.
   * @param {1|2} scorer
   */
  handleGoalScored(scorer) {
    if (scorer === 1) {
      this.score1 += 1;
    } else {
      this.score2 += 1;
    }

    this.lastScorer = scorer;
    this.screenShake = 8;
    this.spawnParticles(
      scorer === 1 ? FIELD.RIGHT : FIELD.LEFT,
      this.ball.y,
      scorer === 1 ? ['#ff1a40', '#ffffff', '#e60039'] : ['#72e6ff', '#ffffff', '#e1e2e6'],
      26
    );

    this.callbacks.onScoreChange?.(this.score1, this.score2);
    this.callbacks.onSound?.('goal');

    if (this.goalLimit > 0 && (this.score1 >= this.goalLimit || this.score2 >= this.goalLimit)) {
      this.finishMatch('goals');
      return;
    }

    this.goalTimer = GOAL_CELEBRATION_DURATION;
    this.setState(GameState.GOAL_SCORED);
  }

  /**
   * Finaliza el encuentro, calcula puntuación y determina VICTORY o GAME_OVER.
   * @param {'time'|'goals'} reason
   */
  finishMatch(reason) {
    let finalState = GameState.GAME_OVER;
    let matchPoints = 0;

    if (this.mode === '1p') {
      const p1Won = this.score1 > this.score2;
      finalState = p1Won ? GameState.VICTORY : GameState.GAME_OVER;
      matchPoints =
        this.score1 * 100 +
        Math.max(0, this.score1 - this.score2) * 50 +
        (p1Won ? 150 : 0);
    } else {
      const hasWinner = this.score1 !== this.score2;
      finalState = hasWinner ? GameState.VICTORY : GameState.GAME_OVER;
      matchPoints =
        Math.max(this.score1, this.score2) * 100 +
        Math.abs(this.score1 - this.score2) * 50 +
        (hasWinner ? 150 : 50);
    }

    this.callbacks.onSound?.(finalState === GameState.VICTORY ? 'victory' : 'gameover');
    this.setState(finalState);

    this.callbacks.onMatchEnd?.({
      state: finalState,
      score1: this.score1,
      score2: this.score2,
      matchPoints,
      mode: this.mode,
      reason,
    });
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {string[]} colors
   * @param {number} count
   */
  spawnParticles(x, y, colors, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() > 0.5 ? 4 : 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
        decay: 1.4 + Math.random() * 1.1,
      });
    }
  }

  /** @param {number} dt */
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

  /**
   * Devuelve un snapshot de lectura para el renderizador y el HUD.
   */
  getSnapshot() {
    return {
      state: this.state,
      mode: this.mode,
      difficulty: this.difficulty,
      score1: this.score1,
      score2: this.score2,
      timeRemaining: this.timeRemaining,
      goalLimit: this.goalLimit,
      lastScorer: this.lastScorer,
      goalTimer: this.goalTimer,
      screenShake: this.screenShake,
      ball: this.ball,
      ballTrail: this.ballTrail,
      team1: this.team1,
      team2: this.team2,
      particles: this.particles,
    };
  }
}
