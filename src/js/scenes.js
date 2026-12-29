import * as T from 'three';
import gsap from 'gsap';
import { boot, stage, mount, pointer, still, redraw } from './engine.js';
import { C, box, cyl, group, mat, mesh, parcel, truck, van, plane, tree, house, tower, shop, warehouse, cloud, pallet, scale, parachute, envelope, earth, latLon, shadowFloor, labelTex, bake } from './kit.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
const lerp = T.MathUtils.lerp;
const spin = (v, d) => { for (const w of v.userData.wheels) w.rotation.z -= d; };
const at = (o, x = 0, y = 0, z = 0, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); return o; };
/** Horizontal drag on the canvas; returns momentum that decays. */
function dragger(canvas) {
  const d = { v: 0, down: false }; let x = 0;
  canvas.addEventListener('pointerdown', (e) => { d.down = true; x = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (d.down) { d.v = (e.clientX - x) * 0.006; x = e.clientX; } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { d.down = false; });
  return d;
}

/* Scroll progress (0 to 1) written by main.js. */
export const progress = { journey: 0, dive: 0, pack: 0 };

/* Home: a small planet turning under a truck, a plane crossing the headline. */
function hero() {
  const { scene, camera, key } = stage({ light: [-7, 14, 13], reach: 9 });
  const RAD = 5.2, world = new T.Group(), spinG = new T.Group();
  scene.add(world); world.add(spinG);
  const e = earth(RAD); e.rotation.set(Math.PI / 2, 0, 0); spinG.add(e);
  const road = mesh(new T.CylinderGeometry(RAD + 0.035, RAD + 0.035, 1.5, 128, 1, false), C.road); road.rotation.x = Math.PI / 2; road.castShadow = false; spinG.add(road);
  for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2; const m = box(0.34, 0.012, 0.07, C.amber, Math.cos(a) * (RAD + 0.04), Math.sin(a) * (RAD + 0.04), 0, 0); m.rotation.z = a - Math.PI / 2; m.castShadow = false; spinG.add(m); }
  const put = (o, deg, z, s = 1, ry = 0) => {
    const a = (deg * Math.PI) / 180, r = Math.sqrt(RAD * RAD - z * z), p = new T.Group();
    p.position.set(Math.cos(a) * r, Math.sin(a) * r, z); p.rotation.z = a - Math.PI / 2; o.scale.setScalar(s); o.rotation.y = ry; p.add(o); spinG.add(p);
  };
  put(warehouse(), 62, -1.75, 0.68, 0.1); put(house(), 112, -1.45, 0.72); put(tower(2.3), 138, -1.6, 0.72); put(tower(1.6, C.amber), 150, -1.9, 0.72);
  put(house(C.cloud, C.ink), 178, -1.4, 0.8); put(shop(), 212, -1.7, 0.62); put(tower(2.8, C.white), 242, -1.9, 0.7); put(tower(1.9), 256, -1.5, 0.66);
  put(house(C.white, C.amber), 286, -1.4, 0.78); put(warehouse(), 322, -1.8, 0.7); put(house(), 356, -1.4, 0.75); put(tower(2), 26, -1.6, 0.72);
  for (let i = 0; i < 30; i++) put(tree(0.7 + ((i * 7) % 5) * 0.09, i % 3 ? C.leaf : C.leaf2), i * 12 + 5, i % 2 ? 1.15 + ((i * 3) % 4) * 0.18 : -1.1);
  bake(spinG);
  const tr = truck(); tr.scale.setScalar(0.62); world.add(tr); tr.position.y = RAD + 0.03;
  const pl = plane(); scene.add(pl);
  const path = new T.CatmullRomCurve3([V(15, -5, -7), V(12, 1, -4), V(7, 3.9, 0), V(0, 3.0, 2.4), V(-7, 3.8, 2), V(-15, 6, -1)]);
  const chutes = [0, 1].map((i) => { const c = parachute(parcel(0.6, 0.46, 0.5)); scene.add(c); c.userData.o = i * 0.5; return c; });
  const clouds = [[8.9, 0.4, -4, 0.8], [10, 2.7, -5, 1.1], [10.5, 4.6, -6, 0.7]].map(([x, y, z, s]) => { const c = at(cloud(), x, y, z, 0, s); c.userData.x = x; scene.add(c); return c; });
  let dive = 0; const look = V(0, 0, 0), base = V(0, 1.2, 24), near = V(0, 0, 0), lookTo = V(0, 0, 0);
  let fly = still ? 0.52 : 0.18, wide = 1, intro = still ? 1 : 0;
  camera.position.set(0, 1.2, 24);
  return { scene, camera, update(t, dt, asp) {
    wide = T.MathUtils.clamp((asp - 0.55) / 1.05, 0, 1);
    intro = Math.min(1, intro + dt * 0.75); const k = 1 - Math.pow(1 - intro, 4);
    const s = lerp(0.62, 1, wide);
    world.scale.setScalar(s);
    world.position.set(lerp(0.1, 3.9, wide), lerp(-6.4, -6.95, wide) - (1 - k) * 7, 0);
    spinG.rotation.z += dt * 0.16; spin(tr, dt * 5);
    tr.position.y = RAD + 0.03 + Math.abs(Math.sin(t * 9)) * 0.012;
    fly = (fly + dt * 0.075) % 1.25;
    pl.visible = fly < 1;
    if (pl.visible) {
      const p = path.getPoint(fly), d = path.getTangent(fly);
      pl.position.set(p.x * lerp(0.42, 1, wide), p.y + lerp(1.0, 0.2, wide), p.z); pl.scale.setScalar(lerp(0.5, 0.92, wide));
      pl.rotation.set(0, Math.atan2(-d.z, d.x), 0); pl.rotateZ(Math.asin(d.y) * 0.8); pl.rotateX(Math.sin(fly * 6) * 0.22 - 0.25);
    }
    for (const c of chutes) { const q = (t * 0.045 + c.userData.o) % 1; c.position.set(lerp(c.userData.o ? 1.9 : 1.2, c.userData.o ? 9.2 : 6.9, wide), lerp(6.5, -6.5, q), -2.2); c.rotation.z = Math.sin(t * 1.2 + c.userData.o * 9) * 0.13; c.scale.setScalar(lerp(0.5, 0.75, wide)); }
    clouds.forEach((c, i) => { c.visible = wide > 0.5; c.position.x = c.userData.x * lerp(0.4, 1, wide) + Math.sin(t * 0.15 + i * 2) * 0.7; });
    base.x += (pointer.x * 0.9 - base.x) * 0.05; base.y += (1.2 - pointer.y * 0.5 - base.y) * 0.05;
    // Scrolling flies the camera down to the truck.
    dive = still ? 0 : lerp(dive, progress.dive, Math.min(1, dt * 8)); const q = dive * dive * (3 - 2 * dive);
    lookTo.set(world.position.x, world.position.y + (RAD + 0.75) * s, 0); near.set(lookTo.x + 3.4, lookTo.y + 1.5, lerp(9.5, 6.6, wide));
    camera.position.lerpVectors(base, near, q); look.set(0, 0, 0).lerp(lookTo, q); camera.lookAt(look); key.target.position.copy(world.position).setY(world.position.y + RAD);
  } };
}

