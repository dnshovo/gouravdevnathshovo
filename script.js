import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/* ==========================================================================
   Motion Preference
   ========================================================================== */
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let prefersReducedMotion = reducedMotionQuery.matches;

/* ==========================================================================
   1. Ambient Floating Fireflies (2D Canvas Overlay)
   ========================================================================== */
function initFireflies() {
  const canvas = document.getElementById("firefly-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  let fireflies = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = width < 640 ? 22 : 42;
    if (fireflies.length !== count) {
      fireflies = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.2 + Math.random() * 2.4,
        vx: (Math.random() - 0.5) * 0.24,
        vy: -0.08 - Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: 0.008 + Math.random() * 0.018,
        warm: Math.random() > 0.28,
      }));
    }
  }

  resize();
  window.addEventListener("resize", resize);

  function drawStatic() {
    ctx.clearRect(0, 0, width, height);
    for (const f of fireflies) {
      const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 5);
      if (f.warm) {
        grad.addColorStop(0, "rgba(255, 238, 175, 0.72)");
        grad.addColorStop(0.4, "rgba(251, 191, 119, 0.22)");
      } else {
        grad.addColorStop(0, "rgba(186, 230, 253, 0.65)");
        grad.addColorStop(0.4, "rgba(125, 211, 252, 0.18)");
      }
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function animate() {
    if (prefersReducedMotion) {
      drawStatic();
      return;
    }

    ctx.clearRect(0, 0, width, height);
    for (const f of fireflies) {
      f.phase += f.pulseSpeed;
      f.x += f.vx + Math.sin(f.phase * 0.7) * 0.18;
      f.y += f.vy;

      if (f.y < -20) {
        f.y = height + 20;
        f.x = Math.random() * width;
      }
      if (f.x < -20) f.x = width + 20;
      if (f.x > width + 20) f.x = -20;

      const alpha = 0.22 + 0.68 * (0.5 + 0.5 * Math.sin(f.phase));
      const glowRadius = f.r * 5.2;
      const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, glowRadius);
      if (f.warm) {
        grad.addColorStop(0, `rgba(255, 245, 196, ${alpha})`);
        grad.addColorStop(0.35, `rgba(251, 191, 119, ${alpha * 0.35})`);
      } else {
        grad.addColorStop(0, `rgba(210, 242, 255, ${alpha})`);
        grad.addColorStop(0.35, `rgba(125, 211, 252, ${alpha * 0.3})`);
      }
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, glowRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(animate);
  }

  if (prefersReducedMotion) {
    drawStatic();
  } else {
    requestAnimationFrame(animate);
  }

  reducedMotionQuery.addEventListener("change", (e) => {
    prefersReducedMotion = e.matches;
    if (prefersReducedMotion) {
      drawStatic();
    } else {
      requestAnimationFrame(animate);
    }
  });
}

/* ==========================================================================
   2. Two Curved Arcs Layout (>= 60px Clearance) & Panel-Open Stage Centering
   ========================================================================== */
