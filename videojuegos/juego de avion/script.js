import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const STORAGE_KEY = 'vuelo-extremo-3d-save-v1';
const DEFAULT_SAVE = { bestScore: 0, unlockedLevel: 1 };

const config = {
  ringPoints: 100,
  coinPoints: 25,
  levelBonus: 500,
  perfectBonus: 250,
  missedRingPenalty: 50,
  initialEnergy: 100,
  turnSpeed: 1.35,
  climbSpeed: 7.5,
  horizontalLimit: 18,
  verticalLimit: 14,
  messageDuration: 1.2,
};

const LEVELS = [
  {
    id: 1,
    name: 'Cielo Azul',
    time: 65,
    cruiseSpeed: 16,
    boostSpeed: 8,
    requiredRings: 5,
    finishZ: 280,
    rings: [
      { x: 0, y: 2, z: 50 },
      { x: 8, y: 6, z: 95 },
      { x: -7, y: 4, z: 145 },
      { x: 5, y: 8, z: 195 },
      { x: -6, y: 3, z: 235 },
    ],
    coins: [
      { x: 0, y: 2, z: 62 },
      { x: 8, y: 6, z: 110 },
      { x: -7, y: 4, z: 155 },
      { x: 5, y: 8, z: 210 },
      { x: -6, y: 3, z: 245 },
    ],
    obstacles: [
      { type: 'rock', x: 9, y: 1, z: 82, radius: 2 },
      { type: 'rock', x: -10, y: 2, z: 124, radius: 2.2 },
      { type: 'balloon', x: 6, y: 10, z: 170, radius: 2 },
      { type: 'cloud', x: -8, y: 6, z: 210, radius: 2.5 },
    ],
  },
  {
    id: 2,
    name: 'Islas Voladoras',
    time: 58,
    cruiseSpeed: 22,
    boostSpeed: 10,
    requiredRings: 7,
    finishZ: 340,
    rings: [
      { x: 0, y: 5, z: 48 },
      { x: 10, y: 1, z: 92 },
      { x: -9, y: 7, z: 138 },
      { x: 6, y: 9, z: 180 },
      { x: -12, y: 4, z: 220 },
      { x: 12, y: 6, z: 270 },
      { x: -5, y: 3, z: 315 },
    ],
    coins: [
      { x: 0, y: 6, z: 52 },
      { x: 10, y: 2, z: 102 },
      { x: -9, y: 7, z: 148 },
      { x: 6, y: 9, z: 190 },
      { x: -12, y: 4, z: 228 },
      { x: 12, y: 6, z: 281 },
      { x: -5, y: 3, z: 325 },
    ],
    obstacles: [
      { type: 'rock', x: 12, y: 2, z: 72, radius: 2.3, move: true, amp: 4, axis: 'x' },
      { type: 'balloon', x: -8, y: 10, z: 118, radius: 2.2, move: true, amp: 5, axis: 'y' },
      { type: 'cloud', x: 7, y: 6, z: 164, radius: 2.6 },
      { type: 'rock', x: -12, y: 1, z: 202, radius: 2.5, move: true, amp: 3, axis: 'x' },
      { type: 'balloon', x: 5, y: 11, z: 258, radius: 2.2, move: true, amp: 4, axis: 'y' },
      { type: 'cloud', x: -7, y: 8, z: 300, radius: 2.7 },
    ],
  },
  {
    id: 3,
    name: 'Carrera Extrema',
    time: 50,
    cruiseSpeed: 28,
    boostSpeed: 12,
    requiredRings: 8,
    finishZ: 420,
    rings: [
      { x: 0, y: 4, z: 42 },
      { x: 11, y: 9, z: 82 },
      { x: -10, y: 3, z: 126 },
      { x: 7, y: 8, z: 170 },
      { x: -12, y: 5, z: 214 },
      { x: 10, y: 2, z: 258 },
      { x: -7, y: 9, z: 303 },
      { x: 4, y: 5, z: 360 },
    ],
    coins: [
      { x: 0, y: 5, z: 46 },
      { x: 11, y: 9, z: 90 },
      { x: -10, y: 3, z: 136 },
      { x: 7, y: 8, z: 182 },
      { x: -12, y: 5, z: 226 },
      { x: 10, y: 2, z: 268 },
      { x: -7, y: 9, z: 325 },
      { x: 4, y: 5, z: 370 },
    ],
    obstacles: [
      { type: 'rock', x: 11, y: 2, z: 90, radius: 2.5, move: true, amp: 5, axis: 'x' },
      { type: 'balloon', x: -10, y: 12, z: 140, radius: 2.3, move: true, amp: 6, axis: 'y' },
      { type: 'cloud', x: 8, y: 7, z: 200, radius: 3 },
      { type: 'rock', x: -13, y: 1, z: 245, radius: 2.7, move: true, amp: 5, axis: 'x' },
      { type: 'balloon', x: 6, y: 11, z: 300, radius: 2.4, move: true, amp: 4, axis: 'y' },
      { type: 'cloud', x: -9, y: 8, z: 350, radius: 3.2 },
      { type: 'rock', x: 4, y: 3, z: 388, radius: 2.5 },
    ],
  },
];

