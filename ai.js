import { FIELD } from './constants.js';
import { clamp } from './physics.js';

const AI_PROFILES = Object.freeze({
  easy: {
    speedScale: 0.62,
    errorAmplitude: 28,
    deadzone: 12,
    reactionLead: 0.45,
  },
  medium: {
    speedScale: 0.84,
    errorAmplitude: 14,
    deadzone: 8,
    reactionLead: 0.78,
  },
  hard: {
    speedScale: 1.0,
    errorAmplitude: 5,
    deadzone: 5,
    reactionLead: 1.0,
  },
});

/**
 * Predice la coordenada Y del balón al cruzar un eje X objetivo,
 * considerando rebotes simples en bandas superior e inferior.
 * @param {{ x: number, y: number, vx: number, vy: number, radius: number }} ball
 * @param {number} targetX
 * @param {number} leadFactor
 * @returns {number}
 */
function predictBallY(ball, targetX, leadFactor) {
  if (ball.vx <= 15 || ball.x >= targetX) {
    return ball.y;
  }

  const timeToReach = Math.min(1.1, (targetX - ball.x) / ball.vx) * leadFactor;
  let projectedY = ball.y + ball.vy * timeToReach;

  const minY = FIELD.TOP + ball.radius;
  const maxY = FIELD.BOTTOM - ball.radius;
  const span = maxY - minY;

  if (span <= 0) return FIELD.CENTER_Y;

  // Refleja la proyección si supera las bandas superior o inferior.
  let relative = projectedY - minY;
  const period = span * 2;
  relative = ((relative % period) + period) % period;
  if (relative > span) {
    relative = period - relative;
  }

  return minY + relative;
}

/**
 * Controlador de IA reactiva con predicción en Y, velocidad limitada y error humanizado.
 */
export class AIController {
  /**
   * @param {'easy'|'medium'|'hard'} difficulty
   */
  constructor(difficulty = 'medium') {
    this.difficulty = difficulty;
    this.elapsed = 0;
  }

  /**
   * @param {'easy'|'medium'|'hard'} difficulty
   */
  setDifficulty(difficulty) {
    this.difficulty = AI_PROFILES[difficulty] ? difficulty : 'medium';
  }

  /**
   * Calcula el vector de intención normalizado (-1..1) para el equipo 2 (CPU).
   * @param {{ keeper: any, striker: any }} team2
   * @param {{ x: number, y: number, vx: number, vy: number, radius: number }} ball
   * @param {number} dt
   * @returns {{ strikerAxisX: number, strikerAxisY: number, keeperTargetY: number }}
   */
  compute(team2, ball, dt) {
    this.elapsed += dt;
    const profile = AI_PROFILES[this.difficulty] || AI_PROFILES.medium;

    // Margen de error humanizado suave que evita temblores.
    const humanOffset = Math.sin(this.elapsed * 2.1) * profile.errorAmplitude;

    const striker = team2.striker;
    const strikerCenterX = striker.x + striker.width / 2;
    const strikerCenterY = striker.y + striker.height / 2;

    // 1. Predicción Y para el portero CPU en su línea de arco.
    const keeper = team2.keeper;
    const keeperLineX = keeper.x + keeper.width / 2;
    const rawKeeperTargetY = ball.vx > 0
      ? predictBallY(ball, keeperLineX, profile.reactionLead) + humanOffset * 0.45
      : FIELD.CENTER_Y;

    const keeperTargetY = clamp(
      rawKeeperTargetY,
      FIELD.GOAL_TOP + keeper.height * 0.35,
      FIELD.GOAL_BOTTOM - keeper.height * 0.35
    );

    // 2. Posicionamiento táctico del delantero CPU.
    let targetX = FIELD.CENTER_X + 120;
    let targetY = FIELD.CENTER_Y;

    const predictedStrikerY = predictBallY(ball, strikerCenterX, profile.reactionLead);

    if (ball.x <= strikerCenterX + 8) {
      // Balón delante del delantero: atacar o interceptar en su trayectoria Y.
      targetX = clamp(ball.x + striker.width * 0.85, striker.bounds.minX + 10, striker.bounds.maxX - striker.width);
      targetY = predictedStrikerY + humanOffset;
    } else {
      // Balón detrás del delantero CPU: rodear por arriba o abajo para evitar autogol.
      targetX = clamp(ball.x + 56, striker.bounds.minX + 20, striker.bounds.maxX - striker.width);
      const dodgeDirection = ball.y < FIELD.CENTER_Y ? 1 : -1;
      targetY = clamp(ball.y + dodgeDirection * 68, FIELD.TOP + 36, FIELD.BOTTOM - 36);
    }

    const dx = targetX - strikerCenterX;
    const dy = targetY - strikerCenterY;

    let axisX = 0;
    let axisY = 0;

    if (Math.abs(dx) > profile.deadzone) {
      axisX = Math.sign(dx) * profile.speedScale;
    }
    if (Math.abs(dy) > profile.deadzone) {
      axisY = Math.sign(dy) * profile.speedScale;
    }

    const mag = Math.hypot(axisX, axisY);
    if (mag > profile.speedScale && mag > 0) {
      const scale = profile.speedScale / mag;
      axisX *= scale;
      axisY *= scale;
    }

    return {
      strikerAxisX: axisX,
      strikerAxisY: axisY,
      keeperTargetY,
      keeperSpeedScale: profile.speedScale,
      deadzone: profile.deadzone,
    };
  }
}