/* Home: one box from packing table to doorstep, driven by scroll (journey.p). */
function trip() {
  const { scene, camera, key } = stage({ fov: 28, reach: 11, light: [5, 13, 9] });
  scene.add(at(shadowFloor(400, 0.17), 60, 0, 0));
  const b = parcel(1.3, 0.85, 1, { label: labelTex(), open: true }); scene.add(b);
  const tape = box(1.32, 0.02, 0.2, C.tape, 0, 0.872, 0, 0); b.add(tape);
  // packing table and scale
  scene.add(box(3.4, 0.14, 2, C.white, 0, 1.0, 0, 0.04)); for (const x of [-1.5, 1.5]) for (const z of [-0.8, 0.8]) scene.add(box(0.12, 0.95, 0.12, C.ink, x, 0.47, z, 0.01));
  scene.add(at(parcel(0.7, 0.5, 0.6), -2.6, 0, 0.6, 0.3), at(parcel(0.9, 0.7, 0.7), -2.7, 0, -0.5, -0.2), at(parcel(0.5, 0.4, 0.4), -2.62, 0.7, -0.5, 0.5));
  const roll = cyl(0.2, 0.2, 0.16, C.tape, -1.25, 1.27, 0.6); roll.rotation.x = Math.PI / 2; scene.add(roll);
  const sc = at(scale(), 6, 0, 0, 0, 1.15); scene.add(sc); sc.userData.read.redraw('WEIGHED');
  const gift = group(at(box(0.5, 0.36, 0.36, C.red, 0, 0.2, 0), -0.25, 0.22, 0), box(0.4, 0.5, 0.12, C.sky, 0.3, 0.3, 0.1)); b.add(gift);
  // road
  const road = box(46, 0.02, 3, C.road, 34, 0.012, 0, 0); road.castShadow = false; scene.add(road);
  for (let i = 0; i < 19; i++) { const m = box(1.1, 0.01, 0.1, C.amber, 13 + i * 2.4, 0.03, 0, 0); m.castShadow = false; scene.add(m); }
  for (let i = 0; i < 26; i++) scene.add(at(tree(1.1 + ((i * 7) % 5) * 0.14, i % 3 ? C.leaf : C.leaf2), 13 + i * 1.7, 0, i % 2 ? -2.6 - ((i * 5) % 4) * 0.5 : 2.5 + ((i * 3) % 3) * 0.5));
  scene.add(at(warehouse(), 11.5, 0, -4), at(house(), 21, 0, -4.4, 0.1, 1.3), at(tower(4), 25, 0, -6), at(tower(3, C.amber), 27, 0, -5.6), at(house(C.cloud, C.ink), 31, 0, -4.4, 0, 1.3), at(tower(5, C.white), 36, 0, -6.4), at(warehouse(), 41, 0, -5, 0, 1.2));
  const tr = truck(); scene.add(tr);
  // runway
  const run = box(46, 0.02, 5, C.road, 72, 0.014, -9, 0); run.castShadow = false; scene.add(run);
  for (let i = 0; i < 16; i++) { const m = box(1.6, 0.01, 0.16, C.white, 52 + i * 2.8, 0.035, -9, 0); m.castShadow = false; scene.add(m); }
  scene.add(at(tower(4.4, C.white), 52, 0, -14), at(warehouse(), 57, 0, -14.4, 0, 1.6), at(warehouse(), 64, 0, -14.4, 0, 1.6));
  const pl = plane(); pl.scale.setScalar(1.7); scene.add(pl);
  for (let i = 0; i < 16; i++) scene.add(at(cloud(), 76 + i * 3.6, 11 + ((i * 7) % 6) * 1.1, -4 - ((i * 5) % 6) * 2.2, i, 0.9 + ((i * 3) % 4) * 0.35));
  // destination
  const home = at(house(), 140, 0, -2, 0, 2.1); scene.add(home, at(house(C.cloud, C.ink), 146, 0, -4, 0, 1.8), at(house(C.white, C.amber), 133.6, 0, -4, 0, 1.8));
  for (const [x, z] of [[136.6, -1], [143.2, -0.6], [148, 1], [131, 0], [137.4, 1.2]]) scene.add(at(tree(1.9, x % 2 > 1 ? C.leaf2 : C.leaf), x, 0, z));
  const v2 = at(van({ open: true }), 144, 0, 3.2, 0, 1.15); scene.add(v2);
  bake(scene, [b, tr, pl, home.userData.door]);

  const s = { bx: 0, by: 1.07, bz: 0, br: 0, bs: 1, flap: 1, tape: 0, gift: 1.4, tx: 12, px: 56, py: 0.98, pr: 0, door: 0, cx: 0, cy: 1.6, cz: 0, dist: 11, az: 0.55, el: 0.42 };
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power1.inOut' } });
  tl.to(s, { gift: 0, duration: 0.6, ease: 'power2.in' }, 0).to(s, { flap: 0, duration: 0.8 }, 0.6).to(s, { tape: 1, duration: 0.5 }, 1.35).to(s, { az: -0.35, duration: 1.9 }, 0)
    .to(s, { bx: 6, duration: 0.9 }, 2).to(s, { by: 2.6, duration: 0.45, ease: 'power2.out' }, 2).to(s, { by: 0.41, duration: 0.45, ease: 'power2.in' }, 2.45).to(s, { br: Math.PI * 2, duration: 0.9 }, 2)
    .to(s, { cx: 7, cy: 1.2, dist: 12, az: 0.4, el: 0.3, duration: 1 }, 2)
    .to(s, { bx: 11.4, duration: 0.8 }, 3.8).to(s, { by: 2.4, duration: 0.4, ease: 'power2.out' }, 3.8).to(s, { by: 1.0, bs: 0.8, duration: 0.4, ease: 'power2.in' }, 4.2)
    .to(s, { cx: 13, cy: 1.3, dist: 14, az: 0.55, el: 0.3, duration: 0.9 }, 3.7)
    .to(s, { tx: 48, duration: 2.1 }, 4.7).to(s, { cx: 48.5, duration: 2.1 }, 4.7).to(s, { az: -0.45, duration: 2.1 }, 4.7)
    .to(s, { cx: 57, cy: 1.5, cz: -9, dist: 22, az: 0.5, el: 0.2, duration: 0.8 }, 6.6)
    .to(s, { px: 122, duration: 2.6, ease: 'power2.in' }, 7).to(s, { py: 15, duration: 1.7, ease: 'power1.in' }, 7.9).to(s, { pr: 0.26, duration: 0.5 }, 7.9).to(s, { pr: 0, duration: 0.6 }, 9)
    .to(s, { cx: 122, duration: 2.6, ease: 'power2.in' }, 7).to(s, { cy: 15, duration: 1.7, ease: 'power1.in' }, 7.9).to(s, { az: -0.5, el: 0.12, duration: 2.4 }, 7.2)
    .set(s, { bx: 141.6, by: 1.0, bz: 3.2, bs: 0.8, br: 0 }, 9.7)
    .to(s, { cx: 141.6, cy: 1.7, cz: 0, dist: 19, az: 0.2, el: 0.26, duration: 1 }, 9.6)
    .to(s, { bx: 140, bz: 0.2, duration: 0.8 }, 10.7).to(s, { by: 2.6, duration: 0.4, ease: 'power2.out' }, 10.7).to(s, { by: 0.02, duration: 0.4, ease: 'power2.in' }, 11.1).to(s, { br: Math.PI * 2, duration: 0.8 }, 10.7)
    .to(s, { door: 1.7, duration: 0.5 }, 11.5).to(s, { dist: 16, duration: 0.8 }, 11.2).to({}, { duration: 0.3 }, 12);
  let p = 0, lastX = 12;
  return { scene, camera, update(t, dt, asp) {
    p = still ? progress.journey : lerp(p, progress.journey, Math.min(1, dt * 7)); tl.progress(p);
    const inTruck = tl.time() > 4.62 && tl.time() < 9.7;
    b.visible = !inTruck; b.position.set(s.bx, s.by, s.bz); b.rotation.y = s.br; b.scale.setScalar(s.bs);
    b.userData.flaps.forEach((f, i) => f.userData.set(Math.max(0, Math.min(1, i < 2 ? s.flap * 1.4 : s.flap * 1.4 - 0.4))));
    tape.visible = s.tape > 0.01; tape.scale.x = Math.max(0.01, s.tape); tape.position.x = -0.66 * (1 - s.tape);
    gift.position.y = s.gift; gift.visible = s.flap > 0.05; gift.rotation.y = s.gift * 0.7;
    tr.position.x = s.tx + 1.8; spin(tr, (s.tx - lastX) / 0.35); lastX = s.tx;
    pl.position.set(s.px, s.py + 0.35, -9); pl.rotation.z = s.pr; pl.position.y += s.py > 2 ? Math.sin(t * 1.3) * 0.12 : 0;
    home.userData.door.rotation.y = -s.door;
    const narrow = asp < 1, dist = s.dist * (narrow ? 1.55 : 1), sh = narrow ? 0 : dist * 0.13;
    const az = s.az + pointer.x * 0.05;
    const cx = s.cx - Math.cos(az) * sh, cz = s.cz + Math.sin(az) * sh, cy = s.cy + (narrow ? dist * 0.07 : 0);
    camera.position.set(cx + Math.sin(az) * Math.cos(s.el) * dist, cy + Math.sin(s.el) * dist, cz + Math.cos(az) * Math.cos(s.el) * dist);
    camera.lookAt(cx, cy, cz);
    key.target.position.set(s.cx, 0, s.cz); key.position.set(s.cx + 5, 13 + Math.max(0, s.cy - 3), s.cz + 9);
  } };
}

