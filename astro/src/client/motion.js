// Анімації в дусі alectear.com, але під наш світлий каталог (лише /new/):
// 1) плаваюча «таблетка» внизу з підсвіткою, що переїжджає між пунктами;
// 2) ярлик із ціною біля курсора над карткою товару (комп’ютер);
// 3) фото проявляються з розмиття, коли завантажились;
// 4) «пружні» натискання кнопок і 5) плавні переходи між станами каталогу — у site.css та app.js (setState).
// Хто вимкнув анімації в системі (prefers-reduced-motion) — усе працює, але без руху (правило в кінці site.css).
const $ = s => document.querySelector(s);
const root = document.documentElement;
root.classList.add('motion');  // без цього класу (скрипт не завантажився) фото показуються одразу, без проявлення
const CALM = matchMedia('(prefers-reduced-motion: reduce)');
const FINE = matchMedia('(hover: hover) and (pointer: fine)');

/* ---------- 3. фото проявляються з розмиття ---------- */
const done = img => img.classList.add('ld');
const check = img => { if (img.complete && img.naturalWidth) done(img); };
document.addEventListener('load', e => { if (e.target.tagName === 'IMG') done(e.target); }, true);
new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) (n.tagName === 'IMG' ? [n] : n.querySelectorAll('img')).forEach(check); })
  .observe(document.body, {childList: true, subtree: true});
document.querySelectorAll('img').forEach(check);

/* ---------- 1. плаваюча таблетка ---------- */
const dock = $('#dock'), hl = dock.querySelector('.dock-hl'), segs = [...dock.querySelectorAll('[data-dock]')];
const pop = $('#dockpop'), write = dock.querySelector('[data-dock="write"]'), cartSeg = dock.querySelector('[data-dock="cart"]'), dn = dock.querySelector('.dock-n');
let rest = write;  // де підсвітка «відпочиває»: на «Написати», а коли в кошику щось є — на «Кошик»
function moveHL(b, instant) {
  if (instant) hl.style.transition = 'none';
  hl.style.width = b.offsetWidth + 'px'; hl.style.transform = `translateX(${b.offsetLeft}px)`;
  segs.forEach(s => s.classList.toggle('on', s === b));
  if (instant) { hl.offsetWidth; hl.style.transition = ''; }
}
// Показуємо таблетку, коли шапку прокрутили (у шапці ті самі кнопки). Якщо в кошику щось є — завжди.
let headerOut = false;
function syncDock() {
  const n = +($('#cartn').hidden ? 0 : $('#cartn').textContent) || 0;
  dn.hidden = !n; dn.textContent = n;
  rest = n ? cartSeg : write;
  const show = headerOut || n > 0, was = !dock.hidden && dock.classList.contains('in');
  if (show && !was) { dock.hidden = false; moveHL(rest, true); requestAnimationFrame(() => dock.classList.add('in')); }
  else if (!show && was) { dock.classList.remove('in'); closePop(); }
  else if (show && !dock.matches(':hover')) moveHL(rest);
}
new IntersectionObserver(([e]) => { headerOut = !e.isIntersecting; syncDock(); }).observe($('.header'));
new MutationObserver(syncDock).observe($('#cartn'), {attributes: true, childList: true, characterData: true, subtree: true});
dock.addEventListener('transitionend', e => { if (e.target === dock && !dock.classList.contains('in')) dock.hidden = true; });
segs.forEach(b => { b.addEventListener('pointerenter', () => moveHL(b)); b.addEventListener('focus', () => moveHL(b)); });
dock.addEventListener('pointerleave', () => { if (pop.hidden) moveHL(rest); });
dock.addEventListener('focusout', e => { if (!dock.contains(e.relatedTarget) && pop.hidden) moveHL(rest); });
addEventListener('resize', () => !dock.hidden && moveHL(segs.find(s => s.classList.contains('on')) || rest, true));
document.fonts?.ready.then(() => !dock.hidden && moveHL(rest, true));