function createLayoutManager() {
  const items = Array.from(document.querySelectorAll(".orb-item"));
  const panel = document.getElementById("detail-panel");

  // Unique gentle floating timing per orb
  const bobTimings = [
    { dur: 4.3, delay: -0.4 },
    { dur: 5.1, delay: -1.7 },
    { dur: 4.7, delay: -2.9 },
    { dur: 4.5, delay: -1.1 },
    { dur: 5.3, delay: -2.4 },
  ];
  items.forEach((item, idx) => {
    const t = bobTimings[idx % bobTimings.length];
    item.style.setProperty("--bob-dur", `${t.dur}s`);
    item.style.setProperty("--bob-delay", `${t.delay}s`);
  });

  // Left arc: About (upper), Skills (middle, bowed outward), Education (lower)
  // Right arc: Projects (upper), Contact (lower)
  const arcAnglesDeg = {
    left: [214, 180, 146],
    right: [-26, 26],
  };

  function updateLayout() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw <= 768;
    const isPanelOpen = document.body.classList.contains("panel-open");

    // Compute exact stage shift so character + pedestal center in the remaining space
    let availableWidth = vw;
    if (!isMobile && panel) {
      const panelWidth = panel.getBoundingClientRect().width || Math.min(440, vw * 0.4);
      const occupiedRight = panelWidth + 20;
      const shiftX = -occupiedRight / 2;
      document.documentElement.style.setProperty("--panel-shift-x", `${shiftX.toFixed(1)}px`);
      if (isPanelOpen) {
        availableWidth = Math.max(340, vw - occupiedRight);
      }
    } else if (isMobile && panel) {
      const panelHeight = panel.getBoundingClientRect().height || Math.min(vh * 0.55, 480);
      const shiftY = -(panelHeight + 10) / 2;
      document.documentElement.style.setProperty("--panel-shift-y", `${shiftY.toFixed(1)}px`);
    }

    if (!items.length) return;

    // On mobile, CSS flex row along the bottom handles layout with 48px orbs
    if (isMobile) {
      items.forEach((item) => {
        item.style.removeProperty("--x");
        item.style.removeProperty("--y");
      });
      return;
    }

    // Character silhouette half-width at ~65% screen height + 60px mandatory clearance + orb/label half-width (~52px)
    const charHalfWidth = vh * 0.65 * 0.175;
    const minClearCenterX = charHalfWidth + 60 + 52;

    // Keep top/bottom arc orbs (cos 34deg ≈ 0.829) at least minClearCenterX away from center
    const minRx = minClearCenterX / Math.cos((34 * Math.PI) / 180);
    const maxSafeRx = availableWidth * 0.5 - 68;
    const idealRx = Math.min(Math.max(vh * 0.42, minRx), 385);
    const rx = Math.max(minClearCenterX, Math.min(idealRx, maxSafeRx));
    const ry = Math.min(Math.max(vh * 0.34, 210), 320);

    items.forEach((item) => {
      const side = item.dataset.arc;
      const slot = Number(item.dataset.slot || 0);
      const deg = (arcAnglesDeg[side] && arcAnglesDeg[side][slot]) ?? 0;
      const rad = (deg * Math.PI) / 180;
      const x = Math.cos(rad) * rx;
      const y = Math.sin(rad) * ry;
      item.style.setProperty("--x", `${x.toFixed(1)}px`);
      item.style.setProperty("--y", `${y.toFixed(1)}px`);
    });
  }

  updateLayout();
  window.addEventListener("resize", updateLayout);

  return { updateLayout };
}

/* ==========================================================================
   3. Three.js Interactive 3D Character (65% screen height) & Compact Pedestal
   ========================================================================== */