/* Turntable for one model or a small set. */
const table = (build, { dist = 11, y = 1.1, el = 0.2, from = -0.6, drag = true, reach = 5, tick } = {}) => (canvas) => {
  const { scene, camera } = stage({ reach });
  scene.add(shadowFloor(40, 0.2));
  const g = build(scene); scene.add(g); g.rotation.y = from;
  const d = drag ? dragger(canvas) : { v: 0 }; let a = from;
  return { scene, camera, update(t, dt, asp) {
    a += d.v; if (!d.down) d.v *= 0.94;
    g.rotation.y = a + (still ? 0 : Math.sin(t * 0.35) * 0.28) + pointer.x * 0.12;
    tick?.(g, t, dt);
    const k = dist * Math.max(1, 1.35 / asp);
    camera.position.set(0, y + Math.sin(el) * k, Math.cos(el) * k); camera.lookAt(0, y, 0);
  } };
};

/* Track page: truck on an endless road. */
function drive() {
  const { scene, camera } = stage({ reach: 10, light: [4, 12, 9] });
  scene.add(shadowFloor(120, 0.3));
  const road = box(90, 0.02, 3, C.road, 0, 0.01, 0, 0); road.castShadow = false; scene.add(road);
  const L = 36, move = [];
  const add = (o, x) => { o.position.x = x; move.push(o); scene.add(o); };
  for (let i = 0; i < 15; i++) { const m = box(1.2, 0.01, 0.1, C.amber, 0, 0.03, 0, 0); m.castShadow = false; add(m, -18 + i * 2.4); }
  for (let i = 0; i < 18; i++) add(at(tree(1.2 + ((i * 7) % 5) * 0.15, i % 3 ? C.leaf : C.leaf2), 0, 0, i % 3 ? -2.5 - ((i * 5) % 4) * 0.5 : 2.4), -18 + i * 2);
  [house(), tower(2.3), warehouse(), house(C.cloud, C.ink), tower(2.6, C.amber), shop(), tower(2, C.white), house(C.white, C.amber)].forEach((o, i) => add(at(o, 0, 0, -5 - (i % 3), 0, 1.25), -17 + i * 4.5));
  const tr = truck(); scene.add(tr);
  return { scene, camera, update(t, dt, asp) {
    const v = 5.5 * dt; for (const o of move) { o.position.x -= v; if (o.position.x < -L / 2) o.position.x += L; }
    spin(tr, v / 0.35); tr.position.set(asp > 1.4 ? 2.6 : 0, Math.abs(Math.sin(t * 11)) * 0.018, 0); tr.rotation.z = Math.sin(t * 5) * 0.006;
    const k = Math.max(1, 1.5 / asp) * 14.5; camera.position.set(pointer.x * 1.2 + 1, 3.2 - pointer.y * 0.4, k); camera.lookAt(0, asp > 1.4 ? 2.1 : 1.6, 0);
  } };
}