const ui = {
  playButton: document.getElementById('play-button'),
  levelSelect: document.getElementById('level-select'),
  bestScore: document.getElementById('best-score'),
  menuScreen: document.getElementById('menu-screen'),
  hud: document.getElementById('hud'),
  scoreValue: document.getElementById('score-value'),
  coinValue: document.getElementById('coin-value'),
  ringValue: document.getElementById('ring-value'),
  timeValue: document.getElementById('time-value'),
  levelValue: document.getElementById('level-value'),
  energyFill: document.getElementById('energy-fill'),
  speedFill: document.getElementById('speed-fill'),
  speedLabel: document.getElementById('speed-label'),
  messageBox: document.getElementById('message-box'),
  pauseScreen: document.getElementById('pause-screen'),
  endScreen: document.getElementById('end-screen'),
  endTitle: document.getElementById('end-title'),
  endSummary: document.getElementById('end-summary'),
  resumeButton: document.getElementById('resume-button'),
  restartButton: document.getElementById('restart-button'),
  menuButton: document.getElementById('menu-button'),
  pauseMenuButton: document.getElementById('pause-menu-button'),
  pauseButton: document.getElementById('pause-button'),
  nextTarget: document.getElementById('next-target'),
  gameContainer: document.getElementById('game-container'),
};

const keys = new Set();
const save = loadSave();

const state = {
  levelIndex: 0,
  level: null,
  playing: false,
  paused: false,
  won: false,
  score: 0,
  coins: 0,
  completedRings: 0,
  nextRingIndex: 0,
  timeLeft: 0,
  energy: config.initialEnergy,
  speed: 0,
  collisions: 0,
  messageTimer: 0,
  selectedLevel: 1,
};

const world = {
  scene: null,
  camera: null,
  renderer: null,
  player: null,
  trackGroup: null,
  ringGroup: null,
  coinGroup: null,
  obstacleGroup: null,
  finishGate: null,
  targetMarker: null,
};

function loadSave() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return { ...DEFAULT_SAVE, ...parsed };
  } catch (error) {
    return { ...DEFAULT_SAVE };
  }
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ bestScore: save.bestScore, unlockedLevel: save.unlockedLevel }));
  } catch (error) {
    // Ignore storage quota or browser security issues.
  }
}

function updateLevelSelector() {
  ui.levelSelect.innerHTML = '';
  LEVELS.forEach((level) => {
    const option = document.createElement('option');
    option.value = String(level.id);
    option.textContent = `Nivel ${level.id}: ${level.name}`;
    option.disabled = level.id > save.unlockedLevel;
    if (state.selectedLevel === level.id) {
      option.selected = true;
    }
    ui.levelSelect.appendChild(option);
  });
  ui.levelSelect.value = String(state.selectedLevel);
  ui.bestScore.textContent = save.bestScore.toString();
}

