import { BALL_CONFIG, FIELD } from './constants.js';

/**
 * Limita un valor numérico dentro del rango [min, max].
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Limita la magnitud del vector velocidad del balón al máximo configurado.
 * @param {{ vx: number, vy: number }} ball
 * @param {number} maxSpeed
 */
export function clampBallSpeed(ball, maxSpeed = BALL_CONFIG.MAX_SPEED) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > maxSpeed && speed > 0) {
    const scale = maxSpeed / speed;
    ball.vx *= scale;
    ball.vy *= scale;
  }
}

/**
 * Limita un jugador a su zona rectangular válida y actualiza su velocidad efectiva.
 * @param {{ x: number, y: number, width: number, height: number, bounds: { minX: number, maxX: number, minY: number, maxY: number } }} player
 */
export function clampPlayerToZone(player) {
  player.x = clamp(player.x, player.bounds.minX, player.bounds.maxX - player.width);
  player.y = clamp(player.y, player.bounds.minY, player.bounds.maxY - player.height);
}

/**
 * Resuelve colisión Círculo (balón) vs Rectángulo AABB (jugador/paleta).
 * Calcula ángulo de deflexión según punto de impacto relativo y transfiere momento del jugador.
 * @param {{ x: number, y: number, vx: number, vy: number, radius: number }} ball
 * @param {{ x: number, y: number, width: number, height: number, vx: number, vy: number, team: number }} rect
 * @returns {{ hit: boolean, impactX: number, impactY: number }}
 */
export function resolveCircleRectCollision(ball, rect) {
  const closestX = clamp(ball.x, rect.x, rect.x + rect.width);
  const closestY = clamp(ball.y, rect.y, rect.y + rect.height);

  const dx = ball.x - closestX;
  const dy = ball.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq > ball.radius * ball.radius) {
    return { hit: false, impactX: 0, impactY: 0 };
  }

  let nx = 0;
  let ny = 0;
  let overlap = 0;

  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    nx = dx / dist;
    ny = dy / dist;
    overlap = ball.radius - dist;
  } else {
    // El centro del balón quedó dentro del AABB: empuja hacia la cara más cercana para evitar atascamiento.
    const leftPen = ball.x - rect.x;
    const rightPen = rect.x + rect.width - ball.x;
    const topPen = ball.y - rect.y;
    const bottomPen = rect.y + rect.height - ball.y;
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

    if (minPen === leftPen) {
      nx = -1;
      overlap = leftPen + ball.radius;
    } else if (minPen === rightPen) {
      nx = 1;
      overlap = rightPen + ball.radius;
    } else if (minPen === topPen) {
      ny = -1;
      overlap = topPen + ball.radius;
    } else {
      ny = 1;
      overlap = bottomPen + ball.radius;
    }
  }

  // Separa el balón del cuerpo del jugador.
  ball.x += nx * (overlap + 0.5);
  ball.y += ny * (overlap + 0.5);

  const incomingSpeed = Math.hypot(ball.vx, ball.vy);

  if (Math.abs(nx) >= Math.abs(ny)) {
    // Impacto frontal/lateral: deflexión según punto relativo en Y.
    const centerY = rect.y + rect.height / 2;
    const relY = clamp((ball.y - centerY) / (rect.height / 2), -1, 1);
    const maxAngle = (52 * Math.PI) / 180;
    const bounceAngle = relY * maxAngle;

    const baseSpeed = Math.max(
      BALL_CONFIG.MIN_HIT_SPEED,
      Math.min(BALL_CONFIG.MAX_SPEED, incomingSpeed * 0.9 + Math.hypot(rect.vx, rect.vy) * 0.35 + 85)
    );

    const dirX = nx >= 0 ? 1 : -1;
    ball.vx = dirX * baseSpeed * Math.cos(bounceAngle) + rect.vx * BALL_CONFIG.MOMENTUM_TRANSFER;
    ball.vy = baseSpeed * Math.sin(bounceAngle) + rect.vy * BALL_CONFIG.MOMENTUM_TRANSFER;

    // Garantiza que el balón salga alejándose del jugador aunque éste se mueva hacia atrás.
    if (Math.sign(ball.vx) !== dirX || Math.abs(ball.vx) < 110) {
      ball.vx = dirX * Math.max(150, Math.abs(ball.vx));
    }
  } else {
    // Impacto en borde superior o inferior del jugador.
    const dot = ball.vx * nx + ball.vy * ny;
    if (dot < 0) {
      ball.vx -= 1.85 * dot * nx;
      ball.vy -= 1.85 * dot * ny;
    }
    ball.vx += rect.vx * (BALL_CONFIG.MOMENTUM_TRANSFER * 0.8);
    ball.vy += rect.vy * (BALL_CONFIG.MOMENTUM_TRANSFER * 0.8);

    const minOut = 140;
    if (ball.vy * ny < minOut) {
      ball.vy = ny * minOut;
    }
  }

  clampBallSpeed(ball);
  return { hit: true, impactX: closestX, impactY: closestY };
}

/**
 * Resuelve colisión Círculo vs Círculo (balón contra los postes de las porterías).
 * @param {{ x: number, y: number, vx: number, vy: number, radius: number }} ball
 * @param {number} postX
 * @param {number} postY
 * @param {number} postRadius
 * @returns {boolean}
 */
export function resolveCirclePostCollision(ball, postX, postY, postRadius = FIELD.POST_RADIUS) {
  const dx = ball.x - postX;
  const dy = ball.y - postY;
  const minDist = ball.radius + postRadius;
  const distSq = dx * dx + dy * dy;

  if (distSq >= minDist * minDist) return false;

  const dist = Math.sqrt(distSq) || 0.001;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = minDist - dist;

  ball.x += nx * (overlap + 0.5);
  ball.y += ny * (overlap + 0.5);

  const dot = ball.vx * nx + ball.vy * ny;
  if (dot < 0) {
    ball.vx -= (1 + BALL_CONFIG.POST_RESTITUTION) * dot * nx;
    ball.vy -= (1 + BALL_CONFIG.POST_RESTITUTION) * dot * ny;
  }

  clampBallSpeed(ball);
  return true;
}