function initThreeScene() {
  const container = document.getElementById("three-container");
  const loaderOverlay = document.getElementById("loader-overlay");
  const loaderProgress = document.getElementById("loader-progress");
  const errorOverlay = document.getElementById("error-overlay");
  const errorMessage = document.getElementById("error-message");
  const retryBtn = document.getElementById("retry-model-btn");

  if (!container) return;

  const CHARACTER_HEIGHT = 2.0; // normalized world units
  const TARGET_SCREEN_HEIGHT_RATIO = 0.65; // ~65% of viewport height

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    36,
    container.clientWidth / container.clientHeight,
    0.1,
    100
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // Subtle PMREM environment so PBR metallic details on the GLB render with soft highlights
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmremGenerator.dispose();

  // OrbitControls: drag to rotate, slow auto-rotation
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.autoRotate = !prefersReducedMotion;
  controls.autoRotateSpeed = 1.0;
  controls.minPolarAngle = Math.PI * 0.30;
  controls.maxPolarAngle = Math.PI * 0.55;
  controls.target.set(0, 0, 0);

  reducedMotionQuery.addEventListener("change", (e) => {
    controls.autoRotate = !e.matches;
  });

  // Soft enchanted forest lighting
  const hemiLight = new THREE.HemisphereLight(0x9bd7ff, 0x2a1b42, 1.35);
  hemiLight.position.set(0, 6, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.85);
  keyLight.position.set(2.8, 5.2, 4.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.3);
  rimLight.position.set(-3.5, 3.2, -3.4);
  scene.add(rimLight);

  const purpleFill = new THREE.PointLight(0x9b6dff, 1.3, 8);
  purpleFill.position.set(0, -0.7, 1.8);
  scene.add(purpleFill);

  // Showcase group holds pedestal + character, vertically centered together at (0, 0, 0)
  const showcaseGroup = new THREE.Group();
  scene.add(showcaseGroup);

  let pedestalGroup = null;
  let characterRoot = null;
  let mixer = null;

  // Build compact round dark-purple pedestal sized to ~1.6x the character's shoulder width
  function buildPedestal(shoulderWidth) {
    if (pedestalGroup) {
      showcaseGroup.remove(pedestalGroup);
    }

    const topRadius = (shoulderWidth * 1.6) / 2;
    const lowerRadius = topRadius * 1.12;
    const upperHeight = 0.075;
    const lowerHeight = 0.095;

    pedestalGroup = new THREE.Group();

    const lowerDiscMat = new THREE.MeshStandardMaterial({
      color: 0x2f2547,
      roughness: 0.52,
      metalness: 0.22,
    });
    const lowerDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(lowerRadius * 0.96, lowerRadius, lowerHeight, 64),
      lowerDiscMat
    );
    lowerDisc.position.y = -(upperHeight + lowerHeight / 2);
    lowerDisc.receiveShadow = true;
    pedestalGroup.add(lowerDisc);

    const upperDiscMat = new THREE.MeshStandardMaterial({
      color: 0x3b2f5c,
      roughness: 0.42,
      metalness: 0.26,
    });
    const upperDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(topRadius, topRadius * 1.05, upperHeight, 64),
      upperDiscMat
    );
    upperDisc.position.y = -upperHeight / 2;
    upperDisc.receiveShadow = true;
    pedestalGroup.add(upperDisc);

    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(topRadius * 1.01, 0.011, 16, 72),
      new THREE.MeshBasicMaterial({
        color: 0x9b7fe0,
        transparent: true,
        opacity: 0.55,
      })
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = -0.004;
    pedestalGroup.add(rimRing);

    showcaseGroup.add(pedestalGroup);
  }

  // Estimate shoulder width from the scaled model's mesh vertices at 72%–84% height
  function estimateShoulderWidth(model, scaledBox) {
    const height = scaledBox.max.y - scaledBox.min.y;
    const yMin = scaledBox.min.y + height * 0.72;
    const yMax = scaledBox.min.y + height * 0.84;

    let minX = Infinity;
    let maxX = -Infinity;
    const v = new THREE.Vector3();

    model.traverse((child) => {
      if (!child.isMesh || !child.geometry?.attributes?.position) return;
      const pos = child.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(child.matrixWorld);
        if (v.y >= yMin && v.y <= yMax) {
          if (v.x < minX) minX = v.x;
          if (v.x > maxX) maxX = v.x;
        }
      }
    });

    const measured = maxX > minX ? maxX - minX : height * 0.24;
    // Clamp so an A-pose/T-pose with outstretched arms doesn't inflate shoulder width
    const minShoulder = height * 0.20;
    const maxShoulder = height * 0.28;
    return THREE.MathUtils.clamp(measured, minShoulder, maxShoulder);
  }

  // Initial default pedestal before model finishes loading
  buildPedestal(CHARACTER_HEIGHT * 0.24);

  // Responsive camera framing: keeps character at ~65% of screen height with clear space below pedestal
  function updateCameraFraming() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;

    const fovDeg = w <= 480 ? 38 : 35;
    camera.fov = fovDeg;
    camera.updateProjectionMatrix();

    // Visible height at z=0 needed so CHARACTER_HEIGHT spans ~65% of screen height
    const fovRad = THREE.MathUtils.degToRad(fovDeg);
    const ratio = w <= 480 ? 0.58 : TARGET_SCREEN_HEIGHT_RATIO;
    const visibleHeight = CHARACTER_HEIGHT / ratio;
    const distance = visibleHeight / (2 * Math.tan(fovRad / 2));

    // Slight elevated camera angle while keeping character + pedestal centered at y=0
    const elevAngle = THREE.MathUtils.degToRad(7);
    camera.position.set(
      0,
      Math.sin(elevAngle) * distance,
      Math.cos(elevAngle) * distance
    );
    controls.target.set(0, 0, 0);

    renderer.setSize(w, h);
    controls.update();
  }

  updateCameraFraming();
  window.addEventListener("resize", updateCameraFraming);

  // GLTFLoader with auto-centre, auto-scale, loading indicator & error handling
  const loader = new GLTFLoader();

  function loadCharacter() {
    if (characterRoot) {
      showcaseGroup.remove(characterRoot);
      characterRoot = null;
    }

    errorOverlay.classList.add("hidden");
    loaderOverlay.classList.remove("hidden");
    loaderProgress.textContent = "Loading character model…";

    loader.load(
      "assets/kaeya.glb",
      (gltf) => {
        const model = gltf.scene;

        model.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        // Reset showcase group offset while measuring
        showcaseGroup.position.set(0, 0, 0);

        // Auto-scale to CHARACTER_HEIGHT
        const rawBox = new THREE.Box3().setFromObject(model);
        const rawSize = new THREE.Vector3();
        rawBox.getSize(rawSize);

        const maxHeight = rawSize.y > 0.001 ? rawSize.y : 1;
        model.scale.setScalar(CHARACTER_HEIGHT / maxHeight);
        model.updateMatrixWorld(true);

        // Place character feet cleanly at y = 0 (top surface of pedestal)
        const scaledBox = new THREE.Box3().setFromObject(model);
        const scaledCenter = new THREE.Vector3();
        scaledBox.getCenter(scaledCenter);

        model.position.x -= scaledCenter.x;
        model.position.z -= scaledCenter.z;
        model.position.y -= scaledBox.min.y;
        model.updateMatrixWorld(true);

        // Size pedestal to ~1.6x shoulder width
        const placedBox = new THREE.Box3().setFromObject(model);
        const shoulderWidth = estimateShoulderWidth(model, placedBox);
        buildPedestal(shoulderWidth);

        characterRoot = model;
        showcaseGroup.add(characterRoot);
        showcaseGroup.updateMatrixWorld(true);

        // Centre character + pedestal together both vertically and horizontally
        const combinedBox = new THREE.Box3().setFromObject(showcaseGroup);
        const combinedCenter = new THREE.Vector3();
        combinedBox.getCenter(combinedCenter);
        showcaseGroup.position.set(
          -combinedCenter.x,
          -combinedCenter.y,
          -combinedCenter.z
        );

        updateCameraFraming();

        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);
          const action = mixer.clipAction(gltf.animations[0]);
          action.play();
        }

        loaderOverlay.classList.add("hidden");
      },
      (progressEvent) => {
        if (progressEvent.lengthComputable && progressEvent.total > 0) {
          const pct = Math.min(
            100,
            Math.round((progressEvent.loaded / progressEvent.total) * 100)
          );
          loaderProgress.textContent = `Loading 3D character… ${pct}%`;
        }
      },
      (error) => {
        console.error("Failed to load assets/kaeya.glb:", error);
        loaderOverlay.classList.add("hidden");
        errorMessage.textContent =
          "Could not load assets/kaeya.glb. Make sure the file exists and the portfolio is opened via a local server.";
        errorOverlay.classList.remove("hidden");
      }
    );
  }

  retryBtn.addEventListener("click", loadCharacter);
  loadCharacter();

  // Render loop
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const delta = clock.getDelta();
    if (mixer && !prefersReducedMotion) {
      mixer.update(delta);
    }
    controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

