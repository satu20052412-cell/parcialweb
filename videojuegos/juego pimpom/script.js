/* ========================================================
   PIXEL XMAS PONG 2D - EDICIÓN NAVIDEÑA
   Físicas retro, nieve pixelada y campanas navideñas
   ======================================================== */

// --- CONFIGURACIÓN Y CONSTANTES ---
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 500;
const WINNING_SCORE = 7;

// Colores Navideños
const COLOR_SANTA_RED = '#d90429';
const COLOR_SANTA_LIGHT = '#ef233c';
const COLOR_ELF_GREEN = '#2d6a4f';
const COLOR_ELF_LIGHT = '#52b788';
const COLOR_GOLD = '#ffd166';
const COLOR_SNOW = '#ffffff';
const COLOR_ICE = '#90e0ef';

// --- ELEMENTOS DEL DOM ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const mainMenu = document.getElementById('mainMenu');
const pauseMenu = document.getElementById('pauseMenu');
const gameOverMenu = document.getElementById('gameOverMenu');
const winnerText = document.getElementById('winnerText');
const finalScoreText = document.getElementById('finalScoreText');
const diffSelect = document.getElementById('diffSelect');
const muteBtn = document.getElementById('muteBtn');

const btn1Player = document.getElementById('btn1Player');
const btn2Players = document.getElementById('btn2Players');
const btnResume = document.getElementById('btnResume');
const btnQuit = document.getElementById('btnQuit');
const btnPlayAgain = document.getElementById('btnPlayAgain');
const btnBackMenu = document.getElementById('btnBackMenu');

// --- SISTEMA DE AUDIO RETRO 8-BIT: CASCABELES Y VILLANCICOS ---
let audioCtx = null;
let soundEnabled = true;

function initAudio() {
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  } catch (e) {
    console.warn('Audio no inicializado:', e);
  }
}

window.addEventListener('click', initAudio, { once: true });
window.addEventListener('keydown', initAudio, { once: true });

// Tono campana navideña / cascabel
function playBellTone(freq, duration = 0.12, volume = 0.15) {
  if (!soundEnabled) return;
  initAudio();
  if (!audioCtx || audioCtx.state !== 'running') return;

  try {
    const now = audioCtx.currentTime;
    
    // Oscilador principal
    const osc1 = audioCtx.createOscillator();
    const gain1 = audioCtx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    // Armónico metálico tipo campanita
    const osc2 = audioCtx.createOscillator();
    const gain2 = audioCtx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.76, now);

    gain1.gain.setValueAtTime(volume, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + duration);

    gain2.gain.setValueAtTime(volume * 0.45, now);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.7);

    osc1.connect(gain1);
    osc2.connect(gain2);
    gain1.connect(audioCtx.destination);
    gain2.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration);
    osc2.stop(now + duration);
  } catch (e) {}
}

// Melodías y efectos festivos
const Sounds = {
  // Cascabel agudo al golpear la paleta
  paddle: () => {
    playBellTone(1046.5, 0.14, 0.16); // Do6
    setTimeout(() => playBellTone(1318.5, 0.1, 0.12), 30); // Mi6
  },
  // Rebote cristalino en las paredes de hielo
  wall: () => {
    playBellTone(783.99, 0.08, 0.12); // Sol5
  },
  // "Jingle Bells" al anotar gol (Mi, Mi, Mi!)
  score: () => {
    const e5 = 659.25;
    const g5 = 783.99;
    playBellTone(e5, 0.12, 0.18);
    setTimeout(() => playBellTone(e5, 0.12, 0.18), 140);
    setTimeout(() => playBellTone(e5, 0.22, 0.2), 280);
    setTimeout(() => playBellTone(g5, 0.28, 0.22), 480);
  },
  // Fanfarria navideña victoriosa
  win: () => {
    // Frase de "We Wish You a Merry Christmas"
    const melody = [
      { f: 587.33, d: 0.2 },  // Re5
      { f: 783.99, d: 0.2 },  // Sol5
      { f: 783.99, d: 0.15 }, // Sol5
      { f: 880.00, d: 0.18 }, // La5
      { f: 783.99, d: 0.18 }, // Sol5
      { f: 739.99, d: 0.18 }, // Fa#5
      { f: 659.25, d: 0.35 }  // Mi5
    ];
    let timeOffset = 0;
    melody.forEach((note) => {
      setTimeout(() => playBellTone(note.f, note.d, 0.22), timeOffset);
      timeOffset += note.d * 1000 + 40;
    });
  },
  click: () => playBellTone(987.77, 0.06, 0.12)
};