function setupRenderer() {
  world.scene = new THREE.Scene();
  world.scene.background = new THREE.Color(0x8acaf5);
  world.scene.fog = new THREE.Fog(0x8acaf5, 50, 500);

  const aspect = window.innerWidth / window.innerHeight;
  world.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 2000);
  world.camera.position.set(0, 7, -20);
  world.camera.lookAt(0, 0, 0);

  world.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  world.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  world.renderer.setSize(window.innerWidth, window.innerHeight);
  world.renderer.shadowMap.enabled = true;
  ui.gameContainer.appendChild(world.renderer.domElement);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x315d8e, 1.2);
  world.scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffffff, 1.25);
  sun.position.set(20, 30, 20);
  world.scene.add(sun);

  const fill = new THREE.DirectionalLight(0x9ddcff, 0.6);
  fill.position.set(-18, 12, -10);
  world.scene.add(fill);
}

function createSkyDecor() {
  const decorGroup = new THREE.Group();
  world.scene.add(decorGroup);

  const ocean = new THREE.Mesh(
    new THREE.CircleGeometry(240, 48),
    new THREE.MeshStandardMaterial({ color: 0x56a9d8, transparent: true, opacity: 0.9 })
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -18;
  decorGroup.add(ocean);

  for (let i = 0; i < 22; i += 1) {
    const mountain = new THREE.Mesh(
      new THREE.ConeGeometry(8 + Math.random() * 10, 18 + Math.random() * 16, 8),
      new THREE.MeshStandardMaterial({ color: 0x6d9b78, flatShading: true })
    );
    mountain.position.set((Math.random() - 0.5) * 220, -2 + Math.random() * 6, -50 + Math.random() * 150);
    decorGroup.add(mountain);
  }

  for (let i = 0; i < 18; i += 1) {
    const cloudGroup = new THREE.Group();
    const cloudColors = [0xffffff, 0xeaf9ff, 0xf7fdff];
    for (let c = 0; c < 4; c += 1) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(2.8 + Math.random() * 2.3, 12, 12),
        new THREE.MeshStandardMaterial({ color: cloudColors[i % cloudColors.length], transparent: true, opacity: 0.92 })
      );
      puff.position.set(c * 2.1 + Math.random() * 1.6, Math.random() - 0.3, Math.random() * 2);
      cloudGroup.add(puff);
    }
    cloudGroup.position.set((Math.random() - 0.5) * 180, 14 + Math.random() * 18, -40 + Math.random() * 180);
    decorGroup.add(cloudGroup);
  }
}

function createPlane() {
  const plane = new THREE.Group();

  const fuselage = new THREE.Mesh(
    new THREE.CapsuleGeometry(1.6, 5.6, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x1c5c8f, metalness: 0.2, roughness: 0.45 })
  );
  fuselage.rotation.z = Math.PI / 2;
  plane.add(fuselage);

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(1.2, 1.8, 16),
    new THREE.MeshStandardMaterial({ color: 0xf4845f, roughness: 0.4 })
  );
  nose.rotation.z = -Math.PI / 2;
  nose.position.x = 2.9;
  plane.add(nose);

  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(0.8, 1.6, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8d46b, roughness: 0.45 })
  );
  tail.rotation.z = Math.PI / 2;
  tail.position.x = -3.6;
  plane.add(tail);

  const wingLeft = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.2, 1.8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.36 })
  );
  wingLeft.position.set(0.4, 0, 1.1);
  plane.add(wingLeft);

  const wingRight = wingLeft.clone();
  wingRight.position.z = -1.1;
  plane.add(wingRight);

  const tailWingLeft = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.1, 0.8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.36 })
  );
  tailWingLeft.position.set(-2.8, 0.6, 0.8);
  plane.add(tailWingLeft);

  const tailWingRight = tailWingLeft.clone();
  tailWingRight.position.z = -0.8;
  plane.add(tailWingRight);

  const cockpit = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 16, 16, 0, Math.PI * 2, 0, Math.PI / 1.5),
    new THREE.MeshStandardMaterial({ color: 0x8ed8ff, transparent: true, opacity: 0.8 })
  );
  cockpit.position.set(0.5, 1.1, 0);
  cockpit.rotation.z = Math.PI / 2;
  plane.add(cockpit);

  const propeller = new THREE.Group();
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.5, 10),
    new THREE.MeshStandardMaterial({ color: 0x172b40, metalness: 0.7, roughness: 0.35 })
  );
  hub.rotation.z = Math.PI / 2;
  propeller.add(hub);

  for (let i = 0; i < 3; i += 1) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.1, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xe9f5ff, roughness: 0.3 })
    );
    blade.rotation.z = (Math.PI * 2 / 3) * i;
    blade.position.set(0, 0.5, 0);
    propeller.add(blade);
  }
  propeller.position.set(3.2, 0, 0);
  plane.add(propeller);

  plane.position.set(0, 0, 0);
  plane.rotation.set(0, -Math.PI / 2, 0);
  plane.userData.propeller = propeller;

  return plane;
}

