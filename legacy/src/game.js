import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as CANNON from "cannon-es";
import { RASHIS, GRAHAS, CHAPTERS, CODEX_ENTRIES } from "./knowledge.js";
import { sfx } from "./audio.js";

// --- Renderer, Scene, Camera (Three.js r186) ---
const container = document.getElementById("canvas-wrap");
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060916);
scene.fog = new THREE.FogExp2(0x060916, 0.022);

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 3.6, 9.2);

// Smooth Third-Person Spring-Arm Follow Camera (Life is Strange style)
let camYaw = 0;
let camPitch = 0.34;
let camDist = 5.6;
let isDraggingCam = false;
let lastMouse = { x: 0, y: 0 };

renderer.domElement.addEventListener("pointerdown", (e) => {
  isDraggingCam = true;
  lastMouse = { x: e.clientX, y: e.clientY };
});
window.addEventListener("pointerup", () => { isDraggingCam = false; });
window.addEventListener("pointermove", (e) => {
  if (!isDraggingCam) return;
  const dx = e.clientX - lastMouse.x;
  const dy = e.clientY - lastMouse.y;
  lastMouse = { x: e.clientX, y: e.clientY };
  camYaw -= dx * 0.006;
  camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.005, 0.12, 1.15);
});
renderer.domElement.addEventListener("wheel", (e) => {
  camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.004, 3.0, 12.0);
}, { passive: true });

// --- Lighting ---
scene.add(new THREE.HemisphereLight(0x88aaff, 0x221a12, 0.85));

const moonLight = new THREE.DirectionalLight(0xdbe8ff, 2.2);
moonLight.position.set(8, 14, 6);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
scene.add(moonLight);

const warmAltarLight = new THREE.PointLight(0xffb84d, 4.5, 18, 1.4);
warmAltarLight.position.set(0, 3.0, 0);
scene.add(warmAltarLight);

// --- Starry Sky Dome ---
function createStars() {
  const count = 1600;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 38 + Math.random() * 45;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.92 + 0.05);
    pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = r * Math.cos(phi);
    pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const tint = 0.75 + Math.random() * 0.25;
    col[i * 3] = tint;
    col[i * 3 + 1] = tint;
    col[i * 3 + 2] = 0.95 + Math.random() * 0.05;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 0.26, vertexColors: true, transparent: true, opacity: 0.9 });
  scene.add(new THREE.Points(geo, mat));
}
createStars();

// --- Sacred Geometry Floor Rashi Chakra & Floating Temple Lanterns ---
function createObservatoryAtmosphere() {
  // Concentric golden floor rings
  [3.65, 6.2, 7.25].forEach((r, idx) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.03, r + 0.03, 64),
      new THREE.MeshBasicMaterial({ color: idx === 1 ? 0x6be2ff : 0xf4c95d, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.24;
    scene.add(ring);
  });

  // 12 Radial Rashi Division Lines
  const lineMat = new THREE.LineBasicMaterial({ color: 0xf4c95d, transparent: true, opacity: 0.22 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const pts = [
      new THREE.Vector3(Math.cos(a) * 1.5, 0.25, -Math.sin(a) * 1.5),
      new THREE.Vector3(Math.cos(a) * 7.2, 0.25, -Math.sin(a) * 7.2),
    ];
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  }

  // 6 Floating Temple Lanterns near the 6 pillars
  const lanternGeo = new THREE.OctahedronGeometry(0.18, 1);
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffb84d });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const lx = Math.cos(a) * 9.3;
    const lz = -Math.sin(a) * 9.3;
    const lantern = new THREE.Mesh(lanternGeo, lanternMat);
    lantern.position.set(lx, 3.2, lz);
    scene.add(lantern);
  }
}
createObservatoryAtmosphere();

// --- Collectible Cosmic Star Shards & Patrolling Shadow Wisps ---
const starShards = [];
const shadowWisps = [];
function createGameplayEntities() {
  const shardGeo = new THREE.OctahedronGeometry(0.22, 0);
  const shardMat = new THREE.MeshStandardMaterial({ color: 0x6be2ff, emissive: 0x33bbff, emissiveIntensity: 1.2, roughness: 0.2 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const r = 4.2 + (i % 2) * 3.8;
    const shard = new THREE.Mesh(shardGeo, shardMat);
    shard.position.set(Math.cos(a) * r, 0.85, -Math.sin(a) * r);
    scene.add(shard);
    starShards.push({ mesh: shard, collected: false });
  }

  const wispGeo = new THREE.SphereGeometry(0.38, 16, 16);
  const wispMat = new THREE.MeshStandardMaterial({ color: 0x9933ff, emissive: 0x6600cc, emissiveIntensity: 1.5, roughness: 0.3 });
  for (let i = 0; i < 2; i++) {
    const wisp = new THREE.Mesh(wispGeo, wispMat);
    wisp.position.set(0, 0.9, 8.2);
    scene.add(wisp);
    shadowWisps.push({ mesh: wisp, angle: i * Math.PI, radius: 8.2, speed: 0.65 });
  }
}
createGameplayEntities();

// --- Game Feel: Trauma Shake & Particle Bursts ---
let trauma = 0;
let shakeEnabled = true;
let shakeTime = 0;
const particles = [];

function addTrauma(amount) {
  if (!shakeEnabled) return;
  trauma = Math.min(1, trauma + amount);
}

function spawnBurst(pos, color = 0xf4c95d, count = 24) {
  const geo = new THREE.SphereGeometry(0.065, 8, 8);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(pos);
    const vel = new THREE.Vector3(
      (Math.random() - 0.5) * 3.5,
      Math.random() * 3.2 + 0.8,
      (Math.random() - 0.5) * 3.5
    );
    scene.add(m);
    particles.push({ mesh: m, vel, life: 1.0 });
  }
}

// --- Load Blender GLB Assets (with Polyhaven PBR Textures) ---
const loader = new GLTFLoader();
const armillaryRings = { outer: null, ecliptic: null, inner: null };
let eclipticUserOffsetRad = 0;