// Alternar Sonido
muteBtn.addEventListener('click', (e) => {
  if (e.target.blur) e.target.blur();
  soundEnabled = !soundEnabled;
  muteBtn.textContent = soundEnabled ? '🔔 SONIDO: ON' : '🔕 SONIDO: OFF';
  Sounds.click();
});

// --- ESTADOS DEL JUEGO ---
const GameState = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  ROUND_DELAY: 'ROUND_DELAY',
  GAME_OVER: 'GAME_OVER'
};

let currentState = GameState.MENU;
let gameMode = '1P';
let difficulty = 'medium';
let score1 = 0;
let score2 = 0;
let serveTimer = 0;
let screenShake = 0;
let frameCount = 0;

// Sistema de partículas y copos de nieve
let particles = [];
let ballTrail = [];
let snowflakes = [];

// Inicializar copos de nieve decorativos de fondo
function initSnowflakes(count = 50) {
  snowflakes = [];
  for (let i = 0; i < count; i++) {
    snowflakes.push({
      x: Math.random() * CANVAS_WIDTH,
      y: Math.random() * CANVAS_HEIGHT,
      size: Math.random() > 0.6 ? 3 : 2,
      speedY: 0.6 + Math.random() * 1.4,
      speedX: (Math.random() - 0.5) * 0.4,
      sway: Math.random() * Math.PI * 2,
      opacity: 0.3 + Math.random() * 0.5
    });
  }
}
initSnowflakes();

// --- ENTRADA DE TECLADO Y RATÓN ---
const keys = {
  w: false,
  s: false,
  ArrowUp: false,
  ArrowDown: false
};

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
    e.preventDefault();
  }

  if (e.key === 'w' || e.key === 'W') keys.w = true;
  if (e.key === 's' || e.key === 'S') keys.s = true;
  if (e.key === 'ArrowUp') keys.ArrowUp = true;
  if (e.key === 'ArrowDown') keys.ArrowDown = true;

  if (e.code === 'Space' || e.key === 'p' || e.key === 'P') {
    togglePause();
  }

  if (e.key === 'r' || e.key === 'R') {
    if (currentState === GameState.PLAYING || currentState === GameState.ROUND_DELAY) {
      resetBall();
    }
  }

  if (e.key === 'm' || e.key === 'M') {
    muteBtn.click();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'w' || e.key === 'W') keys.w = false;
  if (e.key === 's' || e.key === 'S') keys.s = false;
  if (e.key === 'ArrowUp') keys.ArrowUp = false;
  if (e.key === 'ArrowDown') keys.ArrowDown = false;
});

// Control táctil / ratón en modo 1 Jugador
canvas.addEventListener('mousemove', (e) => {
  if (currentState !== GameState.PLAYING && currentState !== GameState.ROUND_DELAY) return;
  if (gameMode !== '1P') return;

  const rect = canvas.getBoundingClientRect();
  const scaleY = CANVAS_HEIGHT / rect.height;
  const mouseY = (e.clientY - rect.top) * scaleY;
  
  paddle1.y = mouseY - paddle1.height / 2;
  clampPaddle(paddle1);
});

// --- ENTIDADES: SANTA Y DUENDE / GRINCH ---

// Paleta 1 (Santa Claus - Rojo y Blanco con Cinturón)
const paddle1 = {
  x: 24,
  y: CANVAS_HEIGHT / 2 - 42,
  width: 16,
  height: 84,
  speed: 7.2,
  type: 'santa',
  vy: 0
};

// Paleta 2 (Duende Navideño o Grinch - Verde y Dorado)
const paddle2 = {
  x: CANVAS_WIDTH - 24 - 16,
  y: CANVAS_HEIGHT / 2 - 42,
  width: 16,
  height: 84,
  speed: 7.2,
  type: 'elf',
  vy: 0
};