function buildFinishGate(zPosition) {
  const gate = new THREE.Group();

  const archLeft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.6, 16, 14),
    new THREE.MeshStandardMaterial({ color: 0x69c8f0, emissive: 0x12a6d4, emissiveIntensity: 0.8 })
  );
  archLeft.position.set(-4, 6, zPosition);
  gate.add(archLeft);

  const archRight = archLeft.clone();
  archRight.position.x = 4;
  gate.add(archRight);

  const topBar = new THREE.Mesh(
    new THREE.BoxGeometry(9, 0.7, 0.7),
    new THREE.MeshStandardMaterial({ color: 0xf8d46b, emissive: 0xffb800, emissiveIntensity: 0.8 })
  );
  topBar.position.set(0, 14, zPosition);
  gate.add(topBar);

  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 2.4, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x69c8f0, emissiveIntensity: 0.6 })
  );
  banner.position.set(0, 10.5, zPosition + 0.6);
  gate.add(banner);

  return gate;
}

function createRingMesh(position, index) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3, 0.26, 20, 40),
    new THREE.MeshStandardMaterial({
      color: 0x9fe8ff,
      emissive: 0x4ec8ff,
      emissiveIntensity: 1.8,
      metalness: 0.8,
      roughness: 0.25,
    })
  );
  ring.position.set(position.x, position.y, position.z);
  ring.userData = { index, collected: false, missed: false };
  return ring;
}

function createCoinMesh(position) {
  const coin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, 0.18, 20),
    new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xfabd2f, emissiveIntensity: 0.5 })
  );
  coin.rotation.z = Math.PI / 2;
  coin.position.set(position.x, position.y, position.z);
  coin.userData = { collected: false };
  return coin;
}

function createObstacleMesh(obstacle) {
  const group = new THREE.Group();
  const baseMaterial = new THREE.MeshStandardMaterial({ color: 0x7fa69d, flatShading: true, roughness: 0.85 });

  if (obstacle.type === 'rock') {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), baseMaterial);
    rock.position.y = 0;
    group.add(rock);
  }

  if (obstacle.type === 'balloon') {
    const balloon = new THREE.Mesh(
      new THREE.SphereGeometry(1.8, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0xf7a98f, emissive: 0x8f4d2d, emissiveIntensity: 0.35 })
    );
    balloon.position.y = 0;
    group.add(balloon);

    const string = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 3.2, 6),
      new THREE.MeshStandardMaterial({ color: 0xdee7f4 })
    );
    string.position.y = -2.2;
    group.add(string);
  }

  if (obstacle.type === 'cloud') {
    const cloudParts = [
      new THREE.Mesh(new THREE.SphereGeometry(1.8, 14, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })),
      new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })),
      new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })),
    ];
    cloudParts[0].position.x = -1.2;
    cloudParts[1].position.x = 0.8;
    cloudParts[2].position.x = 0.2;
    cloudParts.forEach((part) => group.add(part));
  }

  group.position.set(obstacle.x, obstacle.y, obstacle.z);
  group.userData = {
    type: obstacle.type,
    radius: obstacle.radius || 2.2,
    move: obstacle.move || false,
    amp: obstacle.amp || 0,
    axis: obstacle.axis || 'x',
    cooldown: 0,
  };

  return group;
}