/* International page: globe with routes out of India. */
export const PLACES = { USA: [40.7, -74], Canada: [43.7, -79.4], UK: [51.5, -0.1], Germany: [50.1, 8.7], UAE: [25.2, 55.3], 'Saudi Arabia': [24.7, 46.7], Singapore: [1.35, 103.8], Australia: [-33.9, 151.2], 'New Zealand': [-36.8, 174.8], Japan: [35.7, 139.7], 'South Africa': [-26.2, 28], Nepal: [27.7, 85.3] };
function globe(canvas) {
  const { scene, camera } = stage({ light: [-6, 7, 12], ambient: 2.1, sun: 2.2 });
  const RAD = 3.2, g = new T.Group(), tilt = new T.Group(); tilt.add(g); scene.add(tilt); g.add(earth(RAD));
  const del = latLon(28.6, 77.2, RAD), arcs = {};
  for (const [name, [la, lo]] of Object.entries(PLACES)) {
    const to = latLon(la, lo, RAD), ang = del.angleTo(to), pts = [];
    for (let i = 0; i <= 40; i++) { const k = i / 40, sn = Math.sin(ang); pts.push(del.clone().multiplyScalar(Math.sin((1 - k) * ang) / sn).addScaledVector(to, Math.sin(k * ang) / sn).setLength(RAD + 0.02 + Math.sin(k * Math.PI) * ang * 0.32)); }
    const curve = new T.CatmullRomCurve3(pts);
    const line = mesh(new T.TubeGeometry(curve, 60, 0.018, 8), mat(C.red)); line.castShadow = false;
    const pin = mesh(new T.SphereGeometry(0.06, 16, 12), C.red); pin.position.copy(to);
    const dot = parcel(0.2, 0.15, 0.16); g.add(line, pin, dot); arcs[name] = { curve, line, pin, dot, o: Math.random(), la, lo };
  }
  const hub = mesh(new T.SphereGeometry(0.1, 20, 16), C.ink); hub.position.copy(del); g.add(hub);
  const pl = plane(); pl.scale.setScalar(0.2); g.add(pl);
  const d = dragger(canvas); const S = { ry: -(77 + 90) * Math.PI / 180 + 0.25, rx: 0.42 }; let now = 'UK', k = still ? 0.5 : 0, idle = 0;
  const show = (name, turn = true) => {
    now = name; k = still ? 0.5 : 0; for (const [n, a] of Object.entries(arcs)) { a.line.material = mat(n === name ? C.red : C.ink); a.line.scale.setScalar(1); a.pin.scale.setScalar(n === name ? 1.8 : 1); }
    if (!turn) return; idle = 0;
    // Face the middle of the route.
    const m = arcs[name].curve.getPoint(0.5).normalize(); let ry = -Math.atan2(m.x, m.z); ry += Math.round((S.ry - ry) / (2 * Math.PI)) * 2 * Math.PI;
    gsap.to(S, { ry, rx: Math.asin(m.y) * 0.75, duration: still ? 0 : 1.4, ease: 'power3.inOut', onUpdate: still ? redraw : undefined });
  };
  addEventListener('cw:place', (e) => show(e.detail)); show('UK');
  const up = V(0, 1, 0), M = new T.Matrix4();
  return { scene, camera, update(t, dt, asp) {
    S.ry += d.v; if (!d.down) d.v *= 0.95; idle += dt; if (idle > 6 && !d.down) S.ry += dt * 0.05;
    g.rotation.y = S.ry; tilt.rotation.x = S.rx + pointer.y * 0.06;
    for (const [n, a] of Object.entries(arcs)) { a.dot.visible = n !== now; a.dot.position.copy(a.curve.getPoint((t * 0.07 + a.o) % 1)); a.dot.lookAt(0, 0, 0); }
    k = (k + dt * 0.16) % 1; const c = arcs[now].curve, p = c.getPoint(k), tg = c.getTangent(k); up.copy(p).normalize(); const z = new T.Vector3().crossVectors(tg, up).normalize(); up.crossVectors(z, tg); M.makeBasis(tg, up, z); pl.quaternion.setFromRotationMatrix(M); pl.position.copy(p).setLength(p.length() + 0.1);
    camera.position.set(0, 0, 13.4 * Math.max(1, 1.04 / asp)); camera.lookAt(0, 0, 0);
  } };
}