// Pelota: Esfera Navideña / Bola de Nieve
const ball = {
  x: CANVAS_WIDTH / 2 - 7,
  y: CANVAS_HEIGHT / 2 - 7,
  size: 14,
  vx: 0,
  vy: 0,
  speed: 6.5,
  baseSpeed: 6.5,
  maxSpeed: 14.5,
  color: COLOR_GOLD
};

function clampPaddle(paddle) {
  if (paddle.y < 8) paddle.y = 8;
  if (paddle.y + paddle.height > CANVAS_HEIGHT - 8) {
    paddle.y = CANVAS_HEIGHT - 8 - paddle.height;
  }
}

// Reiniciar saque
function resetBall(direction = null) {
  ball.x = CANVAS_WIDTH / 2 - ball.size / 2;
  ball.y = CANVAS_HEIGHT / 2 - ball.size / 2;
  ball.speed = ball.baseSpeed;
  ballTrail = [];

  const dirX = direction !== null ? direction : (Math.random() > 0.5 ? 1 : -1);
  const angle = (Math.random() * 0.7 - 0.35);

  ball.vx = dirX * ball.speed * Math.cos(angle);
  ball.vy = ball.speed * Math.sin(angle);

  currentState = GameState.ROUND_DELAY;
  serveTimer = 45;
}

// Iniciar partida
function startMatch(mode) {
  gameMode = mode;
  difficulty = diffSelect.value;
  score1 = 0;
  score2 = 0;
  particles = [];
  ballTrail = [];

  paddle1.y = CANVAS_HEIGHT / 2 - paddle1.height / 2;
  paddle2.y = CANVAS_HEIGHT / 2 - paddle2.height / 2;

  mainMenu.classList.add('hidden');
  pauseMenu.classList.add('hidden');
  gameOverMenu.classList.add('hidden');

  initAudio();
  Sounds.click();
  resetBall();
}

function togglePause() {
  if (currentState === GameState.PLAYING || currentState === GameState.ROUND_DELAY) {
    currentState = GameState.PAUSED;
    pauseMenu.classList.remove('hidden');
    Sounds.click();
  } else if (currentState === GameState.PAUSED) {
    currentState = GameState.PLAYING;
    pauseMenu.classList.add('hidden');
    Sounds.click();
  }
}

function returnToMenu() {
  currentState = GameState.MENU;
  pauseMenu.classList.add('hidden');
  gameOverMenu.classList.add('hidden');
  mainMenu.classList.remove('hidden');
  Sounds.click();
}

// --- PARTÍCULAS NAVIDEÑAS Y ESTRELLAS ---
function spawnParticles(x, y, colors, count = 12) {
  const colorList = Array.isArray(colors) ? colors : [colors];
  for (let i = 0; i < count; i++) {
    const speed = 1.5 + Math.random() * 4.5;
    const angle = Math.random() * Math.PI * 2;
    const chosenColor = colorList[Math.floor(Math.random() * colorList.length)];
    particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: Math.random() > 0.5 ? 4 : 3,
      isStar: Math.random() > 0.6,
      color: chosenColor,
      life: 1.0,
      decay: 0.025 + Math.random() * 0.03
    });
  }
}

function updateSnowflakes() {
  for (const flake of snowflakes) {
    flake.y += flake.speedY;
    flake.sway += 0.03;
    flake.x += Math.sin(flake.sway) * 0.5 + flake.speedX;

    // Reaparecer arriba al salir por el fondo
    if (flake.y > CANVAS_HEIGHT) {
      flake.y = -5;
      flake.x = Math.random() * CANVAS_WIDTH;
    }
    if (flake.x < 0) flake.x = CANVAS_WIDTH;
    if (flake.x > CANVAS_WIDTH) flake.x = 0;
  }
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= p.decay;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

function drawParticles() {
  for (const p of particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life);
    if (p.isStar) {
      // Pequeña estrella de 5 píxeles en cruz
      ctx.fillRect(Math.floor(p.x) - 1, Math.floor(p.y), 3, 1);
      ctx.fillRect(Math.floor(p.x), Math.floor(p.y) - 1, 1, 3);
    } else {
      ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
    }
  }
  ctx.globalAlpha = 1.0;
}