function populateLevelObjects(level) {
  world.trackGroup = new THREE.Group();
  world.ringGroup = new THREE.Group();
  world.coinGroup = new THREE.Group();
  world.obstacleGroup = new THREE.Group();
  world.scene.add(world.trackGroup);
  world.scene.add(world.ringGroup);
  world.scene.add(world.coinGroup);
  world.scene.add(world.obstacleGroup);

  const pathMaterial = new THREE.MeshStandardMaterial({ color: 0x95d9f6, emissive: 0x4fa0c8, emissiveIntensity: 0.3, transparent: true, opacity: 0.8, side: THREE.DoubleSide });
  const path = new THREE.Mesh(new THREE.BoxGeometry(46, 0.8, level.finishZ + 30), pathMaterial);
  path.position.set(0, -6, level.finishZ / 2);
  world.trackGroup.add(path);

  level.rings = level.rings.map((ringPos, index) => {
    const mesh = createRingMesh(ringPos, index);
    world.ringGroup.add(mesh);
    return { ...ringPos, mesh, index, collected: false, missed: false };
  });

  level.coins = level.coins.map((coinPos) => {
    const mesh = createCoinMesh(coinPos);
    world.coinGroup.add(mesh);
    return { ...coinPos, mesh, collected: false };
  });

  level.obstacles = level.obstacles.map((obstacleData) => {
    const mesh = createObstacleMesh(obstacleData);
    world.obstacleGroup.add(mesh);
    return { ...obstacleData, mesh, cooldown: 0 };
  });

  const targetMarker = new THREE.Group();
  const targetRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.6, 0.16, 16, 32),
    new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffb703, emissiveIntensity: 1.2 })
  );
  const targetCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.7, 2.2, 12),
    new THREE.MeshStandardMaterial({ color: 0x69c8f0, emissive: 0x1f8cc9, emissiveIntensity: 0.8 })
  );
  targetCone.position.y = 2.2;
  targetCone.rotation.x = Math.PI;
  targetMarker.add(targetRing);
  targetMarker.add(targetCone);
  targetMarker.visible = false;
  world.targetMarker = targetMarker;
  world.scene.add(world.targetMarker);

  world.finishGate = buildFinishGate(level.finishZ);
  world.scene.add(world.finishGate);
}

function resetPlayer() {
  if (!world.player) {
    world.player = createPlane();
    world.scene.add(world.player);
  }
  world.player.position.set(0, 0, 0);
  world.player.rotation.set(0, -Math.PI / 2, 0);
  world.player.userData.propeller.rotation.x = 0;
}

function resetLevel(levelIndex) {
  const selectedLevel = LEVELS[levelIndex];
  state.levelIndex = levelIndex;
  state.level = selectedLevel;
  state.score = 0;
  state.coins = 0;
  state.completedRings = 0;
  state.nextRingIndex = 0;
  state.timeLeft = selectedLevel.time;
  state.energy = config.initialEnergy;
  state.speed = 0;
  state.collisions = 0;
  state.paused = false;
  state.won = false;

  if (world.trackGroup) {
    world.scene.remove(world.trackGroup);
    world.scene.remove(world.ringGroup);
    world.scene.remove(world.coinGroup);
    world.scene.remove(world.obstacleGroup);
    world.scene.remove(world.finishGate);
  }

  populateLevelObjects(selectedLevel);
  resetPlayer();
  updateHud();
}

function startGame() {
  state.selectedLevel = Number(ui.levelSelect.value);
  const levelIndex = state.selectedLevel - 1;
  resetLevel(levelIndex);
  state.playing = true;
  state.paused = false;
  ui.menuScreen.classList.add('hidden');
  ui.pauseScreen.classList.add('hidden');
  ui.endScreen.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  ui.pauseButton.textContent = '⏸';
  ui.nextTarget.classList.remove('hidden');
  hideMessage();
}

function returnToMenu() {
  state.playing = false;
  state.paused = false;
  ui.hud.classList.add('hidden');
  ui.pauseScreen.classList.add('hidden');
  ui.endScreen.classList.add('hidden');
  ui.menuScreen.classList.remove('hidden');
  ui.nextTarget.classList.add('hidden');
  ui.levelSelect.value = String(state.selectedLevel);
  ui.pauseButton.textContent = '⏸';
}

