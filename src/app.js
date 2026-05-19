const sceneEl = document.querySelector("#ar-scene");
const targetEl = document.querySelector("#target-anchor");
const startButton = document.querySelector("#start-ar");
const stopButton = document.querySelector("#stop-ar");
const switchCameraButton = document.querySelector("#switch-camera");
const statusEl = document.querySelector("#status");
const statusDot = document.querySelector("#status-dot");
const shell = document.querySelector("#app-shell");
const stressRig = document.querySelector("#stress-rig");

let started = false;
let resizeRaf = 0;
let stressSceneReady = false;

const isLikelyMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const isLocalhost = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
const hasCameraApi = Boolean(navigator.mediaDevices?.getUserMedia);
const hasSecureCameraContext = window.isSecureContext || isLocalhost;

const setStatus = (message, mode = "idle") => {
  statusEl.textContent = message;
  statusDot.className = `status-dot ${mode}`;
};

const getMindarSystem = () => sceneEl.systems["mindar-image-system"];

const createStressScene = () => {
  if (stressSceneReady) return;

  stressSceneReady = true;
  const palette = ["#18d5c8", "#f7b733", "#ff5c8a", "#7c5cff", "#55a7ff", "#f7f9ff"];

  const orbit = document.createElement("a-entity");
  orbit.setAttribute("animation__orbit", "property: rotation; to: 0 0 360; loop: true; dur: 9000; easing: linear");
  stressRig.appendChild(orbit);

  for (let i = 0; i < 48; i += 1) {
    const angle = (Math.PI * 2 * i) / 48;
    const radius = 0.28 + (i % 4) * 0.07;
    const height = 0.1 + (i % 6) * 0.035;
    const primitive = i % 3 === 0 ? "a-box" : i % 3 === 1 ? "a-sphere" : "a-cylinder";
    const node = document.createElement(primitive);
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    const color = palette[i % palette.length];

    node.setAttribute("position", `${x.toFixed(3)} ${y.toFixed(3)} ${height.toFixed(3)}`);
    node.setAttribute("color", color);

    if (primitive === "a-box") {
      node.setAttribute("width", 0.04);
      node.setAttribute("height", 0.04);
      node.setAttribute("depth", 0.04);
    } else if (primitive === "a-sphere") {
      node.setAttribute("radius", 0.026 + (i % 3) * 0.007);
      node.setAttribute("segments-width", 16);
      node.setAttribute("segments-height", 8);
    } else {
      node.setAttribute("radius", 0.018 + (i % 3) * 0.005);
      node.setAttribute("height", 0.07);
      node.setAttribute("segments-radial", 12);
      node.setAttribute("rotation", "90 0 0");
    }

    node.setAttribute(
      `animation__pulse`,
      `property: scale; dir: alternate; to: 1.45 1.45 1.45; loop: true; dur: ${900 + (i % 7) * 140}; easing: easeInOutSine`,
    );
    node.setAttribute(
      `animation__spin`,
      `property: rotation; to: ${180 + i * 9} ${360 + i * 5} ${90 + i * 11}; loop: true; dur: ${2200 + (i % 8) * 260}; easing: linear`,
    );

    orbit.appendChild(node);
  }

  for (let i = 0; i < 8; i += 1) {
    const ring = document.createElement("a-torus");
    ring.setAttribute("position", `0 0 ${(0.08 + i * 0.035).toFixed(3)}`);
    ring.setAttribute("rotation", `${70 + i * 7} ${i * 18} ${i * 25}`);
    ring.setAttribute("radius", 0.18 + i * 0.035);
    ring.setAttribute("radius-tubular", 0.004);
    ring.setAttribute("segments-radial", 48);
    ring.setAttribute("segments-tubular", 8);
    ring.setAttribute("color", palette[i % palette.length]);
    ring.setAttribute("material", "transparent: true; opacity: 0.72;");
    ring.setAttribute(
      "animation__ring",
      `property: rotation; to: ${250 + i * 12} ${360 + i * 24} ${360 + i * 40}; loop: true; dur: ${5000 + i * 420}; easing: linear`,
    );
    stressRig.appendChild(ring);
  }

  const glow = document.createElement("a-sphere");
  glow.setAttribute("position", "0 0 0.18");
  glow.setAttribute("radius", "0.18");
  glow.setAttribute("segments-width", "24");
  glow.setAttribute("segments-height", "12");
  glow.setAttribute("material", "color: #18d5c8; transparent: true; opacity: 0.18; roughness: 0.2; metalness: 0.4;");
  glow.setAttribute("animation__breathe", "property: scale; dir: alternate; to: 1.35 1.35 1.35; loop: true; dur: 1800; easing: easeInOutSine");
  stressRig.appendChild(glow);
};

