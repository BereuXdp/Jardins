const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
// páginas em subpastas (lojas/, blog/) definem data-base="../" no <body>
const BASE = document.body.dataset.base || '';
const imgPath = (s) => `${BASE}assets/img/lojas/${s.img}`;
// miniaturas de 480px geradas pelo tools/build.js; a foto grande entra só em telas que precisam
const imgSet = (s) => `${imgPath(s).replace('capas/', 'capas/mini/')} 480w, ${imgPath(s)} 1000w`;
const storeUrl = (s) => `${BASE}lojas/${s.slug}.html`;
const bySlug = (slug) => STORES.find((s) => s.slug === slug);
const catLabel = (s) => s.cats.map((c) => CATS[c]).join(' · ');

/* ---------- Menu: barra no topo; vira painel no celular ---------- */
const sb = $('.sb');
const toggle = $('.sb__toggle');
const isOpen = () => sb.hasAttribute('data-open');
const setMenu = (open) => {
  sb.toggleAttribute('data-open', open);
  toggle.setAttribute('aria-expanded', open);
  toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  document.body.classList.toggle('menu-open', open);
};
toggle.addEventListener('click', () => setMenu(!isOpen()));
$('.sb__panel').addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { setMenu(false); toggle.focus(); } });
matchMedia('(min-width: 1101px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
// o menu ganha fundo verde depois que a abertura começa a sair da tela
const onScrollNav = () => sb.toggleAttribute('data-scrolled', scrollY > 40);
addEventListener('scroll', onScrollNav, { passive: true });
onScrollNav();

// página atual no menu
const here = location.pathname.includes('/blog/') ? '#acontece' : location.pathname.includes('/lojas/') ? '#vitrine' : null;
if (here) $$('#menu a').forEach((a) => { if (a.getAttribute('href').includes(here)) a.setAttribute('aria-current', 'page'); });
// na home, marca a seção que está na tela
const homeLinks = $$('#menu a[href^="#"]');
if (homeLinks.length) {
  const spy = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    homeLinks.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  homeLinks.forEach((a) => { const t = document.getElementById(a.getAttribute('href').slice(1)); if (t) spy.observe(t); });
}

/* ---------- Status aberto/fechado (horário de Fortaleza) ---------- */
const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Fortaleza' }));
if ($('#year')) $('#year').textContent = now.getFullYear();
const status = $('.status-card');
if (status) {
  const day = now.getDay();
  const mins = now.getHours() * 60 + now.getMinutes();
  const openAt = day === 0 ? 11 * 60 : 9 * 60;
  const open = mins >= openAt && mins < 21 * 60;
  status.toggleAttribute('data-closed', !open);
  $('#status-text').textContent = open ? 'Aberto agora' : 'Fechado agora';
  const tomorrow = (day + 1) % 7;
  $('#status-hours').textContent = open ? 'até 21h'
    : mins < openAt ? `abre às ${day === 0 ? '11h' : '9h'}` : `abre amanhã às ${tomorrow === 0 ? '11h' : '9h'}`;
}

/* ---------- Abertura: troca de foto a cada 6s, busca e atalhos ---------- */
const stage = $('.stage');
if (stage) {
  const slides = $$('.stage__slide', stage);
  const dots = $('#stage-dots');
  dots.innerHTML = slides.map((s, k) => `<button type="button" aria-label="Foto ${k + 1}: ${bySlug(s.dataset.store).name}"><span></span></button>`).join('');
  const dotBtns = $$('button', dots);
  let i = 0;
  let timer;
  // as fotos 2 e 3 só baixam depois que a página carregou, para não disputar a rede com a primeira
  const loadSlide = (s) => $$('[data-srcset], [data-src]', s).forEach((el) => {
    if (el.dataset.srcset) { el.srcset = el.dataset.srcset; delete el.dataset.srcset; }
    if (el.dataset.src) { el.src = el.dataset.src; delete el.dataset.src; }
  });
  addEventListener('load', () => setTimeout(() => slides.forEach(loadSlide), 2500));
  const show = (n) => {
    i = (n + slides.length) % slides.length;
    loadSlide(slides[i]);
    slides.forEach((s, k) => s.classList.toggle('is-on', k === i));
    dotBtns.forEach((b, k) => {
      b.removeAttribute('aria-current');
      void b.offsetWidth; // reinicia a barrinha
      if (k === i) b.setAttribute('aria-current', 'true');
    });
    const s = bySlug(slides[i].dataset.store);
    $('#stage-name').textContent = s.name;
    $('#stage-cat').textContent = catLabel(s);
    document.dispatchEvent(new CustomEvent('stage:change'));
    $('#stage-now').href = storeUrl(s);
    clearTimeout(timer);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setTimeout(() => show(i + 1), 6000);
  };
  dotBtns.forEach((b, k) => b.addEventListener('click', () => show(k)));
  show(0);

  // atalhos por categoria: filtram a vitrine e descem até ela
  // (os botões já vêm no HTML, para o título não se mexer enquanto o script carrega)
  const goVitrine = () => $('#vitrine').scrollIntoView({ behavior: 'smooth' });
  $('#finder-chips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    const search = $('#store-search');
    if (search.value) { search.value = ''; search.dispatchEvent(new Event('input')); }
    $(`#filters [data-filter="${b.dataset.go}"]`)?.click();
    goVitrine();
  });
  // busca: leva o texto para a busca da vitrine
  $('#finder').addEventListener('submit', (e) => {
    e.preventDefault();
    $('#filters [data-filter="all"]')?.click();
    const search = $('#store-search');
    search.value = $('#finder-q').value;
    search.dispatchEvent(new Event('input'));
    goVitrine();
  });
}