// --- ACTUALIZACIÓN DE FÍSICA Y LÓGICA ---
function checkCollision(ballRect, paddleRect) {
  return (
    ballRect.x < paddleRect.x + paddleRect.width &&
    ballRect.x + ballRect.size > paddleRect.x &&
    ballRect.y < paddleRect.y + paddleRect.height &&
    ballRect.y + ballRect.size > paddleRect.y
  );
}

// IA de Duende / Grinch
function updateAI() {
  let targetY = ball.y - paddle2.height / 2 + ball.size / 2;
  let aiSpeed = 5.2;

  if (difficulty === 'easy') {
    aiSpeed = 3.6; // Rodolfo
    if (ball.vx < 0) {
      targetY = CANVAS_HEIGHT / 2 - paddle2.height / 2;
    }
  } else if (difficulty === 'medium') {
    aiSpeed = 5.3; // Duende
    if (ball.vx < 0) {
      targetY = CANVAS_HEIGHT / 2 - paddle2.height / 2;
    }
  } else if (difficulty === 'hard') {
    aiSpeed = 7.0; // Grinch veloz
    if (ball.vx > 0) {
      targetY = ball.y - paddle2.height / 2 + ball.size / 2;
    } else {
      targetY = CANVAS_HEIGHT / 2 - paddle2.height / 2;
    }
  }

  const diffY = targetY - paddle2.y;
  if (Math.abs(diffY) > 5) {
    paddle2.y += Math.sign(diffY) * Math.min(aiSpeed, Math.abs(diffY));
  }
  clampPaddle(paddle2);
}

