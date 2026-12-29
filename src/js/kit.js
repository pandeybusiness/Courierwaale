// Procedural models. Vehicles face +x. y = 0 is the ground.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import rings from './land.json';

export const C = {
  ink: 0x3a1d2a, amber: 0xf5a623, red: 0xb4232a, white: 0xffffff, cloud: 0xf1f7fa, sky: 0xa9d8ea,
  sea: 0x2f7fb8, card: 0xd19a5b, cardIn: 0xa87439, tape: 0xf3d6a2, leaf: 0x3f8c63, leaf2: 0x5fa873,
  glass: 0x26384a, tyre: 0x231a20, steel: 0xb9c6cd, land: 0xf7e7c4, road: 0x4a3340,
};
const mats = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!mats.has(key)) mats.set(key, new T.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, ...o }));
  return mats.get(key);
}
export function mesh(geo, color, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, color?.isMaterial ? color : mat(color));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const box = (w, h, d, color, x, y, z, r = 0.05) =>
  mesh(r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new T.BoxGeometry(w, h, d), color, x, y, z);
export const cyl = (r1, r2, h, color, x, y, z, seg = 24) => mesh(new T.CylinderGeometry(r1, r2, h, seg), color, x, y, z);
export function group(...kids) { const g = new T.Group(); g.add(...kids); return g; }

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  t.redraw = (...a) => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h, ...a); t.needsUpdate = true; };
  t.redraw();
  return t;
}
const DISPLAY = '"Sofia Sans Extra Condensed", "Arial Narrow", sans-serif';
export function decal(w, h, tex, x, y, z) {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(x, y, z);
  return m;
}

const LOGO = [
  ['#3a1d2a', 'M835 145C740 70 640 42 540 42 260 42 45 240 45 480c0 115 55 205 150 270 85 0 165-15 237-40C300 690 213 590 213 470c0-160 137-282 307-282 70 0 130 17 180 47 50-25 95-55 135-90ZM316 432 546 317l210 97v104L524 668 314 576ZM458 856c152-26 322-96 402-226-60 60-210 160-402 226Z'],
  ['#f5a623', 'M25 735c10 115 125 135 245 123 250-28 510-178 665-393l37 27c28-62 43-92 38-142-10-40-110-45-310 12 90-17 160 8 162 58-2 80-82 150-172 205-190 115-360 175-500 187-90 6-140-22-165-77Z'],
  ['#f3d6a2', 'm462 428 160-74 38 20-162 74ZM624 486l38-18v68l-38 12Z'],
  ['#ffffff', 'm680 476 46-14v54l-46 22Z'],
];
function drawLogo(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const [c, d] of LOGO) { g.fillStyle = c; g.fill(new Path2D(d)); }
  g.strokeStyle = '#fff'; g.lineWidth = 10; g.stroke(new Path2D('M322 434 530 524 754 418M530 524v140'));
  g.restore();
}
let livery;
const liveryTex = () => livery ??= canvasTex(1400, 480, (g) => {
  drawLogo(g, 10, 60, 0.42);
  g.fillStyle = '#3a1d2a'; g.font = `900 250px ${DISPLAY}`; g.textBaseline = 'alphabetic';
  g.fillText('COURIERWAALE', 470, 280, 910);
  g.fillStyle = '#b4232a'; g.font = `800 118px ${DISPLAY}`;
  g.fillText('INDIA PVT LTD', 474, 400);
});

/** Address label whose text can be rewritten live. */
export function labelTex() {
  return canvasTex(720, 480, (g, w, h, to = 'Anywhere', name = '', from = '') => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b4232a'; g.fillRect(0, 0, w, 74);
    g.fillStyle = '#fff'; g.font = `800 50px ${DISPLAY}`; g.fillText('Courierwaale India Pvt Ltd', 28, 54);
    g.fillStyle = '#3a1d2a'; g.font = `700 40px ${DISPLAY}`; g.fillText('To', 28, 128);
    let size = 190; do { g.font = `900 ${size}px ${DISPLAY}`; size -= 8; } while (g.measureText(to).width > w - 56 && size > 40);
    g.fillText(to, 24, 280);
    g.font = `700 50px ${DISPLAY}`; g.fillText(name.slice(0, 32), 28, 346, w - 56);
    if (from) { g.font = `600 38px ${DISPLAY}`; g.fillText('From ' + from.slice(0, 34), 28, 392, w - 56); }
    for (let i = 0, x = 28; x < w - 40; i++) { const b = 3 + ((i * 7) % 5) * 2; g.fillRect(x, 414, b, 48); x += b + 4 + ((i * 5) % 3) * 3; }
  });
}