function showMessage(text, tone = '#ffd166') {
  ui.messageBox.textContent = text;
  ui.messageBox.style.borderColor = tone;
  ui.messageBox.style.color = tone;
  ui.messageBox.classList.remove('hidden');
  state.messageTimer = config.messageDuration;
}

function hideMessage() {
  ui.messageBox.classList.add('hidden');
}

function togglePause() {
  if (!state.playing) {
    return;
  }
  state.paused = !state.paused;
  ui.pauseButton.textContent = state.paused ? '▶' : '⏸';
  ui.pauseScreen.classList.toggle('hidden', !state.paused);
  if (state.paused) {
    showMessage('Juego pausado', '#f7f0c8');
  } else {
    hideMessage();
  }
}

function updateHud() {
  ui.scoreValue.textContent = state.score.toString();
  ui.coinValue.textContent = state.coins.toString();
  ui.ringValue.textContent = `${state.completedRings}/${state.level ? state.level.requiredRings : 0}`;
  ui.timeValue.textContent = Math.max(0, Math.ceil(state.timeLeft)).toString();
  ui.levelValue.textContent = String(state.level ? state.level.id : 1);

  const energyPct = Math.min(100, Math.max(0, state.energy));
  ui.energyFill.style.width = `${energyPct}%`;

  const maxSpeed = state.level ? state.level.cruiseSpeed + state.level.boostSpeed : 1;
  const speedPct = Math.min(100, (state.speed / maxSpeed) * 100);
  ui.speedFill.style.width = `${speedPct}%`;
  ui.speedLabel.textContent = `${Math.round(state.speed * 3.6)} km/h`;

  const nextRing = state.level && state.level.rings ? state.level.rings.find((ring) => !ring.collected && !ring.missed) : null;
  if (nextRing) {
    ui.nextTarget.textContent = `Siguiente: ${nextRing.index + 1}`;
    ui.nextTarget.classList.remove('hidden');
  } else {
    ui.nextTarget.textContent = 'Meta';
    ui.nextTarget.classList.remove('hidden');
  }
}

function updateState(dt) {
  if (!state.playing || state.paused || !state.level) {
    return;
  }

  const level = state.level;
  const player = world.player;

  if (state.messageTimer > 0) {
    state.messageTimer = Math.max(0, state.messageTimer - dt);
    if (state.messageTimer === 0) {
      hideMessage();
    }
  }

  state.timeLeft = Math.max(0, state.timeLeft - dt);
  if (state.timeLeft <= 0) {
    finishGame(false, 'Se agotó el tiempo.');
    return;
  }

  const turnInput = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  const climbInput = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
  const boostInput = keys.has('shift');

  const targetSpeed = level.cruiseSpeed + (boostInput ? level.boostSpeed : 0);
  state.speed = THREE.MathUtils.lerp(state.speed, targetSpeed, 0.05);

  const previousPosition = player.position.clone();
  player.position.z += state.speed * dt;
  player.position.x += turnInput * config.turnSpeed * dt * 12;
  player.position.y += climbInput * config.climbSpeed * dt;

  player.position.x = THREE.MathUtils.clamp(player.position.x, -config.horizontalLimit, config.horizontalLimit);
  player.position.y = THREE.MathUtils.clamp(player.position.y, -2, config.verticalLimit);

  player.rotation.z = THREE.MathUtils.lerp(player.rotation.z, -turnInput * 0.7, 0.12);
  player.rotation.x = THREE.MathUtils.lerp(player.rotation.x, -climbInput * 0.4, 0.12);
  player.rotation.y = THREE.MathUtils.lerp(player.rotation.y, -Math.PI / 2 + turnInput * 0.32, 0.12);

  const propeller = player.userData.propeller;
  propeller.rotation.x += dt * (state.speed * 16 + (boostInput ? 30 : 0));

  world.finishGate.rotation.y += dt * 0.4;

  const cameraBase = player.position.clone().add(new THREE.Vector3(0, 5.5, -18));
  world.camera.position.lerp(cameraBase, 0.08);
  world.camera.lookAt(player.position.clone().add(new THREE.Vector3(0, 1.5, 22)));

  updateTargetMarker();
  updateRingProgress(previousPosition);
  updateCoinProgress();
  updateObstacleProgress(dt);

  if (player.position.z >= level.finishZ) {
    if (state.completedRings >= level.requiredRings) {
      finishGame(true, '¡Has terminado el nivel!');
      return;
    }
    if (player.position.z > level.finishZ + 8) {
      finishGame(false, 'No completaste todos los anillos.');
      return;
    }
    showMessage('Falta completar anillos', '#ffcf5c');
  }

  updateHud();
}