/* ---------- Vitrine: cards, filtros e busca ---------- */
const mosaic = $('#stores');
if (mosaic) {
  const norm = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const sorted = [...STORES].sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  const second = (s) => (matchMedia('(hover: hover)').matches && typeof GALLERY !== 'undefined' && GALLERY[s.slug] && GALLERY[s.slug][0]) || null;
  mosaic.innerHTML = sorted.map((s) => {
    const b = second(s);
    return `
    <li class="tile" data-cats="${s.cats.join(' ')}" data-text="${norm(s.name + ' ' + catLabel(s))}">
      <button type="button" class="tile__photo" data-ficha="${s.slug}" aria-label="Ver fotos da ${s.name}">
        <img class="tile__a" src="${imgPath(s)}" srcset="${imgSet(s)}" sizes="(max-width: 860px) 46vw, (max-width: 1100px) 31vw, 19vw" alt="" loading="lazy" decoding="async">
        ${b ? `<img class="tile__b" src="${BASE}assets/img/lojas/${b}" alt="" loading="lazy">` : ''}
        <span class="tile__more">Ver fotos +</span>
      </button>
      <div class="tile__body">
        <small>${catLabel(s)}</small>
        <h3><a href="${storeUrl(s)}">${s.name}</a></h3>
        <p>${s.short || s.desc}</p>
        <a class="tile__link" href="${storeUrl(s)}">Página da loja →</a>
      </div>
    </li>`;
  }).join('');

  const count = (k) => STORES.filter((s) => s.cats.includes(k)).length;
  const filters = $('#filters');
  filters.innerHTML = [['all', 'Todas', STORES.length], ...Object.keys(CATS).map((k) => [k, CATS[k], count(k)])]
    .map(([k, v, n], idx) => `<button class="tab" role="tab" aria-selected="${idx === 0}" data-filter="${k}">${v}<sup>${n}</sup></button>`).join('');

  const search = $('#store-search');
  const more = $('#stores-more');
  let cat = 'all';
  let expanded = false;
  // sem filtro nem busca, mostra só duas linhas de cards; o botão abre o resto
  const cols = () => getComputedStyle(mosaic).gridTemplateColumns.split(' ').length;
  const apply = () => {
    const q = norm(search.value.trim());
    const limit = expanded || cat !== 'all' || q ? Infinity : cols() * 2;
    let matches = 0;
    $$('.tile', mosaic).forEach((t) => {
      const ok = (cat === 'all' || t.dataset.cats.split(' ').includes(cat)) && (!q || t.dataset.text.includes(q));
      if (ok) matches += 1;
      t.hidden = !ok || matches > limit;
    });
    $('#dir-empty').hidden = matches > 0;
    more.hidden = matches <= limit;
    more.textContent = `Ver todas as ${STORES.length} lojas`;
    document.dispatchEvent(new CustomEvent('vitrine:change'));
  };
  more.addEventListener('click', () => { expanded = true; apply(); });
  let lastCols = cols();
  addEventListener('resize', () => { if (cols() !== lastCols) { lastCols = cols(); apply(); } });
  filters.addEventListener('click', (e) => {
    const b = e.target.closest('.tab');
    if (!b) return;
    cat = b.dataset.filter;
    $$('.tab', filters).forEach((x) => x.setAttribute('aria-selected', x === b));
    apply();
  });
  search.addEventListener('input', apply);
  apply();
}

