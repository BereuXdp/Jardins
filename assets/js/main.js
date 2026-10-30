const $ = (s, el = document) => el.querySelector(s);
// páginas em subpastas (lojas/, blog/) definem data-base="../" no <body>
const BASE = document.body.dataset.base || '';
const imgPath = (s) => `${BASE}assets/img/lojas/${s.img}`;
const storeUrl = (s) => `${BASE}lojas/${s.slug}.html`;

/* ---------- Menu mobile ---------- */
const nav = $('.nav');
const toggle = $('.nav__toggle');
const isOpen = () => nav.hasAttribute('data-open');
const setMenu = (open) => {
  nav.toggleAttribute('data-open', open);
  toggle.setAttribute('aria-expanded', open);
  toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  document.body.classList.toggle('menu-open', open);
};
toggle.addEventListener('click', () => setMenu(!isOpen()));
$('#menu').addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
// fecha com Esc, com toque no fundo escurecido (o próprio .nav) e ao voltar para o layout desktop
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isOpen()) { setMenu(false); toggle.focus(); }
});
nav.addEventListener('click', (e) => { if (e.target === nav && isOpen()) setMenu(false); });
matchMedia('(min-width: 1101px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

/* ---------- Página atual no menu ---------- */
const section = location.pathname.includes('/blog/') ? 'blog/' : location.pathname.includes('/lojas/') ? '#lojas' : null;
if (section) {
  document.querySelectorAll('#menu a').forEach((a) => {
    if (a.getAttribute('href').includes(section)) a.setAttribute('aria-current', 'page');
  });
}

/* ---------- Status aberto/fechado (horário de Fortaleza) ---------- */
const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Fortaleza' }));
if ($('#year')) $('#year').textContent = now.getFullYear();

const card = $('.status-card');
if (card) {
  const day = now.getDay();
  const mins = now.getHours() * 60 + now.getMinutes();
  const openAt = day === 0 ? 11 * 60 : 9 * 60;
  const closeAt = 21 * 60;
  const isOpen = mins >= openAt && mins < closeAt;
  card.toggleAttribute('data-closed', !isOpen);
  $('#status-text').textContent = isOpen ? 'Aberto agora' : 'Fechado agora';
  if (isOpen) $('#status-hours').textContent = 'até 21h';
  else {
    const tomorrow = (day + 1) % 7;
    $('#status-hours').textContent = mins < openAt ? `abre às ${day === 0 ? '11h' : '9h'}` : `abre amanhã às ${tomorrow === 0 ? '11h' : '9h'}`;
  }
}

/* ---------- Gastronomia: lista à esquerda troca o card com foto ---------- */
const FOOD = ['cabana-del-primo', 'geppos', 'misaki', 'le-pain-le-cafe', 'boali', 'nusse-cafe'];
const foodList = $('#food-list');
if (foodList) {
  const items = FOOD.map((slug) => STORES.find((x) => x.slug === slug));
  const card = $('#food-card');
  foodList.innerHTML = items.map((s, k) => `<li><button type="button" role="tab" aria-selected="${k === 0}" data-k="${k}">${s.name}<small>${s.short || CATS[s.cats[0]]}</small></button></li>`).join('');
  const pick = (k) => {
    const s = items[k];
    foodList.querySelectorAll('button').forEach((b2, j) => b2.setAttribute('aria-selected', j === k));
    card.classList.add('is-swapping');
    setTimeout(() => {
      card.href = storeUrl(s);
      $('#food-name').textContent = s.name;
      $('#food-desc').textContent = s.desc;
      const img = $('#food-img');
      img.src = imgPath(s);
      img.alt = s.name;
      card.classList.remove('is-swapping');
    }, card.dataset.ready ? 220 : 0);
    card.dataset.ready = '1';
  };
  foodList.addEventListener('click', (e) => { const btn = e.target.closest('button'); if (btn) pick(Number(btn.dataset.k)); });
  foodList.addEventListener('mouseover', (e) => {
    const btn = e.target.closest('button');
    if (btn && matchMedia('(hover: hover)').matches && btn.getAttribute('aria-selected') !== 'true') pick(Number(btn.dataset.k));
  });
  pick(0);
}

/* ---------- Menu ganha fundo depois que a página rola ---------- */
const markNav = () => nav.toggleAttribute('data-scrolled', scrollY > 8);
addEventListener('scroll', markNav, { passive: true });
markNav();

/* ---------- Lojas: busca + filtro por categoria ---------- */
const storesEl = $('#stores');
const filtersEl = $('#filters');
if (storesEl) {
  const norm = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  storesEl.innerHTML = STORES.map((s) => `
    <li class="dir__row" data-cats="${s.cats.join(' ')}" data-text="${norm(s.name + ' ' + s.cats.map((c) => CATS[c]).join(' '))}">
      <a href="${storeUrl(s)}">
        <img class="dir__thumb" src="${imgPath(s)}" alt="" loading="lazy">
        <span class="dir__name">${s.name}</span>
        <span class="dir__cat">${s.cats.map((c) => CATS[c]).join(' · ')}</span>
      </a>
    </li>`).join('');

  const counts = Object.fromEntries(Object.keys(CATS).map((k) => [k, STORES.filter((s) => s.cats.includes(k)).length]));
  filtersEl.innerHTML = [['all', 'Todas', STORES.length], ...Object.entries(CATS).map(([k, v]) => [k, v, counts[k]])]
    .map(([k, v, n], i) => `<button class="filter" role="tab" aria-selected="${i === 0}" data-filter="${k}"><span>${v}</span><sup>${n}</sup></button>`)
    .join('');

  const search = $('#store-search');
  let cat = 'all';
  const apply = () => {
    const q = norm(search?.value.trim() || '');
    let shown = 0;
    storesEl.querySelectorAll('.dir__row').forEach((el) => {
      el.hidden = (cat !== 'all' && !el.dataset.cats.split(' ').includes(cat)) || (q && !el.dataset.text.includes(q));
      if (!el.hidden) shown += 1;
    });
    $('#dir-count').textContent = shown;
    $('#dir-empty').hidden = shown > 0;
  };
  filtersEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter');
    if (!btn) return;
    filtersEl.querySelectorAll('.filter').forEach((b) => b.setAttribute('aria-selected', b === btn));
    cat = btn.dataset.filter;
    apply();
  });
  search?.addEventListener('input', apply);

  // "Buscar loja" do menu leva até a seção e já abre o campo de busca
  document.querySelectorAll('[data-focus-search]').forEach((a) => a.addEventListener('click', () => {
    setTimeout(() => search?.focus({ preventScroll: true }), 500);
  }));
}