function update() {
  frameCount++;
  if (screenShake > 0) {
    screenShake *= 0.85;
    if (screenShake < 0.2) screenShake = 0;
  }

  updateSnowflakes();
  updateParticles();

  if (currentState === GameState.ROUND_DELAY) {
    serveTimer--;
    if (serveTimer <= 0) {
      currentState = GameState.PLAYING;
    }
    return;
  }

  if (currentState !== GameState.PLAYING) return;

  // Registrar estela de la esfera
  ballTrail.push({ x: ball.x, y: ball.y });
  if (ballTrail.length > 5) {
    ballTrail.shift();
  }

  // 1. Movimiento Santa (P1)
  let p1Move = 0;
  if (keys.w || (gameMode === '1P' && keys.ArrowUp)) p1Move -= 1;
  if (keys.s || (gameMode === '1P' && keys.ArrowDown)) p1Move += 1;
  if (p1Move !== 0) {
    paddle1.vy = p1Move * paddle1.speed;
    paddle1.y += paddle1.vy;
    clampPaddle(paddle1);
  }

  // 2. Movimiento Elfo (P2 / CPU)
  if (gameMode === '2P') {
    let p2Move = 0;
    if (keys.ArrowUp) p2Move -= 1;
    if (keys.ArrowDown) p2Move += 1;
    paddle2.vy = p2Move * paddle2.speed;
    paddle2.y += paddle2.vy;
    clampPaddle(paddle2);
  } else {
    updateAI();
  }

  // 3. Físicas de la Esfera Navideña
  ball.x += ball.vx;
  ball.y += ball.vy;

  // 4. Colisiones con bordes helados superior e inferior
  if (ball.y <= 10) {
    ball.y = 10;
    ball.vy = Math.abs(ball.vy);
    Sounds.wall();
    spawnParticles(ball.x, ball.y, [COLOR_SNOW, COLOR_ICE], 8);
  } else if (ball.y + ball.size >= CANVAS_HEIGHT - 10) {
    ball.y = CANVAS_HEIGHT - 10 - ball.size;
    ball.vy = -Math.abs(ball.vy);
    Sounds.wall();
    spawnParticles(ball.x, ball.y + ball.size, [COLOR_SNOW, COLOR_ICE], 8);
  }

  // 5. Colisión con Santa (Paleta Izquierda)
  if (ball.vx < 0 && checkCollision(ball, paddle1)) {
    const paddleCenter = paddle1.y + paddle1.height / 2;
    const ballCenter = ball.y + ball.size / 2;
    let impactFactor = (ballCenter - paddleCenter) / (paddle1.height / 2);
    impactFactor = Math.max(-1, Math.min(1, impactFactor));

    ball.speed = Math.min(ball.speed + 0.35, ball.maxSpeed);

    const maxAngle = (55 * Math.PI) / 180;
    const bounceAngle = impactFactor * maxAngle;

    ball.vx = ball.speed * Math.cos(bounceAngle);
    ball.vy = ball.speed * Math.sin(bounceAngle);

    ball.x = paddle1.x + paddle1.width;

    screenShake = 3;
    Sounds.paddle();
    spawnParticles(ball.x, ball.y + ball.size / 2, [COLOR_SANTA_RED, COLOR_SNOW, COLOR_GOLD], 14);
  }

  // 6. Colisión con Elfo / CPU (Paleta Derecha)
  if (ball.vx > 0 && checkCollision(ball, paddle2)) {
    const paddleCenter = paddle2.y + paddle2.height / 2;
    const ballCenter = ball.y + ball.size / 2;
    let impactFactor = (ballCenter - paddleCenter) / (paddle2.height / 2);
    impactFactor = Math.max(-1, Math.min(1, impactFactor));

    ball.speed = Math.min(ball.speed + 0.35, ball.maxSpeed);

    const maxAngle = (55 * Math.PI) / 180;
    const bounceAngle = impactFactor * maxAngle;

    ball.vx = -ball.speed * Math.cos(bounceAngle);
    ball.vy = ball.speed * Math.sin(bounceAngle);

    ball.x = paddle2.x - ball.size;

    screenShake = 3;
    Sounds.paddle();
    spawnParticles(ball.x + ball.size, ball.y + ball.size / 2, [COLOR_ELF_GREEN, COLOR_ELF_LIGHT, COLOR_GOLD], 14);
  }

  // 7. Puntuación / Regalo Conseguido
  // Gol para Elfo / CPU
  if (ball.x + ball.size < 0) {
    score2++;
    Sounds.score();
    screenShake = 7;
    spawnParticles(0, ball.y, [COLOR_ELF_GREEN, COLOR_GOLD, COLOR_SNOW], 22);
    checkMatchWinner(-1);
  }
  // Gol para Santa
  else if (ball.x > CANVAS_WIDTH) {
    score1++;
    Sounds.score();
    screenShake = 7;
    spawnParticles(CANVAS_WIDTH, ball.y, [COLOR_SANTA_RED, COLOR_GOLD, COLOR_SNOW], 22);
    checkMatchWinner(1);
  }
}

function checkMatchWinner(lastScorerDirection) {
  if (score1 >= WINNING_SCORE || score2 >= WINNING_SCORE) {
    currentState = GameState.GAME_OVER;
    Sounds.win();

    let winnerMsg = '';
    if (gameMode === '1P') {
      winnerMsg = score1 >= WINNING_SCORE ? '🎅 ¡HAS GANADO EL TORNEO!' : '🧝 ¡EL OPONENTE GANA EL TORNEO!';
    } else {
      winnerMsg = score1 >= WINNING_SCORE ? '🎅 ¡SANTA GANA LA PARTIDA!' : '🧝 ¡ELFO GANA LA PARTIDA!';
    }

    winnerText.textContent = winnerMsg;
    finalScoreText.textContent = `Regalos Finales: ${score1} - ${score2}`;
    gameOverMenu.classList.remove('hidden');
  } else {
    resetBall(-lastScorerDirection);
  }
}

// --- DIBUJADO RETRO NAVIDEÑO PIXEL ART ---

// Fondo con nieve que cae
function drawSnow() {
  ctx.fillStyle = COLOR_SNOW;
  for (const flake of snowflakes) {
    ctx.globalAlpha = flake.opacity;
    ctx.fillRect(Math.floor(flake.x), Math.floor(flake.y), flake.size, flake.size);
  }
  ctx.globalAlpha = 1.0;
}