export function parcel(w = 1, h = 0.7, d = 0.8, { label, open = false } = {}) {
  const g = new T.Group();
  const t = 0.02;
  if (!open) {
    g.add(box(w, h, d, C.card, 0, h / 2, 0, 0.025));
    g.add(box(w + 0.012, 0.012, d * 0.17, C.tape, 0, h, 0, 0));
    for (const s of [-1, 1]) g.add(box(0.012, h * 0.3, d * 0.17, C.tape, (s * w) / 2, h * 0.85, 0, 0));
  } else {
    g.add(box(w, t, d, C.cardIn, 0, t / 2, 0, 0));
    for (const s of [-1, 1]) {
      g.add(box(w, h, t, C.card, 0, h / 2, (s * d) / 2, 0), box(t, h, d, C.card, (s * w) / 2, h / 2, 0, 0));
    }
    g.userData.flaps = [];
    for (const [axis, s, fw, fd] of [['z', 1, d, w / 2], ['z', -1, d, w / 2], ['x', 1, w, d / 2], ['x', -1, w, d / 2]]) {
      const hinge = new T.Group();
      const side = axis === 'x';
      hinge.position.set(side ? 0 : (s * w) / 2, h + (side ? 0.012 : 0), side ? (s * d) / 2 : 0);
      hinge.add(side ? box(fw, t, fd, C.card, 0, 0, (-s * fd) / 2, 0) : box(fd, t, fw, C.card, (-s * fd) / 2, 0, 0, 0));
      // set(0) = shut, set(1) = folded right back
      hinge.userData.set = (k) => { side ? hinge.rotation.x = s * k * 2.3 : hinge.rotation.z = -s * k * 2.3; };
      hinge.userData.set(1);
      g.userData.flaps.push(hinge);
      g.add(hinge);
    }
  }
  if (label) g.add(decal(Math.min(w * 0.72, h * 1.2), Math.min(w * 0.72, h * 1.2) / 1.5, label, 0, h * 0.5, d / 2 + 0.014));
  return g;
}

function wheel(r, w, x, z) {
  const g = new T.Group();
  const tyre = cyl(r, r, w, C.tyre, 0, 0, 0, 28); tyre.rotation.x = Math.PI / 2;
  const hub = cyl(r * 0.52, r * 0.52, w + 0.02, C.steel, 0, 0, 0, 6); hub.rotation.x = Math.PI / 2;
  g.add(tyre, hub); g.position.set(x, r, z);
  return g;
}
function extrude(points, depth, color, bevel = 0.05) {
  const s = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  const geo = new T.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
  geo.translate(0, 0, -depth / 2 + bevel);
  return mesh(geo, color);
}
const lamp = (x, y, z, c = 0xfff2c4) => box(0.05, 0.12, 0.2, mat(c, { emissive: c, emissiveIntensity: 0.5 }), x, y, z, 0.02);

