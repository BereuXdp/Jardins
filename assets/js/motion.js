// Animações com Motion (https://motion.dev), carregado via CDN como global `Motion`.
// 1) Entradas no estilo do AnimateOnScroll do PrimeVue (https://primevue.dev/animateonscroll/):
//    cada grupo tem um efeito (fade, zoom, flip, deslizar da esquerda/direita) que roda quando entra na tela
//    e é desfeito quando sai, para animar de novo na próxima passagem, como o enterClass/leaveClass do PrimeVue.
// 2) Interações dos exemplos do Motion: barra de progresso da rolagem, título palavra por palavra,
//    parallax, cards que levantam e inclinam com o mouse, botões magnéticos e que "afundam" no clique.
(() => {
  const root = document.documentElement;
  // .has-motion já vem do <head>; sem Motion (CDN fora) ou com movimento reduzido, volta ao layout estático
  if (!window.Motion || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.remove('has-motion');
    return;
  }
  const { animate, scroll, inView, stagger, hover, press } = Motion;
  root.classList.add('has-motion');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const EASE = [0.22, 1, 0.36, 1];
  const SPRING = { type: 'spring', stiffness: 320, damping: 24 };
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Efeitos de entrada (equivalentes aos do PrimeVue) ---------- */
  const EFFECTS = {
    fadein: { opacity: 0 },
    fadeinup: { opacity: 0, y: 48 },
    fadeinleft: { opacity: 0, x: -64 },
    fadeinright: { opacity: 0, x: 64 },
    zoomin: { opacity: 0, scale: 0.86 },
    scalein: { opacity: 0, scale: 0.95, y: 16 },
    flipup: { opacity: 0, rotateX: 55, y: 30, transformPerspective: 900 },
  };
  const REST = { opacity: 1, x: 0, y: 0, scale: 1, rotateX: 0 };

  // Agrupa os elementos pelo pai: os irmãos entram em cascata quando o grupo aparece.
  const onScrollIn = (selector, effect, { delay = 0.08, duration = 0.9, repeat = true } = {}) => {
    const from = EFFECTS[effect];
    const groups = new Map();
    $$(selector).forEach((el) => {
      const parent = el.parentElement;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push(el);
      animate(el, from, { duration: 0 });
    });
    groups.forEach((els, parent) => {
      inView(parent, () => {
        const shown = els.filter((el) => !el.hidden);
        animate(shown, REST, { duration, ease: EASE, delay: stagger(delay) });
        // ao sair da tela, desfaz devagar (leaveClass) para animar de novo na volta
        return repeat ? () => animate(shown, { opacity: 0 }, { duration: 0.25 }).then(() => animate(shown, from, { duration: 0 })) : undefined;
      }, { amount: 0.15 });
    });
  };

  /* ---------- Barra de progresso da rolagem ---------- */
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  document.body.append(bar);
  scroll(animate(bar, { scaleX: [0, 1] }, { ease: 'linear' }));

  /* ---------- Abertura: título palavra por palavra, parallax ---------- */
  const stage = $('.stage');
  if (stage) {
    const h1 = $('h1', stage);
    // quebra o título em palavras mantendo o itálico do <em>
    const words = [];
    const split = (node, into) => {
      node.childNodes.forEach((n) => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { into.append(part); return; }
            const w = document.createElement('span');
            w.className = 'word';
            w.textContent = part;
            words.push(w);
            into.append(w);
          });
        } else {
          const clone = n.cloneNode(false);
          split(n, clone);
          into.append(clone);
        }
      });
    };
    const frag = document.createDocumentFragment();
    split(h1, frag);
    h1.textContent = '';
    h1.append(frag);
    h1.setAttribute('aria-label', h1.textContent);

    const parts = $$('.stage__text > *').filter((el) => el !== h1);
    animate(words, { opacity: 0, y: 40, filter: 'blur(10px)' }, { duration: 0 });
    animate(h1, { opacity: 1 }, { duration: 0 });
    animate(words, { opacity: 1, y: 0, filter: 'blur(0px)' }, { duration: 1, ease: EASE, delay: stagger(0.07, { startDelay: 0.25 }) });
    animate(parts, { opacity: [0, 1], y: [24, 0] }, { duration: 0.9, ease: EASE, delay: stagger(0.12, { startDelay: 0.7 }) });
    animate('.stage__bar', { opacity: [0, 1] }, { duration: 1, delay: 1.1 });
    $$('.finder__chips button').forEach((b, k) => animate(b, { opacity: [0, 1], scale: [0.8, 1] }, { ...SPRING, delay: 1.1 + k * 0.05 }));

    scroll(animate('.stage__slides', { y: ['0%', '14%'] }, { ease: 'linear' }), { target: stage, offset: ['start start', 'end start'] });
    scroll(animate('.stage__text', { opacity: [1, 0], y: [0, -80] }, { ease: 'linear' }), { target: stage, offset: ['start start', '60% start'] });
  }

  /* ---------- Nome da loja em cena: entra letra a letra a cada troca ---------- */
  const playName = () => {
    const name = $('#stage-name');
    if (!name) return;
    const text = name.textContent;
    name.setAttribute('aria-label', text);
    name.textContent = '';
    [...text].forEach((ch) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = ch === ' ' ? '\u00a0' : ch;
      name.append(s);
    });
    animate($$('.ch', name), { opacity: [0, 1], y: [18, 0], filter: ['blur(6px)', 'blur(0px)'] }, { duration: 0.6, ease: EASE, delay: stagger(0.03) });
    animate([$('#stage-cat'), $('.stage__go')], { opacity: [0, 1], x: [-10, 0] }, { duration: 0.5, delay: stagger(0.08, { startDelay: 0.25 }) });
  };
  document.addEventListener('stage:change', playName);

  /* ---------- Página da loja ---------- */
  const head = $$('.store-head > *');
  if (head.length) {
    animate(head, { opacity: [0, 1], y: [24, 0] }, { duration: 0.9, ease: EASE, delay: stagger(0.08, { startDelay: 0.1 }) });
    animate($$('.lb > *, .lb-strip > *'), { opacity: [0, 1], scale: [0.95, 1] }, { duration: 1, ease: EASE, delay: stagger(0.07, { startDelay: 0.3 }) });
  }
  if ($('.page-hero__content')) animate('.page-hero__content', { opacity: [0, 1], y: [30, 0] }, { duration: 1, ease: EASE });

  /* ---------- Entradas ao rolar ---------- */
  onScrollIn('.intro > *', 'fadeinup');
  onScrollIn('.bar', 'fadein', { repeat: false });
  onScrollIn('.tile', 'flipup', { delay: 0.06, repeat: false });
  onScrollIn('.spread__photos > *', 'zoomin', { delay: 0.12, duration: 1.1 });
  onScrollIn('.spread__text > *', 'fadeinright', { delay: 0.07 });
  onScrollIn('.rail-sec__head > *', 'fadeinleft');
  onScrollIn('.dish', 'fadeinright', { delay: 0.1 });
  onScrollIn('.happen__head > *', 'fadeinup');
  onScrollIn('.event', 'scalein', { delay: 0.08, repeat: false });
  onScrollIn('.visit-sec__info > *', 'fadeinleft', { delay: 0.06 });
  onScrollIn('.visit-sec .map', 'zoomin', { duration: 1.1 });
  onScrollIn('.blog-sec__head > *', 'fadeinup');
  onScrollIn('.post', 'flipup', { delay: 0.1 });
  onScrollIn('.stats li', 'zoomin', { delay: 0.1 });
  onScrollIn('.footer__big', 'fadeinup', { duration: 1.2 });
  onScrollIn('.head', 'fadeinup');
  onScrollIn('.about > *', 'fadeinup', { delay: 0.1 });
  onScrollIn('.store', 'flipup', { delay: 0.07, repeat: false });
  onScrollIn('.blog-head > *, .feature-post, .article__head > *', 'fadeinup', { delay: 0.08 });

  /* ---------- Parallax nas fotos grandes ---------- */
  $$('.spread__a, .lb__cover').forEach((img) => {
    scroll(animate(img, { scale: [1.14, 1] }, { ease: 'linear' }), { target: img, offset: ['start end', 'end start'] });
  });

  /* ---------- Cards levantam com o mouse; fotos das lojas inclinam em 3D ---------- */
  if (canHover) {
    $$('.dish, .post, .event, .tile').forEach((card) => {
      hover(card, () => {
        animate(card, { y: -8 }, SPRING);
        return () => animate(card, { y: 0 }, SPRING);
      });
    });
    $$('.tile__photo, .spread__photos img').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        animate(el, { rotateY: px * 10, rotateX: -py * 10, transformPerspective: 800 }, { type: 'spring', stiffness: 200, damping: 18 });
      });
      el.addEventListener('pointerleave', () => animate(el, { rotateY: 0, rotateX: 0 }, SPRING));
    });
    // botões magnéticos: puxam levemente na direção do mouse
    $$('.round, .btn--dark, .finder button, .sb__lojista').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        animate(b, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35 }, { type: 'spring', stiffness: 250, damping: 15 });
      });
      b.addEventListener('pointerleave', () => animate(b, { x: 0, y: 0 }, { type: 'spring', stiffness: 250, damping: 15 }));
    });
  }

  /* ---------- Botões e chips "afundam" no clique ---------- */
  press('.btn, .round, .tab, .finder button, .finder__chips button, .stage__dots button, .sb__lojista, .tile__photo', (el) => {
    animate(el, { scale: 0.94 }, { type: 'spring', stiffness: 500, damping: 25 });
    return () => animate(el, { scale: 1 }, { type: 'spring', stiffness: 500, damping: 18 });
  });

  /* ---------- Filtro e busca: o que aparece entra de novo ---------- */
  document.addEventListener('vitrine:change', () => {
    const visible = $$('.tile:not([hidden])');
    animate(visible, { opacity: [0, 1], rotateX: [40, 0], y: [24, 0], scale: [0.96, 1], transformPerspective: 900 }, { duration: 0.6, ease: EASE, delay: stagger(0.035) });
  });

  /* ---------- Ficha rápida: abre com mola ---------- */
  const ficha = document.getElementById('ficha');
  if (ficha) {
    new MutationObserver(() => {
      if (!ficha.open) return;
      animate(ficha, { opacity: [0, 1], y: [40, 0], scale: [0.96, 1] }, { type: 'spring', stiffness: 260, damping: 26 });
      animate($$('.ficha__body > *', ficha), { opacity: [0, 1], x: [24, 0] }, { duration: 0.6, ease: EASE, delay: stagger(0.05, { startDelay: 0.12 }) });
      animate($$('.ficha__thumbs button', ficha), { opacity: [0, 1], y: [12, 0] }, { duration: 0.4, delay: stagger(0.04, { startDelay: 0.2 }) });
    }).observe(ficha, { attributes: true, attributeFilter: ['open'] });
  }
})();