/* Rates page: the box takes the size typed into the form. */
function sizer(canvas) {
  const { scene, camera } = stage({ reach: 5 }); scene.add(shadowFloor(40, 0.22));
  const g = new T.Group(); scene.add(g); const sc = scale(); g.add(sc);
  const p = parcel(1, 1, 1); g.add(p); p.position.y = 0.35;
  const ruler = (c) => { const r = group(box(1, 0.035, 0.035, c, 0, 0, 0, 0), box(0.035, 0.2, 0.035, c, -0.5, 0, 0, 0), box(0.035, 0.2, 0.035, c, 0.5, 0, 0, 0)); g.add(r); return r; };
  const rl = ruler(C.red), rh = ruler(C.red); const S = { l: 1.2, w: 0.9, h: 0.8 };
  const d = dragger(canvas); let a = -0.45;
  const set = ({ l, w, h, kg }) => { const m = Math.max(l, w, h, 1), k = lerp(1.0, 2.0, Math.min(1, m / 90)) / m; gsap.to(S, { l: Math.max(0.12, l * k), w: Math.max(0.12, w * k), h: Math.max(0.06, h * k), duration: still ? 0 : 0.8, ease: 'back.out(1.6)', onUpdate: still ? redraw : undefined }); sc.userData.read.redraw(kg); };
  addEventListener('cw:dims', (e) => set(e.detail)); if (window.cwDims) set(window.cwDims);
  return { scene, camera, update(t, dt, asp) {
    p.scale.set(S.l, S.h, S.w); a += d.v; if (!d.down) d.v *= 0.94; g.rotation.y = a + (still ? 0 : Math.sin(t * 0.4) * 0.15);
    rl.scale.x = S.l; rl.position.set(0, 0.42, S.w / 2 + 0.2); rh.scale.x = S.h; rh.rotation.z = Math.PI / 2; rh.position.set(-S.l / 2 - 0.2, 0.36 + S.h / 2, S.w / 2);
    const k = 7.6 * Math.max(1, 1.15 / asp); camera.position.set(0, 3.6, k); camera.lookAt(0.2, 1.05, 0);
  } };
}

