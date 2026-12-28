// 3D workbench. Loaded after first paint; degrades to the normal 2D
// layout when WebGL is unavailable or the visitor prefers reduced motion.
const canvas = document.getElementById('scene3d');
const viewBtn = document.getElementById('view3dBtn');
let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let THREE, renderer, scene, camera, group, panels, raf = 0;
let pointerX = 0, pointerY = 0, activeTab = 0;
let enabled = true;

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) {
    return false;
  }
}

function roundedShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function makePanel(w, h, color, x, z) {
  const geo = new THREE.ExtrudeGeometry(roundedShape(w, h, 0.2), {
    depth: 0.12, bevelEnabled: true, bevelSegments: 2,
    bevelSize: 0.03, bevelThickness: 0.03, curveSegments: 8,
  });
  geo.center();
  const mat = new THREE.MeshStandardMaterial({
    color, roughness: 0.32, metalness: 0.14,
    transparent: true, opacity: 0.5,
    emissive: color, emissiveIntensity: 0.12,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, 0, z);
  return mesh;
}

function themeColors() {
  return document.documentElement.dataset.theme === 'dark'
    ? [0x60a5fa, 0x2dd4bf, 0xfbbf24]
    : [0x3b82f6, 0x14b8a6, 0xf59e0b];
}

function applyTheme() {
  if (!panels) return;
  const colors = themeColors();
  panels.forEach((p, i) => {
    p.material.color.setHex(colors[i]);
    p.material.emissive.setHex(colors[i]);
  });
}

function resize() {
  if (!renderer) return;
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}

function tick() {
  raf = requestAnimationFrame(tick);
  if (document.hidden) return;
  const targetY = -0.16 + pointerX * 0.16;
  const targetX = -0.10 - pointerY * 0.10;
  group.rotation.y += (targetY - group.rotation.y) * 0.05;
  group.rotation.x += (targetX - group.rotation.x) * 0.05;
  group.position.y = Math.sin(performance.now() * 0.00035) * 0.07;
  panels.forEach((p, i) => {
    const lift = i === activeTab ? 0.28 : 0;
    p.position.y += (lift - p.position.y) * 0.06;
  });
  renderer.render(scene, camera);
}

async function init() {
  if (!webglAvailable()) throw new Error('WebGL unavailable');
  THREE = await import('three');

  renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: true, powerPreference: 'low-power',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 12);

  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(4, 6, 8);
  scene.add(key);
  const rim = new THREE.PointLight(0x60a5fa, 0.9);
  rim.position.set(-6, -3, 5);
  scene.add(rim);

  group = new THREE.Group();
  group.rotation.set(-0.10, -0.16, 0);
  scene.add(group);

  const colors = themeColors();
  panels = [
    makePanel(4.2, 2.6, colors[0], -3.4, -0.4),
    makePanel(4.6, 3.0, colors[1], 0, 0.4),
    makePanel(4.2, 2.6, colors[2], 3.4, -0.4),
  ];
  panels.forEach((p) => group.add(p));

  const count = 180;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 22;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 2] = -4 - Math.random() * 8;
  }
  const dust = new THREE.BufferGeometry();
  dust.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  scene.add(new THREE.Points(dust, new THREE.PointsMaterial({
    color: 0x94a3b8, size: 0.035, transparent: true, opacity: 0.55,
  })));

  resize();
  renderer.render(scene, camera);
  document.body.classList.add('three-ready');
  if (!reduced) tick();
}

// Start after the first paint so text is never blocked by the 3D load.
await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
try {
  await init();
} catch (err) {
  enabled = false;
  document.body.classList.add('no3d');
  viewBtn.textContent = '3D View: Unavailable';
  viewBtn.disabled = true;
  viewBtn.title = 'WebGL is not available in this browser';
  console.info('SupportDesk 3D disabled:', err.message);
}

if (reduced && enabled) {
  // Keep the 3D scene visible, but hold the looping animation.
  viewBtn.title = 'Motion reduced: the 3D scene is shown as a still image.';
}

viewBtn.addEventListener('click', () => {
  if (!enabled) return;
  const off = document.body.classList.toggle('no3d');
  viewBtn.textContent = off ? '3D View: Off' : '3D View: On';
  viewBtn.setAttribute('aria-pressed', String(!off));
  if (!off && reduced) {
    reduced = false;
    if (!raf) tick();
  }
});

document.addEventListener('pointermove', (e) => {
  pointerX = (e.clientX / window.innerWidth) * 2 - 1;
  pointerY = (e.clientY / window.innerHeight) * 2 - 1;
}, { passive: true });

window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(raf);
    raf = 0;
  } else if (!reduced && !document.body.classList.contains('no3d') && !raf) {
    tick();
  }
});

const tabButtons = document.querySelectorAll('.tab-btn');
tabButtons.forEach((btn, i) => btn.addEventListener('click', () => { activeTab = i; }));

new MutationObserver(applyTheme).observe(document.documentElement, {
  attributes: true, attributeFilter: ['data-theme'],
});
