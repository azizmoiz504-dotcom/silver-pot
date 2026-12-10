/* Anatomy of a container: a procedurally modelled aluminium tray + branded lid, driven by scroll. */
import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const stage = document.querySelector('[data-anatomy-canvas]');
if (stage) init(stage);

function roundedRectPoint(t, hw, hd, r) {
  // t in [0,1) around a rounded rectangle, starting mid right edge, CCW. returns [x, z, nx, nz, cornerWeight]
  const sx = hw - r, sz = hd - r;
  const L = [2 * sz, (Math.PI / 2) * r, 2 * sx, (Math.PI / 2) * r, 2 * sz, (Math.PI / 2) * r, 2 * sx, (Math.PI / 2) * r];
  const total = L.reduce((a, b) => a + b, 0);
  let d = (((t % 1) + 1) % 1) * total;
  // start at (hw, -sz) and go +z along the right edge
  const segs = [
    (u) => [hw, -sz + u * 2 * sz, 1, 0, 0],
    (u) => { const a = u * Math.PI / 2; return [sx + r * Math.cos(a), sz + r * Math.sin(a), Math.cos(a), Math.sin(a), Math.sin(u * Math.PI)]; },
    (u) => [sx - u * 2 * sx, hd, 0, 1, 0],
    (u) => { const a = Math.PI / 2 + u * Math.PI / 2; return [-sx + r * Math.cos(a), sz + r * Math.sin(a), Math.cos(a), Math.sin(a), Math.sin(u * Math.PI)]; },
    (u) => [-hw, sz - u * 2 * sz, -1, 0, 0],
    (u) => { const a = Math.PI + u * Math.PI / 2; return [-sx + r * Math.cos(a), -sz + r * Math.sin(a), Math.cos(a), Math.sin(a), Math.sin(u * Math.PI)]; },
    (u) => [-sx + u * 2 * sx, -hd, 0, -1, 0],
    (u) => { const a = 1.5 * Math.PI + u * Math.PI / 2; return [sx + r * Math.cos(a), -sz + r * Math.sin(a), Math.cos(a), Math.sin(a), Math.sin(u * Math.PI)]; },
  ];
  for (let i = 0; i < 8; i++) {
    if (d <= L[i] || i === 7) return segs[i](Math.min(1, d / L[i]));
    d -= L[i];
  }
}

function buildTray() {
  // profile: list of [inset(+outward), y] samples from centre of base to the curled rim
  const W = 1.55, D = 1.05, H = 0.62, R = 0.22, flare = 0.16;
  const prof = [];
  // base (from small inner ring to full base)
  for (let i = 0; i <= 6; i++) prof.push({ s: i / 6, o: -0.04, y: 0, part: 'base' });
  // small radius where base meets wall
  for (let i = 1; i <= 4; i++) { const a = (i / 4) * Math.PI / 2; prof.push({ s: 1, o: -0.04 + 0.04 * Math.sin(a), y: 0.04 * (1 - Math.cos(a)), part: 'wall', w: 0 }); }
  // walls
  for (let i = 1; i <= 22; i++) { const u = i / 22; prof.push({ s: 1, o: flare * u, y: 0.04 + (H - 0.04) * u, part: 'wall', w: u }); }
  // flat rim flange
  for (let i = 1; i <= 4; i++) prof.push({ s: 1, o: flare + 0.11 * (i / 4), y: H, part: 'rim' });
  // rolled curl
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 1.6; prof.push({ s: 1, o: flare + 0.11 + 0.035 * Math.sin(a), y: H - 0.035 + 0.035 * Math.cos(a), part: 'rim' }); }

  const SEG = 360;
  const pos = [], uv = [], idx = [];
  for (let j = 0; j < prof.length; j++) {
    const pr = prof[j];
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG;
      const hw = W / 2 - 0.0, hd = D / 2;
      const [x, z, nx, nz, cw] = roundedRectPoint(t, hw, hd, R);
      let px, pz;
      if (pr.part === 'base') {
        // concentric rings shrink toward centre, embossed ring
        const k = pr.s;
        px = (x + nx * pr.o) * k; pz = (z + nz * pr.o) * k;
      } else {
        // pleats: concentrated at the corners, growing toward the rim
        const wv = pr.w == null ? 1 : pr.w;
        const pleat = pr.part === 'wall' ? wv * (0.004 + 0.02 * cw) * Math.sin(i * Math.PI / 2 + 0.6) : 0.0035 * Math.sin(i * Math.PI + 0.6);
        const o = pr.o + pleat;
        px = x + nx * o; pz = z + nz * o;
      }
      let y = pr.y;
      if (pr.part === 'base') y = pr.s > 0.5 ? 0.009 * Math.sin((pr.s - 0.5) * 2 * Math.PI) : 0;
      pos.push(px, y, pz);
      uv.push(t * 8, j / (prof.length - 1));
    }
  }
  const row = SEG + 1;
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < SEG; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { geo: g, W, D, H, R, flare };
}

function foilTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const v = 110 + Math.random() * 40;
    x.strokeStyle = `rgba(${v},${v},${v},${0.15 + Math.random() * 0.25})`;
    x.lineWidth = Math.random() * 2;
    x.beginPath();
    const px = Math.random() * 512, py = Math.random() * 512, l = 4 + Math.random() * 40, a = Math.random() * Math.PI;
    x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  // brushed vertical streaks
  for (let i = 0; i < 512; i += 2) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; x.fillRect(i, 0, 1, 512); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function lidTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 700;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  drawLid(c);
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('700 120px "Inter Tight"'), document.fonts.load('500 30px "JetBrains Mono"')])
      .then(() => { drawLid(c); t.needsUpdate = true; }).catch(() => {});
  }
  return t;
}
function drawLid(c) {
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 1024, 700);
  g.addColorStop(0, '#fbfbf8'); g.addColorStop(1, '#ecebe6');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 700);
  // border
  x.strokeStyle = '#2e3192'; x.lineWidth = 10; x.strokeRect(60, 60, 904, 580);
  // stars
  const star = (cx, cy, r, col) => {
    x.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.4 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    x.closePath(); x.fillStyle = col; x.fill();
  };
  star(440, 250, 70, '#ed1c24'); star(512, 250, 70, '#ffe600'); star(584, 250, 70, '#2e3192');
  x.fillStyle = '#2e3192';
  x.font = '700 120px "Inter Tight", "Helvetica Neue", Arial, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('Silver Pot', 512, 430);
  x.font = '500 30px "JetBrains Mono", monospace';
  x.fillStyle = '#5a5e7a';
  x.fillText('AJMAN · U.A.E. · SINCE 1997', 512, 530);
}

