import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ITEMS, papers, CARRIERS } from './data.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const send = (name, detail) => dispatchEvent(new CustomEvent(name, { detail }));
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const WA = document.body.dataset.wa;
const waLink = (text) => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;

/* ---------- movement ---------- */
let lenis;
if (!still) {
  lenis = new Lenis({ lerp: 0.12, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // Headline letters drop in like parcels.
  const h1 = $('[data-drop]');
  if (h1) {
    const text = h1.textContent.replace(/\s+/g, ' ').trim();
    h1.setAttribute('aria-label', text);
    for (const line of $$('span', h1).length ? $$('span', h1) : [h1]) {
      const words = line.textContent.trim().split(/\s+/); line.textContent = '';
      words.forEach((w, i) => { const box = el('i', { className: 'dw' }); box.setAttribute('aria-hidden', 'true'); for (const ch of w) box.append(el('b', { textContent: ch })); line.append(box, i < words.length - 1 ? ' ' : ''); });
    }
    gsap.from($$('b', h1), { yPercent: -130, rotation: () => gsap.utils.random(-14, 14), opacity: 0, duration: 0.9, ease: 'bounce.out', stagger: 0.03 });
  }
  for (const s of $$('[data-rise]')) gsap.from(s.dataset.rise === 'kids' ? s.children : s, { y: 60, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: s, start: 'top 86%', once: true } });

  // Service panels tip back as the next one slides over.
  const cards = $$('.stack > article');
  cards.forEach((c, i) => { if (cards[i + 1]) gsap.to(c, { scale: 0.9, rotationX: -8, transformOrigin: '50% 0%', ease: 'none', scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top 12%', scrub: true } }); });

  for (const m of $$('.belt-track')) {
    const loop = gsap.to(m, { xPercent: -50, duration: 26, ease: 'none', repeat: -1 });
    ScrollTrigger.create({ trigger: m, start: 'top bottom', end: 'bottom top', onUpdate: (s) => { gsap.to(loop, { timeScale: 1 + Math.min(4, Math.abs(s.getVelocity()) / 500), duration: 0.2, overwrite: true }); gsap.to(loop, { timeScale: 1, duration: 1, delay: 0.25 }); }, onToggle: (s) => s.isActive ? loop.play() : loop.pause() });
  }
  if (matchMedia('(hover: hover)').matches) for (const t of $$('[data-tilt]')) {
    const rx = gsap.quickTo(t, 'rotationX', { duration: 0.4 }), ry = gsap.quickTo(t, 'rotationY', { duration: 0.4 });
    gsap.set(t, { transformPerspective: 900 });
    t.addEventListener('pointermove', (e) => { const b = t.getBoundingClientRect(); ry(((e.clientX - b.left) / b.width - 0.5) * 12); rx(((e.clientY - b.top) / b.height - 0.5) * -12); });
    t.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }
}

/* ---------- 3D, loaded after the page is readable ---------- */
const sceneReady = $('canvas[data-scene]') ? import('./scenes.js').then(async (m) => { await m.init(); return m; }).catch((e) => { console.warn('3D is off:', e.message); document.documentElement.classList.add('no-3d'); }) : Promise.resolve();

// Scroll stories: data-story names the progress value, data-marks says where each card begins.
for (const trip of $$('.trip')) sceneReady.then((m) => {
  if (!m) return;
  const key = trip.dataset.story;
  const steps = $$('.trip-step', trip), bar = $('.trip-bar i', trip);
  const marks = trip.dataset.marks.split(' ').map(Number);
  if (still) { if (key === 'journey') m.progress.journey = 0.47; send('cw:journey'); return; }
  trip.classList.add('is-live');
  let cur = -1;
  const show = (p) => {
    m.progress[key] = p; bar.style.transform = `scaleX(${p})`;
    let i = marks.findLastIndex((x) => p >= x); if (i < 0) i = 0;
    if (i === cur) return; cur = i; trip.dataset.step = i;
    steps.forEach((s, k) => s.classList.toggle('on', k === i));
  };
  show(0);
  ScrollTrigger.create({ trigger: trip, start: 'top top', end: 'bottom bottom', onUpdate: (s) => show(s.progress) });
  ScrollTrigger.refresh();
});

const dive = $('.dive');
if (dive && !still) sceneReady.then((m) => {
  if (!m) return;
  dive.classList.add('is-live');
  const [a, b] = $$('h1 > span', dive);
  const tl = gsap.timeline({ scrollTrigger: { trigger: dive, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (s) => { m.progress.dive = s.progress; } } });
  tl.to(a, { xPercent: -115, ease: 'power1.in' }, 0).to(b, { xPercent: 130, ease: 'power1.in' }, 0).to('.hero-foot', { y: 160, opacity: 0, ease: 'power1.in', duration: 0.3 }, 0);
  ScrollTrigger.refresh();
});

/* ---------- vehicle switcher ---------- */
const fleet = $('.fleet');
if (fleet) {
  const word = $('.fleet-word', fleet), words = { van: 'Van', plane: 'Plane', truck: 'Truck' };
  for (const b of $$('[data-fleet]', fleet)) b.addEventListener('click', () => {
    const k = b.dataset.fleet; if (fleet.dataset.now === k) return; fleet.dataset.now = k;
    for (const x of $$('[data-fleet]', fleet)) x.setAttribute('aria-pressed', x === b);
    for (const x of $$('[data-for]', fleet)) x.hidden = x.dataset.for !== k;
    send('cw:fleet', k); word.textContent = words[k];
    if (!still) gsap.fromTo(word, { xPercent: -40, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.9, ease: 'power3.out', overwrite: true });
  });
}

/* ---------- departure board headline ---------- */
const flap = $('[data-flap]');
if (flap && !still) {
  const text = flap.textContent.trim(), set = 'ABCDEFGHIJKLMNOPRSTUVWXYZ0123456789'; flap.setAttribute('aria-label', text); flap.textContent = '';
  const cells = [];
  text.split(' ').forEach((w, i, all) => { const box = el('i', { className: 'dw' }); box.setAttribute('aria-hidden', 'true'); for (const ch of w) { const c = el('b', { className: 'cell', textContent: ch }); box.append(c); cells.push([c, ch]); } flap.append(box, i < all.length - 1 ? ' ' : ''); });
  document.fonts.ready.then(() => {
    for (const [c] of cells) c.style.width = `${c.getBoundingClientRect().width / parseFloat(getComputedStyle(c).fontSize)}em`;
    cells.forEach(([c, ch], i) => { let n = 6 + i; const turn = () => { c.textContent = n-- > 0 ? set[Math.floor(Math.random() * set.length)] : ch; gsap.fromTo(c, { rotationX: -80 }, { rotationX: 0, duration: 0.07 }); if (n >= 0) setTimeout(turn, 75); }; turn(); });
  });
}

const lot = $('[data-lottie]');
if (lot) new IntersectionObserver(async ([e], o) => {
  if (!e.isIntersecting) return; o.disconnect();
  try {
    const [{ default: lottie }, data] = await Promise.all([import('lottie-web/build/player/lottie_light.js'), fetch(lot.dataset.lottie).then((r) => r.json())]);
    const a = lottie.loadAnimation({ container: lot, renderer: 'svg', loop: true, autoplay: !still, animationData: data });
    if (still) a.goToAndStop(110, true); else new IntersectionObserver(([x]) => x.isIntersecting ? a.play() : a.pause()).observe(lot);
  } catch (err) { console.warn('Route animation did not load:', err.message); }
}, { rootMargin: '300px' }).observe(lot);

/* ---------- menu ---------- */
const menu = $('#menu'), mbtn = $('.menu-btn');
if (menu) {
  mbtn.addEventListener('click', () => { menu.showModal(); lenis?.stop(); });
  $('.menu-close', menu).addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => lenis?.start());
  menu.addEventListener('click', (e) => { if (e.target === menu) menu.close(); });
}

/* ---------- tabs ---------- */
for (const list of $$('[role=tablist]')) {
  const tabs = $$('[role=tab]', list);
  const pick = (t, focus) => { for (const x of tabs) { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; } if (focus) t.focus(); };
  tabs.forEach((t, i) => { t.addEventListener('click', () => pick(t)); t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } }); });
  pick(tabs[0]);
}

/* ---------- tracking ---------- */
for (const f of $$('.f-track')) {
  const out = $('.out', f), ta = $('[name=awb]', f);
  const run = () => {
    const nums = [...new Set(ta.value.split(/[\s,;]+/).map((s) => s.replace(/[^\w-]/g, '')).filter(Boolean))].slice(0, 20);
    out.replaceChildren();
    if (!nums.length) { out.append(el('p', { className: 'err', textContent: 'Type the number printed on your receipt.' })); return; }
    const chosen = f.carrier.value;
    for (const n of nums) {
      if (/^CW-/i.test(n)) { out.append(el('p', { textContent: `${n} is a booking request, not a tracking number yet. Call us and we will tell you where it stands.` })); continue; }
      const guess = chosen || Object.keys(CARRIERS).find((k) => CARRIERS[k].test.test(n));
      const row = el('div', { className: 'track-row' }, el('strong', { textContent: n }));
      if (guess) row.append(el('a', { className: 'btn', href: CARRIERS[guess].url(encodeURIComponent(n)), target: '_blank', rel: 'noopener', textContent: `Track on ${guess}` }));
      else row.append(el('a', { className: 'btn', href: waLink(`Please track this shipment: ${n}`), target: '_blank', rel: 'noopener', textContent: 'Ask us on WhatsApp' }));
      row.append(el('span', { textContent: chosen ? '' : guess ? `Looks like ${guess}. Pick another carrier above if it is not.` : 'We could not tell the carrier. Pick it above.' }));
      out.append(row);
    }
  };
  f.addEventListener('submit', (e) => { e.preventDefault(); run(); });
  f.carrier.addEventListener('change', () => ta.value.trim() && run());
  const q = new URLSearchParams(location.search).get('awb'); if (q) { ta.value = q; run(); }
}

/* ---------- chargeable weight ---------- */
const kg = (n) => `${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })} kg`;
for (const f of $$('.f-weigh')) {
  const rows = $('.pieces', f), out = $('.out', f);
  const calc = () => {
    const unit = f.unit?.value === 'in' ? 2.54 : 1; let real = 0, vol = 0, count = 0, dims = [], first;
    for (const r of $$('.piece', rows)) {
      const v = (n) => Math.max(0, parseFloat($(`[name=${n}]`, r)?.value) || 0), q = Math.max(1, Math.round(v('q') || 1));
      const [l, w, h] = ['l', 'w', 'h'].map((k) => v(k) * unit); real += v('kg') * q; vol += (l * w * h / 5000) * q; count += q;
      if (l && w && h) { dims.push(`${[l, w, h].map((x) => Math.round(x)).join(' x ')} (${q})`); first ??= { l, w, h }; }
    }
    const bill = Math.ceil(Math.max(real, vol) * 2 - 1e-9) / 2;
    window.cwDims = { ...(first ?? { l: 30, w: 30, h: 30 }), kg: kg(bill) }; send('cw:dims', window.cwDims);
    $('.o-bill', out).textContent = kg(bill); $('.o-real', out).textContent = kg(real); $('.o-vol', out).textContent = kg(vol);
    $('.o-why', out).textContent = !bill ? 'Fill the size and weight.' : vol > real ? 'Size decides the price here. A smaller box would cost less.' : 'Weight decides the price here. The box size is fine.';
    $('.o-go', out).href = 'book.html?' + new URLSearchParams({ weight: real || '', pieces: count, dims: dims.join(', ') });
  };
  f.addEventListener('input', calc); f.addEventListener('submit', (e) => e.preventDefault());
  $('.add', f)?.addEventListener('click', () => {
    const c = $('.piece', rows).cloneNode(true), n = $$('.piece', rows).length;
    for (const i of $$('input', c)) { i.id += '-' + n; i.value = i.name === 'q' ? 1 : ''; } for (const l of $$('label', c)) l.htmlFor += '-' + n;
    c.append(el('button', { type: 'button', className: 'btn btn--quiet rm', textContent: 'Remove', onclick: () => { c.remove(); calc(); $('.add', f).focus(); } }));
    rows.append(c); $('input', c).focus(); calc();
  });
  calc();
}

/* ---------- PIN code ---------- */
async function pin(code) {
  const r = await fetch(`https://api.postalpincode.in/pincode/${code}`, { signal: AbortSignal.timeout(9000) });
  const [d] = await r.json();
  if (d.Status !== 'Success') return null;
  return { city: d.PostOffice[0].District, state: d.PostOffice[0].State, areas: d.PostOffice.map((p) => p.Name) };
}
for (const f of $$('.f-pin')) f.addEventListener('submit', async (e) => {
  e.preventDefault(); const out = $('.out', f), code = f.pin.value.trim(), b = $('button', f);
  if (!/^[1-9]\d{5}$/.test(code)) { out.replaceChildren(el('p', { className: 'err', textContent: 'A PIN code has 6 digits.' })); return; }
  b.disabled = true; out.replaceChildren(el('p', { textContent: 'Looking up' }));
  try {
    const p = await pin(code);
    out.replaceChildren(...(p ? [el('p', { className: 'big', textContent: `${p.city}, ${p.state}` }), el('p', { textContent: `Areas: ${p.areas.slice(0, 5).join(', ')}${p.areas.length > 5 ? ` and ${p.areas.length - 5} more` : ''}. We confirm the delivery day when you book.` }), el('a', { className: 'btn', href: `book.html?toPin=${code}`, textContent: 'Send a parcel here' })] : [el('p', { className: 'err', textContent: 'India Post has no such PIN code. Please check the digits.' })]));
  } catch { out.replaceChildren(el('p', { className: 'err', textContent: 'The PIN lookup is not answering. Call us and we will check it.' })); }
  b.disabled = false;
});

/* ---------- item and paper checks ---------- */
const it = $('.f-items');
if (it) {
  const list = $('.items'), say = { no: 'Not accepted', ask: 'Ask us first', yes: 'Can go' };
  const draw = () => {
    const q = it.q.value.trim().toLowerCase(), s = it.st.value;
    const hit = ITEMS.filter(([n, k, w]) => (!s || s === k) && (!q || q.split(/\s+/).every((x) => (n + ' ' + w).toLowerCase().includes(x.replace(/s$/, '')))));
    list.replaceChildren(...hit.map(([n, k, w]) => el('li', { className: 'it-' + k }, el('strong', { textContent: n }), el('em', { textContent: say[k] }), el('span', { textContent: w }))));
    $('.items-n').textContent = hit.length ? `${hit.length} items` : 'Not on this list. Ask us before you pack it.';
  };
  it.addEventListener('input', draw); it.addEventListener('submit', (e) => e.preventDefault()); draw();
}
const pf = $('.f-papers');
if (pf) { const d = () => $('.papers').replaceChildren(...papers(pf.what.value, pf.where.value).map((t) => el('li', { textContent: t }))); pf.addEventListener('change', d); d(); }

for (const b of $$('[data-place]')) b.addEventListener('click', () => { for (const x of $$('[data-place]')) x.setAttribute('aria-pressed', x === b); send('cw:place', b.dataset.place); const a = $('.place-go'); a.href = 'book.html?route=International&toCountry=' + encodeURIComponent(b.dataset.place); a.textContent = `Send to ${b.dataset.place}`; });

/* ---------- enquiry forms ---------- */
const LABEL = { topic: 'Topic', name: 'Name', phone: 'Phone', email: 'Email', company: 'Company', kind: 'Sending', route: 'Route', fromPin: 'From PIN', fromCity: 'From', pickupAddress: 'Pickup address', toCountry: 'Country', toCity: 'To', toPin: 'To PIN', pieces: 'Pieces', weight: 'Weight kg', dims: 'Size cm', contents: 'Contents', carrier: 'Carrier', date: 'Pickup date', slot: 'Time', volume: 'Monthly volume', message: 'Message' };
const mark = (f, name, msg) => {
  const i = f.elements[name]; if (!i || !i.closest) return; const w = i.closest('.field'); if (!w) return;
  let p = $('.err', w); if (!p) { p = el('p', { className: 'err', id: `${i.id}-err` }); w.append(p); }
  p.textContent = msg; i.setAttribute('aria-invalid', msg ? 'true' : 'false'); if (msg) i.setAttribute('aria-describedby', p.id); else { i.removeAttribute('aria-describedby'); p.remove(); }
};
const why = (i) => i.validity.valueMissing ? 'Please fill this in.' : i.validity.patternMismatch ? (i.dataset.hint || 'Please check this.') : i.validationMessage;
const check = (f, scope = f) => { let bad; for (const i of $$('input,select,textarea', scope)) if (i.name && i.type !== 'radio' && i.willValidate) { const m = i.checkValidity() ? '' : why(i); mark(f, i.name, m); if (m) bad ??= i; } bad?.focus(); return !bad; };

for (const f of $$('.f-enquiry')) {
  f.noValidate = true;
  // Disabled in the HTML so nothing can be posted natively before this script runs.
  $('[type=submit]', f).disabled = false;
  f.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true' && e.target.checkValidity()) mark(f, e.target.name, ''); });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (f.dataset.steps && !f.nextStep()) return;
    if (!check(f)) return;
    const data = Object.fromEntries(new FormData(f)); if (data.toZip) { data.toPin = data.toZip; delete data.toZip; }
    const b = $('[type=submit]', f), box = $('.form-msg', f), old = b.textContent;
    const text = `Hello Courierwaale, ${data.topic === 'Booking' ? 'I want to book.' : 'I have an enquiry.'}\n` + Object.entries(data).filter(([k, v]) => v && LABEL[k]).map(([k, v]) => `${LABEL[k]}: ${v}`).join('\n');
    b.disabled = true; b.setAttribute('aria-busy', 'true'); b.textContent = 'Sending'; box.replaceChildren();
    try {
      const r = await fetch('api/enquiry.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout(20000) });
      const j = await r.json();
      if (!r.ok) { for (const [k, v] of Object.entries(j.fields ?? {})) mark(f, k, v); throw Object.assign(new Error(j.error), { known: true }); }
      send('cw:sent');
      const done = el('div', { className: 'done', tabIndex: -1 }, el('h2', { textContent: 'We have it' }), el('p', { textContent: `Your request number is ${j.id}. We will call ${data.phone}${data.topic === 'Booking' ? ' to confirm the price and pickup' : ''}.` }), el('a', { className: 'btn', href: waLink(`${text}\nRequest: ${j.id}`), target: '_blank', rel: 'noopener', textContent: 'Send it on WhatsApp too' }));
      f.replaceWith(done); done.focus();
    } catch (err) {
      box.replaceChildren(el('p', { className: 'err', textContent: err.known ? err.message : 'The request did not reach us. Send the same details on WhatsApp.' }), el('a', { className: 'btn btn--quiet', href: waLink(text), target: '_blank', rel: 'noopener', textContent: 'Send on WhatsApp' }));
      b.disabled = false; b.removeAttribute('aria-busy'); b.textContent = old;
    }
  });
}