export function truck() {
  const g = new T.Group();
  g.add(box(3.9, 0.16, 1, C.ink, 0, 0.5, 0, 0.03));
  g.add(box(2.75, 1.65, 1.4, C.white, -0.6, 1.44, 0, 0.05));
  g.add(box(2.77, 0.14, 1.42, C.red, -0.6, 0.72, 0, 0.02), box(2.77, 0.07, 1.42, C.amber, -0.6, 0.85, 0, 0.02));
  for (const s of [1, -1]) {
    const d = decal(2.5, 0.857, liveryTex(), -0.6, 1.56, s * 0.712);
    if (s < 0) d.rotation.y = Math.PI;
    g.add(d);
  }
  const cab = extrude([[0.92, 0.5], [2.02, 0.5], [2.06, 0.95], [1.86, 1.72], [1.7, 1.86], [0.92, 1.86]], 1.36, C.white, 0.06);
  g.add(cab);
  const ws = box(0.03, 0.72, 1.14, mat(C.glass, { roughness: 0.2 }), 2.01, 1.4, 0, 0.01); ws.rotation.z = 0.255;
  g.add(ws);
  for (const s of [1, -1]) {
    g.add(box(0.56, 0.52, 0.03, mat(C.glass, { roughness: 0.2 }), 1.5, 1.4, s * 0.685, 0.01), lamp(2.11, 0.78, s * 0.46), lamp(-1.99, 0.7, s * 0.5, C.red));
    g.add(box(0.1, 0.3, 0.05, C.ink, 1.9, 1.45, s * 0.82, 0.02));
  }
  g.add(box(0.12, 0.22, 1.36, C.ink, 2.08, 0.55, 0, 0.04), box(0.04, 0.24, 0.56, C.ink, 2.12, 0.86, 0, 0.02));
  g.add(box(0.7, 0.34, 1.2, C.amber, 1.2, 2.0, 0, 0.12));
  g.userData.wheels = [];
  for (const x of [1.45, -1.05, -1.65]) for (const z of [0.6, -0.6]) { const w = wheel(0.35, 0.24, x, z); g.userData.wheels.push(w); g.add(w); }
  return g;
}

export function van({ open = false } = {}) {
  const g = new T.Group();
  g.add(extrude([[-1.5, 0.34], [1.42, 0.34], [1.5, 0.52], [1.46, 0.86], [1.08, 1.0], [0.68, 1.62], [0.5, 1.7], [-1.5, 1.7]], 1.2, C.white, 0.07));
  const ws = box(0.03, 0.62, 0.98, mat(C.glass, { roughness: 0.2 }), 0.94, 1.34, 0, 0.01); ws.rotation.z = 0.575; g.add(ws);
  for (const s of [1, -1]) {
    g.add(box(0.5, 0.42, 0.03, mat(C.glass, { roughness: 0.2 }), 0.42, 1.3, s * 0.602, 0.01), lamp(1.55, 0.74, s * 0.42));
    g.add(box(3.0, 0.12, 0.02, C.red, 0, 0.52, s * 0.6, 0), box(3.0, 0.05, 0.02, C.amber, 0, 0.62, s * 0.6, 0));
    const d = decal(1.45, 0.497, liveryTex(), -0.72, 1.14, s * 0.612); if (s < 0) d.rotation.y = Math.PI; g.add(d);
  }
  g.add(box(0.1, 0.18, 1.16, C.ink, 1.52, 0.42, 0, 0.04));
  if (open) {
    g.add(box(0.04, 1.1, 0.94, C.ink, -1.565, 1.02, 0, 0.01));
    for (const s of [1, -1]) { const h = new T.Group(); h.position.set(-1.58, 1.02, s * 0.5); const d = box(0.05, 1.2, 0.5, C.white, 0, 0, -s * 0.25, 0.02); h.rotation.y = s * 1.9; h.add(d); g.add(h); }
  }
  g.userData.wheels = [];
  for (const x of [0.98, -0.95]) for (const z of [0.52, -0.52]) { const w = wheel(0.31, 0.2, x, z); g.userData.wheels.push(w); g.add(w); }
  return g;
}