function loadBlenderAssets() {
  loader.load("../assets/models/observatory_chamber.glb", (gltf) => {
    const obj = gltf.scene;
    obj.traverse((c) => {
      if (c.isMesh) {
        c.receiveShadow = true;
        c.castShadow = true;
      }
    });
    scene.add(obj);
  });

  loader.load("../assets/models/armillary_pedestal.glb", (gltf) => {
    const obj = gltf.scene;
    obj.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
        if (c.name.includes("Ring-Outer")) armillaryRings.outer = c;
        if (c.name.includes("Ring-Ecliptic")) armillaryRings.ecliptic = c;
        if (c.name.includes("Ring-Inner")) armillaryRings.inner = c;
      }
    });
    scene.add(obj);
  });

  loader.load("../assets/models/astro_telescope.glb", (gltf) => {
    const obj = gltf.scene;
    obj.position.set(-4.6, 0.22, 3.6);
    obj.rotation.y = Math.PI * 0.28;
    obj.traverse((c) => {
      if (c.isMesh) c.castShadow = true;
    });
    scene.add(obj);
  });

  // Load 3D Chess-Style Rashi Emblems onto all 12 Zodiac Plinths
  loader.load("../assets/models/rashi_emblem.glb", (gltf) => {
    RASHIS.forEach((_, i) => {
      const clone = gltf.scene.clone();
      const angle = (i / 12) * Math.PI * 2;
      clone.position.set(Math.cos(angle) * 6.2, 0.45, -Math.sin(angle) * 6.2);
      clone.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
      scene.add(clone);
    });
  });

  // Load 3D Chess-Style Graha Pieces around the inner dais for 3D Chess placement
  loader.load("../assets/models/graha_piece.glb", (gltf) => {
    GRAHAS.slice(0, 3).forEach((g, idx) => {
      const piece = gltf.scene.clone();
      const a = (idx / 3) * Math.PI * 2 + 0.4;
      piece.position.set(Math.cos(a) * 2.5, 0.36, -Math.sin(a) * 2.5);
      piece.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.material = c.material.clone();
          c.material.emissive = new THREE.Color(g.emissive);
          c.material.emissiveIntensity = 0.35;
        }
      });
      piece.userData = { kind: "chess_graha", grahaId: g.id, name: g.name };
      scene.add(piece);
      chessPieces.push(piece);
    });
  });
}
const chessPieces = [];
let heldChessPiece = null;
loadBlenderAssets();

// --- Interactive 3D Zodiac Plinth Crystals (12 Rashis) ---
const rashiNodes = [];
const clickables = [];