function init(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { canvas.closest('.anatomy')?.classList.add('no-webgl'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 2.1, 4.6);
  camera.lookAt(0, 0.25, 0);

  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 2); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fa0ff, 1.6); rim.position.set(-4, 2, -3); scene.add(rim);
  const warm = new THREE.PointLight(0xffe08a, 6, 8); warm.position.set(2.2, 0.6, 2.2); scene.add(warm);

  const tray = buildTray();
  const bump = foilTexture();
  bump.repeat.set(1, 1);
  const metal = new THREE.MeshPhysicalMaterial({
    color: 0xcfd4de, metalness: 1, roughness: 0.24, side: THREE.DoubleSide,
    bumpMap: bump, bumpScale: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.4,
  });
  const group = new THREE.Group();
  const trayMesh = new THREE.Mesh(tray.geo, metal);
  group.add(trayMesh);

  // Lid
  const LW = tray.W + 2 * (tray.flare + 0.15), LD = tray.D + 2 * (tray.flare + 0.15), LR = tray.R + 0.18;
  const shape = new THREE.Shape();
  const hw = LW / 2, hd = LD / 2;
  shape.moveTo(-hw + LR, -hd);
  shape.lineTo(hw - LR, -hd); shape.quadraticCurveTo(hw, -hd, hw, -hd + LR);
  shape.lineTo(hw, hd - LR); shape.quadraticCurveTo(hw, hd, hw - LR, hd);
  shape.lineTo(-hw + LR, hd); shape.quadraticCurveTo(-hw, hd, -hw, hd - LR);
  shape.lineTo(-hw, -hd + LR); shape.quadraticCurveTo(-hw, -hd, -hw + LR, -hd);
  const lidGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.025, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 24 });
  const lt = lidTexture();
  lt.repeat.set(1 / LW, 1 / LD); lt.offset.set(0.5, 0.5);
  const lidTop = new THREE.MeshStandardMaterial({ map: lt, roughness: 0.7, metalness: 0, envMapIntensity: 0.35 });
  const lidSide = new THREE.MeshPhysicalMaterial({ color: 0xc9ced8, metalness: 1, roughness: 0.25 });
  const lid = new THREE.Mesh(lidGeo, [lidTop, lidSide]);
  lid.rotation.x = -Math.PI / 2;
  const lidPivot = new THREE.Group();
  lidPivot.add(lid);
  lid.position.y = 0; // extrude goes +z -> after rotation +y
  group.add(lidPivot);

  // soft contact shadow
  const sh = document.createElement('canvas'); sh.width = sh.height = 256;
  const sx = sh.getContext('2d');
  const rg = sx.createRadialGradient(128, 128, 10, 128, 128, 128);
  rg.addColorStop(0, 'rgba(0,0,0,0.55)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  sx.fillStyle = rg; sx.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.035;
  scene.add(shadow);

  group.position.y = 0;
  scene.add(group);

  // hotspot anchors, in tray-local space, one per step
  const rimX = tray.W / 2 + tray.flare + 0.1;
  const anchors = [
    { obj: lidPivot, v: new THREE.Vector3(0, 0.05, 0), label: 'Matching lid' },
    { obj: group, v: new THREE.Vector3(rimX, tray.H, 0.12), label: 'Rolled rim' },
    { obj: group, v: new THREE.Vector3(tray.W / 2 + tray.flare * 0.55 - 0.05, tray.H * 0.55, tray.D / 2 + tray.flare * 0.55 - 0.05), label: 'Corner pleats' },
    { obj: group, v: new THREE.Vector3(0, 0.03, 0), label: 'Oven ↔ freezer' },
    { obj: group, v: new THREE.Vector3(-rimX, tray.H, -0.1), label: '100% recyclable' },
  ];
  const hot = document.querySelector('.anatomy__hot'), hotLabel = hot && hot.querySelector('span');
  const tmp = new THREE.Vector3();
  let hotStep = -1;
  const C = { warm: new THREE.Color(0xffe08a), rim: new THREE.Color(0x8fa0ff), hot: new THREE.Color(0xff7a2a), ice: new THREE.Color(0x8fd2ff), star: new THREE.Color(0xffe600) };

  // state driven by scroll (0..1)
  const S = { p: 0, mx: 0, my: 0 };
  window.SPAnatomy = { set(p) { S.p = p; } };

  window.addEventListener('pointermove', (e) => {
    S.mx = (e.clientX / innerWidth - 0.5); S.my = (e.clientY / innerHeight - 0.5);
  }, { passive: true });

  function resize() {
    const r = canvas.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    const narrow = camera.aspect < 0.9;
    camera.fov = narrow ? 40 : 32;
    camera.position.set(0, narrow ? 2.9 : 2.1, narrow ? 7.4 : 4.6);
    camera.lookAt(0, narrow ? 0.55 : 0.25, 0);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  let visible = true;
  new IntersectionObserver((es) => (visible = es[0].isIntersecting)).observe(canvas);

  const ease = (t) => t * t * (3 - 2 * t);
  const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  let cur = { ry: 0, rx: 0, lift: 0, lrot: 0, lx: 0, spin: 0 };
  const clock = new THREE.Clock();
  const tmpC = new THREE.Color();
  let spinA = 0, lastP = -1, movedAt = 0;

  function render() {
    requestAnimationFrame(render);
    if (!visible) return;
    const t = clock.getElapsedTime();
    const p = S.p;
    // timeline: closed -> lid lifts & swings away -> rotate through details -> lid returns
    const open = ease(seg(p, 0.08, 0.3)) * (1 - ease(seg(p, 0.86, 0.98)));
    const step = Math.min(4, Math.floor(p * 5 * 0.999));
    const target = {
      spin: step === 4 ? 0.5 : 0,
      ry: -0.55 + p * Math.PI * 1.25 + S.mx * 0.35,
      rx: 0.0 + ease(seg(p, 0.3, 0.55)) * 0.35 - ease(seg(p, 0.55, 0.8)) * 0.25 + S.my * 0.15,
      lift: open * (camera.aspect < 0.9 ? 0.75 : 1.35),
      lrot: open * (camera.aspect < 0.9 ? -0.25 : -0.55),
      lx: open * (camera.aspect < 0.9 ? 0.25 : 0.9),
    };
    for (const k in cur) cur[k] += (target[k] - cur[k]) * 0.08;
    // the last step spins the tray a little faster: the endless loop
    spinA += cur.spin * 0.02;
    group.rotation.y = cur.ry + spinA;
    group.rotation.x = cur.rx;
    group.position.y = Math.sin(t * 1.2) * 0.03;
    lidPivot.position.set(cur.lx, tray.H + 0.035 + cur.lift, -cur.lx * 0.4);
    lidPivot.rotation.z = cur.lrot * 0.6;
    lidPivot.rotation.x = cur.lrot;
    shadow.scale.setScalar(1 - group.position.y * 0.5);

    // step lighting: oven-hot to freezer-cold on step 4, a star-yellow rim on step 5
    const thermal = 0.5 + 0.5 * Math.sin(t * 1.6);
    warm.color.lerp(step === 3 ? tmpC.copy(C.hot).lerp(C.ice, thermal) : C.warm, 0.06);
    warm.intensity += ((step === 3 ? 14 : 6) - warm.intensity) * 0.06;
    rim.color.lerp(step === 4 ? C.star : C.rim, 0.05);
    rim.intensity += ((step === 4 ? 3.2 : 1.6) - rim.intensity) * 0.05;

    // hotspot: project the anchor for this step to screen space
    if (hot) {
      const a = anchors[step];
      if (step !== hotStep) { hotStep = step; hot.classList.remove('is-on'); if (hotLabel) hotLabel.textContent = a.label; }
      group.updateMatrixWorld();
      tmp.copy(a.v).applyMatrix4(a.obj.matrixWorld).project(camera);
      const r = canvas.getBoundingClientRect();
      const sx = (tmp.x * 0.5 + 0.5) * r.width, sy = (-tmp.y * 0.5 + 0.5) * r.height;
      hot.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
      if (p !== lastP) { lastP = p; movedAt = t; }
      const settled = t - movedAt > 0.35; // shown once scrolling pauses
      const ok = settled && p > 0.02 && p < 0.985 && tmp.z < 1;
      if (ok !== hot.classList.contains('is-on')) hot.classList.toggle('is-on', ok);
    }
    renderer.render(scene, camera);
  }
  render();
  canvas.classList.add('is-live');
}
