import { CANVAS_HEIGHT, CANVAS_WIDTH, FIELD, GameState } from './constants.js';

/**
 * Renderizador 2D estilo Atari retro-futurista.
 * Recibe el snapshot del motor sin modificar lógica ni física.
 */
export class GameRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  /**
   * Dibuja un frame completo usando el estado actual de solo lectura.
   * @param {ReturnType<import('./engine.js').GameEngine['getSnapshot']>} snapshot
   */
  render(snapshot) {
    const { ctx } = this;
    ctx.save();

    if (snapshot.screenShake > 0) {
      const sx = (Math.random() - 0.5) * snapshot.screenShake * 2;
      const sy = (Math.random() - 0.5) * snapshot.screenShake * 2;
      ctx.translate(sx, sy);
    }

    this.drawPitch();
    this.drawGoals();
    this.drawPlayer(snapshot.team1.keeper, '#e60039', '#ff5277', 'GK');
    this.drawPlayer(snapshot.team1.striker, '#ff1a40', '#ffffff', '9');
    this.drawPlayer(snapshot.team2.keeper, '#4ecdc4', '#a8f9ff', 'GK');
    this.drawPlayer(snapshot.team2.striker, '#72e6ff', '#ffffff', '10');
    this.drawBall(snapshot.ball, snapshot.ballTrail);
    this.drawParticles(snapshot.particles);

    if (snapshot.state === GameState.GOAL_SCORED) {
      this.drawGoalBanner(snapshot.lastScorer, snapshot.mode);
    }

    ctx.restore();
  }

  drawPitch() {
    const { ctx } = this;

    // Fondo profundo #08080a
    ctx.fillStyle = '#08080a';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Franjas retro sutiles de césped oscuro Atari
    const fieldW = FIELD.RIGHT - FIELD.LEFT;
    const fieldH = FIELD.BOTTOM - FIELD.TOP;
    const stripeCount = 10;
    const stripeW = fieldW / stripeCount;

    for (let i = 0; i < stripeCount; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#0d0d13' : '#101018';
      ctx.fillRect(FIELD.LEFT + i * stripeW, FIELD.TOP, stripeW + 0.5, fieldH);
    }

    // Líneas del campo
    ctx.strokeStyle = 'rgba(255, 26, 64, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(FIELD.LEFT, FIELD.TOP, fieldW, fieldH);

    // Línea de medio campo
    ctx.strokeStyle = 'rgba(225, 226, 230, 0.25)';
    ctx.beginPath();
    ctx.moveTo(FIELD.CENTER_X, FIELD.TOP);
    ctx.lineTo(FIELD.CENTER_X, FIELD.BOTTOM);
    ctx.stroke();

    // Círculo central y punto de saque
    ctx.beginPath();
    ctx.arc(FIELD.CENTER_X, FIELD.CENTER_Y, 62, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ff1a40';
    ctx.beginPath();
    ctx.arc(FIELD.CENTER_X, FIELD.CENTER_Y, 4, 0, Math.PI * 2);
    ctx.fill();

    // Áreas penales
    const boxW = 92;
    const boxH = 224;
    const boxTop = FIELD.CENTER_Y - boxH / 2;

    ctx.strokeStyle = 'rgba(255, 26, 64, 0.38)';
    ctx.strokeRect(FIELD.LEFT, boxTop, boxW, boxH);
    ctx.strokeStyle = 'rgba(114, 230, 255, 0.38)';
    ctx.strokeRect(FIELD.RIGHT - boxW, boxTop, boxW, boxH);
  }

  drawGoals() {
    const { ctx } = this;
    const goalH = FIELD.GOAL_BOTTOM - FIELD.GOAL_TOP;

    // Redes izquierda y derecha
    this.drawGoalNet(FIELD.LEFT - FIELD.GOAL_DEPTH, FIELD.GOAL_TOP, FIELD.GOAL_DEPTH, goalH, '#ff1a40');
    this.drawGoalNet(FIELD.RIGHT, FIELD.GOAL_TOP, FIELD.GOAL_DEPTH, goalH, '#72e6ff');

    // Postes circulares Atari
    const posts = [
      { x: FIELD.LEFT, y: FIELD.GOAL_TOP, color: '#ff1a40' },
      { x: FIELD.LEFT, y: FIELD.GOAL_BOTTOM, color: '#ff1a40' },
      { x: FIELD.RIGHT, y: FIELD.GOAL_TOP, color: '#72e6ff' },
      { x: FIELD.RIGHT, y: FIELD.GOAL_BOTTOM, color: '#72e6ff' },
    ];

    for (const post of posts) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(post.x, post.y, FIELD.POST_RADIUS, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = post.color;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  drawGoalNet(x, y, width, height, accentColor) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(15, 15, 22, 0.9)';
    ctx.fillRect(x, y, width, height);

    ctx.strokeStyle = 'rgba(225, 226, 230, 0.16)';
    ctx.lineWidth = 1;
    for (let gx = x + 6; gx < x + width; gx += 7) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + height);
      ctx.stroke();
    }
    for (let gy = y + 8; gy < y + height; gy += 10) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + width, gy);
      ctx.stroke();
    }

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
  }

  drawPlayer(player, primaryColor, accentColor, label) {
    const { ctx } = this;
    const px = Math.round(player.x);
    const py = Math.round(player.y);

    // Glow retro sutil
    ctx.save();
    ctx.shadowColor = primaryColor;
    ctx.shadowBlur = 10;

    // Cuerpo estilo paleta/jugador Atari
    ctx.fillStyle = primaryColor;
    ctx.fillRect(px, py, player.width, player.height);
    ctx.restore();

    // Franjas de uniforme retro
    ctx.fillStyle = accentColor;
    ctx.fillRect(px + 2, py + 4, player.width - 4, 4);
    ctx.fillRect(px + 2, py + player.height - 8, player.width - 4, 4);

    // Borde nítido
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, player.width - 1, player.height - 1);

    // Etiqueta dorsal
    ctx.fillStyle = '#08080a';
    ctx.font = '700 9px "Orbitron", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, px + player.width / 2, py + player.height / 2 + 0.5);
  }

  drawBall(ball, trail) {
    const { ctx } = this;

    // Estela del balón
    for (let i = 0; i < trail.length; i++) {
      const pos = trail[i];
      const alpha = ((i + 1) / trail.length) * 0.25;
      ctx.fillStyle = `rgba(255, 26, 64, ${alpha})`;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, ball.radius * (0.45 + (i / trail.length) * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }

    // Sombra suave
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.arc(ball.x + 2, ball.y + 3, ball.radius, 0, Math.PI * 2);
    ctx.fill();

    // Esfera principal Atari
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.spinAngle);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
    ctx.fill();

    // Patrón retro de gajos
    ctx.fillStyle = '#08080a';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.fillStyle = '#e60039';
    ctx.fillRect(-ball.radius + 1, -1.5, 3, 3);
    ctx.fillRect(ball.radius - 4, -1.5, 3, 3);

    ctx.strokeStyle = '#ff1a40';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  drawParticles(particles) {
    const { ctx } = this;
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  drawGoalBanner(scorer, mode) {
    const { ctx } = this;
    const label =
      scorer === 1
        ? '¡GOL DE J1 CARMESÍ!'
        : mode === '1p'
          ? '¡GOL DE LA MÁQUINA!'
          : '¡GOL DE J2 ACERO!';

    ctx.save();
    ctx.fillStyle = 'rgba(8, 8, 10, 0.86)';
    ctx.strokeStyle = scorer === 1 ? '#ff1a40' : '#72e6ff';
    ctx.lineWidth = 2;

    const boxW = 420;
    const boxH = 66;
    const boxX = (CANVAS_WIDTH - boxW) / 2;
    const boxY = (CANVAS_HEIGHT - boxH) / 2;

    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px "Orbitron", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    ctx.restore();
  }
}