function updateRingProgress(previousPosition) {
  const player = world.player;
  const rings = state.level.rings;

  for (let i = 0; i < rings.length; i += 1) {
    const ring = rings[i];
    const mesh = ring.mesh;

    if (ring.collected || ring.missed) {
      continue;
    }

    if (previousPosition.z <= mesh.position.z && player.position.z >= mesh.position.z) {
      const progress = (mesh.position.z - previousPosition.z) / (player.position.z - previousPosition.z);
      const crossingX = THREE.MathUtils.lerp(previousPosition.x, player.position.x, progress);
      const crossingY = THREE.MathUtils.lerp(previousPosition.y, player.position.y, progress);
      const lateralDistance = Math.hypot(crossingX - mesh.position.x, crossingY - mesh.position.y);

      if (lateralDistance > 2.7) {
        ring.missed = true;
        state.score = Math.max(0, state.score - config.missedRingPenalty);
        showMessage('¡Pasa por el centro del anillo!', '#ff6b6b');
        state.nextRingIndex = i + 1;
        break;
      }

      ring.collected = true;
      ring.mesh.visible = false;
      state.completedRings += 1;
      state.score += config.ringPoints;
      showMessage(`Anillo ${state.completedRings}/${state.level.requiredRings}`, '#7ef0b8');
      state.score += state.completedRings === state.level.requiredRings ? 50 : 0;
      state.nextRingIndex = i + 1;
      break;
    }

    if (mesh.position.z < previousPosition.z) {
      ring.missed = true;
      state.score = Math.max(0, state.score - config.missedRingPenalty);
      showMessage('¡Anillo omitido!', '#ff6b6b');
      state.nextRingIndex = i + 1;
      break;
    }
  }
}

function updateCoinProgress() {
  const player = world.player;
  for (const coin of state.level.coins) {
    if (coin.collected) {
      continue;
    }
    if (coin.mesh.position.distanceTo(player.position) < 2.4) {
      coin.collected = true;
      coin.mesh.visible = false;
      state.coins += 1;
      state.score += config.coinPoints;
      showMessage('+25 puntos', '#ffd166');
    }
  }
}

function updateObstacleProgress(dt) {
  const player = world.player;
  for (const obstacle of state.level.obstacles) {
    if (obstacle.move) {
      const offset = Math.sin((performance.now() * 0.001) + obstacle.z * 0.2) * obstacle.amp;
      obstacle.mesh.position[obstacle.axis] = obstacle[obstacle.axis] + offset;
    }

    if (obstacle.cooldown > 0) {
      obstacle.cooldown = Math.max(0, obstacle.cooldown - dt);
    }

    if (obstacle.cooldown === 0 && obstacle.mesh.position.distanceTo(player.position) < obstacle.radius + 1.7) {
      obstacle.cooldown = 0.6;
      state.energy = Math.max(0, state.energy - 20);
      state.collisions += 1;
      state.speed *= 0.7;
      showMessage('¡Impacto!', '#ff6b6b');
      if (state.energy <= 0) {
        finishGame(false, 'Tu energía llegó a cero.');
      }
    }
  }
}

function updateTargetMarker() {
  if (!world.targetMarker || !state.level) {
    return;
  }

  const nextRing = state.level.rings.find((ring) => !ring.collected && !ring.missed);
  if (!nextRing) {
    world.targetMarker.visible = false;
    return;
  }

  const basePosition = nextRing.mesh.position.clone().add(new THREE.Vector3(0, 4.5, 0));
  world.targetMarker.position.lerp(basePosition, 0.12);
  world.targetMarker.lookAt(world.player.position.clone().add(new THREE.Vector3(0, 1.5, 16)));
  world.targetMarker.visible = true;
}

