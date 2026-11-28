/**
 * RESCATE ANIMAL 3D: UN HOGAR PARA TODOS
 * Videojuego 3D interactivo desarrollado con Three.js, HTML5 y JavaScript ES6+.
 * Arquitectura modular y completa sin dependencias externas adicionales.
 */

// ============================================================================
// 1. SISTEMA DE AUDIO PROCEDURAL (WEB AUDIO API)
// ============================================================================
class SoundController {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.isMuted = false;
    this.bgmPlaying = false;
    this.bgmInterval = null;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.8;
    this.masterGain.connect(this.ctx.destination);

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = 0.18;
    this.bgmGain.connect(this.masterGain);
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.init();
    this.isMuted = !this.isMuted;
    if (this.masterGain) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.8, this.ctx.currentTime);
    }
    return this.isMuted;
  }

  // Tono básico sintetizado con envolvente de volumen
  playTone(freq, type = 'sine', duration = 0.15, gainValue = 0.25) {
    if (this.isMuted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(gainValue, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      // Ignorar errores menores de contexto de audio
    }
  }

  // Efecto de sonido: Rescatar animal (arpegio brillante ascendente)
  playRescue() {
    if (this.isMuted || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.playTone(freq, 'triangle', 0.22, 0.35);
      }, i * 75);
    });
  }

  // Efecto de sonido: Recolectar comida (campanilla cristalina)
  playCollectFood() {
    if (this.isMuted || !this.ctx) return;
    this.playTone(880, 'sine', 0.1, 0.3);
    setTimeout(() => {
      this.playTone(1320, 'triangle', 0.25, 0.35);
    }, 70);
  }

  // Efecto de sonido: Entrega en el refugio (acorde triunfal mayor)
  playDelivery() {
    if (this.isMuted || !this.ctx) return;
    const chords = [392.00, 523.25, 659.25, 783.99, 1046.50]; // Sol mayor / Do mayor
    chords.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, 'sine', 0.5, 0.25);
      }, idx * 60);
    });
  }

  // Efecto de sonido: Pasos suaves en hierba
  playStep() {
    if (this.isMuted || !this.ctx) return;
    // Ruido con filtro pasabajo para simular crujido suave
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(90 + Math.random() * 30, this.ctx.currentTime);
      gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.08);
    } catch (e) {}
  }

  // Efecto de sonido: Click de botón UI
  playClick() {
    this.playTone(600, 'sine', 0.06, 0.15);
  }

  // Efecto de sonido: Ladrido sintético amigable
  playBark() {
    if (this.isMuted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const now = this.ctx.currentTime;
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.14);
    } catch (e) {}
  }

  // Efecto de sonido: Maullido sintético dulce
  playMeow() {
    if (this.isMuted || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const now = this.ctx.currentTime;
      osc.frequency.setValueAtTime(450, now);
      osc.frequency.linearRampToValueAtTime(680, now + 0.15);
      osc.frequency.linearRampToValueAtTime(520, now + 0.35);

      gain.gain.setValueAtTime(0.05, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.38);
    } catch (e) {}
  }

  // Música de fondo ambiental procedural (acordes apacibles y bucólicos)
  startBGM() {
    if (this.bgmPlaying || !this.ctx) return;
    this.bgmPlaying = true;
    
    // Progresión de acordes apacible: Fmaj -> Cmaj -> Dm -> Bb
    const chords = [
      [349.23, 440.00, 523.25], // Fa
      [261.63, 329.63, 392.00], // Do
      [293.66, 349.23, 440.00], // Re m
      [233.08, 293.66, 349.23]  // Si b
    ];
    let chordIdx = 0;

    const playChordStep = () => {
      if (!this.bgmPlaying || this.isMuted || !this.ctx) return;
      const current = chords[chordIdx % chords.length];
      chordIdx++;

      current.forEach((freq, noteI) => {
        try {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

          // Entrada y salida suave
          const startTime = this.ctx.currentTime + noteI * 0.18;
          const dur = 2.4;
          gain.gain.setValueAtTime(0.0001, startTime);
          gain.gain.linearRampToValueAtTime(0.07, startTime + 0.6);
          gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

          osc.connect(gain);
          gain.connect(this.bgmGain);

          osc.start(startTime);
          osc.stop(startTime + dur);
        } catch (e) {}
      });
    };

    playChordStep();
    this.bgmInterval = setInterval(playChordStep, 2600);
  }

  stopBGM() {
    this.bgmPlaying = false;
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }
}

// ============================================================================
// 2. GESTOR DE PARTÍCULAS 3D (CORAZONES, ESTRELLAS, HUMO)
// ============================================================================
class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
  }

  // Genera estallido de corazones (rescate o entrega)
  burstHearts(position, count = 14) {
    const geom = new THREE.SphereGeometry(0.12, 6, 6);
    const mat = new THREE.MeshBasicMaterial({ color: 0xFF5A79 });

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.copy(position);
      mesh.position.y += 0.8 + Math.random() * 0.4;
      mesh.position.x += (Math.random() - 0.5) * 0.8;
      mesh.position.z += (Math.random() - 0.5) * 0.8;

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 2.5,
        1.5 + Math.random() * 2.5,
        (Math.random() - 0.5) * 2.5
      );

      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity: vel,
        life: 1.0,
        decay: 0.8 + Math.random() * 0.5,
        scaleSpeed: -0.6
      });
    }
  }

  // Genera estrellas brillantes doradas (alimento)
  burstSparkles(position, count = 12) {
    const geom = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const mat = new THREE.MeshBasicMaterial({ color: 0xFFD166 });

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.copy(position);
      mesh.position.y += 0.5;

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 3.0,
        2.0 + Math.random() * 2.0,
        (Math.random() - 0.5) * 3.0
      );

      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity: vel,
        life: 1.0,
        decay: 1.0,
        scaleSpeed: -0.5
      });
    }
  }

  update(delta) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= p.decay * delta;
      p.mesh.position.addScaledVector(p.velocity, delta);
      p.velocity.y -= 3.5 * delta; // Gravedad suave
      p.mesh.rotation.x += 4 * delta;
      p.mesh.rotation.y += 4 * delta;

      const s = Math.max(0.01, p.life);
      p.mesh.scale.set(s, s, s);

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        this.particles.splice(i, 1);
      }
    }
  }
}

// ============================================================================
// 3. CLASE PRINCIPAL DEL VIDEOJUEGO
// ============================================================================
class AnimalRescueGame {
  constructor() {
    // Estado del juego: 'MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY'
    this.state = 'MENU';

    // Contenedores y referencias DOM
    this.container = document.getElementById('game-canvas-container');
    this.sound = new SoundController();

    // Contadores de juego
    this.stats = {
      rescuedCount: 0,
      deliveredCount: 0,
      foodCount: 0,
      score: 0,
      startTime: 0,
      elapsedSeconds: 0,
      highScore: parseInt(localStorage.getItem('rescate_animal_best_score') || '0', 10)
    };

    // Colecciones de entidades del mundo 3D
    this.animals = [];
    this.foodItems = [];
    this.colliders = []; // Cajas y cilindros de colisión

    // Configuración del jugador
    this.player = {
      group: new THREE.Group(),
      mesh: null,
      limbs: {},
      speed: 8.5,
      sprintSpeed: 14.5,
      isSprinting: false,
      position: new THREE.Vector3(0, 0, 18),
      velocity: new THREE.Vector3(),
      facingAngle: Math.PI,
      radius: 0.7,
      walkCycle: 0,
      isMoving: false,
      stepTimer: 0
    };

    // Cámara en tercera persona
    this.cameraParams = {
      distance: 9.5,
      height: 4.8,
      yaw: 0,        // Rotación horizontal
      pitch: 0.35,   // Inclinación vertical
      targetYaw: 0,
      targetPitch: 0.35,
      lookAtOffset: new THREE.Vector3(0, 1.4, 0),
      isDragging: false,
      lastMouseX: 0,
      lastMouseY: 0
    };

    // Entradas del usuario
    this.input = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
      interact: false,
      virtualStick: { x: 0, y: 0 }
    };

    // Zona de entrega (Refugio)
    this.safeZone = {
      position: new THREE.Vector3(0, 0, -18),
      radius: 5.5,
      meshRing: null
    };

    // Interacción activa cercana
    this.currentInteraction = null;

    // Reloj Three.js
    this.clock = new THREE.Clock();

    // Inicialización del juego
    this.initThree();
    this.particleSys = new ParticleSystem(this.scene);
    this.buildWorld();
    this.createPlayer();
    this.spawnAnimals();
    this.spawnFood();
    this.initUI();
    this.initInputs();
    this.initMobileControls();