function openPop() {
  // Кнопки Telegram/Viber беремо з футера: там уже правильні посилання й переклад.
  pop.querySelector('.fbtns').innerHTML = $('#footer .fbtns')?.innerHTML || '';
  pop.hidden = false; write.setAttribute('aria-expanded', 'true'); moveHL(write);
  requestAnimationFrame(() => pop.classList.add('in'));
}
function closePop() {
  if (pop.hidden) return;
  pop.classList.remove('in'); write.setAttribute('aria-expanded', 'false');
  setTimeout(() => { if (!pop.classList.contains('in')) pop.hidden = true; }, 250);
}
dock.addEventListener('click', e => {
  const b = e.target.closest('[data-dock]'); if (!b) return;
  const k = b.dataset.dock;
  if (k === 'write') return pop.hidden ? openPop() : closePop();
  closePop();
  if (k === 'cart') return $('#cartopen').click();
  if (k === 'cats') {
    if ($('#catmore').getAttribute('aria-expanded') !== 'true') $('#catmore').click();
    scrollTo({top: 0, behavior: CALM.matches ? 'auto' : 'smooth'});
  }
});
pop.addEventListener('click', e => {
  const a = e.target.closest('[data-track]'); if (!a) return;
  try { window.goatcounter?.count?.({path: a.dataset.track, title: '', event: true}); } catch {}
  setTimeout(closePop, 100);
});
document.addEventListener('pointerdown', e => { if (!pop.hidden && !pop.contains(e.target) && !write.contains(e.target)) closePop(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { closePop(); write.focus(); } });

/* ---------- 2. ярлик біля курсора над карткою (лише миша) ---------- */
const tag = $('#ctag');
let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, over = null;
const step = () => {
  // ярлик трохи «наздоганяє» курсор — рух м’який, як на прикладі
  cx += (tx - cx) * .22; cy += (ty - cy) * .22;
  tag.style.transform = `translate3d(${cx + 16}px,${cy + 18}px,0)`;
  raf = Math.abs(tx - cx) + Math.abs(ty - cy) > .3 ? requestAnimationFrame(step) : 0;
};
const priceOf = a => [...(a.querySelector('.sticker')?.children || [])].filter(x => !x.classList.contains('vh')).map(x => x.textContent).join(' ');
document.addEventListener('pointermove', e => {
  if (!FINE.matches || CALM.matches || e.pointerType !== 'mouse') return;
  const a = e.target.closest?.('.card>a');
  if (a !== over) {
    over = a;
    if (a) {
      const p = priceOf(a);
      tag.innerHTML = (p ? `<b>${p}</b>` : '') + `<span>${tag.dataset.more} →</span>`;
      if (!tag.classList.contains('in')) { cx = tx = e.clientX; cy = ty = e.clientY; }
    }
    tag.classList.toggle('in', !!a);
  }
  tx = e.clientX; ty = e.clientY;
  if (a && !raf) raf = requestAnimationFrame(step);
}, {passive: true});
document.addEventListener('pointerleave', () => { over = null; tag.classList.remove('in'); });
addEventListener('scroll', () => { if (over && !over.matches(':hover')) { over = null; tag.classList.remove('in'); } }, {passive: true});

/* ================= ЧЕРНЕТКА «помітні анімації» (демо-відео) ================= */
const BIG = !CALM.matches;
const EASE = 'cubic-bezier(.2,.9,.25,1.15)';
// 6) Картки й плитки виїжджають по черзі, коли з’являються на екрані (і після зміни категорії).
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -40px 0px'});
function tagReveal(scope) {
  if (!BIG) return;
  const groups = new Map();
  scope.querySelectorAll('.card,.tile,.shelf .shead2,.bfslides,.allbtn').forEach(el => {
    if (el.classList.contains('rv')) return;
    const g = el.closest('ul,section,#list'); const n = groups.get(g) || 0; groups.set(g, n + 1);
    el.classList.add('rv'); el.style.setProperty('--i', Math.min(n, 10)); io.observe(el);
  });
}
new MutationObserver(() => tagReveal($('#list'))).observe($('#list'), {childList: true, subtree: true});
tagReveal($('#list'));

// 7) Шапка й пошук «з’їжджають» на місце при відкритті сторінки.
if (BIG) root.classList.add('intro');
setTimeout(() => root.classList.add('intro-go'), 30);

// 8) Нахил картки за мишкою (3D).
document.addEventListener('pointermove', e => {
  if (!BIG || !FINE.matches) return;
  const c = e.target.closest?.('.card'); 
  document.querySelectorAll('.card.tilt').forEach(x => x !== c && (x.classList.remove('tilt'), x.style.removeProperty('--rx'), x.style.removeProperty('--ry')));
  if (!c) return;
  const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  c.classList.add('tilt'); c.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg'); c.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg');
}, {passive: true});