/* Booking page: the parcel changes with the form and its label is written live. */
function booking(canvas) {
  const { scene, camera } = stage({ reach: 5 }); scene.add(shadowFloor(40, 0.22));
  const g = new T.Group(); scene.add(g); const tex = labelTex();
  const doc = envelope(tex), par = parcel(1.9, 1.35, 1.4, { label: tex }), cargo = new T.Group();
  cargo.add(pallet()); for (const [x, y, z, s] of [[-0.4, 0.24, 0.02, 1], [0.42, 0.24, 0.02, 1], [-0.4, 0.86, 0, 1]]) cargo.add(at(parcel(0.78, 0.6, 1.0), x, y, z, 0, s)); cargo.add(at(parcel(0.8, 0.62, 1.0, { label: tex }), 0.42, 0.86, 0));
  cargo.scale.setScalar(1.35); doc.scale.setScalar(1.35);
  const all = { document: doc, parcel: par, cargo }; g.add(doc, par, cargo); let kind = 'parcel'; const pop = { k: 1, y: 0, r: 0 };
  const pick = (k) => { if (!all[k]) return; const same = k === kind; kind = k; for (const n in all) all[n].visible = n === k; if (!same && !still) gsap.fromTo(pop, { k: 0.4, y: 1.6 }, { k: 1, y: 0, duration: 0.8, ease: 'bounce.out' }); };
  pick(kind);
  const on = ({ kind: k, to, name, from }) => { if (k) pick(k); tex.redraw(to || 'Anywhere', name || '', from || ''); if (still) redraw(); };
  addEventListener('cw:book', (e) => on(e.detail)); if (window.cwBook) on(window.cwBook);
  let turns = 0; addEventListener('cw:step', () => { if (!still) gsap.to(pop, { r: ++turns * Math.PI * 2, duration: 1.1, ease: 'back.out(1.2)', overwrite: 'auto' }); });
  addEventListener('cw:sent', () => { if (!still) gsap.to(pop, { y: 9, r: '+=9', duration: 1.6, ease: 'power3.in' }); });
  const d = dragger(canvas); let a = -0.38;
  return { scene, camera, update(t, dt, asp) {
    a += d.v; if (!d.down) d.v *= 0.94; g.rotation.y = a + pop.r + (still ? 0 : Math.sin(t * 0.5) * 0.12); g.position.y = pop.y; g.scale.setScalar(pop.k);
    const k = 6.5 * Math.max(1, 1.1 / asp); camera.position.set(0, 2.5, k); camera.lookAt(0, 0.8, 0);
  } };
}

/* Business page: boxes keep landing on a pallet. */
const stack = table(() => {
  const g = new T.Group(); g.add(pallet()); g.userData.b = [];
  for (let y = 0; y < 3; y++) for (let i = 0; i < 4; i++) { const p = parcel(0.76, 0.55, 0.6); p.position.set(i % 2 ? 0.4 : -0.4, 0.24 + y * 0.57, i < 2 ? -0.32 : 0.32); p.userData.y = p.position.y; g.userData.b.push(p); g.add(p); }
  g.add(at(truck(), -1.4, 0, -2.4, 0.12, 1)); return g;
}, { dist: 9.8, y: 1.3, from: -0.35, tick(g, t) { if (still) return; const c = (t * 1.6) % 19; g.userData.b.forEach((p, i) => { const k = T.MathUtils.clamp(c - i, 0, 1); p.visible = k > 0 && c < 18; p.position.y = p.userData.y + (1 - k * k) * 3.2; }); } });

/* Help page: things hop in and out of an open box. */
const unpack = table(() => {
  const g = new T.Group(); g.add(parcel(2, 1.2, 1.5, { open: true, label: labelTex() }));
  const jar = group(cyl(0.2, 0.2, 0.44, C.amber, 0, 0, 0), cyl(0.21, 0.21, 0.1, C.red, 0, 0.27, 0)), book = group(box(0.5, 0.66, 0.14, C.red, 0, 0, 0, 0.02), box(0.46, 0.62, 0.1, C.white, 0.03, 0, 0, 0)), gift = group(box(0.5, 0.44, 0.5, C.sky, 0, 0, 0), box(0.52, 0.46, 0.1, C.ink, 0, 0, 0, 0)), ball = mesh(new T.IcosahedronGeometry(0.26, 2), C.leaf);
  g.userData.i = [jar, book, gift, ball]; g.userData.i.forEach((o, i) => { o.position.set(-0.66 + i * 0.44, 1.5, i % 2 ? 0.25 : -0.2); g.add(o); }); return g;
}, { dist: 7.8, y: 1.2, el: 0.3, from: -0.4, tick(g, t) { g.userData.i.forEach((o, i) => { o.position.y = 1.55 + (still ? i * 0.12 : Math.sin(t * 1.4 + i * 1.7) * 0.75); o.rotation.set(t * 0.4 + i, t * 0.6 + i, 0); }); } });