/* ---------- Banner em carrossel ---------- */
const hero = $('.hero');
if (hero && hero.querySelector('.hero__slide')) {
  const slides = [...hero.querySelectorAll('.hero__slide')];
  const dots = [...hero.querySelectorAll('.hero__dots button')];
  let i = 0, timer = 0;
  const show = (n) => {
    i = (n + slides.length) % slides.length;
    slides.forEach((s, k) => { s.classList.toggle('is-active', k === i); s.toggleAttribute('inert', k !== i); });
    dots.forEach((d, k) => d.setAttribute('aria-selected', k === i));
  };
  const play = () => { clearInterval(timer); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => show(i + 1), 6000); };
  $('.hero__arrow--prev', hero).addEventListener('click', () => { show(i - 1); play(); });
  $('.hero__arrow--next', hero).addEventListener('click', () => { show(i + 1); play(); });
  dots.forEach((d, k) => d.addEventListener('click', () => { show(k); play(); }));
  // pausa enquanto o mouse está em cima e quando a aba não está visível
  hero.addEventListener('mouseenter', () => clearInterval(timer));
  hero.addEventListener('mouseleave', play);
  document.addEventListener('visibilitychange', () => (document.hidden ? clearInterval(timer) : play()));
  // arrastar no celular
  let x0 = null;
  hero.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  hero.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) { show(i + (dx < 0 ? 1 : -1)); play(); }
    x0 = null;
  });
  show(0);
  play();
}

/* ---------- Ao atualizar, começa do topo (o <head> já tira a #âncora da URL) ---------- */
if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  addEventListener('load', () => scrollTo({ top: 0, behavior: 'instant' }));
}

/* ---------- Navegação lateral: pontos por seção (home) + voltar ao topo ---------- */
const RAIL = [
  ['sobre', 'O Jardins'], ['gastronomia', 'Gastronomia'], ['lojas', 'Lojas'], ['agenda', 'Agenda'],
  ['blog', 'Blog'], ['lojista', 'Seja um lojista'], ['visite', 'Visite'],
].filter(([id]) => document.getElementById(id));

