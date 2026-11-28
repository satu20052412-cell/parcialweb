import { AudioSystem } from './audio.js';
import { GameState } from './constants.js';
import { GameEngine } from './engine.js';
import { InputManager } from './input.js';
import { GameRenderer } from './renderer.js';
import { StorageManager } from './storage.js';

/**
 * Formatea segundos en formato MM:SS para el marcador del HUD.
 * @param {number} seconds
 * @returns {string}
 */
function formatTime(seconds) {
  const safe = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Renderiza el historial de partidas en la lista HTML indicada.
 * @param {HTMLUListElement} listEl
 * @param {Array<{ score: number, mode: string, date: string }>} history
 */
function renderHistoryList(listEl, history) {
  listEl.innerHTML = '';
  if (!history.length) {
    const emptyLi = document.createElement('li');
    emptyLi.className = 'history-empty';
    emptyLi.textContent = 'Sin partidas registradas todavía.';
    listEl.appendChild(emptyLi);
    return;
  }

  for (const item of history.slice(0, 5)) {
    const li = document.createElement('li');
    li.className = 'history-item';

    const left = document.createElement('span');
    left.textContent = `${item.mode.toUpperCase()} · ${item.date}`;

    const right = document.createElement('strong');
    right.textContent = `${item.score} PTS`;

    li.appendChild(left);
    li.appendChild(right);
    listEl.appendChild(li);
  }
}

function bootstrap() {
  const dom = {
    canvas: document.getElementById('gameCanvas'),
    menuOverlay: document.getElementById('menuOverlay'),
    pauseOverlay: document.getElementById('pauseOverlay'),
    endOverlay: document.getElementById('endOverlay'),
    modeIndicator: document.getElementById('modeIndicator'),
    btnAudio: document.getElementById('btnAudio'),
    btnPause: document.getElementById('btnPause'),
    btnRestart: document.getElementById('btnRestart'),
    scoreP1: document.getElementById('scoreP1'),
    scoreP2: document.getElementById('scoreP2'),
    p2Label: document.getElementById('p2Label'),
    timerDisplay: document.getElementById('timerDisplay'),
    goalLimitBadge: document.getElementById('goalLimitBadge'),
    difficultySelect: document.getElementById('difficultySelect'),
    durationSelect: document.getElementById('durationSelect'),
    goalLimitSelect: document.getElementById('goalLimitSelect'),
    btnStart1P: document.getElementById('btnStart1P'),
    btnStart2P: document.getElementById('btnStart2P'),
    btnResume: document.getElementById('btnResume'),
    btnPauseRestart: document.getElementById('btnPauseRestart'),
    btnQuitToMenu: document.getElementById('btnQuitToMenu'),
    btnPlayAgain: document.getElementById('btnPlayAgain'),
    btnEndMenu: document.getElementById('btnEndMenu'),
    menuBestScore: document.getElementById('menuBestScore'),
    menuHistoryList: document.getElementById('menuHistoryList'),
    endStateBadge: document.getElementById('endStateBadge'),
    endTitle: document.getElementById('endTitle'),
    endSummary: document.getElementById('endSummary'),
    endMatchPoints: document.getElementById('endMatchPoints'),
    endBestScore: document.getElementById('endBestScore'),
    endHistoryList: document.getElementById('endHistoryList'),
    touchPadP2: document.getElementById('touchPadP2'),
    touchButtons: document.querySelectorAll('[data-touch-code]'),
  };

  const audio = new AudioSystem();
  const renderer = new GameRenderer(dom.canvas);

  function refreshRecordsUI() {
    const record = StorageManager.getGameRecord();
    dom.menuBestScore.textContent = `${record.bestScore} PTS`;
    dom.endBestScore.textContent = `${record.bestScore} PTS`;
    renderHistoryList(dom.menuHistoryList, record.history);
    renderHistoryList(dom.endHistoryList, record.history);
  }

  function syncHudFromSnapshot(snapshot) {
    dom.scoreP1.textContent = String(snapshot.score1);
    dom.scoreP2.textContent = String(snapshot.score2);
    dom.timerDisplay.textContent = formatTime(snapshot.timeRemaining);
    dom.goalLimitBadge.textContent =
      snapshot.goalLimit > 0 ? `META: ${snapshot.goalLimit} GOLES` : 'MODO: POR TIEMPO';
  }

  function syncOverlaysAndControls(state, snapshot) {
    const isMenu = state === GameState.MENU;
    const isPaused = state === GameState.PAUSED;
    const isEnd = state === GameState.GAME_OVER || state === GameState.VICTORY;
    const isActiveMatch = state === GameState.PLAYING || state === GameState.GOAL_SCORED;

    dom.menuOverlay.classList.toggle('hidden', !isMenu);
    dom.pauseOverlay.classList.toggle('hidden', !isPaused);
    dom.endOverlay.classList.toggle('hidden', !isEnd);

    dom.btnPause.disabled = !(isActiveMatch || isPaused);
    dom.btnRestart.disabled = isMenu;
    dom.btnPause.textContent = isPaused ? '▶ REANUDAR' : '⏸ PAUSA';

    if (isMenu) {
      dom.modeIndicator.textContent = 'MODO: MENÚ';
      dom.p2Label.textContent = 'CPU / J2';
      dom.touchPadP2.classList.remove('hidden-pad');
    } else {
      dom.modeIndicator.textContent = snapshot.mode === '1p' ? 'MODO: 1P VS IA' : 'MODO: 2P LOCAL';
      dom.p2Label.textContent = snapshot.mode === '1p' ? 'IA ATARI' : 'J2 ACERO';
      dom.touchPadP2.classList.toggle('hidden-pad', snapshot.mode === '1p');
    }
  }

  const engine = new GameEngine({
    onStateChange: (state, snapshot) => {
      syncOverlaysAndControls(state, snapshot);
      syncHudFromSnapshot(snapshot);
    },
    onScoreChange: (score1, score2) => {
      dom.scoreP1.textContent = String(score1);
      dom.scoreP2.textContent = String(score2);
    },
    onSound: (eventName) => {
      switch (eventName) {
        case 'kick':
          audio.playKick();
          break;
        case 'wall':
          audio.playWall();
          break;
        case 'post':
          audio.playPost();
          break;
        case 'goal':
          audio.playGoal();
          break;
        case 'whistle':
          audio.playWhistle();
          break;
        case 'victory':
          audio.playVictory();
          break;
        case 'gameover':
          audio.playGameOver();
          break;
        case 'click':
          audio.playClick();
          break;
      }
    },
    onMatchEnd: (result) => {
      const updatedRecord = StorageManager.saveMatch(result.matchPoints, result.mode);
      refreshRecordsUI();

      let title = 'FIN DEL PARTIDO';
      let badge = result.state === GameState.VICTORY ? 'VICTORIA' : 'GAME OVER';

      if (result.mode === '1p') {
        title = result.score1 > result.score2 ? '¡VICTORIA SOBRE LA IA!' : 'DERROTA ANTE LA IA';
      } else if (result.score1 > result.score2) {
        title = '¡GANA J1 CARMESÍ!';
      } else if (result.score2 > result.score1) {
        title = '¡GANA J2 ACERO!';
      } else {
        title = '¡EMPATE TÉCNICO!';
      }

      dom.endStateBadge.textContent = `${badge} · ${result.reason === 'goals' ? 'POR LÍMITE DE GOLES' : 'TIEMPO CUMPLIDO'}`;
      dom.endTitle.textContent = title;
      dom.endSummary.textContent = `Marcador final: ${result.score1} - ${result.score2}`;
      dom.endMatchPoints.textContent = `${result.matchPoints} PTS`;
      dom.endBestScore.textContent = `${updatedRecord.bestScore} PTS`;
    },
  });

  const input = new InputManager({
    onFirstInteraction: () => audio.unlock(),
    onPauseToggle: () => engine.togglePause(),
    onRestart: () => {
      if (engine.state !== GameState.MENU) {
        audio.playClick();
        engine.restartCurrentMatch();
      }
    },
    onMuteToggle: () => toggleMute(),
  });

  input.bindTouchControls(dom.touchButtons);

  function toggleMute() {
    const active = audio.toggleMute();
    dom.btnAudio.textContent = active ? '🔊 AUDIO: ON' : '🔇 AUDIO: OFF';
  }

  function startSelectedMode(mode) {
    audio.unlock();
    audio.playClick();
    document.activeElement?.blur?.();

    engine.startMatch({
      mode,
      difficulty: dom.difficultySelect.value,
      duration: Number(dom.durationSelect.value),
      goalLimit: Number(dom.goalLimitSelect.value),
    });
  }

  dom.btnStart1P.addEventListener('click', () => startSelectedMode('1p'));
  dom.btnStart2P.addEventListener('click', () => startSelectedMode('2p'));
  dom.btnAudio.addEventListener('click', () => {
    document.activeElement?.blur?.();
    toggleMute();
  });
  dom.btnPause.addEventListener('click', () => {
    document.activeElement?.blur?.();
    engine.togglePause();
  });
  dom.btnRestart.addEventListener('click', () => {
    document.activeElement?.blur?.();
    audio.playClick();
    engine.restartCurrentMatch();
  });
  dom.btnResume.addEventListener('click', () => {
    document.activeElement?.blur?.();
    engine.togglePause();
  });
  dom.btnPauseRestart.addEventListener('click', () => {
    document.activeElement?.blur?.();
    audio.playClick();
    engine.restartCurrentMatch();
  });
  dom.btnQuitToMenu.addEventListener('click', () => {
    document.activeElement?.blur?.();
    audio.playClick();
    engine.returnToMenu();
  });
  dom.btnPlayAgain.addEventListener('click', () => {
    document.activeElement?.blur?.();
    audio.playClick();
    engine.restartCurrentMatch();
  });
  dom.btnEndMenu.addEventListener('click', () => {
    document.activeElement?.blur?.();
    audio.playClick();
    engine.returnToMenu();
  });

  // Inicialización de UI y bucle principal desacoplado de la tasa de refresco.
  refreshRecordsUI();
  syncOverlaysAndControls(engine.state, engine.getSnapshot());
  syncHudFromSnapshot(engine.getSnapshot());

  let lastTime = performance.now();
  let lastDisplayedSecond = -1;
  let rafId = 0;

  function gameLoop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    const p1Axis = input.getP1Axis(engine.mode === '1p');
    const p2Axis = input.getAxis('p2');

    engine.update(dt, p1Axis, p2Axis);
    const snapshot = engine.getSnapshot();

    const currentSecond = Math.ceil(snapshot.timeRemaining);
    if (currentSecond !== lastDisplayedSecond) {
      lastDisplayedSecond = currentSecond;
      dom.timerDisplay.textContent = formatTime(snapshot.timeRemaining);
    }

    renderer.render(snapshot);
    rafId = window.requestAnimationFrame(gameLoop);
  }

  rafId = window.requestAnimationFrame(gameLoop);

  // Limpieza ordenada al abandonar la página para evitar fugas de memoria.
  window.addEventListener(
    'pagehide',
    () => {
      window.cancelAnimationFrame(rafId);
      input.destroy();
    },
    { once: true }
  );
}

bootstrap();