/* Services page: three vehicles that swap places when a button is pressed. */
function fleet() {
  const { scene, camera } = stage({ reach: 9 }); scene.add(shadowFloor(80, 0.2));
  const load = pallet(); for (let i = 0; i < 4; i++) load.add(at(parcel(0.74, 0.6, 1), i % 2 ? 0.4 : -0.4, 0.24 + (i > 1 ? 0.62 : 0), 0));
  const rigs = { van: group(at(van(), 0, 0, 0, 0, 1.5)), plane: group(at(plane(), 0, 1.7, 0, 0, 1.25)), truck: group(at(truck(), 0, 0, 0, 0, 1.25), at(load, 2.4, 0, 1.9, 0.2)) };
  const S = {}; for (const n in rigs) { scene.add(rigs[n]); S[n] = { x: n === 'van' ? 0 : -16, y: 0, r: 0 }; }
  let now = 'van', roll = 0;
  addEventListener('cw:fleet', (e) => {
    const next = e.detail; if (next === now) return; const out = S[now], inn = S[next]; now = next;
    const d = still ? 0 : 1;
    gsap.killTweensOf([out, inn]); gsap.to(out, { x: 16, y: out === S.plane ? 6 : 0, duration: 0.8 * d, ease: 'power2.in' });
    gsap.fromTo(inn, { x: -16, y: inn === S.plane ? 5 : 0 }, { x: 0, y: 0, duration: 1.15 * d, delay: 0.25 * d, ease: 'power3.out', onUpdate: () => still && redraw() });
    if (still) redraw();
  });
  let px = 0;
  return { scene, camera, update(t, dt, asp) {
    for (const n in rigs) { const g = rigs[n], s = S[n]; g.visible = Math.abs(s.x) < 15.5; g.position.set(s.x, s.y, 0); g.rotation.y = -0.42 + pointer.x * 0.25 + (still ? 0 : Math.sin(t * 0.5) * 0.1); }
    roll = (S[now].x - px) / 0.45; px = S[now].x; for (const n of ['van', 'truck']) spin(rigs[n].children[0], Math.abs(roll) < 5 ? roll + dt * 0.6 : 0);
    if (!still) { rigs.plane.children[0].position.y = 1.7 + Math.sin(t * 1.2) * 0.14; rigs.plane.children[0].rotation.x = Math.sin(t * 0.8) * 0.1; }
    const k = 13.5 * Math.max(1, 1.25 / asp); camera.position.set(0, 3.1, k); camera.lookAt(0, 1.15, 0);
  } };
}

