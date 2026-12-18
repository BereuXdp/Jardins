// Animações com anime.js v4 (https://animejs.com), carregado via CDN como global `anime`.
// Estilo galeria: entradas curtas e discretas. Hero em timeline, cards em cascata quando entram
// na tela, mosaico da loja montando foto a foto e parallax leve nas fotos grandes.
(() => {
  // .has-motion já vem do <head>; sem anime.js (CDN fora) ou com movimento reduzido, volta ao layout estático
  if (!window.anime || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.remove('has-motion');
    return;
  }
  const { animate, createTimeline, stagger, utils, onScroll } = anime;
  document.documentElement.classList.add('has-motion');
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const EASE = 'outExpo';

  // Esconde já e revela em cascata quando o grupo entra na tela.
  const reveal = (selector, { y = 28, delay = 60, duration = 1000 } = {}) => {
    const groups = new Map();
    $$(selector).forEach((el) => {
      const parent = el.parentElement;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push(el);
      utils.set(el, { opacity: 0, y });
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        animate(groups.get(en.target), { opacity: 1, y: 0, duration, ease: EASE, delay: stagger(delay) });
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    groups.forEach((_, parent) => io.observe(parent));
  };

  /* ---------- Palco ---------- */
  const stage = document.querySelector('.stage');
  if (stage) {
    const parts = $$('.stage__text > *');
    const h1 = stage.querySelector('h1');
    utils.set(parts, { opacity: 0, y: 40 });
    utils.set('.stage__bar', { opacity: 0 });
    createTimeline({ defaults: { ease: EASE, duration: 1400 } })
      .add(parts, { opacity: 1, y: 0, delay: stagger(140) }, 200)
      .add('.stage__bar', { opacity: 1, duration: 1000 }, 700);
    animate('.stage__slides', {
      y: ['0%', '12%'], ease: 'linear',
      autoplay: onScroll({ target: stage, enter: 'top top', leave: 'top bottom', sync: true }),
    });
    animate(h1, {
      opacity: [1, 0], y: [0, -60], ease: 'linear',
      autoplay: onScroll({ target: stage, enter: 'top top', leave: 'center top', sync: true }),
    });
  }

  /* ---------- Página da loja ---------- */
  const head = $$('.store-head > *');
  if (head.length) {
    utils.set(head, { opacity: 0, y: 24 });
    animate(head, { opacity: 1, y: 0, duration: 1000, ease: EASE, delay: stagger(80, { start: 100 }) });
    const tiles = $$('.lb > *, .lb-strip > *');
    utils.set(tiles, { opacity: 0, scale: 0.97 });
    animate(tiles, { opacity: 1, scale: 1, duration: 1100, ease: 'outQuart', delay: stagger(70, { start: 300 }) });
  }
  if (document.querySelector('.page-hero__content')) {
    animate('.page-hero__content', { opacity: { from: 0, to: 1 }, y: { from: 30, to: 0 }, duration: 1000, ease: EASE });
  }

  /* ---------- Entradas em cascata ---------- */
  reveal('.intro > *', { y: 30, delay: 90 });
  reveal('.tile', { y: 50, delay: 60, duration: 1200 });
  reveal('.spread__photos > *', { y: 60, delay: 120, duration: 1300 });
  reveal('.spread__text > *', { y: 24, delay: 70 });
  reveal('.rail-sec__head > *', { y: 24 });
  reveal('.dish', { y: 40, delay: 80 });
  reveal('.visit-sec__info > *', { y: 22, delay: 60 });
  reveal('.post', { y: 36, delay: 90 });
  reveal('.stats li', { y: 24, delay: 90 });
  reveal('.happen__head > *', { y: 24 });
  reveal('.event', { y: 40, delay: 90 });
  reveal('.footer__big', { y: 40 });
  reveal('.head');
  reveal('.about > *', { y: 24, delay: 100 });
  reveal('.store', { y: 30, delay: 70 });
  reveal('.blog-head > *, .feature-post, .article__head > *', { y: 24, delay: 80 });

  /* ---------- Fotos grandes com parallax leve ---------- */
  $$('.spread__a, .lb__cover').forEach((img) => {
    animate(img, { scale: [1.12, 1], ease: 'linear', autoplay: onScroll({ target: img, enter: 'bottom top', leave: 'top bottom', sync: true }) });
  });

  /* ---------- Filtro e busca: o que aparece entra de novo ---------- */
  document.addEventListener('vitrine:change', () => {
    const visible = $$('.tile:not([hidden])');
    animate(visible, { opacity: { from: 0, to: 1 }, y: { from: 24, to: 0 }, duration: 700, ease: 'outQuart', delay: stagger(35) });
  });

  /* ---------- Ficha rápida: abre deslizando ---------- */
  const ficha = document.getElementById('ficha');
  if (ficha) {
    new MutationObserver(() => {
      if (!ficha.open) return;
      animate(ficha, { opacity: { from: 0, to: 1 }, y: { from: 30, to: 0 }, duration: 600, ease: 'outQuart' });
      animate($$('.ficha__body > *', ficha), { opacity: { from: 0, to: 1 }, x: { from: 20, to: 0 }, duration: 700, ease: EASE, delay: stagger(50, { start: 120 }) });
    }).observe(ficha, { attributes: true, attributeFilter: ['open'] });
  }
})();