const side = document.createElement('div');
side.className = 'side';
side.innerHTML = `
  ${RAIL.length ? `<nav class="side__rail" aria-label="Seções da página">
    ${RAIL.map(([id, label]) => `<a href="#${id}" class="side__dot" data-id="${id}"><span>${label}</span></a>`).join('')}
  </nav>` : ''}
  <button class="side__top" type="button" aria-label="Voltar ao topo">
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
  </button>`;
document.body.append(side);

$('.side__top', side).addEventListener('click', () => {
  scrollTo({ top: 0 });
  if (location.hash) history.replaceState(null, '', location.pathname);
});

// aparece só depois de passar do topo da página
const updateSide = () => side.toggleAttribute('data-visible', scrollY > innerHeight * 0.6);
addEventListener('scroll', updateSide, { passive: true });
updateSide();

// marca a seção que está no meio da tela
if (RAIL.length) {
  const dots = Object.fromEntries([...side.querySelectorAll('.side__dot')].map((d) => [d.dataset.id, d]));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      Object.values(dots).forEach((d) => d.removeAttribute('aria-current'));
      dots[en.target.id].setAttribute('aria-current', 'true');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  RAIL.forEach(([id]) => spy.observe(document.getElementById(id)));
}

/* ---------- Por que o Jardins: slide lateral ----------
   Desktop com animação: a seção fica fixa e o scroll vertical move a faixa para o lado.
   Celular / movimento reduzido: carrossel nativo com arraste e scroll-snap. */
const porque = $('.porque');
if (porque) {
  const NAV_H = 64;
  const pin = $('.porque__pin', porque);
  const track = $('.porque__track', porque);
  const cards = [...track.children];
  const bar = $('.porque__bar span', porque);
  const count = $('.porque__count b', porque);
  const [prev, next] = porque.querySelectorAll('.porque__arrow');
  const wide = matchMedia('(min-width: 861px)');
  let overflow = 0;
  const pinned = () => porque.hasAttribute('data-pinned');
  const travel = () => pin.offsetHeight - (innerHeight - NAV_H);

  const setUI = (p) => {
    const n = cards.length - 1;
    bar.style.transform = `scaleX(${Math.max(1 / cards.length, p)})`;
    count.textContent = String(Math.round(p * n) + 1).padStart(2, '0');
    prev.disabled = p <= 0.01;
    next.disabled = p >= 0.99;
  };
  const update = () => {
    if (pinned()) {
      const p = Math.min(1, Math.max(0, (NAV_H - pin.getBoundingClientRect().top) / travel())) || 0;
      track.style.transform = `translate3d(${-p * overflow}px, 0, 0)`;
      // o trilho lateral cobriria os cards enquanto a faixa está fixa na tela
      const r = pin.getBoundingClientRect();
      document.body.classList.toggle('porque-active', r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5);
      setUI(p);
    } else {
      const max = track.scrollWidth - track.clientWidth;
      setUI(max > 0 ? track.scrollLeft / max : 0);
    }
  };
  const layout = () => {
    const on = wide.matches && document.documentElement.classList.contains('has-motion') && !porque.hasAttribute('data-no-pin');
    porque.toggleAttribute('data-pinned', on);
    track.style.transform = '';
    pin.style.height = '';
    if (on) {
      overflow = Math.max(0, track.scrollWidth - track.clientWidth);
      pin.style.height = `${innerHeight - NAV_H + overflow}px`;
    }
    update();
  };
  const go = (dir) => {
    const n = cards.length - 1;
    if (pinned()) {
      const p = (NAV_H - pin.getBoundingClientRect().top) / travel();
      const i = Math.min(n, Math.max(0, Math.round(p * n) + dir));
      scrollTo({ top: pin.getBoundingClientRect().top + scrollY - NAV_H + (travel() * i) / n });
    } else {
      track.scrollBy({ left: dir * (cards[0].offsetWidth + 20), behavior: 'smooth' });
    }
  };
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  track.addEventListener('scroll', update, { passive: true });
  addEventListener('resize', layout);
  addEventListener('load', layout);
  layout();
}
