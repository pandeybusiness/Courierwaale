// One WebGL context shared by every canvas: each scene is rendered offscreen, then copied to its own 2D canvas.
import * as T from 'three';

export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const pointer = { x: 0, y: 0 };
addEventListener('pointermove', (e) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

let R, cap = 2, bw = 0, bh = 0, slow = 0, running = false, last = 0;
const items = [];

export function boot() {
  R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFShadowMap;
  R.setClearColor(0, 0);
  R.setScissorTest(true);
  cap = innerWidth < 760 ? 1.5 : 1.75;
}

export function stage({ fov = 30, light = [6, 12, 9], reach = 9, ambient = 1.75, sun = 2.3 } = {}) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(fov, 1, 0.1, 200);
  scene.add(new T.HemisphereLight(0xffffff, 0xe9dcd6, ambient));
  const key = new T.DirectionalLight(0xfffaf2, sun);
  key.position.set(...light);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 60 });
  scene.add(key, key.target);
  return { scene, camera, key };
}

/** make(canvas) returns { scene, camera, update(t, dt, aspect) } and is only called when the canvas is near the screen. */
export function mount(canvas, make) {
  const it = { canvas, make, ctx: canvas.getContext('2d'), on: false, s: null, dirty: true };
  items.push(it);
  new IntersectionObserver(([e]) => { it.on = e.isIntersecting; it.dirty = true; if (it.on) start(); }, { rootMargin: '120px' }).observe(canvas);
  new ResizeObserver(() => { it.dirty = true; if (it.on) start(); }).observe(canvas);
  return it;
}
export function redraw() { for (const i of items) i.dirty = true; start(); }
function start() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

function frame(now) {
  const raw = now - last; last = now;
  const dt = Math.max(0, Math.min(raw / 1000, 0.05)); // rAF time can be slightly before start()
  let live = false;
  for (const it of items) {
    if (!it.on || document.hidden) continue;
    if (still && !it.dirty) continue;
    live = true;
    it.s ??= it.make(it.canvas);
    draw(it, now / 1000, still ? 0 : dt);
    it.dirty = false;
  }
  // Drop resolution on devices that cannot keep up.
  slow = raw > 30 && raw < 400 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 45 && cap > 0.9) { cap = Math.max(0.9, cap * 0.8); slow = 0; }
  if (live && !still) requestAnimationFrame(frame); else running = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });

function draw(it, t, dt) {
  const c = it.canvas;
  const dpr = Math.min(devicePixelRatio || 1, cap);
  const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
  if (!w || !h) return;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  if (w > bw || h > bh) { bw = Math.max(bw, w); bh = Math.max(bh, h); R.setPixelRatio(1); R.setSize(bw, bh, false); }
  const { scene, camera, update } = it.s;
  if (camera.aspect !== w / h) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
  update(t, dt, w / h);
  R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h);
  R.clear();
  R.render(scene, camera);
  it.ctx.clearRect(0, 0, w, h);
  it.ctx.drawImage(R.domElement, 0, bh - h, w, h, 0, 0, w, h);
  c.dataset.ready = '1';
}