/* ==========================================================================
   4. Interactive Glass Panel (Click / Tap / Enter / Space ONLY — No Hover Open)
   ========================================================================== */
function initPanelInteractions(layoutManager) {
  const panel = document.getElementById("detail-panel");
  const panelTitle = document.getElementById("panel-title");
  const panelEyebrow = document.getElementById("panel-eyebrow");
  const panelBody = document.getElementById("panel-body");
  const closeBtn = document.getElementById("panel-close-btn");
  const sectionButtons = Array.from(
    document.querySelectorAll(".orb-item[data-section]")
  );
  const homeBtn = document.querySelector('[data-action="home"]');
  const panelSections = Array.from(
    document.querySelectorAll(".panel-section[data-panel]")
  );

  const sectionMeta = {
    about: { eyebrow: "Profile", title: "About" },
    skills: { eyebrow: "Toolkit", title: "Skills" },
    projects: { eyebrow: "Selected Works", title: "Projects" },
    experience: { eyebrow: "Background", title: "Education & Experience" },
    contact: { eyebrow: "Get in Touch", title: "Contact" },
  };

  let activeSection = null;

  function openSection(sectionId) {
    if (!sectionMeta[sectionId]) return;

    activeSection = sectionId;

    const meta = sectionMeta[sectionId];
    panelEyebrow.textContent = meta.eyebrow;
    panelTitle.textContent = meta.title;

    panelSections.forEach((sec) => {
      sec.hidden = sec.dataset.panel !== sectionId;
    });

    sectionButtons.forEach((btn) => {
      const isMatch = btn.dataset.section === sectionId;
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-expanded", String(isMatch));
    });

    panelBody.scrollTop = 0;
    panel.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
    document.body.classList.add("panel-open");
    layoutManager.updateLayout();
  }

  function closePanel() {
    activeSection = null;

    panel.classList.remove("is-open");
    panel.setAttribute("aria-hidden", "true");
    document.body.classList.remove("panel-open");
    layoutManager.updateLayout();

    sectionButtons.forEach((btn) => {
      btn.classList.remove("is-active");
      btn.setAttribute("aria-expanded", "false");
    });
  }

  function triggerOrbRipple(btn) {
    if (prefersReducedMotion) return;
    const sphere = btn.querySelector(".orb-sphere");
    if (!sphere) return;
    const ripple = document.createElement("span");
    ripple.className = "orb-ripple";
    ripple.setAttribute("aria-hidden", "true");
    sphere.appendChild(ripple);
    ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
  }

  // Open or switch panel ONLY on click, tap, Enter, or Space (native button click)
  sectionButtons.forEach((btn) => {
    const id = btn.dataset.section;
    btn.addEventListener("click", () => {
      triggerOrbRipple(btn);
      openSection(id);
    });
  });

  if (homeBtn) {
    homeBtn.addEventListener("click", () => {
      closePanel();
    });
  }

  closeBtn.addEventListener("click", closePanel);

  // Copy email convenience button
  const copyBtn = document.getElementById("copy-email-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const email = copyBtn.dataset.email;
      try {
        await navigator.clipboard.writeText(email);
        copyBtn.textContent = "Copied!";
        setTimeout(() => {
          copyBtn.textContent = "Copy";
        }, 1800);
      } catch {
        window.location.href = `mailto:${email}`;
      }
    });
  }

  return { closePanel, isPanelOpen: () => activeSection !== null };
}