/* Help page: a parcel pulled apart in the air, put together by scrolling. */
function pack() {
  const { scene, camera } = stage({ reach: 6 }); scene.add(shadowFloor(60, 0.22));
  const g = new T.Group(); scene.add(g);
  const b = parcel(2.2, 1.4, 1.6, { open: true }); g.add(b);
  const jar = group(cyl(0.36, 0.36, 0.72, C.red, 0, 0, 0, 32), cyl(0.38, 0.38, 0.16, C.amber, 0, 0.42, 0, 32));
  const wrap = mesh(new T.CylinderGeometry(0.5, 0.5, 1.1, 14, 5), new T.MeshStandardMaterial({ color: 0xdff1f8, transparent: true, opacity: 0.45, flatShading: true, roughness: 0.3 })); wrap.castShadow = false; jar.add(wrap); g.add(jar);
  const paper = [...Array(14)].map((_, i) => { const a = i * 2.4, m = mesh(new T.IcosahedronGeometry(0.2 + (i % 3) * 0.03, 0), mat(i % 4 ? C.white : C.tape, { flatShading: true })); m.userData.home = V(Math.cos(a) * 0.8, 0.3 + (i % 4) * 0.24, Math.sin(a) * 0.55); m.userData.far = V(Math.cos(a) * 1.9, 3.7 + Math.sin(i * 1.9) * 0.35, Math.sin(a) * 1.1); g.add(m); return m; });
  const tape = group(box(2.22, 0.02, 0.28, C.tape, 0, 0, 0, 0), box(0.02, 0.4, 0.28, C.tape, 1.11, -0.2, 0, 0), box(0.02, 0.4, 0.28, C.tape, -1.11, -0.2, 0, 0)); g.add(tape);
  const label = envelope(); label.clear(); const tx = labelTex(); tx.redraw('Their door', 'Name and phone', 'Your door'); label.add(box(1.32, 0.88, 0.015, C.white, 0, 0, 0, 0)); const face = mesh(new T.PlaneGeometry(1.32, 0.88), new T.MeshStandardMaterial({ map: tx, roughness: 0.8 }), 0, 0, 0.012); label.add(face); g.add(label);
  const ss = (a, z, x) => T.MathUtils.smootherstep(x, a, z); let p = 0;
  return { scene, camera, update(t, dt, asp) {
    p = still ? 0 : lerp(p, progress.pack, Math.min(1, dt * 7));
    const bob = (i, k) => (still ? 0 : Math.sin(t * 1.3 + i * 1.9) * 0.1 * (1 - k));
    const j = ss(0.2, 0.36, p), f = ss(0.4, 0.57, p), c = ss(0.6, 0.7, p), tp = ss(0.68, 0.78, p), l = ss(0.82, 0.95, p);
    jar.position.set(0, lerp(2.55, 0.62, j) + bob(1, j), 0); jar.rotation.set((1 - j) * 0.35, t * 0.4 * (1 - j), (1 - j) * 0.25);
    paper.forEach((m, i) => { const k = T.MathUtils.clamp(f * 1.5 - (i / 14) * 0.5, 0, 1); m.position.lerpVectors(m.userData.far, m.userData.home, k); m.position.y += bob(i, k); m.rotation.set(i + (1 - k) * t * 0.5, i, 0); });
    b.userData.flaps.forEach((h, i) => h.userData.set(1 - T.MathUtils.clamp(i > 1 ? c * 1.6 : c * 1.6 - 0.6, 0, 1)));
    tape.position.set(0, lerp(4.75, 1.435, tp) + bob(3, tp), 0); tape.rotation.z = (1 - tp) * 0.12;
    label.position.set(lerp(1.35, 0, l), lerp(1.5, 0.72, l) + bob(5, l), lerp(2.1, 0.825, l)); label.rotation.y = (1 - l) * -0.5;
    g.rotation.y = -0.5 + p * 0.75 + pointer.x * 0.1;
    const narrow = asp < 1, k = lerp(14.5, 9.5, ss(0.58, 0.95, p)) * (narrow ? 1.45 : 1), x = narrow ? 0 : -k * 0.13, y = lerp(2.35, 0.85, ss(0.58, 0.95, p)) + (narrow ? k * 0.07 : 0);
    camera.position.set(x, y + k * 0.24, k); camera.lookAt(x, y, 0);
  } };
}

const SCENES = {
  hero, fleet, pack, trip, drive, globe, sizer, booking, stack, unpack,
  van: table(() => { const g = group(van()); g.add(at(parcel(0.8, 0.6, 0.6), 2.1, 0, 0.9, 0.4), at(parcel(0.5, 0.4, 0.4), 1.5, 0, 1.3, -0.3)); return g; }, { dist: 7.4, y: 0.8, from: -0.5, tick: (g, t, dt) => spin(g.children[0], dt * 3) }),
  plane: table(() => { const g = new T.Group(); const p = plane(); p.position.y = 1.6; g.add(p, at(cloud(), -1.8, 0.5, 1.2, 0, 0.8), at(cloud(), 2.1, 2.3, -1.4, 1, 0.9)); return g; }, { dist: 9.6, y: 1.4, from: 0.5, tick(g, t) { const p = g.children[0]; if (!still) { p.position.y = 1.6 + Math.sin(t) * 0.16; p.rotation.x = Math.sin(t * 0.7) * 0.12; p.rotation.z = 0.08; } } }),
  cargo: table(() => { const g = group(truck()); const p = pallet(); for (let i = 0; i < 4; i++) p.add(at(parcel(0.74, 0.6, 1), i % 2 ? 0.4 : -0.4, 0.24 + (i > 1 ? 0.62 : 0), 0)); g.add(at(p, 0.6, 0, 2.1, 0.2, 0.9)); return g; }, { dist: 9.6, y: 1.1, from: -0.4, tick: (g, t, dt) => spin(g.children[0], dt * 2) }),
  shop: table(() => { const g = new T.Group(); g.add(at(shop(), -0.6, 0, -0.6), at(van(), 1.9, 0, 1.5, -0.25, 0.8), at(tree(1.5), -2.8, 0, 0.2), at(tree(1.2, C.leaf2), 1.6, 0, -1)); return g; }, { dist: 10.4, y: 1.2, from: -0.2, reach: 6 }),
  lost: table(() => at(parachute(parcel(1, 0.75, 0.8, { label: labelTex() })), 0, 0), { dist: 6.6, y: 1.3, from: -0.3, tick(g, t) { g.position.y = Math.sin(t) * 0.25 + 0.4; g.rotation.z = Math.sin(t * 0.8) * 0.12; } }),
};

export async function init() {
  const list = [...document.querySelectorAll('canvas[data-scene]')];
  if (!list.length) return;
  await Promise.all([document.fonts.load('900 60px "Sofia Sans Extra Condensed"'), document.fonts.load('800 60px "Sofia Sans Extra Condensed"')]).catch(() => {});
  boot();
  for (const c of list) mount(c, SCENES[c.dataset.scene]);
  addEventListener('cw:journey', () => still && redraw());
}