export function plane() {
  const g = new T.Group();
  const pts = [[0, -2.5], [0.1, -2.44], [0.2, -2.1], [0.34, -1.3], [0.4, -0.6], [0.4, 1.4], [0.34, 1.9], [0.2, 2.24], [0.08, 2.38], [0, 2.4]].map(([r, y]) => new T.Vector2(r, y));
  const body = mesh(new T.LatheGeometry(pts, 32), C.white); body.rotation.z = -Math.PI / 2; g.add(body);
  const wing = (s, root, tip, span, sweep, x, y, t, c) => {
    const sh = new T.Shape([[0, 0], [root, 0], [root - sweep, span], [root - sweep - tip, span]].map(([a, b]) => new T.Vector2(a, b)));
    const m = mesh(new T.ExtrudeGeometry(sh, { depth: t, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), c);
    m.rotation.x = s === 0 ? 0 : s * Math.PI / 2; m.position.set(x, y, s === 0 ? -t / 2 : 0);
    return m;
  };
  g.add(wing(1, 1.15, 0.36, 2.7, 1.35, -0.45, -0.12, 0.07, C.cloud), wing(-1, 1.15, 0.36, 2.7, 1.35, -0.45, -0.19, 0.07, C.cloud));
  g.add(wing(1, 0.55, 0.22, 0.95, 0.5, -2.25, 0.1, 0.05, C.amber), wing(-1, 0.55, 0.22, 0.95, 0.5, -2.25, 0.05, 0.05, C.amber));
  g.add(wing(0, 0.8, 0.34, 1.05, 0.75, -2.3, 0.2, 0.07, C.red));
  for (const s of [1, -1]) {
    const e = cyl(0.17, 0.13, 0.62, C.ink, 0.12, -0.36, s * 1.0); e.rotation.z = -Math.PI / 2; g.add(e);
    const lip = cyl(0.18, 0.18, 0.08, C.amber, 0.42, -0.36, s * 1.0); lip.rotation.z = Math.PI / 2; g.add(lip);
    for (let i = 0; i < 13; i++) g.add(box(0.08, 0.11, 0.02, C.glass, -1.05 + i * 0.2, 0.1, s * 0.384, 0));
    const d = decal(1.5, 0.514, liveryTex(), 0.35, -0.07, s * 0.415); d.scale.setScalar(0.42); d.position.x = -0.1; if (s < 0) d.rotation.y = Math.PI; g.add(d);
  }
  const ck = box(0.24, 0.13, 0.42, mat(C.glass, { roughness: 0.2 }), 1.92, 0.2, 0, 0.05); ck.rotation.z = -0.35; g.add(ck);
  return g;
}

export function tree(h = 1, c = C.leaf) {
  const g = group(cyl(0.05, 0.07, h * 0.4, C.cardIn, 0, h * 0.2, 0, 8));
  g.add(mesh(new T.IcosahedronGeometry(h * 0.32, 1), mat(c, { flatShading: true }), 0, h * 0.62, 0), mesh(new T.IcosahedronGeometry(h * 0.22, 1), mat(c, { flatShading: true }), h * 0.14, h * 0.86, 0.04));
  return g;
}
export function house(c = C.white, roof = C.red) {
  const g = group(box(1.3, 1.05, 1.1, c, 0, 0.52, 0, 0.03));
  const r = extrude([[-0.82, 0], [0.82, 0], [0, 0.66]], 1.3, roof, 0.03); r.position.y = 1.03; g.add(r);
  const door = new T.Group(); door.position.set(-0.17, 0.32, 0.555); door.add(box(0.34, 0.62, 0.04, C.ink, 0.17, 0, 0, 0.01), mesh(new T.SphereGeometry(0.025), C.amber, 0.28, 0, 0.03));
  g.add(door, box(0.4, 0.68, 0.02, C.amber, 0, 0.34, 0.55, 0)); g.userData.door = door;
  for (const x of [-0.43, 0.43]) g.add(box(0.26, 0.28, 0.03, C.sky, x, 0.62, 0.555, 0.01), box(0.34, 0.04, 0.08, C.ink, x, 0.46, 0.57, 0.01));
  g.add(box(0.16, 0.42, 0.16, C.ink, 0.42, 1.55, -0.2, 0.01), box(0.5, 0.03, 0.28, C.leaf, 0, 0.015, 0.78, 0.01));
  return g;
}
export function tower(h = 2.2, c = C.cloud) {
  const g = group(box(0.9, h, 0.9, c, 0, h / 2, 0, 0.03), box(1, 0.08, 1, C.ink, 0, h, 0, 0.02));
  for (let y = 0.3; y < h - 0.25; y += 0.36) for (const x of [-0.24, 0.02, 0.28]) g.add(box(0.15, 0.2, 0.02, (x + y * 3) % 0.9 < 0.3 ? C.amber : C.glass, x - 0.02, y, 0.455, 0));
  return g;
}
export function shop() {
  const g = group(box(3, 1.7, 1.6, C.white, 0, 0.85, 0, 0.03), box(3.1, 0.12, 1.7, C.ink, 0, 1.72, 0, 0.03));
  g.add(box(1.7, 0.9, 0.03, C.glass, -0.45, 0.72, 0.81, 0.01), box(0.62, 1.15, 0.03, C.ink, 0.95, 0.58, 0.81, 0.01));
  g.add(box(2.8, 0.8, 0.12, C.white, 0, 2.18, 0.7, 0.03)); g.add(decal(2.2, 0.754, liveryTex(), 0, 2.17, 0.765));
  g.add(box(2.8, 0.14, 0.13, C.red, 0, 1.76, 0.71, 0.01));
  for (let i = 0; i < 10; i++) { const a = box(0.3, 0.03, 0.62, i % 2 ? C.white : C.amber, -1.35 + i * 0.3, 1.46, 1.06, 0); a.rotation.x = 0.42; g.add(a); }
  for (const [x, s] of [[-1, 0.42], [-0.5, 0.32], [-0.05, 0.38]]) { const p = parcel(s, s * 0.8, s * 0.7); p.position.set(x, 0, 1.15); g.add(p); }
  return g;
}
export function warehouse() {
  const g = new T.Group();
  const s = extrude([[-1.6, 0], [1.6, 0], [1.6, 1.5], [0, 2.05], [-1.6, 1.5]], 2.2, C.amber, 0.03); g.add(s);
  const r1 = box(1.78, 0.07, 2.4, C.ink, -0.82, 1.82, 0, 0.02); r1.rotation.z = 0.33; const r2 = r1.clone(); r2.position.x = 0.82; r2.rotation.z = -0.33; g.add(r1, r2);
  g.add(box(1.5, 1.15, 0.04, C.ink, 0, 0.58, 1.1, 0)); for (let i = 0; i < 3; i++) g.add(box(1.5, 0.05, 0.05, C.steel, 0, 1.0 + i * 0.07, 1.12, 0));
  for (const [x, y] of [[-0.4, 0], [0.12, 0], [-0.15, 0.36]]) { const p = parcel(0.46, 0.36, 0.4); p.position.set(x, y, 1.2); g.add(p); }
  return g;
}
export function cloud(s = 1) {
  const m = mat(C.white, { roughness: 1, flatShading: true });
  const g = group(...[[0, 0, 0, 0.5], [0.55, -0.08, 0.1, 0.36], [-0.55, -0.06, 0, 0.4], [0.2, 0.26, -0.1, 0.36], [-0.95, -0.16, 0.1, 0.22]].map(([x, y, z, r]) => mesh(new T.IcosahedronGeometry(r, 2), m, x, y, z)));
  g.traverse((o) => { o.castShadow = false; }); g.scale.setScalar(s); return g;
}
export function pallet() {
  const g = new T.Group();
  for (let i = 0; i < 5; i++) g.add(box(1.6, 0.05, 0.2, C.cardIn, 0, 0.21, -0.52 + i * 0.26, 0.01));
  for (const z of [-0.5, 0, 0.5]) g.add(box(1.6, 0.16, 0.12, C.cardIn, 0, 0.1, z, 0.01));
  return g;
}
export function scale() {
  const g = group(box(2.3, 0.14, 1.6, C.steel, 0, 0.27, 0, 0.05), box(2.0, 0.2, 1.3, C.ink, 0, 0.1, 0, 0.05));
  const post = box(0.1, 1.2, 0.1, C.ink, 1.3, 0.7, -0.55, 0.02);
  const read = canvasTex(512, 240, (c, w, h, t = '0.0 kg') => { c.fillStyle = '#2a141e'; c.fillRect(0, 0, w, h); c.fillStyle = '#f5a623'; c.font = `900 190px ${DISPLAY}`; c.textAlign = 'center'; c.fillText(t, w / 2, 182, w - 40); });
  const d = new T.Mesh(new T.PlaneGeometry(0.96, 0.45), new T.MeshBasicMaterial({ map: read })); d.position.set(1.3, 1.42, -0.468);
  g.add(post, box(1.08, 0.56, 0.14, C.red, 1.3, 1.42, -0.55, 0.05), d, box(0.5, 0.1, 0.12, C.ink, 1.15, 0.12, -0.55, 0.02));
  g.userData.read = read; return g;
}
export function parachute(p) {
  const g = new T.Group();
  const geo = new T.SphereGeometry(0.7, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2.1);
  const cols = []; const n = geo.attributes.position; const a = new T.Color(C.red), b = new T.Color(C.white);
  const flat = geo.toNonIndexed(); for (let i = 0; i < flat.attributes.position.count; i += 3) { const x = (flat.attributes.uv.getX(i) + flat.attributes.uv.getX(i + 1) + flat.attributes.uv.getX(i + 2)) / 3; const c = Math.floor(x * 8) % 2 ? a : b; for (let k = 0; k < 3; k++) cols.push(c.r, c.g, c.b); }
  flat.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); n.needsUpdate = true;
  const m = new T.Mesh(flat, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.9 })); m.position.y = 1.25; m.castShadow = true; g.add(m);
  const line = []; for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; line.push(Math.cos(t) * 0.69, 1.28, Math.sin(t) * 0.69, 0, 0.5, 0); }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(line, 3));
  g.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: C.ink })), p ?? parcel(0.6, 0.46, 0.5)); return g;
}
export function envelope(label) {
  const g = group(box(1.7, 1.15, 0.08, C.amber, 0, 0.62, 0, 0.03), box(1.7, 0.2, 0.09, C.red, 0, 1.1, 0, 0.02));
  if (label) g.add(decal(1.05, 0.7, label, 0, 0.56, 0.047)); return g;
}

