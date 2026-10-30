// Animações com anime.js v4 (https://animejs.com), carregado via CDN como global `anime`.
// Entrada do hero em timeline, cards em cascata quando entram na tela, foto dentro do título
// que se abre, parallax suave e o ✳ girando devagar.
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

  // Quebra o texto em palavras (preservando <br> e elementos internos) para animar uma a uma.
  const splitWords = (el) => {
    const words = [];
    [...el.childNodes].forEach((node) => {
      if (node.nodeType !== 3) { if (node.nodeName !== 'BR') words.push(node); return; }
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        const span = document.createElement('span');
        span.className = 'word';
        span.style.display = 'inline-block';
        span.textContent = part;
        frag.append(span);
        words.push(span);
      });
      node.replaceWith(frag);
    });
    return words;
  };

  // Esconde já e revela em cascata quando o grupo entra na tela.
  const reveal = (selector, { y = 36, delay = 70, duration = 1100, scale } = {}) => {
    const groups = new Map();
    $$(selector).forEach((el) => {
      const parent = el.parentElement;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push(el);
      utils.set(el, { opacity: 0, y, ...(scale ? { scale } : {}) });
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        animate(groups.get(en.target), {
          opacity: 1, y: 0, ...(scale ? { scale: 1 } : {}),
          duration, ease: EASE, delay: stagger(delay),
        });
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    groups.forEach((_, parent) => io.observe(parent));
  };

  /* ---------- Hero: timeline de entrada ---------- */
  const hero = document.querySelector('.hero__card');
  if (hero) {
    const title = hero.querySelector('h1');
    const words = splitWords(title);
    utils.set(words, { opacity: 0, y: 70, rotate: 4 });
    utils.set('.hero__content > *', { opacity: 1 }); // o CSS esconde até o JS assumir
    utils.set(['.hero__mark', '.hero__sub', '.hero__actions'], { opacity: 0, y: 24 });

    createTimeline({ defaults: { ease: EASE, duration: 1300 } })
      .add('.hero__bg', { scale: { from: 1.18, to: 1 }, duration: 2600, ease: 'outQuart' }, 0)
      .add('.hero__mark', { opacity: 1, y: 0, rotate: { from: -180, to: 0 }, duration: 1400 }, 150)
      .add(words, { opacity: 1, y: 0, rotate: 0, delay: stagger(70) }, 300)
      .add(['.hero__sub', '.hero__actions'], { opacity: 1, y: 0, delay: stagger(120) }, 800);

    // o ✳ gira devagar para sempre
    animate('.hero__mark', { rotate: '+=360', duration: 18000, ease: 'linear', loop: true, delay: 1600 });

    // parallax: a foto desce um pouco enquanto a página rola
    animate('.hero__bg', {
      y: ['0%', '12%'], ease: 'linear',
      autoplay: onScroll({ target: hero, enter: 'top top', leave: 'top bottom', sync: true }),
    });
  }

  /* ---------- Topo das páginas de loja / blog ---------- */
  if (document.querySelector('.page-hero__content')) {
    animate('.page-hero__content', { opacity: { from: 0, to: 1 }, y: { from: 40, to: 0 }, duration: 1200, ease: EASE, delay: 100 });
    animate('.page-hero__bg', { scale: { from: 1.15, to: 1 }, duration: 2400, ease: 'outQuart' });
  }

  /* ---------- Manifesto: palavras sobem e a foto dentro da frase se abre ---------- */
  const manifesto = document.querySelector('.manifesto .display');
  if (manifesto) {
    const pill = manifesto.querySelector('.inline-img');
    const words = splitWords(manifesto).filter((w) => w !== pill);
    utils.set(words, { opacity: 0, y: 40 });
    if (pill) utils.set(pill, { width: '0em', opacity: 0 });
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      const tl = createTimeline({ defaults: { ease: EASE, duration: 1100 } })
        .add(words, { opacity: 1, y: 0, delay: stagger(60) });
      if (pill) tl.add(pill, { width: '2em', opacity: 1, duration: 1200, ease: 'outElastic(1, .7)' }, 400);
    }, { rootMargin: '0px 0px -15% 0px' });
    io.observe(manifesto);
  }

  /* ---------- Entradas em cascata ---------- */
  reveal('.manifesto .lead, .newsletter', { y: 24, delay: 120 });
  reveal('.what__head > *', { y: 30, delay: 120 });
  reveal('.what__card', { y: 60, delay: 110, scale: 0.96 });
  reveal('.brands p, .brands li', { y: 16, delay: 50, duration: 900 });
  reveal('.usecases__text > :not(.usecases__list)', { y: 30, delay: 90 });
  reveal('.usecases__list li', { y: 16, delay: 60, duration: 900 });
  reveal('.usecases__card', { y: 60, scale: 0.96 });
  reveal('.split > *', { y: 24, delay: 100 });
  reveal('.dir__side', { y: 20 });
  reveal('.dir__row', { y: 30, delay: 35, duration: 900 });
  reveal('.dark__head > *', { y: 30, delay: 100 });
  reveal('.event', { y: 70, delay: 130, scale: 0.95 });
  reveal('.post', { y: 50, delay: 110 });
  reveal('.lojista__content > *', { y: 30, delay: 100 });
  reveal('.visit > div > *', { y: 24, delay: 80 });
  reveal('.map', { y: 30 });
  reveal('.gallery img', { y: 30, delay: 60, scale: 0.97 });
  reveal('.detail__text > *, .detail__aside, .blog-head > *, .feature-post, .article__head > *', { y: 30, delay: 80 });

  /* ---------- Foto da gastronomia: leve parallax e troca com zoom ---------- */
  const foodImg = document.getElementById('food-img');
  if (foodImg) {
    new MutationObserver(() => {
      animate(foodImg, { scale: { from: 1.06, to: 1 }, opacity: { from: 0, to: 1 }, duration: 900, ease: 'outQuart' });
    }).observe(foodImg, { attributes: true, attributeFilter: ['src'] });
  }

  /* ---------- Banner do lojista: a foto desliza com o scroll ---------- */
  const lojista = document.querySelector('.lojista');
  if (lojista) {
    utils.set('.lojista__bg', { scale: 1.15 });
    animate('.lojista__bg', {
      y: ['-6%', '6%'], ease: 'linear',
      autoplay: onScroll({ target: lojista, enter: 'bottom top', leave: 'top bottom', sync: true }),
    });
  }

  /* ---------- Busca e filtro de lojas: as que aparecem entram de novo ---------- */
  const replay = () => {
    const shown = $$('.dir__row:not([hidden])');
    animate(shown, { opacity: { from: 0, to: 1 }, y: { from: 16, to: 0 }, duration: 600, ease: 'outQuart', delay: stagger(25) });
  };
  document.getElementById('filters')?.addEventListener('click', (e) => { if (e.target.closest('.filter')) replay(); });

  /* ---------- Botões escuros: leve "salto" ao passar o mouse ---------- */
  if (matchMedia('(hover: hover)').matches) {
    $$('.btn--dark, .btn--light, .newsletter b').forEach((btn) => {
      btn.addEventListener('mouseenter', () => animate(btn, { scale: [1, 1.05, 1], duration: 500, ease: 'outBack' }));
    });
  }
})();