/* ---------- Ficha rápida da loja ---------- */
const ficha = $('#ficha');
if (ficha) {
  const big = $('#ficha-img');
  const open = (slug) => {
    const s = bySlug(slug);
    const photos = [s.img, ...((typeof GALLERY !== 'undefined' && GALLERY[slug]) || [])].map((p) => `${BASE}assets/img/lojas/${p}`);
    big.src = photos[0];
    big.alt = `Foto da ${s.name}`;
    $('#ficha-thumbs').innerHTML = photos.length > 1
      ? photos.map((p, k) => `<button type="button" data-src="${p}" aria-label="Foto ${k + 1}"${k === 0 ? ' aria-current="true"' : ''}><img src="${p}" alt="" loading="lazy"></button>`).join('')
      : '';
    $('#ficha-cat').textContent = catLabel(s);
    $('#ficha-name').textContent = s.name;
    $('#ficha-desc').textContent = s.desc;
    const info = Object.entries(s.info || {});
    const addr = (s.info && s.info['Endereço']) || 'Av. Desembargador Moreira, 1011';
    $('#ficha-facts').innerHTML = [
      ['Onde', addr],
      ...info.filter(([k]) => k !== 'Endereço' && k !== 'E-mail'),
      ['Horário', 'Seg a sáb 9h–21h · Dom 11h–21h'],
    ].map(([k, v]) => `<li><small>${k}</small><span>${v}</span></li>`).join('');
    $('#ficha-actions').innerHTML = `
      <a class="btn btn--dark" href="${storeUrl(s)}">Página da loja</a>
      ${s.wa ? `<a class="btn btn--outline" href="https://wa.me/${s.wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
      <a class="btn btn--outline" href="https://www.instagram.com/${s.ig}/" target="_blank" rel="noopener">@${s.ig}</a>`;
    ficha.showModal();
    document.body.classList.add('ficha-open');
  };
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-ficha]');
    if (t) open(t.dataset.ficha);
  });
  $('#ficha-thumbs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-src]');
    if (!b) return;
    big.src = b.dataset.src;
    $$('#ficha-thumbs button').forEach((x) => x.toggleAttribute('aria-current', x === b));
  });
  $('.ficha__close').addEventListener('click', () => ficha.close());
  ficha.addEventListener('click', (e) => { if (e.target === ficha) ficha.close(); }); // clique no fundo
  ficha.addEventListener('close', () => document.body.classList.remove('ficha-open'));
}

/* ---------- Restaurantes: trilho horizontal ---------- */
const FOOD = ['cabana-del-primo', 'geppos', 'misaki', 'le-pain-le-cafe', 'boali'];
const rail = $('#food');
if (rail) {
  rail.innerHTML = FOOD.map((slug, k) => {
    const s = bySlug(slug);
    return `<a class="dish" href="${storeUrl(s)}">
      <figure><img src="${imgPath(s)}" srcset="${imgSet(s)}" sizes="(max-width: 1000px) 240px, 24vw" alt="${s.name}" loading="lazy" decoding="async"></figure>
      <span class="dish__n">${String(k + 1).padStart(2, '0')}</span>
      <h3>${s.name}</h3><p>${s.short || catLabel(s)}</p>
    </a>`;
  }).join('');
  $$('[data-rail]').forEach((b) => b.addEventListener('click', () => {
    rail.scrollBy({ left: Number(b.dataset.rail) * rail.clientWidth * 0.8, behavior: 'smooth' });
  }));
}

/* ---------- Faixa de marcas: nomes das lojas correndo (lista duplicada para o loop não ter emenda) ---------- */
const brands = $('#brands');
if (brands) {
  const list = [...STORES].sort((a, b) => a.name.localeCompare(b.name, 'pt'))
    .map((s) => `<a href="${storeUrl(s)}">${s.name}</a>`).join('');
  brands.innerHTML = `<div class="brands__set">${list}</div><div class="brands__set" aria-hidden="true" inert>${list}</div>`;
}

/* ---------- Números do shopping ---------- */
const stats = $('#stats');
if (stats) {
  const food = STORES.filter((s) => s.cats.some((c) => c === 'gastronomia' || c === 'cafes')).length;
  stats.innerHTML = [
    [STORES.length, 'Lojas e serviços', '#vitrine'],
    [food, 'Restaurantes e cafés', '#gastronomia'],
    [7, 'Dias por semana', '#visite'],
    ['12<em>h</em>', 'Abertos por dia', '#visite'],
  ].map(([n, t, href]) => `<li><a href="${href}"><b>${n}</b><span>${t} <i>→</i></span></a></li>`).join('');
}

/* ---------- Acontece: cards passando devagar sozinhos, em loop; setas continuam funcionando ---------- */
const happen = $('#happen');
if (happen) {
  const SPEED = 28; // pixels por segundo
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pausedUntil = 0;
  let hovering = false;
  let visible = false;
  if (!reduced) {
    // duplica os cards para o loop não ter fim; as cópias ficam fora da leitura de tela e do Tab
    const originals = [...happen.children];
    originals.forEach((card) => {
      const copy = card.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelectorAll('a, button').forEach((el) => el.setAttribute('tabindex', '-1'));
      happen.append(copy);
    });
    happen.setAttribute('data-auto', '');
    let pos = happen.scrollLeft;
    let last = performance.now();
    // distância exata de um ciclo: do primeiro card até a cópia dele
    let cycle = 0;
    new ResizeObserver(() => { cycle = happen.children[originals.length].offsetLeft - originals[0].offsetLeft; }).observe(happen);
    let raf = 0; // o laço só existe enquanto o carrossel está na tela
    const tick = (now) => {
      const dt = Math.min(now - last, 100) / 1000;
      last = now;
      if (visible && !hovering && now > pausedUntil && !document.hidden) {
        if (Math.abs(happen.scrollLeft - pos) > 2) pos = happen.scrollLeft; // a pessoa arrastou
        pos += SPEED * dt;
        if (cycle && pos >= cycle) pos -= cycle;
        happen.scrollLeft = pos;
      } else {
        pos = happen.scrollLeft; // parado (mouse em cima, seta ou toque): só acompanha a posição
      }
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }).observe(happen);
    happen.addEventListener('focusin', () => { hovering = true; });
    happen.addEventListener('focusout', () => { hovering = false; });
    ['touchstart', 'wheel'].forEach((ev) => happen.addEventListener(ev, () => { pausedUntil = performance.now() + 3000; }, { passive: true }));
  }
  $$('[data-happen]').forEach((b) => b.addEventListener('click', () => {
    pausedUntil = performance.now() + 1200;
    const step = Number(b.dataset.happen) * happen.clientWidth * 0.8;
    if (!reduced && step < 0 && happen.scrollLeft + step < 0) {
      happen.scrollLeft += happen.children[happen.children.length / 2].offsetLeft - happen.children[0].offsetLeft;
    }
    happen.scrollBy({ left: step, behavior: 'smooth' });
  }));
}

/* ---------- Ao atualizar, começa do topo (o <head> já tira a #âncora da URL) ---------- */
if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  addEventListener('load', () => scrollTo({ top: 0, behavior: 'instant' }));
}

/* ---------- Voltar ao topo ---------- */
const up = document.createElement('button');
up.className = 'to-top';
up.type = 'button';
up.setAttribute('aria-label', 'Voltar ao topo');
up.textContent = '↑';
document.body.append(up);
up.addEventListener('click', () => { scrollTo({ top: 0 }); if (location.hash) history.replaceState(null, '', location.pathname); });
const updateUp = () => up.toggleAttribute('data-visible', scrollY > innerHeight * 0.8);
addEventListener('scroll', updateUp, { passive: true });
updateUp();

/* ---------- Mapa: o Google não se redesenha quando o espaço muda; recarrega se a largura mudar bastante ---------- */
$$('iframe.map').forEach((f) => {
  let w = f.offsetWidth;
  let t;
  new ResizeObserver(() => {
    clearTimeout(t);
    t = setTimeout(() => {
      const nw = f.offsetWidth;
      if (nw && Math.abs(nw - w) > 60) { w = nw; f.src = f.src; }
    }, 400);
  }).observe(f);
});