/* ==========================================================================
   5. Project Render Lightbox (Click to Enlarge + Esc to Close)
   ========================================================================== */
function initLightbox(panelController) {
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxTitle = document.getElementById("lightbox-title");
  const lightboxMeta = document.getElementById("lightbox-meta");
  const lightboxCloseBtn = document.getElementById("lightbox-close-btn");
  const triggers = document.querySelectorAll(".project-trigger");

  let lastTrigger = null;

  function openLightbox(btn) {
    lastTrigger = btn;
    lightboxImg.src = btn.dataset.lightboxSrc;
    lightboxImg.alt = btn.dataset.lightboxAlt || btn.dataset.lightboxTitle;
    lightboxTitle.textContent = btn.dataset.lightboxTitle || "";
    lightboxMeta.textContent = btn.dataset.lightboxMeta || "";

    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    lightboxCloseBtn.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    if (lastTrigger) {
      lastTrigger.focus();
      lastTrigger = null;
    }
  }

  triggers.forEach((btn) => {
    btn.addEventListener("click", () => openLightbox(btn));
  });

  lightbox.querySelectorAll("[data-lightbox-close]").forEach((el) => {
    el.addEventListener("click", closeLightbox);
  });

  // Global Esc handler: closes lightbox first, otherwise closes detail panel
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (lightbox.classList.contains("is-open")) {
      closeLightbox();
    } else if (panelController.isPanelOpen()) {
      panelController.closePanel();
    }
  });
}

/* ==========================================================================
   Initialize Everything
   ========================================================================== */
initFireflies();
const layoutManager = createLayoutManager();
initThreeScene();
const panelController = initPanelInteractions(layoutManager);
initLightbox(panelController);