function createRashiNodes() {
  const crystalGeo = new THREE.OctahedronGeometry(0.24, 0);
  const ringGeo = new THREE.RingGeometry(0.32, 0.38, 24);
  ringGeo.rotateX(-Math.PI / 2);

  RASHIS.forEach((r, i) => {
    const angle = (i / 12) * Math.PI * 2;
    const x = Math.cos(angle) * 6.2;
    const z = -Math.sin(angle) * 6.2;

    const mat = new THREE.MeshStandardMaterial({
      color: r.color,
      emissive: r.color,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.3,
    });
    const crystal = new THREE.Mesh(crystalGeo, mat);
    crystal.position.set(x, 0.88, z);
    crystal.userData = {
      kind: "rashi",
      rashiIndex: i,
      title: `${r.symbol} ${r.name} (${r.western})`,
      subtitle: `${r.devanagari} • ${r.span} • Lord: ${r.lord} • ${r.element}`,
      baseEmissive: 0.35,
      lit: false,
    };
    scene.add(crystal);
    rashiNodes.push(crystal);
    clickables.push(crystal);

    const haloMat = new THREE.MeshBasicMaterial({ color: r.color, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    const halo = new THREE.Mesh(ringGeo, haloMat);
    halo.position.set(x, 0.54, z);
    scene.add(halo);

    // Floating 3D Canvas Sprite Label above each Zodiac Plinth
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "rgba(10, 14, 28, 0.78)";
    ctx.beginPath();
    ctx.roundRect(8, 8, 240, 48, 16);
    ctx.fill();
    ctx.strokeStyle = "rgba(244, 201, 93, 0.7)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#f4c95d";
    ctx.font = "bold 24px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${r.symbol} ${r.name}`, 128, 33);

    const tex = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sprite.position.set(x, 1.48, z);
    sprite.scale.set(1.5, 0.38, 1);
    scene.add(sprite);
  });
}
createRashiNodes();

// --- Interactive 3D Graha Orbs (Planets) ---
const grahaMeshes = [];
function createGrahas() {
  GRAHAS.forEach((g, idx) => {
    const geo = new THREE.SphereGeometry(g.radius, 24, 24);
    const mat = new THREE.MeshStandardMaterial({
      color: g.color,
      emissive: g.emissive,
      emissiveIntensity: 0.75,
      roughness: 0.35,
      metalness: 0.2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    const startAngle = idx * 0.9;
    mesh.position.set(Math.cos(startAngle) * g.orbitR, 2.85 + Math.sin(idx) * 0.25, Math.sin(startAngle) * g.orbitR);

    if (g.hasRing) {
      const sRing = new THREE.Mesh(
        new THREE.RingGeometry(g.radius * 1.35, g.radius * 2.0, 32),
        new THREE.MeshBasicMaterial({ color: 0xd9c39e, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
      );
      sRing.rotation.x = Math.PI * 0.38;
      mesh.add(sRing);
    }

    mesh.userData = {
      kind: "graha",
      grahaId: g.id,
      title: g.name,
      subtitle: g.role,
      angle: startAngle,
      orbitR: g.orbitR,
      speed: g.speed,
      yOffset: 2.85 + Math.sin(idx) * 0.25,
    };
    scene.add(mesh);
    grahaMeshes.push(mesh);
    clickables.push(mesh);
  });
}
createGrahas();

// --- Dynamic 3D Aspect Beams (Chapter 5 Drishti) ---
const beamGroup = new THREE.Group();
scene.add(beamGroup);

function addAspectBeam(fromIdx, toIdx, color = 0xf4c95d) {
  const from = rashiNodes[fromIdx].position.clone();
  const to = rashiNodes[toIdx].position.clone();
  const dist = from.distanceTo(to);
  const geo = new THREE.CylinderGeometry(0.04, 0.04, dist, 10);
  geo.translate(0, dist / 2, 0);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 });
  const beam = new THREE.Mesh(geo, mat);
  beam.position.copy(from);
  beam.lookAt(to);
  beamGroup.add(beam);
}

// --- Raycasting (Hover & Click) ---
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const tooltip = document.getElementById("tooltip");
let hoveredObj = null;
let pointerDownPos = { x: 0, y: 0 };

window.addEventListener("pointermove", (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(clickables, false);
  if (hits.length > 0) {
    const obj = hits[0].object;
    hoveredObj = obj;
    document.body.style.cursor = "pointer";
    tooltip.style.display = "block";
    tooltip.style.left = `${e.clientX + 14}px`;
    tooltip.style.top = `${e.clientY + 14}px`;
    tooltip.innerHTML = `<strong>${obj.userData.title}</strong><span>${obj.userData.subtitle}</span>`;
  } else {
    hoveredObj = null;
    document.body.style.cursor = "default";
    tooltip.style.display = "none";
  }
});

window.addEventListener("pointerdown", (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

window.addEventListener("pointerup", (e) => {
  const dx = e.clientX - pointerDownPos.x;
  const dy = e.clientY - pointerDownPos.y;
  if (Math.hypot(dx, dy) > 6) return; // ignore orbit drags

  if (hoveredObj) {
    handle3DClick(hoveredObj);
  }
});

// --- Game State & Event-Driven UI ---
const state = {
  chapterIdx: 0,
  score: 0,
  completed: false,
  // Chapter-specific state
  skandaStep: 0,
  ayanamshaAligned: false,
  retrogradeFound: false,
  panchangaLimbDone: false,
  nakshatraArcDone: false,
  selectedGraha: null,
  exaltedDone: new Set(),
  drishtiFound: new Set(),
};

const elProgress = document.getElementById("hud-progress");
const elScore = document.getElementById("hud-score");
const elStoryPanel = document.getElementById("story-panel");
const elTitle = document.getElementById("ch-title");
const elSource = document.getElementById("ch-source");
const elAcharya = document.getElementById("ch-acharya");
const elObjective = document.getElementById("ch-objective");
const elControls = document.getElementById("ch-controls");
const elFeedback = document.getElementById("ch-feedback");
const btnNext = document.getElementById("btn-next");

function setFeedback(msg, type = "") {
  elFeedback.textContent = msg;
  elFeedback.className = `feedback-msg ${type}`;
}

function addScore(pts) {
  state.score += pts;
  elScore.textContent = `Harmony: ${state.score}`;
}

function resetRashiLights() {
  rashiNodes.forEach((n) => {
    n.userData.lit = false;
    n.material.emissiveIntensity = 0.35;
    n.scale.setScalar(1);
  });
  while (beamGroup.children.length > 0) {
    beamGroup.remove(beamGroup.children[0]);
  }
}

function completeChapter() {
  if (state.completed) return;
  state.completed = true;
  sfx.chapterClear();
  addTrauma(0.55);
  spawnBurst(new THREE.Vector3(0, 2.85, 0), 0xf4c95d, 36);
  addScore(100);
  setFeedback("✦ Trial Complete! Celestial Harmony increased.", "ok");
  btnNext.style.display = "inline-block";
  btnNext.textContent = state.chapterIdx < CHAPTERS.length - 1 ? "Next Trial →" : "Complete Apprenticeship ✦";
}

function loadChapter(idx) {
  state.chapterIdx = idx;
  state.completed = false;
  state.skandaStep = 0;
  state.ayanamshaAligned = false;
  state.retrogradeFound = false;
  state.panchangaLimbDone = false;
  state.nakshatraArcDone = false;
  state.selectedGraha = null;
  state.exaltedDone.clear();
  state.drishtiFound.clear();
  resetRashiLights();

  const ch = CHAPTERS[idx];
  elProgress.textContent = `Trial ${idx + 1} / ${CHAPTERS.length}`;
  elTitle.textContent = ch.title;
  elSource.textContent = `Source: ${ch.source}`;
  elAcharya.textContent = `Acharya: "${ch.acharya}"`;
  elObjective.textContent = `Objective: ${ch.objective}`;
  elControls.innerHTML = "";
  setFeedback("");
  btnNext.style.display = "none";

  if (ch.type === "skanda_match") {
    renderSkandaControls(ch);
  } else if (ch.type === "sidereal_shift") {
    renderSiderealControls();
  } else if (ch.type === "panchanga") {
    renderPanchangaControls();
  } else if (ch.type === "exaltation") {
    renderExaltationControls(ch);
  } else if (ch.type === "drishti") {
    rashiNodes[ch.sourceRashi].userData.lit = true;
    rashiNodes[ch.sourceRashi].material.emissiveIntensity = 1.6;
    rashiNodes[ch.sourceRashi].scale.setScalar(1.35);
    elControls.innerHTML = `<span class="hud-badge">Guru (Jupiter) is placed in ♈ Mesha (House 1). Click the 5th &amp; 9th Rashi Plinths in 3D!</span>`;
  }
}

// Chapter 1 Controls
function renderSkandaControls(ch) {
  const prompt = document.createElement("div");
  prompt.style.width = "100%";
  prompt.style.fontSize = "13.5px";
  const current = ch.pairs[state.skandaStep];
  prompt.innerHTML = `Awaken <strong>${current.ring}</strong>: Which Skanda governs <em>"${current.desc}"</em>?`;
  elControls.appendChild(prompt);

  ["Siddhanta", "Samhita", "Hora"].forEach((name) => {
    const btn = document.createElement("button");
    btn.className = "action-btn";
    btn.textContent = name;
    btn.onclick = () => {
      if (state.completed) return;
      if (name === current.skanda) {
        sfx.success();
        addTrauma(0.22);
        spawnBurst(new THREE.Vector3(0, 2.85, 0), 0x6be2ff, 18);
        addScore(35);
        state.skandaStep++;
        if (state.skandaStep >= ch.pairs.length) {
          completeChapter();
        } else {
          setFeedback(`✓ ${name} awakened ${current.ring}!`, "ok");
          elControls.innerHTML = "";
          renderSkandaControls(ch);
        }
      } else {
        sfx.error();
        setFeedback(`Not ${name}—check the hint or Codex!`, "err");
      }
    };
    elControls.appendChild(btn);
  });
}

// Chapter 2 Controls
function renderSiderealControls() {
  const wrap = document.createElement("div");
  wrap.className = "slider-wrap";
  wrap.innerHTML = `
    <label for="ayanamsha-slider"><strong>Ayanamsha Shift:</strong> <span id="aya-val">0°</span></label>
    <input id="ayanamsha-slider" type="range" min="0" max="36" value="0" step="1" />
    <span class="hud-badge" id="aya-status">Align to ~24°</span>
  `;
  elControls.appendChild(wrap);

  const retroBadge = document.createElement("span");
  retroBadge.className = "hud-badge";
  retroBadge.id = "retro-status";
  retroBadge.textContent = "Retrograde Planet: Not Clicked";
  elControls.appendChild(retroBadge);

  const slider = document.getElementById("ayanamsha-slider");
  const valSpan = document.getElementById("aya-val");
  const statusSpan = document.getElementById("aya-status");

  slider.oninput = () => {
    const deg = Number(slider.value);
    valSpan.textContent = `${deg}°`;
    eclipticUserOffsetRad = THREE.MathUtils.degToRad(deg);
    if (deg >= 23 && deg <= 25 && !state.ayanamshaAligned) {
      state.ayanamshaAligned = true;
      sfx.success();
      addScore(50);
      statusSpan.textContent = "✓ Sidereal Aligned (24°)";
      statusSpan.style.color = "var(--success)";
      setFeedback("✓ Ecliptic aligned! Now click the Retrograde planet (Shukra/Venus) in 3D!", "ok");
      if (state.retrogradeFound) completeChapter();
    }
  };
}

// Chapter 3 Controls
function renderPanchangaControls() {
  const row1 = document.createElement("div");
  row1.style.display = "flex";
  row1.style.flexWrap = "wrap";
  row1.style.gap = "8px";
  row1.style.alignItems = "center";
  row1.innerHTML = `<span style="font-size:13px;">Limbs: <strong>Vaara, Tithi, Nakshatra, Yoga,</strong> &amp;</span>`;

  ["Karana", "Lagna", "Ayanamsha"].forEach((opt) => {
    const b = document.createElement("button");
    b.className = "action-btn";
    b.textContent = opt;
    b.onclick = () => {
      if (state.panchangaLimbDone) return;
      if (opt === "Karana") {
        state.panchangaLimbDone = true;
        b.classList.add("done");
        sfx.success();
        addScore(40);
        setFeedback("✓ Karana completes the 5 Limbs of Panchanga! Now pick 1 Nakshatra's arc.", "ok");
        if (state.nakshatraArcDone) completeChapter();
      } else {
        sfx.error();
        setFeedback(`${opt} is important, but not one of the 5 Panchanga limbs.`, "err");
      }
    };
    row1.appendChild(b);
  });

  const row2 = document.createElement("div");
  row2.style.display = "flex";
  row2.style.flexWrap = "wrap";
  row2.style.gap = "8px";
  row2.style.alignItems = "center";
  row2.style.width = "100%";
  row2.innerHTML = `<span style="font-size:13px;">1 Nakshatra Span (360° ÷ 27):</span>`;

  ["15°00'", "13°20'", "30°00'"].forEach((arc) => {
    const b = document.createElement("button");
    b.className = "action-btn";
    b.textContent = arc;
    b.onclick = () => {
      if (state.nakshatraArcDone) return;
      if (arc === "13°20'") {
        state.nakshatraArcDone = true;
        b.classList.add("done");
        sfx.success();
        addScore(40);
        setFeedback("✓ 13°20' (4 Padas × 3°20') locked!", "ok");
        if (state.panchangaLimbDone) completeChapter();
      } else {
        sfx.error();
        setFeedback("Divide 360° by 27 Nakshatras!", "err");
      }
    };
    row2.appendChild(b);
  });

  elControls.appendChild(row1);
  elControls.appendChild(row2);
}

// Chapter 4 Controls
function renderExaltationControls(ch) {
  ch.targets.forEach((t) => {
    const b = document.createElement("button");
    b.className = "action-btn";
    b.id = `graha-btn-${t.grahaId}`;
    b.textContent = state.exaltedDone.has(t.grahaId) ? `✓ ${t.label}` : t.label;
    if (state.exaltedDone.has(t.grahaId)) b.classList.add("done");

    b.onclick = () => {
      if (state.exaltedDone.has(t.grahaId)) return;
      sfx.click();
      state.selectedGraha = t;
      document.querySelectorAll("#ch-controls .action-btn").forEach((el) => el.classList.remove("active"));
      b.classList.add("active");
      setFeedback(`Selected ${t.label}. Now click its Exaltation Rashi plinth in the 3D circle!`, "");
    };
    elControls.appendChild(b);
  });
}

// --- 3D Click Handler ---
function handle3DClick(obj) {
  const ch = CHAPTERS[state.chapterIdx];
  if (state.completed) return;

  if (ch.type === "sidereal_shift" && obj.userData.kind === "graha") {
    if (obj.userData.grahaId === "venus") {
      if (!state.retrogradeFound) {
        state.retrogradeFound = true;
        sfx.success();
        addTrauma(0.25);
        spawnBurst(obj.position, 0xff99dd, 22);
        addScore(50);
        const rs = document.getElementById("retro-status");
        if (rs) {
          rs.textContent = "✓ Shukra (Venus) Found!";
          rs.style.color = "var(--success)";
        }
        setFeedback("✓ Shukra (Venus) rotates retrograde! A day on Venus is longer than its year.", "ok");
        if (state.ayanamshaAligned) completeChapter();
      }
    } else {
      sfx.error();
      setFeedback(`That is ${obj.userData.title}. Find the pink planet orbiting in reverse!`, "err");
    }
    return;
  }

  if (ch.type === "exaltation" && obj.userData.kind === "rashi") {
    if (!state.selectedGraha) {
      sfx.error();
      setFeedback("First select a Graha button below (Surya, Chandra, or Mangala)!", "err");
      return;
    }
    const target = state.selectedGraha;
    if (obj.userData.rashiIndex === target.rashiIdx) {
      state.exaltedDone.add(target.grahaId);
      obj.userData.lit = true;
      obj.material.emissiveIntensity = 1.8;
      obj.scale.setScalar(1.4);
      sfx.success();
      addTrauma(0.28);
      spawnBurst(obj.position, 0xf4c95d, 24);
      addScore(40);

      const btn = document.getElementById(`graha-btn-${target.grahaId}`);
      if (btn) {
        btn.classList.remove("active");
        btn.classList.add("done");
        btn.textContent = `✓ ${target.label}`;
      }
      state.selectedGraha = null;
      setFeedback(`✓ ${target.label} exalted in ${target.rashiLabel}!`, "ok");

      if (state.exaltedDone.size >= ch.targets.length) {
        completeChapter();
      }
    } else {
      sfx.error();
      setFeedback(`Not ${obj.userData.title}. Check Acharya's clue or the Hint!`, "err");
    }
    return;
  }

  if (ch.type === "drishti" && obj.userData.kind === "rashi") {
    const idx = obj.userData.rashiIndex;
    if (ch.targetRashis.includes(idx)) {
      if (!state.drishtiFound.has(idx)) {
        state.drishtiFound.add(idx);
        obj.userData.lit = true;
        obj.material.emissiveIntensity = 1.8;
        obj.scale.setScalar(1.4);
        addAspectBeam(ch.sourceRashi, idx, 0xffd166);
        sfx.success();
        addTrauma(0.32);
        spawnBurst(obj.position, 0xffd166, 26);
        addScore(50);
        setFeedback(`✓ Guru's Drishti illuminates ${obj.userData.title}!`, "ok");
        if (state.drishtiFound.size >= ch.targetRashis.length) {
          completeChapter();
        }
      }
    } else {
      sfx.error();
      setFeedback(`${obj.userData.title} is not Guru's 5th or 9th house from Mesha (1).`, "err");
    }
  }
}

// --- UI Button Wiring ---
document.getElementById("btn-start").onclick = () => {
  sfx.init();
  sfx.click();
  document.getElementById("start-modal").style.display = "none";
  elStoryPanel.style.display = "block";
  loadChapter(0);
};

document.getElementById("btn-hint").onclick = () => {
  sfx.click();
  setFeedback(`💡 Hint: ${CHAPTERS[state.chapterIdx].hint}`, "");
};

btnNext.onclick = () => {
  sfx.click();
  if (state.chapterIdx < CHAPTERS.length - 1) {
    loadChapter(state.chapterIdx + 1);
  } else {
    document.getElementById("victory-summary").textContent =
      `You completed all 5 Jyotish Observatory trials with ${state.score} Celestial Harmony points! The Rashi Chakra, Panchanga, and Navagraha shine once more.`;
    document.getElementById("victory-modal").style.display = "flex";
  }
};

document.getElementById("btn-replay").onclick = () => {
  sfx.click();
  state.score = 0;
  elScore.textContent = "Harmony: 0";
  document.getElementById("victory-modal").style.display = "none";
  loadChapter(0);
};

const codexModal = document.getElementById("codex-modal");
const codexList = document.getElementById("codex-list");
CODEX_ENTRIES.forEach((entry) => {
  const div = document.createElement("div");
  div.className = "codex-item";
  div.innerHTML = `<h3>${entry.title}</h3><p>${entry.body}</p>`;
  codexList.appendChild(div);
});

document.getElementById("btn-codex").onclick = () => {
  sfx.click();
  codexModal.style.display = "flex";
};
document.getElementById("btn-close-codex").onclick = () => {
  sfx.click();
  codexModal.style.display = "none";
};

document.getElementById("btn-audio").onclick = (e) => {
  const on = sfx.toggle();
  e.target.textContent = on ? "🔊 Sound: On" : "🔇 Sound: Off";
};

// --- Life is Strange-style Inner Reflection & Self-Awareness ---
const reflectModal = document.getElementById("reflect-modal");
const reflectBody = document.getElementById("reflect-body");
const reflectChoices = document.getElementById("reflect-choices");

const ELEMENT_PSYCHOLOGY = {
  Fire: {
    personality: "Bold, pioneering, and driven by purpose (Surya/Mangala energy).",
    emotion: "Passionate and quick to ignite, yet quick to forgive when heard.",
    mental: "Decisive, visionary, and action-oriented; thrives on clear challenges.",
    pattern: "Learns patience and steady follow-through across life cycles.",
    growth: "Channel your inner fire into creative leadership rather than impatience."
  },
  Earth: {
    personality: "Grounded, practical, and steady (Vrishabha/Kanya/Makara).",
    emotion: "Deeply loyal and seeks security; processes feelings slowly and tangibly.",
    mental: "Methodical, observant, and detail-focused; values real-world results.",
    pattern: "Builds lasting foundations, sometimes resisting sudden change.",
    growth: "Embrace flexibility—trust that change can nourish your stability."
  },
  Air: {
    personality: "Curious, communicative, and socially perceptive (Mithuna/Tula/Kumbha).",
    emotion: "Processes feelings through dialogue, ideas, and perspective.",
    mental: "Quick-witted, analytical, and adaptable; sees multiple sides of every story.",
    pattern: "Seeks harmony and meaning through relationships and knowledge.",
    growth: "Ground your thoughts in quiet presence so your mind can rest."
  },
  Water: {
    personality: "Intuitive, empathetic, and deeply perceptive (Karka/Vrishchika/Meena).",
    emotion: "Feels the undercurrents of every room; deeply compassionate (Chandra/Guru).",
    mental: "Imaginative, reflective, and emotionally intelligent.",
    pattern: "Transforms through emotional depth, healing, and inner wisdom.",
    growth: "Honor your sensitivity as a compass while keeping healthy boundaries."
  }
};

function openReflectModal() {
  sfx.click();
  const r = RASHIS[selectedSiRashi || 0];
  const psy = ELEMENT_PSYCHOLOGY[r.element];
  reflectBody.innerHTML = `
    <div class="codex-item"><h3>1. Human Personality (${r.symbol} ${r.name} • ${r.element})</h3><p>${psy.personality}</p></div>
    <div class="codex-item"><h3>2. Emotional Behaviour (Chandra / Manas)</h3><p>${psy.emotion}</p></div>
    <div class="codex-item"><h3>3. Mental Tendencies (Budha / Intellect)</h3><p>${psy.mental}</p></div>
    <div class="codex-item"><h3>4. Life Patterns (Karma &amp; Bhavas)</h3><p>${psy.pattern}</p></div>
    <div class="codex-item"><h3>5. Self-Awareness &amp; Growth</h3><p>${psy.growth}</p></div>
  `;
  reflectChoices.innerHTML = "";
  ["Embrace Mindfulness (+15 Harmony)", "Reflect on Emotion (+15 Harmony)"].forEach((label) => {
    const b = document.createElement("button");
    b.className = "action-btn";
    b.textContent = label;
    b.onclick = () => {
      sfx.success();
      addScore(15);
      reflectModal.style.display = "none";
      setFeedback(`✨ Inner Sight deepened for ${r.symbol} ${r.name}: "${psy.growth}"`, "ok");
    };
    reflectChoices.appendChild(b);
  });
  reflectModal.style.display = "flex";
}

document.getElementById("btn-reflect").onclick = openReflectModal;
document.getElementById("btn-close-reflect").onclick = () => {
  sfx.click();
  reflectModal.style.display = "none";
};

document.getElementById("btn-shake").onclick = (e) => {
  shakeEnabled = !shakeEnabled;
  e.target.textContent = shakeEnabled ? "📷 Shake: On" : "📷 Shake: Off";
};

// --- South Indian 4x4 Kundali Chart Modal ---
const chartModal = document.getElementById("chart-modal");
const siGrid = document.getElementById("si-grid");
const chartNoteInput = document.getElementById("chart-note-input");
const chartNotes = {};
let selectedSiRashi = 0;

// South Indian fixed Rashi layout: [row, col] -> rashiIndex
const SI_LAYOUT = [
  [0, 0, 11], [0, 1, 0], [0, 2, 1], [0, 3, 2],
  [1, 3, 3], [2, 3, 4],
  [3, 3, 5], [3, 2, 6], [3, 1, 7], [3, 0, 8],
  [2, 0, 9], [1, 0, 10],
];

function renderSouthIndianGrid() {
  siGrid.innerHTML = "";
  const cellMap = new Map();
  SI_LAYOUT.forEach(([r, c, idx]) => cellMap.set(`${r},${c}`, idx));

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if ((r === 1 || r === 2) && (c === 1 || c === 2)) {
        if (r === 1 && c === 1) {
          const center = document.createElement("div");
          center.className = "si-center";
          center.innerHTML = `<strong>✦ RASHI CHAKRA ✦</strong><span style="color:var(--cyan);font-size:11px;margin-top:4px;">Selected: ${RASHIS[selectedSiRashi].symbol} ${RASHIS[selectedSiRashi].name}</span>`;
          siGrid.appendChild(center);
        }
        continue;
      }
      const idx = cellMap.get(`${r},${c}`);
      const rashi = RASHIS[idx];
      const cell = document.createElement("div");
      cell.className = `si-cell ${idx === selectedSiRashi ? "selected" : ""}`;
      cell.innerHTML = `<span class="si-rashi">${rashi.symbol} ${rashi.name}</span><span class="si-note">${chartNotes[idx] || rashi.lord.split(" ")[0]}</span>`;
      cell.onclick = () => {
        sfx.click();
        selectedSiRashi = idx;
        renderSouthIndianGrid();
      };
      siGrid.appendChild(cell);
    }
  }
}

document.getElementById("btn-write-chart").onclick = () => {
  sfx.click();
  renderSouthIndianGrid();
  chartModal.style.display = "flex";
};
document.getElementById("btn-close-chart").onclick = () => {
  sfx.click();
  chartModal.style.display = "none";
};
document.getElementById("btn-save-note").onclick = () => {
  const idx = selectedSiRashi;
  const note = chartNoteInput.value.trim();
  if (!note) return;
  chartNotes[idx] = note;
  const node = rashiNodes[idx];
  node.userData.subtitle = `${RASHIS[idx].devanagari} • Note: "${note}"`;
  spawnBurst(node.position, 0x5ce0a0, 18);
  sfx.success();
  chartNoteInput.value = "";
  renderSouthIndianGrid();
  setFeedback(`✍️ Inscribed on ${RASHIS[idx].symbol} ${RASHIS[idx].name}: "${note}"`, "ok");
};

// --- Physics World (cannon-es) & Third-Person Human Character ---
const physWorld = new CANNON.World({ gravity: new CANNON.Vec3(0, -22, 0) });
const defaultMat = new CANNON.Material("default");
const playerMat = new CANNON.Material("player");
physWorld.addContactMaterial(
  new CANNON.ContactMaterial(defaultMat, playerMat, { friction: 0.0, restitution: 0.0 })
);

// Ground Plane & Walkable Dais Colliders
const groundBody = new CANNON.Body({ mass: 0, material: defaultMat, shape: new CANNON.Plane() });
groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
physWorld.addBody(groundBody);

function addStaticCylinder(x, y, z, r, h) {
  const b = new CANNON.Body({
    mass: 0,
    material: defaultMat,
    shape: new CANNON.Cylinder(r, r, h, 16),
    position: new CANNON.Vec3(x, y, z),
  });
  physWorld.addBody(b);
}

// Central Armillary Pedestal, 12 Zodiac Plinths, 6 Pillars, Telescope
addStaticCylinder(0, 1.2, 0, 1.45, 2.4);
addStaticCylinder(-4.6, 0.8, 3.6, 0.65, 1.6);
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2;
  addStaticCylinder(Math.cos(a) * 6.2, 0.4, -Math.sin(a) * 6.2, 0.48, 0.9);
}
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
  addStaticCylinder(Math.cos(a) * 10.8, 2.5, -Math.sin(a) * 10.8, 0.72, 5.0);
}

// Player Physics Body (stacked spheres for smooth capsule-like collision)
const playerBody = new CANNON.Body({
  mass: 70,
  material: playerMat,
  fixedRotation: true,
  linearDamping: 0.05,
  position: new CANNON.Vec3(0, 1.0, 5.0),
});
playerBody.addShape(new CANNON.Sphere(0.36), new CANNON.Vec3(0, 0.36, 0));
playerBody.addShape(new CANNON.Sphere(0.36), new CANNON.Vec3(0, 1.05, 0));
physWorld.addBody(playerBody);

// Load Rigged Human Character (Soldier.glb from mrdoob/three.js)
const playerGroup = new THREE.Group();
playerGroup.position.set(0, 0, 5.0);
scene.add(playerGroup);

let charMixer = null;
const charActions = {};
let activeCharAction = null;

loader.load("../assets/models/Soldier.glb", (gltf) => {
  const model = gltf.scene;
  model.scale.setScalar(1.0);
  model.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  playerGroup.add(model);

  charMixer = new THREE.AnimationMixer(model);
  gltf.animations.forEach((clip) => {
    const action = charMixer.clipAction(clip);
    charActions[clip.name] = action;
  });
  if (charActions.Idle) {
    activeCharAction = charActions.Idle;
    activeCharAction.play();
  }
});

function switchCharAction(name) {
  const next = charActions[name];
  if (!next || next === activeCharAction) return;
  next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
  if (activeCharAction) {
    activeCharAction.crossFadeTo(next, 0.22, true);
  }
  activeCharAction = next;
}

// WASD + Shift + Space + E Input State
const keys = {};
let canJump = true;
window.addEventListener("keydown", (e) => {
  const k = e.code;
  keys[k] = true;
  if (k === "Space" && canJump && Math.abs(playerBody.velocity.y) < 0.25) {
    playerBody.velocity.y = 7.5;
    canJump = false;
    setTimeout(() => { canJump = true; }, 450);
  }
  if (k === "KeyE") {
    triggerProximityInteract();
  }
  if (k === "KeyR") {
    openReflectModal();
  }
});
window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

// --- Life is Strange-style Proximity Interaction ---
const elInteractPrompt = document.getElementById("interact-prompt");
const elInteractLabel = document.getElementById("interact-label");
let nearestInteractable = null;

function updateProximityInteract() {
  const pPos = playerGroup.position;
  let best = null;
  let bestDist = 2.4;

  // Check Central Armillary Pedestal
  const dPed = Math.hypot(pPos.x, pPos.z);
  if (dPed < 2.6 && dPed < bestDist + 0.5) {
    bestDist = dPed;
    best = { type: "pedestal", label: "Inspect Armillary Sphere" };
  }

  // Check Telescope
  const dScope = Math.hypot(pPos.x - (-4.6), pPos.z - 3.6);
  if (dScope < 2.2 && dScope < bestDist) {
    bestDist = dScope;
    best = { type: "telescope", label: "Look Through Brass Telescope" };
  }

  // Check 12 Zodiac Plinths
  rashiNodes.forEach((node, idx) => {
    const d = Math.hypot(pPos.x - node.position.x, pPos.z - node.position.z);
    if (d < 2.1 && d < bestDist) {
      bestDist = d;
      const r = RASHIS[idx];
      const ch = CHAPTERS[state.chapterIdx];
      const verb = (ch && (ch.type === "exaltation" || ch.type === "drishti")) ? "Activate" : "Inspect";
      best = { type: "rashi", node, rashi: r, label: `${verb} ${r.symbol} ${r.name} (${r.western})` };
    }
  });

  nearestInteractable = best;
  if (best && document.getElementById("start-modal").style.display === "none") {
    elInteractPrompt.style.display = "flex";
    elInteractLabel.textContent = best.label;
  } else {
    elInteractPrompt.style.display = "none";
  }
}

function triggerProximityInteract() {
  if (!nearestInteractable) return;
  if (document.getElementById("start-modal").style.display !== "none") return;

  if (nearestInteractable.type === "rashi") {
    const ch = CHAPTERS[state.chapterIdx];
    if (ch && (ch.type === "exaltation" || ch.type === "drishti")) {
      handle3DClick(nearestInteractable.node);
    } else {
      const r = nearestInteractable.rashi;
      sfx.click();
      spawnBurst(nearestInteractable.node.position, r.color, 12);
      setFeedback(`✦ ${r.symbol} ${r.name} (${r.western}, ${r.span}): ${r.element} sign ruled by ${r.lord}.`, "");
    }
  } else if (nearestInteractable.type === "telescope") {
    sfx.click();
    setFeedback("🔭 Through the lens, the Vernal Equinox drifts ~50.29\"/yr—the Sidereal Ayanamsha!", "");
  } else if (nearestInteractable.type === "pedestal") {
    sfx.click();
    setFeedback(`✦ ${CHAPTERS[state.chapterIdx].objective}`, "");
  }
}

// --- Animation Loop (THREE.Timer per r186) ---
const timer = new THREE.Timer();
timer.connect(document);

const camForward = new THREE.Vector3();
const camRight = new THREE.Vector3();
const moveVec = new THREE.Vector3();
const targetQuat = new THREE.Quaternion();
const yAxis = new THREE.Vector3(0, 1, 0);
const prevPlayerPos = new THREE.Vector3().copy(playerGroup.position);

function animate() {
  timer.update();
  const dt = Math.min(timer.getDelta(), 0.05);
  const elapsed = timer.getElapsed();

  // --- Player WASD Physics Movement ---
  let fwd = 0;
  let right = 0;
  if (keys["KeyW"] || keys["ArrowUp"]) fwd += 1;
  if (keys["KeyS"] || keys["ArrowDown"]) fwd -= 1;
  if (keys["KeyD"] || keys["ArrowRight"]) right += 1;
  if (keys["KeyA"] || keys["ArrowLeft"]) right -= 1;

  const isRunning = keys["ShiftLeft"] || keys["ShiftRight"];
  const speed = isRunning ? 6.2 : 3.4;

  camera.getWorldDirection(camForward);
  camForward.y = 0;
  camForward.normalize();
  camRight.crossVectors(camForward, yAxis).normalize();

  moveVec.set(0, 0, 0).addScaledVector(camForward, fwd).addScaledVector(camRight, right);
  if (moveVec.lengthSq() > 0.001) {
    moveVec.normalize();
    playerBody.velocity.x = moveVec.x * speed;
    playerBody.velocity.z = moveVec.z * speed;

    // Soldier.glb faces -Z, so add PI to align forward direction
    const yaw = Math.atan2(moveVec.x, moveVec.z) + Math.PI;
    targetQuat.setFromAxisAngle(yAxis, yaw);
    playerGroup.quaternion.slerp(targetQuat, Math.min(1, dt * 10));
    switchCharAction(isRunning ? "Run" : "Walk");
  } else {
    playerBody.velocity.x *= 0.78;
    playerBody.velocity.z *= 0.78;
    switchCharAction("Idle");
  }

  // Keep player inside observatory perimeter (radius 12.6)
  const distFromCenter = Math.hypot(playerBody.position.x, playerBody.position.z);
  if (distFromCenter > 12.6) {
    const scale = 12.6 / distFromCenter;
    playerBody.position.x *= scale;
    playerBody.position.z *= scale;
  }

  physWorld.step(1 / 60, dt, 3);
  playerGroup.position.set(playerBody.position.x, playerBody.position.y, playerBody.position.z);

  // Footstep sparkles when running
  if (isRunning && moveVec.lengthSq() > 0.01 && Math.random() < 0.25) {
    spawnBurst(new THREE.Vector3(playerGroup.position.x, playerGroup.position.y + 0.1, playerGroup.position.z), 0x6be2ff, 1);
  }

  // Smooth Spring-Arm Third-Person Follow Camera
  const lookTarget = new THREE.Vector3(
    playerGroup.position.x,
    playerGroup.position.y + 1.45,
    playerGroup.position.z
  );
  const idealOffset = new THREE.Vector3(
    Math.sin(camYaw) * Math.cos(camPitch) * camDist,
    Math.sin(camPitch) * camDist,
    Math.cos(camYaw) * Math.cos(camPitch) * camDist
  );
  const idealCamPos = lookTarget.clone().add(idealOffset);
  camera.position.lerp(idealCamPos, 1 - Math.exp(-10 * dt));
  camera.lookAt(lookTarget);

  if (charMixer) charMixer.update(dt);
  updateProximityInteract();

  // Collectible Star Shards
  starShards.forEach((s, idx) => {
    if (s.collected) return;
    s.mesh.rotation.y += dt * 2.2;
    s.mesh.position.y = 0.85 + Math.sin(elapsed * 3 + idx) * 0.14;
    if (Math.hypot(playerGroup.position.x - s.mesh.position.x, playerGroup.position.z - s.mesh.position.z) < 1.15) {
      s.collected = true;
      s.mesh.visible = false;
      sfx.success();
      spawnBurst(s.mesh.position, 0x6be2ff, 16);
      addScore(10);
      setFeedback("✦ Collected Cosmic Star Shard (+10 Harmony)!", "ok");
    }
  });

  // Patrolling Shadow Wisps (Rahu/Ketu)
  shadowWisps.forEach((w) => {
    w.angle += dt * w.speed;
    w.mesh.position.x = Math.cos(w.angle) * w.radius;
    w.mesh.position.z = Math.sin(w.angle) * w.radius;
    w.mesh.position.y = 0.9 + Math.sin(elapsed * 4) * 0.18;
    const d = Math.hypot(playerGroup.position.x - w.mesh.position.x, playerGroup.position.z - w.mesh.position.z);
    if (d < 1.05 && playerBody.position.y < 1.2) {
      sfx.error();
      addTrauma(0.5);
      const pushX = (playerBody.position.x - w.mesh.position.x) * 8;
      const pushZ = (playerBody.position.z - w.mesh.position.z) * 8;
      playerBody.velocity.x = pushX;
      playerBody.velocity.z = pushZ;
      playerBody.velocity.y = 4.0;
      setFeedback("⚡ Hit by Rahu Shadow Wisp! Jump [Space] or Sprint [Shift] past it!", "err");
    }
  });

  // Rotate Armillary Rings
  if (armillaryRings.outer) armillaryRings.outer.rotation.y += dt * 0.15;
  if (armillaryRings.ecliptic) armillaryRings.ecliptic.rotation.z = eclipticUserOffsetRad + Math.sin(elapsed * 0.4) * 0.03;
  if (armillaryRings.inner) armillaryRings.inner.rotation.x += dt * 0.25;

  // Orbit Grahas
  grahaMeshes.forEach((m) => {
    m.userData.angle += dt * m.userData.speed;
    const r = m.userData.orbitR;
    m.position.x = Math.cos(m.userData.angle) * r;
    m.position.z = Math.sin(m.userData.angle) * r;
    m.position.y = m.userData.yOffset + Math.sin(elapsed * 1.4 + r) * 0.08;
    m.rotation.y += dt * 0.8;
  });

  // Gentle bobbing for Rashi crystals
  rashiNodes.forEach((c, i) => {
    c.rotation.y += dt * 0.6;
    c.position.y = 0.88 + Math.sin(elapsed * 2 + i * 0.5) * 0.05;
  });

  // Update Particle Bursts
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt * 1.3;
    p.vel.y -= dt * 3.8;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.material.opacity = Math.max(0, p.life);
    if (p.life <= 0) {
      scene.remove(p.mesh);
      particles.splice(i, 1);
    }
  }

  // Apply Trauma Camera Shake (visual offset only)
  const savedPos = camera.position.clone();
  if (trauma > 0) {
    trauma = Math.max(0, trauma - dt * 1.5);
    const shake = trauma * trauma * 0.18;
    shakeTime += dt * 36;
    camera.position.x += Math.sin(shakeTime * 1.7) * shake;
    camera.position.y += Math.sin(shakeTime * 2.3) * shake;
  }

  renderer.render(scene, camera);
  camera.position.copy(savedPos);
}

renderer.setAnimationLoop(animate);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
