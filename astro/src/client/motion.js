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
