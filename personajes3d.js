const CHARACTERS = {
  akane: {
    name: 'Akane',
    role: 'MODELADO 3D & RIGGING',
    src: 'assets/models/akane.glb',
  },
  saori: {
    name: 'Saori',
    role: 'MODELADO 3D & RIGGING',
    src: 'assets/models/saori.glb',
  },
  kaito: {
    name: 'Kaito',
    role: 'MODELADO 3D & RIGGING',
    src: 'assets/models/kaito.glb',
  },
};

function initCharacters3DInspector() {
  const modal = document.getElementById('characterModal');
  const viewer = document.getElementById('inspectorViewer');
  const cards = document.querySelectorAll('.character-card[data-character]');
  const tabs = document.querySelectorAll('.inspector-tab[data-character]');
  const titleEl = document.getElementById('inspectorCharName');
  const roleEl = document.getElementById('inspectorCharRole');
  const btnClose = document.getElementById('btnCloseInspector');
  const btnToggleRotate = document.getElementById('btnToggleAutoRotate');
  const btnToggleAnim = document.getElementById('btnToggleAnimation');
  const animSelect = document.getElementById('inspectorAnimationSelect');
  const btnResetCam = document.getElementById('btnResetCamera');
  const statusEl = document.getElementById('inspectorStatus');

  if (!modal || !viewer) return;

  let activeKey = 'akane';
  let isAutoRotate = true;
  let isPlayingAnim = true;

  function syncRotateButton() {
    if (!btnToggleRotate) return;
    if (isAutoRotate) {
      viewer.setAttribute('auto-rotate', '');
      btnToggleRotate.textContent = '⏸ Pausar giro';
      btnToggleRotate.setAttribute('aria-pressed', 'true');
    } else {
      viewer.removeAttribute('auto-rotate');
      btnToggleRotate.textContent = '▶ Reanudar giro';
      btnToggleRotate.setAttribute('aria-pressed', 'false');
    }
  }

  function syncAnimationControls() {
    const animations = Array.isArray(viewer.availableAnimations) ? viewer.availableAnimations : [];
    if (animSelect) {
      animSelect.innerHTML = '';
      if (animations.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = 'Sin animaciones';
        animSelect.appendChild(opt);
        animSelect.disabled = true;
      } else {
        animations.forEach((clipName) => {
          const opt = document.createElement('option');
          opt.value = clipName;
          opt.textContent = clipName;
          animSelect.appendChild(opt);
        });
        animSelect.disabled = false;
        const currentClip = viewer.animationName && animations.includes(viewer.animationName)
          ? viewer.animationName
          : animations[0];
        viewer.animationName = currentClip;
        animSelect.value = currentClip;
      }
    }

    if (btnToggleAnim) {
      if (animations.length === 0) {
        btnToggleAnim.disabled = true;
        btnToggleAnim.textContent = 'Sin animación';
      } else {
        btnToggleAnim.disabled = false;
        if (isPlayingAnim) {
          viewer.play();
          btnToggleAnim.textContent = '⏸ Pausar animación';
          btnToggleAnim.setAttribute('aria-pressed', 'true');
        } else {
          viewer.pause();
          btnToggleAnim.textContent = '▶ Reproducir animación';
          btnToggleAnim.setAttribute('aria-pressed', 'false');
        }
      }
    }
  }

  function resetCameraView() {
    if (typeof viewer.resetTurntableRotation === 'function') {
      viewer.resetTurntableRotation();
    }
    viewer.cameraOrbit = '0deg 75deg auto';
    viewer.cameraTarget = 'auto auto auto';
    viewer.fieldOfView = 'auto';
    if (typeof viewer.jumpCameraToGoal === 'function') {
      viewer.jumpCameraToGoal();
    }
  }

  function loadCharacter(key) {
    const charData = CHARACTERS[key] || CHARACTERS.akane;
    activeKey = CHARACTERS[key] ? key : 'akane';

    if (titleEl) titleEl.textContent = charData.name;
    if (roleEl) roleEl.textContent = charData.role;
    if (statusEl) statusEl.textContent = `Cargando ${charData.name}...`;

    tabs.forEach((tab) => {
      const isSelected = tab.dataset.character === activeKey;
      tab.classList.toggle('active', isSelected);
      tab.setAttribute('aria-selected', String(isSelected));
    });

    isPlayingAnim = true;
    viewer.animationName = '';
    viewer.src = charData.src;
    viewer.alt = `Inspección 360° de ${charData.name}`;
    resetCameraView();
    syncRotateButton();
  }

  function openInspector(key) {
    modal.classList.remove('hidden');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    loadCharacter(key);
    btnClose?.focus();
  }

  function closeInspector() {
    modal.classList.add('hidden');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (typeof viewer.pause === 'function') {
      viewer.pause();
    }
  }

  cards.forEach((card) => {
    const key = card.dataset.character;
    card.addEventListener('click', () => openInspector(key));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openInspector(key);
      }
    });
  });

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.character;
      if (key && key !== activeKey) {
        loadCharacter(key);
      }
    });
  });

  viewer.addEventListener('load', () => {
    if (statusEl) {
      const count = Array.isArray(viewer.availableAnimations) ? viewer.availableAnimations.length : 0;
      statusEl.textContent = count > 0
        ? `Modelo listo · ${count} ${count === 1 ? 'clip detectado' : 'clips detectados'}`
        : 'Modelo listo · Vista 360° activa';
    }
    syncAnimationControls();
  });

  viewer.addEventListener('error', () => {
    if (statusEl) {
      statusEl.textContent = 'Error al cargar el archivo .glb';
    }
  });

  btnToggleRotate?.addEventListener('click', () => {
    isAutoRotate = !isAutoRotate;
    syncRotateButton();
  });

  btnToggleAnim?.addEventListener('click', () => {
    isPlayingAnim = !isPlayingAnim;
    syncAnimationControls();
  });

  animSelect?.addEventListener('change', () => {
    const selectedClip = animSelect.value;
    if (selectedClip) {
      viewer.animationName = selectedClip;
      isPlayingAnim = true;
      syncAnimationControls();
    }
  });

  btnResetCam?.addEventListener('click', resetCameraView);
  btnClose?.addEventListener('click', closeInspector);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeInspector();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
      closeInspector();
    }
  });
}

window.addEventListener('DOMContentLoaded', initCharacters3DInspector);