// Bordes superior e inferior nevados (Carámbanos / Nieve)
function drawIceBorders() {
  ctx.fillStyle = '#0f2438';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 8);
  ctx.fillRect(0, CANVAS_HEIGHT - 8, CANVAS_WIDTH, 8);

  ctx.fillStyle = COLOR_SNOW;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 3);
  ctx.fillRect(0, CANVAS_HEIGHT - 3, CANVAS_WIDTH, 3);

  // Pequeños carámbanos pixelados
  ctx.fillStyle = COLOR_ICE;
  for (let x = 12; x < CANVAS_WIDTH; x += 36) {
    ctx.fillRect(x, 3, 4, 3);
    ctx.fillRect(x + 1, 6, 2, 2);
  }
}

// Guirnalda de luces navideñas parpadeantes en la red central
function drawChristmasNet() {
  const lightColors = [COLOR_SANTA_RED, COLOR_ELF_LIGHT, COLOR_GOLD, COLOR_ICE];
  const netWidth = 4;
  const segmentHeight = 10;
  const gap = 12;
  const x = CANVAS_WIDTH / 2 - netWidth / 2;

  // Cable oscuro
  ctx.fillStyle = '#102217';
  ctx.fillRect(x + 1, 8, 2, CANVAS_HEIGHT - 16);

  // Focos de colores que alternan brillo
  let colorIdx = Math.floor(frameCount / 25);
  for (let y = 14; y < CANVAS_HEIGHT - 14; y += segmentHeight + gap) {
    const bulbColor = lightColors[(colorIdx++) % lightColors.length];
    ctx.fillStyle = bulbColor;
    // Bombilla pixelada
    ctx.fillRect(x - 1, y, 6, 6);
    // Brillo central
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 1, y + 1, 2, 2);
  }
}

// Marcador con tema de regalos
function drawScoreboard() {
  ctx.font = '28px "Press Start 2P", monospace';
  ctx.textAlign = 'center';

  // Marcador Santa (Rojo)
  ctx.fillStyle = COLOR_SANTA_LIGHT;
  ctx.fillText(score1.toString(), CANVAS_WIDTH / 2 - 80, 56);

  // Marcador Elfo/CPU (Verde)
  ctx.fillStyle = COLOR_ELF_LIGHT;
  ctx.fillText(score2.toString(), CANVAS_WIDTH / 2 + 80, 56);

  // Etiquetas de nombres
  ctx.font = '9px "Press Start 2P", monospace';
  ctx.fillStyle = '#ffe6a7';
  ctx.fillText('🎅 SANTA', CANVAS_WIDTH / 2 - 80, 78);
  ctx.fillText(gameMode === '1P' ? '🧝 CPU' : '🧝 ELFO', CANVAS_WIDTH / 2 + 80, 78);
}

// Dibujar Paleta de Santa (Rayas rojas y blancas, cinturón y hebilla dorada)
function drawSantaPaddle(p) {
  const px = Math.floor(p.x);
  const py = Math.floor(p.y);

  // Base roja
  ctx.fillStyle = COLOR_SANTA_RED;
  ctx.fillRect(px, py, p.width, p.height);

  // Rayas blancas estilo bastón de caramelo
  ctx.fillStyle = COLOR_SNOW;
  for (let y = py; y < py + p.height; y += 14) {
    ctx.fillRect(px, y, p.width, 4);
  }

  // Cinturón negro central
  const beltY = py + Math.floor(p.height / 2) - 6;
  ctx.fillStyle = '#111111';
  ctx.fillRect(px, beltY, p.width, 12);

  // Hebilla dorada
  ctx.fillStyle = COLOR_GOLD;
  ctx.fillRect(px + 2, beltY + 2, p.width - 4, 8);
  ctx.fillStyle = '#111111';
  ctx.fillRect(px + 5, beltY + 4, p.width - 10, 4);

  // Pompón de nieve superior
  ctx.fillStyle = COLOR_SNOW;
  ctx.fillRect(px + 3, py - 3, p.width - 6, 3);
}