// 9) Фото з картки «перелітає» у вікно товару.
const fly = (from, to, src, opt = {}) => {
  const im = document.createElement('img'); im.src = src; im.className = 'flyimg' + (opt.round ? ' round' : '');
  Object.assign(im.style, {left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px'});
  document.body.appendChild(im);
  const dx = to.left - from.left, dy = to.top - from.top, sx = to.width / from.width, sy = to.height / from.height;
  const frames = opt.arc
    ? [{transform: 'none', opacity: 1}, {transform: `translate(${dx * .5}px,${dy * .5 - 140}px) scale(${(1 + sx) / 2 * 1.1}) rotate(-12deg)`, opacity: 1, offset: .5}, {transform: `translate(${dx}px,${dy}px) scale(${sx},${sy}) rotate(8deg)`, opacity: .3}]
    : [{transform: 'none', borderRadius: '16px'}, {transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, borderRadius: '12px'}];
  const a = im.animate(frames, {duration: opt.ms || 600, easing: opt.arc ? 'cubic-bezier(.5,0,.6,1)' : EASE, fill: 'forwards'});
  return a.finished.then(() => im.remove());
};
addEventListener('click', e => {
  if (!BIG || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  const a = e.target.closest('.card>a[data-open]'); if (!a || e.target.closest('[data-cart]')) return;
  const img = a.querySelector('.frame img'); if (!img) return;
  const from = a.querySelector('.frame').getBoundingClientRect(), src = img.currentSrc || img.src;
  requestAnimationFrame(() => {
    const ps = $('#psheet'), panel = ps.querySelector('.panel'), t = ps.querySelector('.gtrack .frame'); if (!t) return;
    panel.style.transition = 'none'; panel.style.transform = 'none'; panel.style.opacity = '1';
    const to = t.getBoundingClientRect();
    panel.style.transform = panel.style.opacity = ''; panel.offsetWidth; panel.style.transition = '';
    t.style.visibility = 'hidden';
    fly(from, to, src, {ms: 650}).then(() => { t.style.visibility = ''; });
  });
}, true);

// 10) «Кинути в кошик»: фото летить дугою до кошика, лічильник підстрибує.
addEventListener('click', e => {
  if (!BIG) return;
  const b = e.target.closest('[data-cart]'); if (!b || b.getAttribute('aria-pressed') === 'true') return;
  const img = b.closest('.card')?.querySelector('.frame img, .frame svg'); if (!img) return;
  const r = img.getBoundingClientRect(), s = Math.min(r.width, 120);
  const from = {left: r.left + r.width / 2 - s / 2, top: r.top + r.height / 2 - s / 2, width: s, height: s * 1.25};
  const tgt = (!dock.hidden && dock.classList.contains('in') ? cartSeg : $('#cartopen')).getBoundingClientRect();
  const to = {left: tgt.left + tgt.width / 2 - 14, top: tgt.top + tgt.height / 2 - 17, width: 28, height: 35};
  if (img.tagName === 'IMG') fly(from, to, img.currentSrc || img.src, {arc: true, ms: 750, round: true});
  setTimeout(() => { [cartSeg, $('#cartopen')].forEach(x => { x.classList.remove('bump'); x.offsetWidth; x.classList.add('bump'); }); }, 700);
}, true);
