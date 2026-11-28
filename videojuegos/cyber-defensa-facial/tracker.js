/**
 * Controlador de Head-Tracking AR usando MediaPipe FaceMesh + Camera Utils.
 * Gestiona acceso a webcam, detección de rostro en tiempo real y fallback seguro.
 */
export class FaceTracker {
  /**
   * @param {HTMLVideoElement} videoElement
   */
  constructor(videoElement) {
    this.video = videoElement;
    this.faceMesh = null;
    this.camera = null;
    this.stream = null;

    this.cameraAvailable = false;
    this.cameraEnabled = false;
    this.faceDetected = false;
    this.lastDetectionTimestamp = 0;

    // Coordenada X normalizada (0 = izquierda de pantalla, 1 = derecha) en modo espejo.
    this.normalizedX = 0.5;
    this.nosePoint = null;
    this.reticleBounds = null;
    this.errorReason = '';
    this.processingFrame = false;
    this.destroyed = false;
  }

  /**
   * Inicializa MediaPipe FaceMesh y solicita acceso a la webcam con timeout seguro.
   * @param {(statusMessage: string) => void} onProgress
   * @returns {Promise<{ ok: boolean, reason: string }>}
   */
  async init(onProgress = () => {}) {
    if (this.destroyed) return { ok: false, reason: 'destroyed' };

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      this.errorReason = 'Tu navegador no soporta captura de cámara (getUserMedia).';
      return { ok: false, reason: this.errorReason };
    }

    if (typeof window.FaceMesh !== 'function') {
      this.errorReason = 'No se pudo cargar MediaPipe FaceMesh desde el CDN.';
      return { ok: false, reason: this.errorReason };
    }

    try {
      onProgress('Solicitando permiso de cámara web...');
      this.stream = await this.withTimeout(
        navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: 'user',
          },
          audio: false,
        }),
        8000,
        'Tiempo de espera agotado al acceder a la cámara.'
      );

      this.video.srcObject = this.stream;
      await this.video.play();

      onProgress('Cargando red neuronal MediaPipe FaceMesh...');
      this.faceMesh = new window.FaceMesh({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
      });

      this.faceMesh.setOptions({
        maxNumFaces: 1,
        refineLandmarks: false,
        minDetectionConfidence: 0.55,
        minTrackingConfidence: 0.55,
      });

      this.faceMesh.onResults((results) => this.handleResults(results));

      // Calentamiento inicial del modelo para que la carga ocurra en LOADING_MODEL.
      await this.withTimeout(
        this.faceMesh.send({ image: this.video }),
        10000,
        'Tiempo de espera agotado al inicializar el modelo facial.'
      );

      this.cameraAvailable = true;
      this.cameraEnabled = true;
      this.startFramePump();
      return { ok: true, reason: '' };
    } catch (error) {
      this.stopCameraStream();
      this.cameraAvailable = false;
      this.cameraEnabled = false;
      this.errorReason = error?.message || 'Permiso de cámara denegado o dispositivo no disponible.';
      return { ok: false, reason: this.errorReason };
    }
  }

  /**
   * Inicia el envío de frames de video a FaceMesh usando Camera Utils si está disponible.
   */
  startFramePump() {
    if (this.camera) {
      try {
        this.camera.stop();
      } catch {
        // Ignora errores al detener instancia previa.
      }
      this.camera = null;
    }

    if (typeof window.Camera === 'function') {
      this.camera = new window.Camera(this.video, {
        onFrame: async () => {
          if (this.destroyed || !this.cameraEnabled || !this.faceMesh || this.processingFrame) return;
          if (this.video.readyState < 2) return;
          this.processingFrame = true;
          try {
            await this.faceMesh.send({ image: this.video });
          } catch {
            // Ignora frames fallidos puntuales.
          } finally {
            this.processingFrame = false;
          }
        },
        width: 640,
        height: 480,
      });
      this.camera.start().catch(() => {});
    }
  }

  /**
   * Permite activar o desactivar el uso de la cámara sin destruir el juego.
   * @returns {Promise<boolean>}
   */
  async toggleCameraMode() {
    if (this.cameraEnabled) {
      this.cameraEnabled = false;
      this.faceDetected = false;
      return false;
    }

    if (!this.cameraAvailable) {
      const res = await this.init();
      return res.ok;
    }

    this.cameraEnabled = true;
    return true;
  }

  /**
   * Procesa los landmarks faciales devueltos por MediaPipe FaceMesh.
   * @param {any} results
   */
  handleResults(results) {
    const landmarks = results?.multiFaceLandmarks?.[0];
    if (!landmarks || landmarks.length < 264) {
      this.faceDetected = false;
      this.nosePoint = null;
      this.reticleBounds = null;
      return;
    }

    // Landmark 1 = punta de la nariz (ancla estable para head-tracking horizontal).
    const nose = landmarks[1] || landmarks[168];
    const forehead = landmarks[10];
    const chin = landmarks[152];
    const leftCheek = landmarks[234];
    const rightCheek = landmarks[454];

    // Mapeo espejo: mover la cabeza a la derecha del usuario mueve la nave a la derecha.
    const mirroredNoseX = 1 - nose.x;
    // Amplifica la zona central (0.18..0.82) para llegar cómodamente a los bordes.
    const mappedX = Math.max(0, Math.min(1, (mirroredNoseX - 0.18) / 0.64));

    this.normalizedX = mappedX;
    this.nosePoint = { x: mirroredNoseX, y: nose.y };

    const minX = Math.min(1 - leftCheek.x, 1 - rightCheek.x);
    const maxX = Math.max(1 - leftCheek.x, 1 - rightCheek.x);
    const minY = Math.min(forehead.y, chin.y);
    const maxY = Math.max(forehead.y, chin.y);

    this.reticleBounds = {
      x: minX,
      y: minY,
      width: Math.max(0.08, maxX - minX),
      height: Math.max(0.1, maxY - minY),
    };

    this.faceDetected = true;
    this.lastDetectionTimestamp = performance.now();
  }

  /**
   * Devuelve el estado actual para mostrar en el HUD.
   * @returns {'ACTIVE'|'SEARCHING'|'FALLBACK'}
   */
  getStatus() {
    if (!this.cameraEnabled || !this.cameraAvailable) {
      return 'FALLBACK';
    }
    const recentlyDetected = performance.now() - this.lastDetectionTimestamp < 450;
    return this.faceDetected && recentlyDetected ? 'ACTIVE' : 'SEARCHING';
  }

  /**
   * @template T
   * @param {Promise<T>} promise
   * @param {number} ms
   * @param {string} message
   * @returns {Promise<T>}
   */
  withTimeout(promise, ms, message) {
    let timerId = 0;
    const timeout = new Promise((_, reject) => {
      timerId = window.setTimeout(() => reject(new Error(message)), ms);
    });
    return Promise.race([promise, timeout]).finally(() => {
      window.clearTimeout(timerId);
    });
  }

  stopCameraStream() {
    if (this.camera) {
      try {
        this.camera.stop();
      } catch {
        // Ignora errores de cierre.
      }
      this.camera = null;
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.cameraEnabled = false;
    this.stopCameraStream();
    if (this.faceMesh && typeof this.faceMesh.close === 'function') {
      try {
        this.faceMesh.close();
      } catch {
        // Ignora errores de cierre.
      }
    }
    this.faceMesh = null;
  }
}