function finishGame (won, summary) {
  state.playing = false;
  state.won = won;

  let finalScore = state.score;
  if (won) {
    finalScore += config.levelBonus;
    if (state.collisions === 0) {
      finalScore += config.perfectBonus;
    }
    state.score = finalScore;
    const unlocked = Math.min(LEVELS.length, state.level.id + 1);
    save.unlockedLevel = Math.max(save.unlockedLevel, unlocked);
    updateLevelSelector();
  }

  save.bestScore = Math.max(save.bestScore, state.score);
  saveProgress();
  ui.bestScore.textContent = save.bestScore.toString();

  ui.endTitle.textContent = won ? 'Victoria' : 'Derrota';
  ui.endSummary.textContent = `${summary} Puntuación final: ${state.score}`;
  ui.endScreen.classList.remove('hidden');

  if (won && state.level.id < LEVELS.length) {
    state.selectedLevel = Math.min(LEVELS.length, state.level.id + 1);
  }
  ui.levelSelect.value = String(state.selectedLevel);
  updateHud();
}

function bindEvents() {
  ui.playButton.addEventListener('click', () => {
    startGame();
  });

  ui.resumeButton.addEventListener('click', () => {
    state.paused = false;
    ui.pauseScreen.classList.add('hidden');
    hideMessage();
  });

  ui.pauseButton.addEventListener('click', () => {
    togglePause();
  });

  ui.restartButton.addEventListener('click', () => {
    startGame();
  });

  ui.menuButton.addEventListener('click', () => {
    returnToMenu();
  });

  ui.pauseMenuButton.addEventListener('click', () => {
    returnToMenu();
  });

  ui.levelSelect.addEventListener('change', () => {
    state.selectedLevel = Number(ui.levelSelect.value);
  });

  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'shift'].includes(key)) {
      event.preventDefault();
    }

    if (event.key === 'Escape') {
      togglePause();
      return;
    }

    if (key === 'w' || key === 'arrowup') keys.add('w');
    if (key === 's' || key === 'arrowdown') keys.add('s');
    if (key === 'a' || key === 'arrowleft') keys.add('a');
    if (key === 'd' || key === 'arrowright') keys.add('d');
    if (key === 'shift') keys.add('shift');
  });

  document.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'w' || key === 'arrowup') keys.delete('w');
    if (key === 's' || key === 'arrowdown') keys.delete('s');
    if (key === 'a' || key === 'arrowleft') keys.delete('a');
    if (key === 'd' || key === 'arrowright') keys.delete('d');
    if (key === 'shift') keys.delete('shift');
  });

  document.querySelectorAll('.touch-btn').forEach((button) => {
    const key = button.dataset.key.toLowerCase();
    const setPressed = (pressed) => {
      if (pressed) {
        keys.add(key);
      } else {
        keys.delete(key);
      }
    };

    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      setPressed(true);
    });

    button.addEventListener('pointerup', () => setPressed(false));
    button.addEventListener('pointerleave', () => setPressed(false));
    button.addEventListener('pointercancel', () => setPressed(false));
  });

  window.addEventListener('resize', () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    world.camera.aspect = width / height;
    world.camera.updateProjectionMatrix();
    world.renderer.setSize(width, height);
  });
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.033, clock.getDelta());
  updateState(dt);
  world.renderer.render(world.scene, world.camera);
}

function setInitialState() {
  updateLevelSelector();
  state.selectedLevel = save.unlockedLevel;
  resetLevel(Math.max(0, state.selectedLevel - 1));
  world.player.visible = false;
  ui.hud.classList.add('hidden');
  ui.menuScreen.classList.remove('hidden');
  ui.nextTarget.classList.add('hidden');
}

const clock = new THREE.Clock();
setupRenderer();
createSkyDecor();
bindEvents();
setInitialState();
animate();