// Dibujar Paleta de Elfo / Grinch (Verde pino, detalles dorados y cuello festivo)
function drawElfPaddle(p) {
  const px = Math.floor(p.x);
  const py = Math.floor(p.y);

  // Base verde pino
  ctx.fillStyle = COLOR_ELF_GREEN;
  ctx.fillRect(px, py, p.width, p.height);

  // Rayas verde lima festivo
  ctx.fillStyle = COLOR_ELF_LIGHT;
  for (let y = py; y < py + p.height; y += 14) {
    ctx.fillRect(px, y, p.width, 4);
  }

  // Cuello / Faja festiva roja
  const beltY = py + Math.floor(p.height / 2) - 6;
  ctx.fillStyle = COLOR_SANTA_RED;
  ctx.fillRect(px, beltY, p.width, 12);

  // Cascabel dorado central
  ctx.fillStyle = COLOR_GOLD;
  ctx.fillRect(px + 4, beltY + 3, p.width - 8, 6);

  // Punta de gorrito elfo superior
  ctx.fillStyle = COLOR_GOLD;
  ctx.fillRect(px + 4, py - 3, p.width - 8, 3);
}

// Dibujar Esfera Navideña con brillo y argolla
function drawChristmasBall() {
  const bx = Math.floor(ball.x);
  const by = Math.floor(ball.y);

  // Estela de chispas
  for (let i = 0; i < ballTrail.length; i++) {
    const pos = ballTrail[i];
    const alpha = (i + 1) / (ballTrail.length * 2.2);
    ctx.fillStyle = `rgba(255, 209, 102, ${alpha})`;
    ctx.fillRect(Math.floor(pos.x), Math.floor(pos.y), ball.size, ball.size);
  }

  // Argolla metálica plateada de la esfera
  ctx.fillStyle = '#d8e2dc';
  ctx.fillRect(bx + Math.floor(ball.size / 2) - 2, by - 3, 4, 3);

  // Cuerpo de la esfera navideña (Dorado brillante)
  ctx.fillStyle = ball.color;
  ctx.fillRect(bx, by, ball.size, ball.size);

  // Franja decorativa roja central
  ctx.fillStyle = COLOR_SANTA_RED;
  ctx.fillRect(bx, by + Math.floor(ball.size / 2) - 1, ball.size, 3);

  // Brillo reflejo blanco
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bx + 2, by + 2, 3, 3);
}

// Renderizado general
function render() {
  ctx.save();

  // Screen Shake en impactos y goles
  if (screenShake > 0) {
    const shakeX = (Math.random() - 0.5) * screenShake * 2;
    const shakeY = (Math.random() - 0.5) * screenShake * 2;
    ctx.translate(shakeX, shakeY);
  }

  // Fondo noche invernal
  ctx.fillStyle = '#080e18';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Nieve de fondo
  drawSnow();

  // Elementos de la cancha
  drawIceBorders();
  drawChristmasNet();
  drawScoreboard();

  // Paletas navideñas y Esfera
  drawSantaPaddle(paddle1);
  drawElfPaddle(paddle2);
  drawChristmasBall();

  // Partículas y chispas
  drawParticles();

  // Indicador de saque
  if (currentState === GameState.ROUND_DELAY) {
    ctx.font = '12px "Press Start 2P", monospace';
    ctx.fillStyle = COLOR_GOLD;
    ctx.textAlign = 'center';
    ctx.fillText('❄️ ¡LISTO PARA EL SAQUE! ❄️', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 30);
  }

  ctx.restore();
}

function gameLoop() {
  update();
  render();
  requestAnimationFrame(gameLoop);
}

// --- ASIGNACIÓN DE BOTONES ---
function blurActiveElement() {
  if (document.activeElement && document.activeElement.blur) {
    document.activeElement.blur();
  }
}

btn1Player.addEventListener('click', () => {
  blurActiveElement();
  startMatch('1P');
});

btn2Players.addEventListener('click', () => {
  blurActiveElement();
  startMatch('2P');
});

btnResume.addEventListener('click', () => {
  blurActiveElement();
  togglePause();
});

btnQuit.addEventListener('click', () => {
  blurActiveElement();
  returnToMenu();
});

btnPlayAgain.addEventListener('click', () => {
  blurActiveElement();
  startMatch(gameMode);
});

btnBackMenu.addEventListener('click', () => {
  blurActiveElement();
  returnToMenu();
});

// Arrancar el juego
requestAnimationFrame(gameLoop);