const forceFullscreenArLayer = () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const visualHeight = Math.round(window.visualViewport?.height || height);
    const finalHeight = Math.max(height, visualHeight);

    sceneEl.style.width = `${width}px`;
    sceneEl.style.height = `${finalHeight}px`;

    document.querySelectorAll("canvas, video, .a-canvas, .mindar-ui-overlay").forEach((element) => {
      element.style.position = "fixed";
      element.style.inset = "0";
      element.style.width = `${width}px`;
      element.style.height = `${finalHeight}px`;
      element.style.maxWidth = "none";
      element.style.maxHeight = "none";
      element.style.background = "transparent";

      if (element.tagName === "VIDEO") {
        element.style.objectFit = "cover";
        element.style.zIndex = "0";
      } else {
        element.style.zIndex = "2";
      }
    });

    if (sceneEl.renderer) {
      sceneEl.renderer.setClearColor(0x000000, 0);
      sceneEl.renderer.setSize(width, finalHeight);
    }

    if (sceneEl.object3D) {
      sceneEl.object3D.background = null;
    }

    sceneEl.camera?.updateProjectionMatrix();
  });
};

const setRunningUi = (isRunning) => {
  started = isRunning;
  startButton.disabled = isRunning;
  stopButton.disabled = !isRunning;
  switchCameraButton.disabled = !isRunning;
  shell.classList.toggle("compact", isRunning);
  document.body.classList.toggle("ar-running", isRunning);
};

const startAr = async () => {
  if (!hasCameraApi) {
    setStatus("Браузер не отдает Camera API. Откройте в Safari iOS или Chrome Android.", "error");
    return;
  }

  if (!hasSecureCameraContext) {
    setStatus("Камера на телефоне требует HTTPS. Запустите через tunnel или нормальный домен.", "error");
    return;
  }

  try {
    setStatus("Запрашиваю камеру...", "busy");
    createStressScene();
    await getMindarSystem().start();
    setRunningUi(true);
    forceFullscreenArLayer();
    setStatus("Камера активна. Наведите на target-карту.", "busy");
  } catch (error) {
    console.error(error);
    setRunningUi(false);
    setStatus("Не удалось запустить камеру. Проверьте разрешения и HTTPS.", "error");
  }
};

const stopAr = async () => {
  if (!started) return;

  try {
    await getMindarSystem().stop();
  } finally {
    setRunningUi(false);
    setStatus("AR остановлен.", "idle");
  }
};

startButton.addEventListener("click", startAr);
stopButton.addEventListener("click", stopAr);
switchCameraButton.addEventListener("click", () => {
  const mindarSystem = getMindarSystem();

  if (typeof mindarSystem.switchCamera === "function") {
    mindarSystem.switchCamera();
    return;
  }

  setStatus("Переключение камеры недоступно в этой сборке MindAR.", "busy");
});

targetEl.addEventListener("targetFound", () => {
  shell.classList.add("found");
  forceFullscreenArLayer();
  setStatus("Маркер найден", "ok");
});

targetEl.addEventListener("targetLost", () => {
  shell.classList.remove("found");
  forceFullscreenArLayer();
  setStatus("Маркер потерян. Держите target-карту в кадре.", "busy");
});

sceneEl.addEventListener("loaded", () => {
  forceFullscreenArLayer();

  if (!hasSecureCameraContext) {
    setStatus("Для телефона нужен HTTPS. Локальный HTTP подойдет только для desktop localhost.", "error");
    return;
  }

  if (!isLikelyMobile) {
    setStatus("Готово. На компьютере можно проверить интерфейс, AR лучше тестировать с телефона.", "idle");
    return;
  }

  setStatus("Готово. Нажмите запуск и разрешите камеру.", "idle");
});

window.addEventListener("resize", forceFullscreenArLayer);
window.addEventListener("orientationchange", () => setTimeout(forceFullscreenArLayer, 300));
window.visualViewport?.addEventListener("resize", forceFullscreenArLayer);

window.addEventListener("pagehide", () => {
  if (started) {
    getMindarSystem().stop();
  }
});