const GOAL_POSTS = [
  { x: FIELD.LEFT, y: FIELD.GOAL_TOP },
  { x: FIELD.LEFT, y: FIELD.GOAL_BOTTOM },
  { x: FIELD.RIGHT, y: FIELD.GOAL_TOP },
  { x: FIELD.RIGHT, y: FIELD.GOAL_BOTTOM },
];

/**
 * Resuelve límites de la cancha, postes, redes internas y detecta goles.
 * @param {{ x: number, y: number, vx: number, vy: number, radius: number }} ball
 * @param {boolean} allowGoalDetection
 * @returns {{ wallHit: boolean, postHit: boolean, scoredBy: 0|1|2 }}
 */
export function resolveFieldAndGoalCollisions(ball, allowGoalDetection = true) {
  const r = ball.radius;
  let wallHit = false;
  let postHit = false;
  let scoredBy = 0;

  // 1. Postes circulares de las porterías (evita atascamientos en esquinas de arcos).
  for (const post of GOAL_POSTS) {
    if (resolveCirclePostCollision(ball, post.x, post.y, FIELD.POST_RADIUS)) {
      postHit = true;
    }
  }

  // 2. Bandas superior e inferior de la cancha.
  if (ball.y - r < FIELD.TOP) {
    ball.y = FIELD.TOP + r;
    if (ball.vy < 0) {
      ball.vy = -ball.vy * BALL_CONFIG.WALL_RESTITUTION;
      wallHit = true;
    }
  } else if (ball.y + r > FIELD.BOTTOM) {
    ball.y = FIELD.BOTTOM - r;
    if (ball.vy > 0) {
      ball.vy = -ball.vy * BALL_CONFIG.WALL_RESTITUTION;
      wallHit = true;
    }
  }

  const inGoalY = ball.y > FIELD.GOAL_TOP && ball.y < FIELD.GOAL_BOTTOM;

  // 3. Línea de fondo izquierda y red izquierda.
  if (!inGoalY) {
    if (ball.x - r < FIELD.LEFT) {
      ball.x = FIELD.LEFT + r;
      if (ball.vx < 0) {
        ball.vx = -ball.vx * BALL_CONFIG.WALL_RESTITUTION;
        wallHit = true;
      }
    }
  } else if (ball.x < FIELD.LEFT) {
    // Dentro del arco izquierdo: contener contra laterales y fondo de la red.
    if (ball.y - r < FIELD.GOAL_TOP) {
      ball.y = FIELD.GOAL_TOP + r;
      if (ball.vy < 0) ball.vy = -ball.vy * BALL_CONFIG.NET_RESTITUTION;
    } else if (ball.y + r > FIELD.GOAL_BOTTOM) {
      ball.y = FIELD.GOAL_BOTTOM - r;
      if (ball.vy > 0) ball.vy = -ball.vy * BALL_CONFIG.NET_RESTITUTION;
    }

    const backNetLeft = FIELD.LEFT - FIELD.GOAL_DEPTH + r;
    if (ball.x < backNetLeft) {
      ball.x = backNetLeft;
      if (ball.vx < 0) ball.vx = -ball.vx * BALL_CONFIG.NET_RESTITUTION;
    }
  }

  // 4. Línea de fondo derecha y red derecha.
  if (!inGoalY) {
    if (ball.x + r > FIELD.RIGHT) {
      ball.x = FIELD.RIGHT - r;
      if (ball.vx > 0) {
        ball.vx = -ball.vx * BALL_CONFIG.WALL_RESTITUTION;
        wallHit = true;
      }
    }
  } else if (ball.x > FIELD.RIGHT) {
    if (ball.y - r < FIELD.GOAL_TOP) {
      ball.y = FIELD.GOAL_TOP + r;
      if (ball.vy < 0) ball.vy = -ball.vy * BALL_CONFIG.NET_RESTITUTION;
    } else if (ball.y + r > FIELD.GOAL_BOTTOM) {
      ball.y = FIELD.GOAL_BOTTOM - r;
      if (ball.vy > 0) ball.vy = -ball.vy * BALL_CONFIG.NET_RESTITUTION;
    }

    const backNetRight = FIELD.RIGHT + FIELD.GOAL_DEPTH - r;
    if (ball.x > backNetRight) {
      ball.x = backNetRight;
      if (ball.vx > 0) ball.vx = -ball.vx * BALL_CONFIG.NET_RESTITUTION;
    }
  }

  // 5. Detección precisa de gol cuando el balón cruza completamente la línea de gol.
  if (allowGoalDetection && inGoalY) {
    if (ball.x + r < FIELD.LEFT) {
      scoredBy = 2;
    } else if (ball.x - r > FIELD.RIGHT) {
      scoredBy = 1;
    }
  }

  return { wallHit, postHit, scoredBy };
}

/**
 * Aplica fricción independiente del framerate al balón.
 * @param {{ vx: number, vy: number }} ball
 * @param {number} dt
 */
export function applyBallFriction(ball, dt) {
  const factor = Math.pow(BALL_CONFIG.DAMPING_PER_SEC, dt);
  ball.vx *= factor;
  ball.vy *= factor;

  if (Math.hypot(ball.vx, ball.vy) < BALL_CONFIG.STOP_THRESHOLD) {
    ball.vx = 0;
    ball.vy = 0;
  }
}