    // Render loop
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);

    // Ajuste de tamaño
    window.addEventListener('resize', () => this.onWindowResize());
  }

  // --------------------------------------------------------------------------
  // INICIALIZACIÓN THREE.JS
  // --------------------------------------------------------------------------
  initThree() {
    // Escena
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8BD3E6); // Azul cielo amigable
    this.scene.fog = new THREE.FogExp2(0x8BD3E6, 0.009);

    // Cámara
    this.camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.1,
      350
    );

    // Renderizador WebGL optimizado
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.container.appendChild(this.renderer.domElement);

    // Iluminación ambiental y solar
    const ambientLight = new THREE.AmbientLight(0xFFF7EC, 0.68);
    this.scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x8BD3E6, 0x72A66A, 0.45);
    this.scene.add(hemiLight);

    // Sol con sombras suaves
    this.dirLight = new THREE.DirectionalLight(0xFFF9ED, 0.95);
    this.dirLight.position.set(40, 50, 30);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 130;
    const d = 50;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0006;
    this.scene.add(this.dirLight);
  }

  // --------------------------------------------------------------------------
  // CONSTRUCCIÓN DEL MUNDO Y ESCENARIO LOW-POLY
  // --------------------------------------------------------------------------
  buildWorld() {
    // 1. TERRENO PRINCIPAL CON CÉSPED
    const groundGeom = new THREE.PlaneGeometry(130, 130, 32, 32);
    // Aplicar ligeras ondulaciones naturales a los bordes
    const pos = groundGeom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const distFromCenter = Math.sqrt(vx * vx + vy * vy);
      if (distFromCenter > 38) {
        pos.setZ(i, Math.sin(vx * 0.15) * Math.cos(vy * 0.15) * 1.8);
      }
    }
    groundGeom.computeVertexNormals();

    const groundMat = new THREE.MeshLambertMaterial({ color: 0x72A66A });
    const ground = new THREE.Mesh(groundGeom, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 2. CAMINOS DE PIEDRA / TIERRA
    this.createStonePaths();

    // 3. REFUGIO PRINCIPAL "LA ESPERANZA"
    this.buildMainShelter();

    // 4. ZONA SEGURA DE ENTREGA (FRENTE AL REFUGIO)
    this.buildSafeDeliveryZone();

    // 5. CASETAS PARA PERROS (DOG KENNELS)
    this.buildDogHouses();

    // 6. ÁREA DE ALIMENTACIÓN Y DESCANSO
    this.buildFeedingAndRestArea();

    // 7. PARQUE DE AGILIDAD CANINA
    this.buildAgilityPark();

    // 8. ESTANQUE CON PUENTE DE MADERA
    this.buildPondAndBridge();

    // 9. VEGETACIÓN: ÁRBOLES, ARBUSTOS Y FLORES
    this.populateVegetation();

    // 10. VALLAS PERIMETRALES Y OBSTÁCULOS DE COLISIÓN
    this.buildPerimeterFences();

    // 11. DECORACIONES EXTRA: FAROLAS, CARTELES, CARRETILLAS
    this.addPropsAndSigns();
  }

  // Caminos de adoquines estilizados
  createStonePaths() {
    const pathMat = new THREE.MeshLambertMaterial({ color: 0xD9C3A8 });
    const pathGeom = new THREE.CircleGeometry(0.7, 7);

    // Puntos clave de caminos que unen el centro, refugio, parque y descanso
    const pathPoints = [
      // Del centro al refugio
      [0, 18], [0, 14], [0, 10], [0, 6], [0, 2], [0, -2], [0, -6], [0, -10], [0, -14],
      // Camino este al parque de cachorros
      [3, 0], [7, -2], [11, -4], [15, -6], [19, -8], [23, -8],
      // Camino oeste al área de descanso
      [-3, 2], [-7, 2], [-11, 2], [-15, 0], [-19, -2], [-23, -6],
      // Camino sur hacia los prados
      [2, 22], [4, 26], [6, 30], [-2, 22], [-4, 26]
    ];

    pathPoints.forEach(([px, pz]) => {
      const stone = new THREE.Mesh(pathGeom, pathMat);
      stone.rotation.x = -Math.PI / 2;
      stone.position.set(px + (Math.random() - 0.5) * 0.4, 0.02, pz + (Math.random() - 0.5) * 0.4);
      stone.scale.set(1 + Math.random() * 0.3, 1 + Math.random() * 0.3, 1);
      stone.receiveShadow = true;
      this.scene.add(stone);
    });
  }

  // Edificio principal del refugio con porche, ventanas, chimenea
  buildMainShelter() {
    const shelterGroup = new THREE.Group();
    shelterGroup.position.set(0, 0, -28);

    // Paredes principales (madera clara y crema)
    const wallMat = new THREE.MeshLambertMaterial({ color: 0xFFF4DF });
    const wallGeom = new THREE.BoxGeometry(16, 7, 10);
    const walls = new THREE.Mesh(wallGeom, wallMat);
    walls.position.y = 3.5;
    walls.castShadow = true;
    walls.receiveShadow = true;
    shelterGroup.add(walls);

    // Tejado a dos aguas (tejas terracota / naranja rústico)
    const roofMat = new THREE.MeshLambertMaterial({ color: 0xC4573B });
    const roofGeom = new THREE.ConeGeometry(12, 4.5, 4);
    const roof = new THREE.Mesh(roofGeom, roofMat);
    roof.position.y = 9.2;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.4, 1, 1.1);
    roof.castShadow = true;
    shelterGroup.add(roof);

    // Porche frontal con columnas de madera
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x986B48 });
    const porchFloorGeom = new THREE.BoxGeometry(16, 0.4, 4);
    const porchFloor = new THREE.Mesh(porchFloorGeom, woodMat);
    porchFloor.position.set(0, 0.2, 7);
    porchFloor.receiveShadow = true;
    shelterGroup.add(porchFloor);

    // 4 Columnas del porche
    const pillarGeom = new THREE.CylinderGeometry(0.22, 0.22, 5, 8);
    const colX = [-7, -2.5, 2.5, 7];
    colX.forEach(cx => {
      const col = new THREE.Mesh(pillarGeom, woodMat);
      col.position.set(cx, 2.5, 8.5);
      col.castShadow = true;
      shelterGroup.add(col);
    });

    // Techo del porche
    const porchRoofGeom = new THREE.BoxGeometry(16.5, 0.4, 4.5);
    const porchRoof = new THREE.Mesh(porchRoofGeom, roofMat);
    porchRoof.position.set(0, 5.2, 7.2);
    porchRoof.rotation.x = 0.15;
    porchRoof.castShadow = true;
    shelterGroup.add(porchRoof);

    // Puerta de entrada acogedora
    const doorMat = new THREE.MeshLambertMaterial({ color: 0x5C4033 });
    const doorGeom = new THREE.BoxGeometry(2.4, 4.2, 0.2);
    const door = new THREE.Mesh(doorGeom, doorMat);
    door.position.set(0, 2.1, 5.1);
    shelterGroup.add(door);

    // Ventanas con marcos
    const glassMat = new THREE.MeshLambertMaterial({ color: 0x8BD3E6, transparent: true, opacity: 0.85 });
    const winGeom = new THREE.BoxGeometry(2, 2.2, 0.15);
    [-4.5, 4.5].forEach(wx => {
      const win = new THREE.Mesh(winGeom, glassMat);
      win.position.set(wx, 3.5, 5.1);
      shelterGroup.add(win);
    });

    // Chimenea con ladrillos
    const chimMat = new THREE.MeshLambertMaterial({ color: 0x8D5B4C });
    const chimGeom = new THREE.BoxGeometry(1.6, 5, 1.6);
    const chim = new THREE.Mesh(chimGeom, chimMat);
    chim.position.set(5.5, 9.5, 0);
    chim.castShadow = true;
    shelterGroup.add(chim);

    // Letrero grande "REFUGIO LA ESPERANZA"
    const signBoardMat = new THREE.MeshLambertMaterial({ color: 0xFFF9EE });
    const signBoardGeom = new THREE.BoxGeometry(8, 1.5, 0.25);
    const signBoard = new THREE.Mesh(signBoardGeom, signBoardMat);
    signBoard.position.set(0, 6.2, 7.8);
    signBoard.castShadow = true;
    shelterGroup.add(signBoard);

    this.scene.add(shelterGroup);

    // Colisión física para el edificio del refugio
    this.colliders.push({
      type: 'box',
      minX: -8.8,
      maxX: 8.8,
      minZ: -34,
      maxZ: -22
    });
  }

  // Zona claramente identificable para la entrega de animales
  buildSafeDeliveryZone() {
    const zoneGroup = new THREE.Group();
    zoneGroup.position.copy(this.safeZone.position);

    // Anillo exterior brillante sobre el césped
    const ringGeom = new THREE.RingGeometry(4.2, 5.4, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x72A66A,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6
    });
    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.05;
    zoneGroup.add(ringMesh);
    this.safeZone.meshRing = ringMesh;

    // Círculo interior suave
    const innerGeom = new THREE.CircleGeometry(4.2, 32);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xFFF4DF,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide
    });
    const innerMesh = new THREE.Mesh(innerGeom, innerMat);
    innerMesh.rotation.x = -Math.PI / 2;
    innerMesh.position.y = 0.03;
    zoneGroup.add(innerMesh);

    // 4 Postes con banderines decorativos delimitando la zona segura
    const postMat = new THREE.MeshLambertMaterial({ color: 0x986B48 });
    const postGeom = new THREE.CylinderGeometry(0.12, 0.12, 2.8, 8);
    const bannerColors = [0xF4A261, 0x72A66A, 0x8BD3E6, 0xE76F51];

    const corners = [
      [-4.5, -3.5], [4.5, -3.5], [-4.5, 3.5], [4.5, 3.5]
    ];

    corners.forEach(([cx, cz], i) => {
      const post = new THREE.Mesh(postGeom, postMat);
      post.position.set(cx, 1.4, cz);
      post.castShadow = true;
      zoneGroup.add(post);

      // Banderín en la punta
      const flagGeom = new THREE.ConeGeometry(0.3, 0.6, 3);
      const flagMat = new THREE.MeshLambertMaterial({ color: bannerColors[i % bannerColors.length] });
      const flag = new THREE.Mesh(flagGeom, flagMat);
      flag.position.set(cx, 2.9, cz);
      flag.rotation.z = Math.PI;
      zoneGroup.add(flag);
    });

    // Camitas y mantas mullidas para los animales entregados
    const bedMat = new THREE.MeshLambertMaterial({ color: 0xE76F51 });
    const bedGeom = new THREE.CylinderGeometry(0.85, 0.85, 0.22, 16);
    const bedCoords = [
      [-2.2, -1.8], [2.2, -1.8], [-2.4, 1.5], [2.4, 1.5], [0, 2.2], [0, -2.2]
    ];
    this.shelterBeds = [];

    bedCoords.forEach(([bx, bz]) => {
      const bed = new THREE.Mesh(bedGeom, bedMat);
      bed.position.set(bx, 0.12, bz);
      bed.receiveShadow = true;
      zoneGroup.add(bed);

      // Almohada suave blanca en el centro
      const pillowGeom = new THREE.CylinderGeometry(0.65, 0.65, 0.15, 14);
      const pillowMat = new THREE.MeshLambertMaterial({ color: 0xFFF9EE });
      const pillow = new THREE.Mesh(pillowGeom, pillowMat);
      pillow.position.set(bx, 0.2, bz);
      zoneGroup.add(pillow);

      this.shelterBeds.push(new THREE.Vector3(
        this.safeZone.position.x + bx,
        0,
        this.safeZone.position.z + bz
      ));
    });

    // Platos de agua y comida decorativos
    const bowlMat = new THREE.MeshLambertMaterial({ color: 0x8BD3E6 });
    const bowlGeom = new THREE.CylinderGeometry(0.3, 0.2, 0.15, 12);
    [-1.2, 1.2].forEach(bx => {
      const bowl = new THREE.Mesh(bowlGeom, bowlMat);
      bowl.position.set(bx, 0.08, 0);
      zoneGroup.add(bowl);
    });

    this.scene.add(zoneGroup);
  }

  // 3 Casetas para perros de colores vivos
  buildDogHouses() {
    const houseConfigs = [
      { x: 18, z: -22, rot: -0.4, color: 0xE76F51 },
      { x: 23, z: -20, rot: -0.2, color: 0x72A66A },
      { x: 27, z: -16, rot: 0.3, color: 0xF4A261 }
    ];

    const wallMat = new THREE.MeshLambertMaterial({ color: 0xFFF4DF });
    const holeMat = new THREE.MeshLambertMaterial({ color: 0x345B42 });

    houseConfigs.forEach(cfg => {
      const houseGroup = new THREE.Group();
      houseGroup.position.set(cfg.x, 0, cfg.z);
      houseGroup.rotation.y = cfg.rot;

      // Base de la caseta
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2, 2.6), wallMat);
      box.position.y = 1;
      box.castShadow = true;
      box.receiveShadow = true;
      houseGroup.add(box);

      // Techo inclinado
      const roofMat = new THREE.MeshLambertMaterial({ color: cfg.color });
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.4, 4), roofMat);
      roof.position.y = 2.6;
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.1, 1, 1.2);
      roof.castShadow = true;
      houseGroup.add(roof);

      // Entrada arqueada
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 12), holeMat);
      hole.position.set(0, 0.8, 1.3);
      hole.rotation.x = Math.PI / 2;
      houseGroup.add(hole);

      // Comedero enfrente
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.2, 0.12, 10),
        new THREE.MeshLambertMaterial({ color: 0xFFFFFF })
      );
      bowl.position.set(0.6, 0.06, 2.0);
      houseGroup.add(bowl);

      this.scene.add(houseGroup);

      // Colisionador para la caseta
      this.colliders.push({
        type: 'cylinder',
        x: cfg.x,
        z: cfg.z,
        radius: 1.6
      });
    });
  }

  // Zona de alimentación y descanso con pérgola, mesas y bebedero
  buildFeedingAndRestArea() {
    const areaGroup = new THREE.Group();
    areaGroup.position.set(-20, 0, -4);

    // Pérgola de madera
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x986B48 });
    const postGeom = new THREE.CylinderGeometry(0.18, 0.18, 3.8, 8);

    const pergolaPosts = [
      [-3.5, -2.5], [3.5, -2.5], [-3.5, 2.5], [3.5, 2.5]
    ];
    pergolaPosts.forEach(([px, pz]) => {
      const p = new THREE.Mesh(postGeom, woodMat);
      p.position.set(px, 1.9, pz);
      p.castShadow = true;
      areaGroup.add(p);
    });

    // Vigas superiores de la pérgola
    const beamGeom = new THREE.BoxGeometry(8, 0.25, 0.3);
    for (let bz = -2.5; bz <= 2.5; bz += 1.2) {
      const beam = new THREE.Mesh(beamGeom, woodMat);
      beam.position.set(0, 3.9, bz);
      beam.castShadow = true;
      areaGroup.add(beam);
    }

    // Mesa de picnic de madera
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.2, 1.6), woodMat);
    tableTop.position.set(0, 1.2, 0);
    tableTop.castShadow = true;
    areaGroup.add(tableTop);

    // Bancos de la mesa
    [-1.4, 1.4].forEach(bz => {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.15, 0.6), woodMat);
      bench.position.set(0, 0.65, bz);
      bench.castShadow = true;
      areaGroup.add(bench);
    });

    // Gran bebedero comunitario
    const troughMat = new THREE.MeshLambertMaterial({ color: 0x8D7D6E });
    const trough = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 1.2), troughMat);
    trough.position.set(0, 0.3, 4.2);
    trough.castShadow = true;
    areaGroup.add(trough);

    // Agua limpia dentro del bebedero
    const waterMat = new THREE.MeshLambertMaterial({ color: 0x48CAE4 });
    const water = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 1.0), waterMat);
    water.position.set(0, 0.5, 4.2);
    areaGroup.add(water);

    this.scene.add(areaGroup);

    // Colisión de la pérgola
    this.colliders.push({
      type: 'cylinder',
      x: -20,
      z: -4,
      radius: 3.2
    });
  }

  // Parque de juegos y agilidad canina (vallas, balancín, túnel)
  buildAgilityPark() {
    const parkGroup = new THREE.Group();
    parkGroup.position.set(24, 0, -4);

    // Balancín / rampa de entrenamiento
    const rampMat = new THREE.MeshLambertMaterial({ color: 0xF4A261 });
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.18, 0.9), rampMat);
    ramp.position.set(0, 0.5, -3);
    ramp.rotation.z = 0.2;
    ramp.castShadow = true;
    parkGroup.add(ramp);

    // Vallas de salto de obstáculos
    const poleMat = new THREE.MeshLambertMaterial({ color: 0xE76F51 });
    const hurdleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), poleMat);
    hurdleBar.rotation.z = Math.PI / 2;
    hurdleBar.position.set(0, 0.6, 2);
    hurdleBar.castShadow = true;
    parkGroup.add(hurdleBar);

    // Túnel de tela para cachorros
    const tunnelMat = new THREE.MeshLambertMaterial({ color: 0x72A66A, side: THREE.DoubleSide });
    const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.2, 12, 1, true), tunnelMat);
    tunnel.rotation.z = Math.PI / 2;
    tunnel.position.set(0, 0.9, 5.5);
    tunnel.castShadow = true;
    parkGroup.add(tunnel);

    this.scene.add(parkGroup);

    this.colliders.push({
      type: 'cylinder',
      x: 24,
      z: -4,
      radius: 2.8
    });
  }

  // Estanque relajante con nenúfares y puente de madera
  buildPondAndBridge() {
    const pondGroup = new THREE.Group();
    pondGroup.position.set(16, 0, 18);

    // Superficie del agua
    const waterMat = new THREE.MeshLambertMaterial({
      color: 0x48CAE4,
      transparent: true,
      opacity: 0.85
    });
    const pondMesh = new THREE.Mesh(new THREE.CircleGeometry(4.8, 24), waterMat);
    pondMesh.rotation.x = -Math.PI / 2;
    pondMesh.position.y = 0.04;
    pondGroup.add(pondMesh);

    // Orilla de piedras alrededor del estanque
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0x8E9AAF });
    for (let a = 0; a < Math.PI * 2; a += 0.45) {
      const sx = Math.cos(a) * 4.9;
      const sz = Math.sin(a) * 4.9;
      const stone = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.35 + Math.random() * 0.25),
        stoneMat
      );
      stone.position.set(sx, 0.15, sz);
      stone.castShadow = true;
      pondGroup.add(stone);
    }

    // Puente arqueado que cruza un lado del estanque
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x986B48 });
    const bridgePlank = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 1.4), woodMat);
    bridgePlank.position.set(0, 0.5, 0);
    bridgePlank.castShadow = true;
    pondGroup.add(bridgePlank);

    // Barandilla del puente
    const railGeom = new THREE.CylinderGeometry(0.06, 0.06, 4.2, 8);
    [-0.6, 0.6].forEach(rz => {
      const rail = new THREE.Mesh(railGeom, woodMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, 1.1, rz);
      pondGroup.add(rail);
    });

    this.scene.add(pondGroup);

    // Colisión del estanque
    this.colliders.push({
      type: 'cylinder',
      x: 16,
      z: 18,
      radius: 4.2
    });
  }

  // Árboles, arbustos y flores distribuidos armoniosamente
  populateVegetation() {
    // Generador de árboles tipo roble / copa redonda
    const createRoundTree = (x, z, scale = 1) => {
      const tree = new THREE.Group();
      tree.position.set(x, 0, z);

      // Tronco
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x7A4B26 });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35 * scale, 0.5 * scale, 3.2 * scale, 8), trunkMat);
      trunk.position.y = 1.6 * scale;
      trunk.castShadow = true;
      tree.add(trunk);

      // Capas de copa esféricas / low-poly
      const foliageMat = new THREE.MeshLambertMaterial({ color: 0x345B42 });
      const foliageGeom = new THREE.DodecahedronGeometry(1.8 * scale, 1);
      const foliage = new THREE.Mesh(foliageGeom, foliageMat);
      foliage.position.y = 3.8 * scale;
      foliage.castShadow = true;
      tree.add(foliage);

      const topFoliage = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3 * scale, 1), foliageMat);
      topFoliage.position.set(0.3 * scale, 4.8 * scale, 0.2 * scale);
      topFoliage.castShadow = true;
      tree.add(topFoliage);

      this.scene.add(tree);
      this.colliders.push({ type: 'cylinder', x, z, radius: 0.9 * scale });
    };

    // Generador de árboles tipo pino cónico
    const createPineTree = (x, z, scale = 1) => {
      const pine = new THREE.Group();
      pine.position.set(x, 0, z);

      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5C4033 });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.42 * scale, 2.5 * scale, 7), trunkMat);
      trunk.position.y = 1.25 * scale;
      trunk.castShadow = true;
      pine.add(trunk);

      const pineMat = new THREE.MeshLambertMaterial({ color: 0x2D5A3D });
      const coneSizes = [
        { r: 2.0, h: 2.2, y: 2.6 },
        { r: 1.5, h: 1.9, y: 3.8 },
        { r: 1.0, h: 1.5, y: 4.8 }
      ];
      coneSizes.forEach(c => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(c.r * scale, c.h * scale, 7), pineMat);
        cone.position.y = c.y * scale;
        cone.castShadow = true;
        pine.add(cone);
      });

      this.scene.add(pine);
      this.colliders.push({ type: 'cylinder', x, z, radius: 0.8 * scale });
    };

    // Árbol con manzanas (área oeste)
    const createAppleTree = (x, z) => {
      createRoundTree(x, z, 1.15);
      const appleMat = new THREE.MeshLambertMaterial({ color: 0xE76F51 });
      const appleGeom = new THREE.SphereGeometry(0.18, 6, 6);
      const offsets = [
        [-0.8, 3.8, 0.9], [0.9, 4.1, 0.7], [-0.5, 4.4, -0.9], [0.7, 3.6, -0.8]
      ];
      offsets.forEach(([ox, oy, oz]) => {
        const apple = new THREE.Mesh(appleGeom, appleMat);
        apple.position.set(x + ox, oy, z + oz);
        apple.castShadow = true;
        this.scene.add(apple);
      });
    };

    // Distribución estratégica de árboles por la villa
    const treesData = [
      // Alrededor del refugio (Norte)
      { type: 'pine', x: -14, z: -26, s: 1.2 },
      { type: 'pine', x: -18, z: -30, s: 1.4 },
      { type: 'pine', x: 16, z: -32, s: 1.3 },
      { type: 'pine', x: 22, z: -28, s: 1.1 },
      // Lado este (cerca del parque canino)
      { type: 'round', x: 32, z: -6, s: 1.1 },
      { type: 'round', x: 30, z: 6, s: 1.2 },
      { type: 'pine', x: 28, z: 12, s: 1.3 },
      // Lado oeste (cerca de picnic y descanso)
      { type: 'apple', x: -28, z: -12, s: 1.1 },
      { type: 'round', x: -26, z: 4, s: 1.3 },
      { type: 'apple', x: -29, z: 12, s: 1.0 },
      // Sur y praderas
      { type: 'round', x: -18, z: 24, s: 1.2 },
      { type: 'round', x: -10, z: 32, s: 1.3 },
      { type: 'pine', x: 24, z: 28, s: 1.4 },
      { type: 'pine', x: 8, z: 34, s: 1.2 },
      { type: 'round', x: -32, z: -2, s: 1.2 },
      { type: 'pine', x: 34, z: -18, s: 1.3 }
    ];

    treesData.forEach(t => {
      if (t.type === 'round') createRoundTree(t.x, t.z, t.s);
      else if (t.type === 'pine') createPineTree(t.x, t.z, t.s);
      else if (t.type === 'apple') createAppleTree(t.x, t.z);
    });

    // Arbustos florales
    const bushMat = new THREE.MeshLambertMaterial({ color: 0x558B50 });
    const bushGeom = new THREE.DodecahedronGeometry(0.7, 1);
    const bushCoords = [
      [-12, -18], [-8, -22], [10, -22], [14, -18],
      [-16, 2], [-22, 10], [18, -12], [28, -2],
      [-6, 16], [8, 14], [-14, 20], [18, 28]
    ];
    bushCoords.forEach(([bx, bz]) => {
      const bush = new THREE.Mesh(bushGeom, bushMat);
      bush.position.set(bx, 0.45, bz);
      bush.scale.set(1 + Math.random() * 0.4, 0.8 + Math.random() * 0.3, 1 + Math.random() * 0.4);
      bush.castShadow = true;
      this.scene.add(bush);
    });

    // Flores coloridas en pequeños ramilletes (rojas, amarillas y violetas)
    const flowerColors = [0xE76F51, 0xF4A261, 0x9B5DE5, 0xFFFFFF];
    const flowerGeom = new THREE.BoxGeometry(0.18, 0.22, 0.18);
    for (let f = 0; f < 65; f++) {
      const fx = (Math.random() - 0.5) * 65;
      const fz = (Math.random() - 0.5) * 65;
      // No plantar en el camino central ni dentro del refugio
      if (Math.abs(fx) < 3 && Math.abs(fz) < 18) continue;
      if (Math.abs(fx) < 8 && fz < -20) continue;

      const fMat = new THREE.MeshLambertMaterial({
        color: flowerColors[Math.floor(Math.random() * flowerColors.length)]
      });
      const flower = new THREE.Mesh(flowerGeom, fMat);
      flower.position.set(fx, 0.14, fz);
      this.scene.add(flower);
    }
  }

  // Vallas de madera perimetrales para evitar salir del mapa
  buildPerimeterFences() {
    const fenceMat = new THREE.MeshLambertMaterial({ color: 0x986B48 });
    const postGeom = new THREE.CylinderGeometry(0.12, 0.12, 1.4, 6);
    const railGeom = new THREE.BoxGeometry(3.6, 0.12, 0.1);

    const placeFenceSegment = (x, z, rotY) => {
      const seg = new THREE.Group();
      seg.position.set(x, 0, z);
      seg.rotation.y = rotY;

      // 2 Postes
      [-1.8, 1.8].forEach(px => {
        const p = new THREE.Mesh(postGeom, fenceMat);
        p.position.set(px, 0.7, 0);
        p.castShadow = true;
        seg.add(p);
      });

      // 2 Rieles horizontales
      [0.45, 0.95].forEach(ry => {
        const r = new THREE.Mesh(railGeom, fenceMat);
        r.position.set(0, ry, 0);
        r.castShadow = true;
        seg.add(r);
      });

      this.scene.add(seg);
    };

    // Límites perimetrales del mundo (Norte, Sur, Este, Oeste)
    const bound = 38;
    for (let i = -bound; i <= bound; i += 3.6) {
      // Norte (con hueco para el refugio)
      if (Math.abs(i) > 12) placeFenceSegment(i, -bound, 0);
      // Sur
      placeFenceSegment(i, bound, 0);
      // Este
      placeFenceSegment(bound, i, Math.PI / 2);
      // Oeste
      placeFenceSegment(-bound, i, Math.PI / 2);
    }

    // Colisionadores de los límites exteriores
    this.colliders.push(
      { type: 'box', minX: -bound - 2, maxX: bound + 2, minZ: bound - 1, maxZ: bound + 3 },
      { type: 'box', minX: -bound - 2, maxX: bound + 2, minZ: -bound - 3, maxZ: -bound + 1 },
      { type: 'box', minX: bound - 1, maxX: bound + 3, minZ: -bound, maxZ: bound },
      { type: 'box', minX: -bound - 3, maxX: -bound + 1, minZ: -bound, maxZ: bound }
    );
  }

  // Farolas de luz cálida, carretillas, almiares de paja y carteles
  addPropsAndSigns() {
    // Farolas con luz puntual tenue
    const lampCoords = [
      [3, 8], [-3, 8], [3, -12], [-3, -12], [14, -6], [-14, -6]
    ];
    const lampMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xFFE082 });

    lampCoords.forEach(([lx, lz]) => {
      const lamp = new THREE.Group();
      lamp.position.set(lx, 0, lz);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 3.6, 8), lampMat);
      post.position.y = 1.8;
      post.castShadow = true;
      lamp.add(post);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), lampGlowMat);
      bulb.position.y = 3.6;
      lamp.add(bulb);

      this.scene.add(lamp);
      this.colliders.push({ type: 'cylinder', x: lx, z: lz, radius: 0.5 });
    });

    // Cartel de madera con indicaciones
    const signGroup = new THREE.Group();
    signGroup.position.set(2, 0, 14);
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 2.2, 8),
      new THREE.MeshLambertMaterial({ color: 0x986B48 })
    );
    post.position.y = 1.1;
    post.castShadow = true;
    signGroup.add(post);

    // Flechas de dirección
    const arrowMat = new THREE.MeshLambertMaterial({ color: 0xFFF4DF });
    const arrow1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 0.08), arrowMat);
    arrow1.position.set(0.4, 1.8, 0);
    arrow1.rotation.y = 0.2;
    signGroup.add(arrow1);

    const arrow2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 0.08), arrowMat);
    arrow2.position.set(-0.4, 1.4, 0);
    arrow2.rotation.y = -0.3;
    signGroup.add(arrow2);

    this.scene.add(signGroup);

    // Almiares / fardos de paja (área sureste de granero)
    const hayMat = new THREE.MeshLambertMaterial({ color: 0xE9C46A });
    const hayCoords = [
      [22, 22], [24, 21], [23, 23.5]
    ];
    hayCoords.forEach(([hx, hz], i) => {
      const bale = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.2), hayMat);
      bale.position.set(hx, 0.6 + (i === 2 ? 1.0 : 0), hz);
      bale.rotation.y = i * 0.4;
      bale.castShadow = true;
      bale.receiveShadow = true;
      this.scene.add(bale);
    });
    this.colliders.push({ type: 'cylinder', x: 23, z: 22, radius: 2.2 });
  }

  // --------------------------------------------------------------------------
  // MODELADO PROCEDURAL DEL RESCATISTA Y ANIMACIÓN HUMANA
  // --------------------------------------------------------------------------
  createPlayer() {
    const root = this.player.group;
    root.position.copy(this.player.position);
    root.rotation.y = this.player.facingAngle;

    // Paleta de ropa del rescatista
    const vestMat = new THREE.MeshLambertMaterial({ color: 0x345B42 }); // Verde oscuro de trabajo
    const shirtMat = new THREE.MeshLambertMaterial({ color: 0xFFF4DF }); // Crema interior
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xF5CBA7 }); // Tono de piel
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x72A66A }); // Pantalón verde natural
    const bootMat = new THREE.MeshLambertMaterial({ color: 0x5C4033 }); // Botas marrón madera
    const hairMat = new THREE.MeshLambertMaterial({ color: 0x4A2E1B }); // Cabello
    const capMat = new THREE.MeshLambertMaterial({ color: 0x345B42 }); // Gorra de rescatista
    const badgeMat = new THREE.MeshLambertMaterial({ color: 0xF4A261 }); // Insignia naranja

    // 1. Torso y chaleco de trabajo
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.1, 0.5), vestMat);
    torso.position.y = 1.65;
    torso.castShadow = true;
    root.add(torso);

    // Cruz/Insignia de rescate en la espalda y pecho
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.52), badgeMat);
    badge.position.set(0, 1.75, 0);
    root.add(badge);

    // 2. Cabeza y rostro
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.5, 0);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.6), skinMat);
    head.castShadow = true;
    headGroup.add(head);

    // Cabello
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.25, 0.64), hairMat);
    hair.position.y = 0.26;
    headGroup.add(hair);

    // Gorra con visera de rescatista
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.68), capMat);
    cap.position.y = 0.35;
    headGroup.add(cap);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.35), capMat);
    visor.position.set(0, 0.28, 0.42);
    headGroup.add(visor);

    // Ojos estilizados
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x222222 });
    [-0.16, 0.16].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), eyeMat);
      eye.position.set(ex, 0, 0.32);
      headGroup.add(eye);
    });

    root.add(headGroup);
    this.player.limbs.head = headGroup;

    // 3. Brazos articulados (izquierdo y derecho)
    const armGeom = new THREE.BoxGeometry(0.26, 0.95, 0.26);

    // Brazo izquierdo
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.55, 2.05, 0);
    const leftArm = new THREE.Mesh(armGeom, shirtMat);
    leftArm.position.y = -0.42;
    leftArm.castShadow = true;
    leftArmPivot.add(leftArm);
    root.add(leftArmPivot);
    this.player.limbs.leftArm = leftArmPivot;

    // Brazo derecho
    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.55, 2.05, 0);
    const rightArm = new THREE.Mesh(armGeom, shirtMat);
    rightArm.position.y = -0.42;
    rightArm.castShadow = true;
    rightArmPivot.add(rightArm);
    root.add(rightArmPivot);
    this.player.limbs.rightArm = rightArmPivot;

    // 4. Piernas articuladas con botas
    const legGeom = new THREE.BoxGeometry(0.32, 1.05, 0.32);

    // Pierna izquierda
    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.25, 1.1, 0);
    const leftLeg = new THREE.Mesh(legGeom, pantsMat);
    leftLeg.position.y = -0.5;
    leftLeg.castShadow = true;
    leftLegPivot.add(leftLeg);

    const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.44), bootMat);
    leftBoot.position.set(0, -0.92, 0.06);
    leftBoot.castShadow = true;
    leftLegPivot.add(leftBoot);

    root.add(leftLegPivot);
    this.player.limbs.leftLeg = leftLegPivot;

    // Pierna derecha
    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.25, 1.1, 0);
    const rightLeg = new THREE.Mesh(legGeom, pantsMat);
    rightLeg.position.y = -0.5;
    rightLeg.castShadow = true;
    rightLegPivot.add(rightLeg);

    const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.44), bootMat);
    rightBoot.position.set(0, -0.92, 0.06);
    rightBoot.castShadow = true;
    rightLegPivot.add(rightBoot);

    root.add(rightLegPivot);
    this.player.limbs.rightLeg = rightLegPivot;

    this.scene.add(root);
  }

  // --------------------------------------------------------------------------
  // MODELADO Y CREACIÓN DE LOS 6 ANIMALES 3D (4 PERROS + 2 GATOS)
  // --------------------------------------------------------------------------
  spawnAnimals() {
    const animalDefs = [
      // PERRO 1: MAX (Golden Retriever)
      {
        id: 'max',
        name: 'Max',
        type: 'perro',
        breed: 'Golden Retriever',
        colorFur: 0xE0A96D,
        colorDetail: 0xF4D06F,
        sizeScale: 1.0,
        pos: new THREE.Vector3(22, 0, -8),
        desc: 'Un cariñoso labrador dorado que adora correr y jugar.',
        earType: 'floppy'
      },
      // PERRO 2: LUNA (Dálmata)
      {
        id: 'luna',
        name: 'Luna',
        type: 'perro',
        breed: 'Dálmata',
        colorFur: 0xF5F5F5,
        colorDetail: 0x222222,
        sizeScale: 0.95,
        pos: new THREE.Vector3(-24, 0, -10),
        desc: 'Una dálmata muy juguetona que se despistó comiendo flores.',
        earType: 'floppy',
        hasSpots: true
      },
      // PERRO 3: ROCKY (Beagle Cachorro)
      {
        id: 'rocky',
        name: 'Rocky',
        type: 'perro',
        breed: 'Beagle',
        colorFur: 0x8D5B4C,
        colorDetail: 0xFFF4DF,
        sizeScale: 0.75,
        pos: new THREE.Vector3(25, 0, 22),
        desc: 'Un cachorro beagle pequeño, curioso y siempre hambriento.',
        earType: 'floppy'
      },
      // PERRO 4: TOBY (Pastor / Husky)
      {
        id: 'toby',
        name: 'Toby',
        type: 'perro',
        breed: 'Pastor Husky',
        colorFur: 0x404044,
        colorDetail: 0xEAD8C3,
        sizeScale: 1.05,
        pos: new THREE.Vector3(-22, 0, 24),
        desc: 'Un noble perro con orejas erguidas y espíritu aventurero.',
        earType: 'pointed'
      },
      // GATO 1: MISI (Gato Atigrado Naranja)
      {
        id: 'misi',
        name: 'Misi',
        type: 'gato',
        breed: 'Atigrado Naranja',
        colorFur: 0xE76F51,
        colorDetail: 0xFFD8BE,
        sizeScale: 0.65,
        pos: new THREE.Vector3(-8, 0, 10),
        desc: 'Un gatito naranja cariñoso al que le fascina ronronear.',
        earType: 'cat'
      },
      // GATO 2: SOMBRA (Gatita Negra con Ojos Esmeralda)
      {
        id: 'sombra',
        name: 'Sombra',
        type: 'gato',
        breed: 'Gata Bombay',
        colorFur: 0x242426,
        colorDetail: 0x2EC4B6,
        sizeScale: 0.62,
        pos: new THREE.Vector3(14, 0, -25),
        desc: 'Una elegante gatita negra de ojos verdes que buscaba refugio.',
        earType: 'cat'
      }
    ];

    animalDefs.forEach(def => {
      const animalObj = this.buildAnimalMesh(def);
      this.animals.push(animalObj);
      this.scene.add(animalObj.group);
    });
  }

  // Constructor 3D detallado de modelos de cuadrúpedos (perros y gatos)
  buildAnimalMesh(def) {
    const group = new THREE.Group();
    group.position.copy(def.pos);
    const s = def.sizeScale;

    const mainMat = new THREE.MeshLambertMaterial({ color: def.colorFur });
    const detailMat = new THREE.MeshLambertMaterial({ color: def.colorDetail });
    const noseMat = new THREE.MeshLambertMaterial({ color: 0x1A1A1A });
    const eyeMat = new THREE.MeshBasicMaterial({
      color: def.type === 'gato' ? def.colorDetail : 0x222222
    });

    const limbs = {};

    // 1. Cuerpo / Torso
    const isCat = def.type === 'gato';
    const bodyLength = (isCat ? 1.0 : 1.25) * s;
    const bodyHeight = (isCat ? 0.6 : 0.75) * s;
    const bodyWidth = (isCat ? 0.55 : 0.68) * s;

    const body = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth, bodyHeight, bodyLength), mainMat);
    body.position.y = (bodyHeight / 2 + 0.55) * s;
    body.castShadow = true;
    group.add(body);
    limbs.body = body;

    // Manchas si es Dálmata
    if (def.hasSpots) {
      const spotMat = new THREE.MeshLambertMaterial({ color: 0x111111 });
      const spotGeom = new THREE.BoxGeometry(0.18, 0.18, 0.18);
      [
        [-0.28, 0.2, 0.2], [0.28, -0.1, -0.2], [0, 0.35, 0.1], [-0.25, -0.1, -0.3]
      ].forEach(([sx, sy, sz]) => {
        const spot = new THREE.Mesh(spotGeom, spotMat);
        spot.position.set(sx * s, sy * s, sz * s);
        body.add(spot);
      });
    }

    // 2. Cabeza y hocico
    const headGroup = new THREE.Group();
    headGroup.position.set(0, (bodyHeight + 0.65) * s, (bodyLength / 2 + 0.25) * s);

    const headSize = (isCat ? 0.55 : 0.65) * s;
    const head = new THREE.Mesh(new THREE.BoxGeometry(headSize, headSize, headSize), mainMat);
    head.castShadow = true;
    headGroup.add(head);

    // Hocico
    const snoutLength = (isCat ? 0.22 : 0.42) * s;
    const snout = new THREE.Mesh(new THREE.BoxGeometry(headSize * 0.65, headSize * 0.48, snoutLength), detailMat);
    snout.position.set(0, -0.1 * s, (headSize / 2 + snoutLength / 2) * s);
    headGroup.add(snout);

    // Naricita
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12 * s, 0.1 * s, 0.08 * s), noseMat);
    nose.position.set(0, -0.02 * s, (headSize / 2 + snoutLength + 0.02) * s);
    headGroup.add(nose);

    // Ojos
    const eyeGeom = new THREE.BoxGeometry(0.09 * s, 0.09 * s, 0.04 * s);
    [-headSize * 0.28, headSize * 0.28].forEach(ex => {
      const eye = new THREE.Mesh(eyeGeom, eyeMat);
      eye.position.set(ex, 0.1 * s, headSize / 2 + 0.02 * s);
      headGroup.add(eye);
    });

    // Orejas según tipo (caídas o puntiagudas)
    if (def.earType === 'pointed' || def.earType === 'cat') {
      const earGeom = new THREE.ConeGeometry(0.18 * s, 0.35 * s, 4);
      [-headSize * 0.3, headSize * 0.3].forEach(ex => {
        const ear = new THREE.Mesh(earGeom, mainMat);
        ear.position.set(ex, (headSize / 2 + 0.16) * s, 0);
        ear.rotation.y = Math.PI / 4;
        headGroup.add(ear);
      });
    } else {
      // Orejas caídas (Golden, Beagle, Dálmata)
      const earGeom = new THREE.BoxGeometry(0.14 * s, 0.38 * s, 0.24 * s);
      [-headSize * 0.48, headSize * 0.48].forEach(ex => {
        const ear = new THREE.Mesh(earGeom, detailMat);
        ear.position.set(ex, (headSize / 2 - 0.12) * s, 0);
        ear.rotation.z = ex > 0 ? -0.2 : 0.2;
        headGroup.add(ear);
      });
    }

    group.add(headGroup);
    limbs.head = headGroup;

    // 3. Cuatro patas articuladas
    const legW = (isCat ? 0.18 : 0.22) * s;
    const legH = (isCat ? 0.45 : 0.58) * s;
    const legGeom = new THREE.BoxGeometry(legW, legH, legW);

    const legPositions = [
      { name: 'frontLeft', x: -bodyWidth * 0.35, z: bodyLength * 0.32 },
      { name: 'frontRight', x: bodyWidth * 0.35, z: bodyLength * 0.32 },
      { name: 'backLeft', x: -bodyWidth * 0.35, z: -bodyLength * 0.32 },
      { name: 'backRight', x: bodyWidth * 0.35, z: -bodyLength * 0.32 }
    ];

    legPositions.forEach(lp => {
      const pivot = new THREE.Group();
      pivot.position.set(lp.x, legH * s, lp.z);
      const legMesh = new THREE.Mesh(legGeom, mainMat);
      legMesh.position.y = -legH * 0.5 * s;
      legMesh.castShadow = true;
      pivot.add(legMesh);
      group.add(pivot);
      limbs[lp.name] = pivot;
    });

    // 4. Cola expresiva y animable
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, bodyHeight * 0.8 * s, -bodyLength * 0.48 * s);
    const tailLength = (isCat ? 0.8 : 0.6) * s;
    const tailGeom = new THREE.CylinderGeometry(0.06 * s, 0.09 * s, tailLength, 6);
    const tailMesh = new THREE.Mesh(tailGeom, detailMat);
    tailMesh.position.set(0, tailLength * 0.4, -tailLength * 0.3);
    tailMesh.rotation.x = -0.7;
    tailPivot.add(tailMesh);
    group.add(tailPivot);
    limbs.tail = tailPivot;

    // 5. Indicador visual flotante (icono de huella / corazón en 3D)
    const markerMat = new THREE.MeshBasicMaterial({ color: 0xF4A261 });
    const markerGeom = new THREE.ConeGeometry(0.24, 0.45, 4);
    const marker = new THREE.Mesh(markerGeom, markerMat);
    marker.position.y = 2.4 * s;
    marker.rotation.x = Math.PI;
    group.add(marker);
    limbs.marker = marker;

    // Anillo en el suelo al acercarse
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xF4A261,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.2 * s, 1.4 * s, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    group.add(ring);
    limbs.ring = ring;

    return {
      def,
      group,
      limbs,
      state: 'WAITING', // 'WAITING' | 'FOLLOWING' | 'DELIVERED'
      animTimer: Math.random() * 10,
      followOffset: new THREE.Vector3(),
      targetPos: new THREE.Vector3().copy(def.pos),
      currentPos: new THREE.Vector3().copy(def.pos),
      facingAngle: Math.random() * Math.PI * 2
    };
  }

  // --------------------------------------------------------------------------
  // GENERACIÓN DE PAQUETES DE ALIMENTO COLECCIONABLES
  // --------------------------------------------------------------------------
  spawnFood() {
    const foodLocations = [
      new THREE.Vector3(5, 0, 2),     // Cerca de la plaza central
      new THREE.Vector3(-12, 0, -18), // Junto al refugio
      new THREE.Vector3(28, 0, -10),  // En el parque de cachorros
      new THREE.Vector3(12, 0, 16),   // Cerca del puente del estanque
      new THREE.Vector3(-28, 0, 2),   // Bajo el manzano del huerto
      new THREE.Vector3(18, 0, 26)    // En los fardos de paja
    ];

    const sackMat = new THREE.MeshLambertMaterial({ color: 0xE76F51 });
    const sackGeom = new THREE.CylinderGeometry(0.38, 0.44, 0.8, 10);
    const emblemMat = new THREE.MeshBasicMaterial({ color: 0xFFF4DF });

    foodLocations.forEach((pos, idx) => {
      const foodGroup = new THREE.Group();
      foodGroup.position.copy(pos);
      foodGroup.position.y = 0.55;

      // Saco de comida
      const sack = new THREE.Mesh(sackGeom, sackMat);
      sack.castShadow = true;
      foodGroup.add(sack);

      // Emblema brillante en el saco
      const emblem = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), emblemMat);
      emblem.position.set(0, 0, 0.38);
      foodGroup.add(emblem);

      // Anillo dorado giratorio
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xF4A261,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide
      });
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.8, 16), haloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = -0.3;
      foodGroup.add(halo);

      this.scene.add(foodGroup);
      this.foodItems.push({
        id: 'food_' + idx,
        group: foodGroup,
        collected: false,
        pos: pos,
        animTimer: idx * 0.8
      });
    });
  }

  // --------------------------------------------------------------------------
  // INTERFAZ DE USUARIO, MODALES Y EVENTOS DOM
  // --------------------------------------------------------------------------
  initUI() {
    // Pantallas
    this.uiScreens = {
      hud: document.getElementById('hud'),
      start: document.getElementById('start-screen'),
      pause: document.getElementById('pause-screen'),
      instructions: document.getElementById('instructions-modal'),
      victory: document.getElementById('victory-screen')
    };

    // Elementos del HUD
    this.hudRescued = document.getElementById('hud-rescued');
    this.hudDelivered = document.getElementById('hud-delivered');
    this.hudFood = document.getElementById('hud-food');
    this.hudScore = document.getElementById('hud-score');
    this.hudTime = document.getElementById('hud-time');
    this.interactionPrompt = document.getElementById('interaction-prompt');
    this.interactionTitle = document.getElementById('interaction-title');
    this.interactionSubtitle = document.getElementById('interaction-subtitle');
    this.toastContainer = document.getElementById('toast-container');

    // Misiones
    this.missionRescueSub = document.getElementById('mission-rescue-sub');
    this.missionFoodSub = document.getElementById('mission-food-sub');
    this.missionDeliverSub = document.getElementById('mission-deliver-sub');
    this.overallProgressBar = document.getElementById('overall-progress-bar');
    this.overallPercentage = document.getElementById('overall-percentage');

    // Récord previo guardado
    const bestDisplay = document.getElementById('best-score-display');
    if (bestDisplay) bestDisplay.textContent = `${this.stats.highScore.toLocaleString()} pts`;

    // Conectar botones
    document.getElementById('btn-start-game').addEventListener('click', () => {
      this.sound.init();
      this.sound.playClick();
      this.startGame();
    });

    document.getElementById('btn-open-instructions').addEventListener('click', () => {
      this.sound.playClick();
      this.showModal('instructions');
    });

    document.getElementById('btn-close-instructions').addEventListener('click', () => {
      this.sound.playClick();
      this.hideModal('instructions');
    });

    document.getElementById('btn-help').addEventListener('click', () => {
      this.sound.playClick();
      this.showModal('instructions');
    });

    document.getElementById('btn-instructions-pause').addEventListener('click', () => {
      this.sound.playClick();
      this.showModal('instructions');
    });

    document.getElementById('btn-pause').addEventListener('click', () => {
      this.sound.playClick();
      this.togglePause();
    });

    document.getElementById('btn-resume').addEventListener('click', () => {
      this.sound.playClick();
      this.togglePause();
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
      this.sound.playClick();
      this.restartGame();
    });

    document.getElementById('btn-play-again').addEventListener('click', () => {
      this.sound.playClick();
      this.restartGame();
    });

    document.getElementById('btn-quit-menu').addEventListener('click', () => {
      this.sound.playClick();
      this.returnToMenu();
    });

    document.getElementById('btn-victory-menu').addEventListener('click', () => {
      this.sound.playClick();
      this.returnToMenu();
    });

    // Control de audio
    const btnAudio = document.getElementById('btn-audio-toggle');
    const audioIcon = document.getElementById('audio-icon');
    btnAudio.addEventListener('click', () => {
      const isMuted = this.sound.toggleMute();
      audioIcon.textContent = isMuted ? '🔇' : '🔊';
    });
  }

  showModal(name) {
    if (this.uiScreens[name]) {
      this.uiScreens[name].classList.remove('hidden');
      this.uiScreens[name].classList.add('active');
    }
  }

  hideModal(name) {
    if (this.uiScreens[name]) {
      this.uiScreens[name].classList.add('hidden');
      this.uiScreens[name].classList.remove('active');
    }
  }

  // Notificación flotante tipo Toast
  showToast(message, isGold = false) {
    const toast = document.createElement('div');
    toast.className = `toast-message ${isGold ? 'gold' : ''}`;
    toast.innerHTML = message;
    this.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-15px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  }

  // --------------------------------------------------------------------------
  // CONTROLES DE TECLADO Y RATÓN (ÓRBITA 3A PERSONA)
  // --------------------------------------------------------------------------
  initInputs() {
    window.addEventListener('keydown', (e) => {
      this.sound.resume();

      const key = (e.key || '').toLowerCase();
      const code = e.code || '';

      // Evitar scroll de la ventana al usar flechas o espacio en el juego
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key) ||
          ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }

      if (e.repeat) return;

      // W: ir adelante | S: ir atrás | A: ir a la izquierda | D: ir a la derecha
      if (key === 'w' || code === 'KeyW' || key === 'arrowup' || code === 'ArrowUp') {
        this.input.forward = true;
      } else if (key === 's' || code === 'KeyS' || key === 'arrowdown' || code === 'ArrowDown') {
        this.input.backward = true;
      } else if (key === 'a' || code === 'KeyA' || key === 'arrowleft' || code === 'ArrowLeft') {
        this.input.left = true;
      } else if (key === 'd' || code === 'KeyD' || key === 'arrowright' || code === 'ArrowRight') {
        this.input.right = true;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || key === 'shift') {
        this.input.sprint = true;
      } else if (key === 'e' || code === 'KeyE' || key === ' ' || code === 'Space') {
        this.triggerInteraction();
      } else if (key === 'escape' || code === 'Escape' || key === 'p' || code === 'KeyP') {
        if (this.state === 'PLAYING' || this.state === 'PAUSED') {
          this.togglePause();
        }
      } else if (key === 'm' || code === 'KeyM') {
        document.getElementById('btn-audio-toggle').click();
      }
    });

    window.addEventListener('keyup', (e) => {
      const key = (e.key || '').toLowerCase();
      const code = e.code || '';

      if (key === 'w' || code === 'KeyW' || key === 'arrowup' || code === 'ArrowUp') {
        this.input.forward = false;
      } else if (key === 's' || code === 'KeyS' || key === 'arrowdown' || code === 'ArrowDown') {
        this.input.backward = false;
      } else if (key === 'a' || code === 'KeyA' || key === 'arrowleft' || code === 'ArrowLeft') {
        this.input.left = false;
      } else if (key === 'd' || code === 'KeyD' || key === 'arrowright' || code === 'ArrowRight') {
        this.input.right = false;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || key === 'shift') {
        this.input.sprint = false;
      }
    });

    // Desactivar menú contextual en el lienzo para permitir rotación suave con clic derecho
    window.addEventListener('contextmenu', (e) => {
      if (e.target.closest('#game-canvas-container')) {
        e.preventDefault();
      }
    });

    // Control de cámara mediante arrastre del ratón
    window.addEventListener('mousedown', (e) => {
      if (e.target.closest('.ui-layer') && !e.target.closest('#game-canvas-container')) {
        return; // Click en elementos de interfaz
      }
      this.cameraParams.isDragging = true;
      this.cameraParams.lastMouseX = e.clientX;
      this.cameraParams.lastMouseY = e.clientY;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.cameraParams.isDragging) return;
      const dx = e.clientX - this.cameraParams.lastMouseX;
      const dy = e.clientY - this.cameraParams.lastMouseY;
      this.cameraParams.lastMouseX = e.clientX;
      this.cameraParams.lastMouseY = e.clientY;

      this.cameraParams.targetYaw -= dx * 0.0055;
      this.cameraParams.targetPitch = Math.max(
        0.1,
        Math.min(1.1, this.cameraParams.targetPitch + dy * 0.004)
      );
    });

    window.addEventListener('mouseup', () => {
      this.cameraParams.isDragging = false;
    });

    // Zoom con rueda del ratón
    window.addEventListener('wheel', (e) => {
      this.cameraParams.distance = Math.max(
        5.5,
        Math.min(15.0, this.cameraParams.distance + e.deltaY * 0.008)
      );
    }, { passive: true });
  }

  // --------------------------------------------------------------------------
  // CONTROLES TÁCTILES VIRTUALES (PANTALLAS TÁCTILES / MÓVILES)
  // --------------------------------------------------------------------------
  initMobileControls() {
    const joyZone = document.getElementById('joystick-zone');
    const stick = document.getElementById('joystick-stick');
    const btnAction = document.getElementById('btn-touch-action');
    const btnSprint = document.getElementById('btn-touch-sprint');

    let touchId = null;
    let baseRect = null;

    joyZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.sound.resume();
      const t = e.changedTouches[0];
      touchId = t.identifier;
      baseRect = joyZone.getBoundingClientRect();
      this.updateJoystick(t.clientX, t.clientY, baseRect, stick);
    }, { passive: false });

    joyZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === touchId) {
          this.updateJoystick(e.changedTouches[i].clientX, e.changedTouches[i].clientY, baseRect, stick);
          break;
        }
      }
    }, { passive: false });

    const resetJoystick = (e) => {
      e.preventDefault();
      touchId = null;
      this.input.virtualStick.x = 0;
      this.input.virtualStick.y = 0;
      stick.style.transform = 'translate(0px, 0px)';
    };

    joyZone.addEventListener('touchend', resetJoystick, { passive: false });
    joyZone.addEventListener('touchcancel', resetJoystick, { passive: false });

    // Botón táctil de interactuar
    btnAction.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.sound.resume();
      this.triggerInteraction();
    }, { passive: false });

    // Botón táctil de sprint
    btnSprint.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.input.sprint = !this.input.sprint;
      btnSprint.style.opacity = this.input.sprint ? '1' : '0.7';
    }, { passive: false });
  }

  updateJoystick(cx, cy, rect, stick) {
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = cx - centerX;
    const dy = cy - centerY;
    const maxDist = rect.width / 2 - 10;
    const dist = Math.sqrt(dx * dx + dy * dy);

    const normX = dist > 0 ? (dx / dist) * Math.min(dist, maxDist) : 0;
    const normY = dist > 0 ? (dy / dist) * Math.min(dist, maxDist) : 0;

    stick.style.transform = `translate(${normX}px, ${normY}px)`;

    this.input.virtualStick.x = normX / maxDist;
    this.input.virtualStick.y = normY / maxDist;
  }

  // --------------------------------------------------------------------------
  // CONTROL DE FLUJO DE PARTIDA (INICIAR, PAUSAR, REINICIAR, VICTORIA)
  // --------------------------------------------------------------------------
  startGame() {
    this.state = 'PLAYING';
    this.stats.startTime = performance.now();
    this.stats.elapsedSeconds = 0;

    this.hideModal('start');
    this.hideModal('pause');
    this.hideModal('victory');
    this.uiScreens.hud.classList.remove('hidden');

    this.sound.startBGM();
    this.showToast('🐾 ¡Bienvenido! Explora la villa y salva a los 6 animales.', true);
  }

  togglePause() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.sound.stopBGM();

      // Actualizar datos del modal de pausa
      document.getElementById('pause-rescued-val').textContent = `${this.stats.rescuedCount} / 6`;
      document.getElementById('pause-delivered-val').textContent = `${this.stats.deliveredCount} / 6`;
      document.getElementById('pause-food-val').textContent = `${this.stats.foodCount} / 3`;

      this.showModal('pause');
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.hideModal('pause');
      this.sound.startBGM();
    }
  }

  restartGame() {
    // Resetear posición y rotación del jugador
    this.player.position.set(0, 0, 18);
    this.player.facingAngle = Math.PI;
    this.player.group.position.copy(this.player.position);
    this.player.group.rotation.y = Math.PI;

    // Resetear estadísticas
    this.stats.rescuedCount = 0;
    this.stats.deliveredCount = 0;
    this.stats.foodCount = 0;
    this.stats.score = 0;
    this.stats.elapsedSeconds = 0;
    this.stats.startTime = performance.now();

    // Resetear animales
    this.animals.forEach(a => {
      a.state = 'WAITING';
      a.group.position.copy(a.def.pos);
      a.group.visible = true;
      a.limbs.marker.visible = true;
      a.limbs.ring.visible = true;
    });

    // Resetear alimentos
    this.foodItems.forEach(f => {
      f.collected = false;
      f.group.visible = true;
    });

    this.updateHUD();
    this.startGame();
    this.showToast('🔄 ¡Partida reiniciada! Buena suerte rescatista.');
  }

  returnToMenu() {
    this.state = 'MENU';
    this.sound.stopBGM();
    this.hideModal('pause');
    this.hideModal('victory');
    this.uiScreens.hud.classList.add('hidden');
    this.showModal('start');
  }

  checkVictoryCondition() {
    if (this.stats.deliveredCount >= 6 && this.stats.foodCount >= 3) {
      this.triggerVictory();
    }
  }

  triggerVictory() {
    this.state = 'VICTORY';
    this.sound.stopBGM();
    this.sound.playDelivery();

    // Bonificación de tiempo a la puntuación
    const timeBonus = Math.max(0, Math.floor(1200 - this.stats.elapsedSeconds * 4));
    this.stats.score += timeBonus;

    // Guardar récord en LocalStorage
    let isNewRecord = false;
    if (this.stats.score > this.stats.highScore) {
      this.stats.highScore = this.stats.score;
      localStorage.setItem('rescate_animal_best_score', this.stats.score.toString());
      isNewRecord = true;
    }

    // Actualizar elementos de la pantalla de victoria
    document.getElementById('vic-rescued').textContent = `${this.stats.deliveredCount} / 6`;
    document.getElementById('vic-food').textContent = `${this.stats.foodCount} / 3`;
    document.getElementById('vic-time').textContent = this.formatTime(this.stats.elapsedSeconds);
    document.getElementById('vic-score').textContent = this.stats.score.toLocaleString();

    const newRecordTag = document.getElementById('vic-new-record');
    if (newRecordTag) {
      newRecordTag.classList.toggle('hidden', !isNewRecord);
    }

    // Efecto de partículas de celebración en el refugio
    this.particleSys.burstHearts(this.player.position, 35);
    this.showModal('victory');
  }

  // --------------------------------------------------------------------------
  // MECÁNICA DE INTERACCIÓN (TECLA E / ESPACIO / BOTÓN TÁCTIL)
  // --------------------------------------------------------------------------
  triggerInteraction() {
    if (this.state !== 'PLAYING') return;

    // 1. Rescatar animal cercano en estado 'WAITING'
    for (const animal of this.animals) {
      if (animal.state === 'WAITING') {
        const dist = this.player.position.distanceTo(animal.group.position);
        if (dist < 3.4) {
          this.rescueAnimal(animal);
          return;
        }
      }
    }

    // 2. Recolectar comida cercana
    for (const food of this.foodItems) {
      if (!food.collected) {
        const dist = this.player.position.distanceTo(food.pos);
        if (dist < 2.6) {
          this.collectFood(food);
          return;
        }
      }
    }

    // 3. Entregar animales en la Zona Segura
    const distToSafe = this.player.position.distanceTo(this.safeZone.position);
    if (distToSafe < this.safeZone.radius) {
      const followers = this.animals.filter(a => a.state === 'FOLLOWING');
      if (followers.length > 0) {
        this.deliverAnimals(followers);
        return;
      }
    }
  }

  rescueAnimal(animal) {
    animal.state = 'FOLLOWING';
    animal.limbs.marker.visible = false;
    animal.limbs.ring.visible = false;

    this.stats.rescuedCount++;
    this.stats.score += 250;

    // Efectos de sonido y partículas
    this.sound.playRescue();
    if (animal.def.type === 'perro') this.sound.playBark();
    else this.sound.playMeow();

    this.particleSys.burstHearts(animal.group.position, 16);
    this.showToast(`🐾 ¡Has rescatado a <strong>${animal.def.name}</strong>! Ahora te sigue.`, true);

    this.updateHUD();
  }

  collectFood(food) {
    food.collected = true;
    food.group.visible = false;

    this.stats.foodCount++;
    this.stats.score += 150;

    this.sound.playCollectFood();
    this.particleSys.burstSparkles(food.pos, 14);
    this.showToast('🥫 ¡Paquete de comida recogido! (+150 pts)');

    this.updateHUD();
    this.checkVictoryCondition();
  }

  deliverAnimals(followers) {
    followers.forEach((animal, idx) => {
      animal.state = 'DELIVERED';
      this.stats.deliveredCount++;
      this.stats.score += 350;

      // Ubicar al animal en una camita acogedora del refugio
      const targetBed = this.shelterBeds[idx % this.shelterBeds.length];
      animal.group.position.copy(targetBed);
      animal.group.rotation.y = Math.random() * Math.PI * 2;

      // Pequeño salto de alegría
      animal.group.position.y = 0.3;

      this.particleSys.burstHearts(animal.group.position, 12);
    });

    this.sound.playDelivery();
    this.showToast(`🏡 ¡${followers.length} animal(es) puesto(s) a salvo en el refugio!`, true);

    this.updateHUD();
    this.checkVictoryCondition();
  }

  // --------------------------------------------------------------------------
  // ACTUALIZACIÓN DE HUD Y MISIONES
  // --------------------------------------------------------------------------
  updateHUD() {
    this.hudRescued.textContent = `${this.stats.rescuedCount} / 6`;
    this.hudDelivered.textContent = `${this.stats.deliveredCount} / 6`;
    this.hudFood.textContent = `${this.stats.foodCount} / 3`;
    this.hudScore.textContent = this.stats.score.toLocaleString();

    // Actualizar checklist de misiones
    const mRescue = document.getElementById('mission-rescue');
    const mFood = document.getElementById('mission-food');
    const mDeliver = document.getElementById('mission-deliver');

    this.missionRescueSub.textContent = `${this.stats.rescuedCount} de 6 encontrados`;
    this.missionFoodSub.textContent = `${this.stats.foodCount} de 3 paquetes`;
    this.missionDeliverSub.textContent = `${this.stats.deliveredCount} de 6 a salvo`;

    if (this.stats.rescuedCount >= 6) {
      mRescue.classList.add('completed');
      mRescue.querySelector('.mission-check').textContent = '✅';
    }
    if (this.stats.foodCount >= 3) {
      mFood.classList.add('completed');
      mFood.querySelector('.mission-check').textContent = '✅';
    }
    if (this.stats.deliveredCount >= 6) {
      mDeliver.classList.add('completed');
      mDeliver.querySelector('.mission-check').textContent = '✅';
    }

    // Porcentaje global ponderado
    const pct = Math.min(
      100,
      Math.floor(
        (this.stats.rescuedCount / 6) * 35 +
        (Math.min(3, this.stats.foodCount) / 3) * 25 +
        (this.stats.deliveredCount / 6) * 40
      )
    );
    this.overallProgressBar.style.width = `${pct}%`;
    this.overallPercentage.textContent = `${pct}%`;
  }

  formatTime(totalSecs) {
    const m = Math.floor(totalSecs / 60).toString().padStart(2, '0');
    const s = (totalSecs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  // --------------------------------------------------------------------------
  // DETECCIÓN DE INTERACCIÓN CERCANA CONTEXTUAL
  // --------------------------------------------------------------------------
  updateInteractionPrompt() {
    if (this.state !== 'PLAYING') {
      this.interactionPrompt.classList.add('hidden');
      return;
    }

    let nearestAction = null;

    // 1. Comprobar animales esperando rescate
    for (const animal of this.animals) {
      if (animal.state === 'WAITING') {
        const dist = this.player.position.distanceTo(animal.group.position);
        if (dist < 3.2) {
          nearestAction = {
            title: `¡Hay un animal que necesita ayuda!`,
            subtitle: `Pulsa E para rescatar a ${animal.def.name} (${animal.def.breed})`
          };
          break;
        }
      }
    }

    // 2. Comprobar comida
    if (!nearestAction) {
      for (const food of this.foodItems) {
        if (!food.collected) {
          const dist = this.player.position.distanceTo(food.pos);
          if (dist < 2.5) {
            nearestAction = {
              title: `Paquete de Alimento Nutritivo`,
              subtitle: `Pulsa E para recoger provisiones`
            };
            break;
          }
        }
      }
    }

    // 3. Comprobar zona de entrega
    if (!nearestAction) {
      const distToSafe = this.player.position.distanceTo(this.safeZone.position);
      const followers = this.animals.filter(a => a.state === 'FOLLOWING');
      if (distToSafe < this.safeZone.radius && followers.length > 0) {
        nearestAction = {
          title: `Zona Segura del Refugio`,
          subtitle: `Pulsa E para poner a salvo a tus acompañantes`
        };
      }
    }

    if (nearestAction) {
      this.interactionTitle.textContent = nearestAction.title;
      this.interactionSubtitle.textContent = nearestAction.subtitle;
      this.interactionPrompt.classList.remove('hidden');
    } else {
      this.interactionPrompt.classList.add('hidden');
    }
  }

  // --------------------------------------------------------------------------
  // SISTEMA DE COLISIONES SÓLIDAS
  // --------------------------------------------------------------------------
  checkCollision(newX, newZ) {
    const r = this.player.radius;

    for (const col of this.colliders) {
      if (col.type === 'cylinder') {
        const dx = newX - col.x;
        const dz = newZ - col.z;
        const minDist = col.radius + r;
        if (dx * dx + dz * dz < minDist * minDist) {
          return true; // Colisión detectada
        }
      } else if (col.type === 'box') {
        if (
          newX + r > col.minX &&
          newX - r < col.maxX &&
          newZ + r > col.minZ &&
          newZ - r < col.maxZ
        ) {
          return true; // Colisión detectada
        }
      }
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // BUCLE PRINCIPAL DE ACTUALIZACIÓN (UPDATE & RENDER)
  // --------------------------------------------------------------------------
  animate() {
    requestAnimationFrame(this.animate);

    const delta = Math.min(this.clock.getDelta(), 0.1);

    if (this.state === 'PLAYING') {
      // Actualizar cronómetro
      this.stats.elapsedSeconds = Math.floor((performance.now() - this.stats.startTime) / 1000);
      this.hudTime.textContent = this.formatTime(this.stats.elapsedSeconds);

      // Movimiento del jugador
      this.updatePlayerMovement(delta);

      // Movimiento y comportamiento de los animales
      this.updateAnimals(delta);

      // Animación de comida flotante
      this.updateFoodItems(delta);

      // Partículas
      this.particleSys.update(delta);

      // Indicador de interacción
      this.updateInteractionPrompt();
    }

    // Suavizado de cámara en tercera persona (funciona siempre para fondos vivos)
    this.updateCamera(delta);

    // Animación de pulso en el anillo de la zona segura
    if (this.safeZone.meshRing) {
      const pulse = 1 + Math.sin(performance.now() * 0.003) * 0.05;
      this.safeZone.meshRing.scale.set(pulse, pulse, 1);
    }

    this.renderer.render(this.scene, this.camera);
  }

  // Movimiento del personaje: W = adelante, S = atrás, A = izquierda, D = derecha
  updatePlayerMovement(delta) {
    let forwardInput = 0;
    let rightInput = 0;

    // Entradas de teclado directas
    if (this.input.forward) forwardInput += 1;   // W / Flecha Arriba: Adelante
    if (this.input.backward) forwardInput -= 1;  // S / Flecha Abajo: Atrás
    if (this.input.right) rightInput += 1;       // D / Flecha Derecha: Derecha
    if (this.input.left) rightInput -= 1;        // A / Flecha Izquierda: Izquierda

    // Joystick virtual táctil (móviles)
    if (Math.abs(this.input.virtualStick.x) > 0.1 || Math.abs(this.input.virtualStick.y) > 0.1) {
      rightInput += this.input.virtualStick.x;
      forwardInput -= this.input.virtualStick.y; // En pantalla táctil, arrastrar arriba (-Y) significa ir hacia adelante
    }

    const inputLen = Math.sqrt(forwardInput * forwardInput + rightInput * rightInput);
    this.player.isMoving = inputLen > 0.05;

    if (this.player.isMoving) {
      // Normalizar para que el movimiento diagonal mantenga velocidad uniforme
      const normForward = forwardInput / Math.max(1, inputLen);
      const normRight = rightInput / Math.max(1, inputLen);

      // Vectores horizontal de la perspectiva de la cámara
      // camForward: vector hacia donde mira la cámara en el suelo
      // camRight: vector perpendicular hacia la derecha de la vista de la cámara
      const camYaw = this.cameraParams.yaw;
      const camForwardX = -Math.sin(camYaw);
      const camForwardZ = -Math.cos(camYaw);
      const camRightX = Math.cos(camYaw);
      const camRightZ = -Math.sin(camYaw);

      // Movimiento resultante en el espacio tridimensional:
      // Adelante (W): hacia la dirección que mira la cámara
      // Atrás (S): hacia la cámara
      // Derecha (D): hacia la derecha de la pantalla
      // Izquierda (A): hacia la izquierda de la pantalla
      const worldMoveX = normRight * camRightX + normForward * camForwardX;
      const worldMoveZ = normRight * camRightZ + normForward * camForwardZ;

      // Velocidad según estado (caminar o correr con Shift)
      const isSprinting = this.input.sprint;
      const curSpeed = isSprinting ? this.player.sprintSpeed : this.player.speed;

      const nextX = this.player.position.x + worldMoveX * curSpeed * delta;
      const nextZ = this.player.position.z + worldMoveZ * curSpeed * delta;

      // Deslizamiento con colisión independiente en cada eje
      if (!this.checkCollision(nextX, this.player.position.z)) {
        this.player.position.x = nextX;
      }
      if (!this.checkCollision(this.player.position.x, nextZ)) {
        this.player.position.z = nextZ;
      }

      this.player.group.position.copy(this.player.position);

      // Rotación suave del personaje encarando la dirección hacia la que se desplaza
      const targetAngle = Math.atan2(worldMoveX, worldMoveZ);
      let diff = targetAngle - this.player.facingAngle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.player.facingAngle += diff * 16 * delta;
      this.player.group.rotation.y = this.player.facingAngle;

      // Ciclo de animación de caminar y correr (balanceo de extremidades)
      this.player.walkCycle += (isSprinting ? 18 : 11) * delta;
      const limbAngle = Math.sin(this.player.walkCycle) * (isSprinting ? 0.75 : 0.55);

      this.player.limbs.leftLeg.rotation.x = limbAngle;
      this.player.limbs.rightLeg.rotation.x = -limbAngle;
      this.player.limbs.leftArm.rotation.x = -limbAngle * 0.9;
      this.player.limbs.rightArm.rotation.x = limbAngle * 0.9;

      // Rebote vertical rítmico al desplazarse
      this.player.group.position.y = Math.abs(Math.sin(this.player.walkCycle * 2)) * 0.12;

      // Sonido de pisadas sobre la hierba
      this.player.stepTimer += delta;
      if (this.player.stepTimer > (isSprinting ? 0.22 : 0.35)) {
        this.sound.playStep();
        this.player.stepTimer = 0;
      }
    } else {
      // Reposo (retorno suave a postura base)
      this.player.limbs.leftLeg.rotation.x *= 0.8;
      this.player.limbs.rightLeg.rotation.x *= 0.8;
      this.player.limbs.leftArm.rotation.x *= 0.8;
      this.player.limbs.rightArm.rotation.x *= 0.8;
      this.player.group.position.y = 0;
    }
  }

  // Comportamiento inteligente de los animales (espera, seguimiento y relax)
  updateAnimals(delta) {
    let followerIndex = 0;

    this.animals.forEach(animal => {
      animal.animTimer += delta;

      if (animal.state === 'WAITING') {
        // Animación de reposo: cabeceo suave y movimiento de cola
        animal.limbs.tail.rotation.y = Math.sin(animal.animTimer * 4) * 0.45;
        animal.limbs.head.rotation.y = Math.sin(animal.animTimer * 1.5) * 0.2;

        // El marcador flotante y el anillo parpadean
        animal.limbs.marker.rotation.y += delta * 2;
        animal.limbs.marker.position.y = 2.3 * animal.def.sizeScale + Math.sin(animal.animTimer * 3) * 0.18;

        // Distancia al jugador para iluminar el anillo
        const dist = this.player.position.distanceTo(animal.group.position);
        animal.limbs.ring.visible = dist < 6.0;
        if (animal.limbs.ring.visible) {
          const s = 1 + Math.sin(animal.animTimer * 5) * 0.08;
          animal.limbs.ring.scale.set(s, s, 1);
        }

      } else if (animal.state === 'FOLLOWING') {
        followerIndex++;
        // Seguir al jugador en fila india ordenada
        const followTarget = this.player.position.clone();
        const spacing = 1.6 * followerIndex;

        // Offset detrás del jugador
        const backDir = new THREE.Vector3(
          -Math.sin(this.player.facingAngle),
          0,
          -Math.cos(this.player.facingAngle)
        );
        followTarget.addScaledVector(backDir, spacing);

        const toTarget = followTarget.clone().sub(animal.group.position);
        toTarget.y = 0;
        const distToTarget = toTarget.length();

        if (distToTarget > 0.4) {
          // Desplazamiento hacia el punto objetivo
          toTarget.normalize();
          const speed = Math.min(13.5, distToTarget * 4.5);
          animal.group.position.addScaledVector(toTarget, speed * delta);

          // Rotación hacia el objetivo
          const targetRot = Math.atan2(toTarget.x, toTarget.z);
          animal.group.rotation.y = targetRot;

          // Animación de trote de 4 patas
          const runCycle = animal.animTimer * 16;
          const swing = Math.sin(runCycle) * 0.6;
          animal.limbs.frontLeft.rotation.x = swing;
          animal.limbs.frontRight.rotation.x = -swing;
          animal.limbs.backLeft.rotation.x = -swing;
          animal.limbs.backRight.rotation.x = swing;

          // Movimiento alegre de cola
          animal.limbs.tail.rotation.y = Math.sin(animal.animTimer * 12) * 0.6;
        } else {
          // Parado esperando felizmente
          animal.limbs.frontLeft.rotation.x *= 0.8;
          animal.limbs.frontRight.rotation.x *= 0.8;
          animal.limbs.backLeft.rotation.x *= 0.8;
          animal.limbs.backRight.rotation.x *= 0.8;
          animal.limbs.tail.rotation.y = Math.sin(animal.animTimer * 6) * 0.5;
        }

      } else if (animal.state === 'DELIVERED') {
        // En el refugio descansando apaciblemente
        animal.limbs.tail.rotation.y = Math.sin(animal.animTimer * 2) * 0.25;
        animal.limbs.head.rotation.y = Math.sin(animal.animTimer * 0.8) * 0.15;
      }
    });
  }

  // Animación de rotación y flotación de los paquetes de comida
  updateFoodItems(delta) {
    this.foodItems.forEach(food => {
      if (!food.collected) {
        food.animTimer += delta;
        food.group.position.y = 0.55 + Math.sin(food.animTimer * 3.5) * 0.14;
        food.group.rotation.y += delta * 1.8;
      }
    });
  }

  // Cámara en tercera persona suave y libre de temblores
  updateCamera(delta) {
    // Interpolar ángulos de órbita hacia los objetivos
    this.cameraParams.yaw += (this.cameraParams.targetYaw - this.cameraParams.yaw) * 12 * delta;
    this.cameraParams.pitch += (this.cameraParams.targetPitch - this.cameraParams.pitch) * 12 * delta;

    // Calcular coordenadas esféricas relativas al jugador
    const d = this.cameraParams.distance;
    const p = this.cameraParams.pitch;
    const y = this.cameraParams.yaw;

    const offsetX = d * Math.sin(y) * Math.cos(p);
    const offsetY = d * Math.sin(p) + 1.2;
    const offsetZ = d * Math.cos(y) * Math.cos(p);

    const targetCamPos = new THREE.Vector3(
      this.player.position.x + offsetX,
      this.player.position.y + offsetY,
      this.player.position.z + offsetZ
    );

    // Lerp suave de posición de cámara
    this.camera.position.lerp(targetCamPos, 0.18);

    // Mirar hacia la altura media del jugador
    const lookTarget = this.player.position.clone().add(this.cameraParams.lookAtOffset);
    this.camera.lookAt(lookTarget);
  }

  // Manejador de cambio de tamaño de ventana
  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}

// ============================================================================
// INICIALIZACIÓN AUTOMÁTICA AL CARGAR EL DOM
// ============================================================================
window.addEventListener('DOMContentLoaded', () => {
  window.game = new AnimalRescueGame();
});