const bk = $('#book');
if (bk) {
  const steps = $$('fieldset.step', bk), prog = $$('.steps li'), back = $('.back', bk), next = $('.next', bk), go = $('[type=submit]', bk); let n = 0;
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10); bk.date.min = today;
  const show = (i, focus) => {
    const fwd = i > n; n = i; steps.forEach((s, k) => { s.hidden = k !== i; }); prog.forEach((p, k) => { p.classList.toggle('past', k < i); if (k === i) p.setAttribute('aria-current', 'step'); else p.removeAttribute('aria-current'); });
    back.hidden = !i; next.hidden = i === steps.length - 1; go.hidden = !next.hidden;
    if (focus) { $('legend', steps[i]).focus(); send('cw:step'); if (!still) gsap.from(steps[i], { x: fwd ? 50 : -50, opacity: 0, duration: 0.45, ease: 'power3.out' }); }
  };
  bk.dataset.steps = 1;
  // Returns true when the last step is on screen; otherwise validates and moves on (Enter key).
  bk.nextStep = () => { if (n === steps.length - 1) return true; if (check(bk, steps[n])) show(n + 1, true); return false; };
  next.addEventListener('click', bk.nextStep); back.addEventListener('click', () => show(n - 1, true));
  const live = () => {
    const abroad = bk.route.value === 'International'; $('.abroad', bk).hidden = !abroad; $('.inland', bk).hidden = abroad;
    bk.toCountry.required = abroad; bk.toCountry.disabled = !abroad; bk.toPin.disabled = abroad; bk.toZip.disabled = !abroad;
    window.cwBook = { kind: { Documents: 'document', Parcel: 'parcel', Cargo: 'cargo' }[bk.kind.value], to: bk.toCity.value || (abroad ? bk.toCountry.value : ''), name: bk.name.value, from: bk.fromCity.value }; send('cw:book', window.cwBook);
  };
  const q = new URLSearchParams(location.search);
  for (const [k, v] of q) { const x = bk.elements[k]; if (!x || k === 'website') continue; if (x instanceof RadioNodeList) { for (const r of x) r.checked = r.value === v; if (!x.value) x[0].checked = true; } else x.value = v.slice(0, 200); }
  bk.addEventListener('input', live); live(); show(0);
  for (const [p, c] of [['fromPin', 'fromCity'], ['toPin', 'toCity']]) {
    const look = async () => { const v = bk[p].value; if (bk[p].disabled || !/^[1-9]\d{5}$/.test(v)) return; try { const r = await pin(v); if (r && bk[p].value === v && (!bk[c].value || bk[c].dataset.auto)) { bk[c].value = r.city; bk[c].dataset.auto = 1; live(); } } catch { /* the visitor can type the city */ } };
    bk[p].addEventListener('input', look); bk[c].addEventListener('input', () => delete bk[c].dataset.auto); look();
  }
}

/* ---------- invoice maker ---------- */
const inv = $('#invoice');
if (inv) {
  const body = $('tbody', inv); inv.date.valueAsDate = new Date();
  const sum = () => { let t = 0; for (const r of $$('tr', body)) { const v = (n) => parseFloat($(`[name=${n}]`, r).value) || 0, x = v('qty') * v('rate'); t += x; $('output', r).textContent = x.toFixed(2); } $('.total', inv).textContent = `${inv.currency.value} ${t.toFixed(2)}`; };
  const add = () => { const r = $('template', inv).content.cloneNode(true).firstElementChild; $('.rm', r).onclick = () => { if ($$('tr', body).length > 1) { r.remove(); sum(); } }; body.append(r); return r; };
  add(); $('.add', inv).addEventListener('click', () => $('input', add()).focus()); inv.addEventListener('input', sum); inv.addEventListener('submit', (e) => { e.preventDefault(); if (check(inv)) print(); }); sum();
}