let earthTex;
export function earth(r = 5) {
  earthTex ??= canvasTex(2048, 1024, (g, w, h) => {
    g.fillStyle = '#3489c2'; g.fillRect(0, 0, w, h);
    g.lineJoin = 'round';
    for (const pass of [['#74b8dc', 16], ['#f7e7c4', 0]]) for (const p of rings) {
      g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(((p[i] + 180) / 360) * w, ((90 - p[i + 1]) / 180) * h); g.closePath();
      g.fillStyle = g.strokeStyle = pass[0]; if (pass[1]) { g.lineWidth = pass[1]; g.stroke(); } g.fill();
    }
  });
  const m = new T.Mesh(new T.SphereGeometry(r, 96, 64), new T.MeshStandardMaterial({ map: earthTex, roughness: 0.85 }));
  m.receiveShadow = true; return m;
}
export function latLon(lat, lon, r) {
  const phi = ((90 - lat) * Math.PI) / 180, th = ((lon + 180) * Math.PI) / 180;
  return new T.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
}
export function shadowFloor(size = 60, opacity = 0.2) {
  const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.ShadowMaterial({ color: 0x3a1d2a, opacity }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}

/** Merges everything that never moves into a few meshes, one per material and stretch of x. */
export function bake(root, keep = []) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), sets = new Map(), old = [];
  (function walk(o) {
    if (keep.includes(o)) return;
    if (o.isMesh && !o.material.isShadowMaterial) {
      const at = inv.clone().multiply(o.matrixWorld);
      const key = [o.material.uuid, o.castShadow, o.receiveShadow, Math.round(at.elements[12] / 16)].join();
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
      g.clearGroups(); g.applyMatrix4(at);
      if (!sets.has(key)) sets.set(key, { o, list: [] });
      sets.get(key).list.push(g); old.push(o);
    }
    o.children.forEach(walk);
  })(root);
  for (const o of old) o.removeFromParent();
  for (const { o, list } of sets.values()) {
    const m = new T.Mesh(mergeGeometries(list), o.material);
    m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; root.add(m);
  }
}
