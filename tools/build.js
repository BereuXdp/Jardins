// Gera as páginas das lojas e do blog a partir de assets/js/data.js e data/posts.json.
// Uso: node tools/build.js
// O cabeçalho e o rodapé são copiados do index.html, então mexa neles só lá.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const { CATS, STORES } = require(path.join(ROOT, 'assets/js/data.js'));
const POSTS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/posts.json'), 'utf8'))
  .sort((a, b) => b.date.localeCompare(a.date));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const fmtDate = (d) => { const [y, m, dd] = d.split('-'); return `${+dd} de ${MESES[m - 1]} de ${y}`; };
const MAPS = 'https://maps.google.com/?q=Jardins+Open+Mall,+Av.+Desembargador+Moreira,+1011,+Fortaleza';

/* ---------- Partes compartilhadas, tiradas do index.html ---------- */
const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const slice = (from, to) => { const a = index.indexOf(from); return index.slice(a, index.indexOf(to, a) + to.length); };
// links da home viram ../index.html#secao e caminhos de assets ganham ../
const relink = (html) => html
  .replace(/href="#([^"]*)"/g, (_, id) => `href="../index.html${id && id !== 'topo' ? '#' + id : ''}"`)
  .replace(/(src|href)="(assets|blog|lojas)\//g, '$1="../$2/');
const HEADER = relink(slice('<header class="sb"', '</header>'));
const FOOTER = relink(slice('<footer class="footer">', '</footer>'));

const page = ({ title, description, body, image }) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#faf8f4">
<title>${esc(title)} | Jardins Open Mall</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${image ? `<meta property="og:image" content="${esc(image)}">\n` : ''}<link rel="icon" href="../assets/img/favicon.png">
<link rel="preload" href="../assets/fonts/cormorant-garamond-italic-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="../assets/fonts/cormorant-garamond-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="../assets/fonts/jost-300.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../assets/css/style.css">
<script>
  // ao atualizar a página, volta sempre para o topo: não restaura a rolagem nem pula para a #âncora da URL
  history.scrollRestoration = 'manual';
  var navEntry = performance.getEntriesByType('navigation')[0];
  if (navEntry && navEntry.type === 'reload' && location.hash) history.replaceState(null, '', location.pathname + location.search);
  // liga o layout animado antes do primeiro paint (evita texto piscando e seções mudando de altura);
  // o motion.js desliga se o Motion não carregar, e este timeout cobre um CDN que não responde
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('has-motion');
    setTimeout(function () { if (!window.Motion) document.documentElement.classList.remove('has-motion'); }, 5000);
  }
</script>
</head>
<body data-base="../">

${HEADER}

<main>
${body}
</main>

${FOOTER}

<script defer src="../assets/js/data.js"></script>
<script defer src="../assets/js/main.js"></script>
<script defer src="../assets/js/vendor/motion-15.0.3.min.js"></script>
<script defer src="../assets/js/motion.js"></script>
</body>
</html>
`;

const write = (rel, html) => {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
};

/* ---------- Lojas ---------- */
// galeria de cada loja também vai para o navegador (ficha rápida da vitrine na home)
const galleryFor = (slug) => {
  const dir = path.join(ROOT, 'assets/img/lojas', slug);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort((a, b) => parseInt(a) - parseInt(b)).map((f) => `${slug}/${f}`);
};
write('assets/js/gallery.js', '// Gerado por tools/build.js: fotos da galeria de cada loja (caminhos dentro de assets/img/lojas/).\nconst GALLERY = ' +
  JSON.stringify(Object.fromEntries(STORES.map((s) => [s.slug, galleryFor(s.slug)])), null, 0) + ';\n');

const gallery = (s) => {
  const dir = path.join(ROOT, 'assets/img/lojas', s.slug);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
    .sort((a, b) => parseInt(a) - parseInt(b))
    .map((f) => `../assets/img/lojas/${s.slug}/${f}`);
};

const storeCard = (s) => `
      <a class="store" href="${s.slug}.html">
        <img src="../assets/img/lojas/${s.img.replace('capas/', 'capas/mini/')}" alt="" loading="lazy">
        <span><b>${esc(s.name)}</b><small>${CATS[s.cats[0]]}</small></span>
      </a>`;

const related = (s) => {
  const same = STORES.filter((o) => o !== s && o.cats.some((c) => s.cats.includes(c)));
  const rest = STORES.filter((o) => o !== s && !same.includes(o));
  return [...same, ...rest].slice(0, 4);
};

for (const s of STORES) {
  const imgs = gallery(s);
  const info = Object.entries(s.info || {});
  const i = STORES.indexOf(s);
  const prev = STORES[(i - 1 + STORES.length) % STORES.length];
  const next = STORES[(i + 1) % STORES.length];

  const strip = imgs.slice(0, imgs.length >= 6 ? 6 : imgs.length >= 4 ? 4 : imgs.length >= 3 ? 3 : imgs.length);
  const addr = (s.info && s.info['Endereço']) || 'Av. Desembargador Moreira, 1011';
  const body = `
  <section class="wrap store-head">
    <a class="crumb" href="../index.html#lojas">← Todas as lojas</a>
    <div>
      <h1>${esc(s.name)}</h1>
      <div class="tags">${s.cats.map((c) => `<span class="tag">${CATS[c]}</span>`).join('')}</div>
    </div>
    <p class="lead">${esc(s.desc)}</p>
  </section>

  <section class="wrap lb" aria-label="Fotos e informações da ${esc(s.name)}">
    <img class="lb__cover" fetchpriority="high" src="../assets/img/lojas/${s.img}" srcset="../assets/img/lojas/${s.img.replace('capas/', 'capas/mini/').replace('.webp', '-720.webp')} 720w, ../assets/img/lojas/${s.img} 1000w" sizes="(max-width: 860px) 92vw, 50vw" alt="Fachada da ${esc(s.name)} no Jardins Open Mall">
    <div class="lb__info">
      <p class="label label--light">Informações</p>
      <ul class="list">
        <li><strong>Onde</strong><span>${esc(addr)}, Aldeota</span></li>
        ${info.filter(([k]) => k !== 'Endereço').map(([k, v]) => `<li><strong>${esc(k)}</strong><span>${k === 'E-mail' ? `<a href="mailto:${esc(v)}">${esc(v)}</a>` : esc(v)}</span></li>`).join('\n        ')}
        <li><strong>Horário do Jardins</strong><span>Seg a sáb 9h–21h · Dom 11h–21h</span></li>
        <li><strong>Instagram</strong><span><a href="https://www.instagram.com/${s.ig}/" target="_blank" rel="noopener">@${esc(s.ig)}</a></span></li>
      </ul>
      <div class="row">
        ${s.wa ? `<a class="btn btn--light" href="https://wa.me/${s.wa}" target="_blank" rel="noopener">Falar no WhatsApp</a>` : ''}
        <a class="btn btn--ghost" href="${MAPS}" target="_blank" rel="noopener">Como chegar</a>
      </div>
    </div>
  </section>
${strip.length ? `
  <section class="wrap lb-strip" style="--n:${strip.length > 4 ? 3 : strip.length}" aria-label="Mais fotos da ${esc(s.name)}">
    ${strip.map((src) => `<img src="${src}" alt="" loading="lazy">`).join('\n    ')}
  </section>
` : ''}
  <section class="section wrap about">
    <p class="label">Sobre a loja</p>
    <div class="about__text">
      ${s.about.map((p) => `<p>${esc(p)}</p>`).join('\n      ')}
    </div>
  </section>

  <section class="section section--bone">
    <div class="wrap">
      <div class="head">
        <h2>Você também vai gostar</h2>
        <div class="row">
          <a class="btn btn--outline btn--sm" href="${prev.slug}.html">← ${esc(prev.name)}</a>
          <a class="btn btn--outline btn--sm" href="${next.slug}.html">${esc(next.name)} →</a>
        </div>
      </div>
      <div class="stores">${related(s).map(storeCard).join('')}
      </div>
    </div>
  </section>`;

  write(`lojas/${s.slug}.html`, page({ title: s.name, description: s.desc, body, image: `../assets/img/lojas/${s.img}` }));
}

/* ---------- Blog ---------- */
// miniaturas: criadas com o ffmpeg quando faltam (cards não precisam da foto inteira)
const mini = (from, to, width) => {
  const src = path.join(ROOT, from);
  const out = path.join(ROOT, to);
  if (!fs.existsSync(out)) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const r = require('child_process').spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-vf', `scale='min(${width},iw)':-2`, '-quality', '72', out]);
    if (r.status !== 0) { console.warn('sem miniatura (ffmpeg):', from); fs.copyFileSync(src, out); }
  }
  return to;
};
STORES.forEach((s) => mini(`assets/img/lojas/${s.img}`, `assets/img/lojas/${s.img.replace('capas/', 'capas/mini/')}`, 480));
STORES.forEach((s) => mini(`assets/img/lojas/${s.img}`, `assets/img/lojas/${s.img.replace('capas/', 'capas/mini/').replace('.webp', '-720.webp')}`, 720));
const postMini = (p) => '../' + mini(`assets/img/blog/${p.slug}/0.jpg`, `assets/img/blog/${p.slug}/mini.webp`, 720);
const postImg = (p, n) => `../assets/img/blog/${p.slug}/${n}.jpg`;
const postCard = (p, base = '') => `
      <a class="post" href="${base}${p.slug}.html">
        <img src="${postMini(p)}" alt="" loading="lazy">
        <span class="tag">${esc(p.cat)}</span>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.excerpt)}</p>
      </a>`;

// card do carrossel "Acontece no Jardins" da home
const eventCard = (p) => `
      <a class="event" href="blog/${p.slug}.html">
        <figure><img src="${postMini(p)}" alt="" loading="lazy"><span class="event__status">Do blog</span></figure>
        <small>${esc(p.cat)} · ${fmtDate(p.date)}</small>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.excerpt)}</p>
        <span class="event__more">Explorar <i>→</i></span>
      </a>`;

const blogBody = `
  <section class="section wrap blog-head">
    <p class="eyebrow eyebrow--gold">Blog do Jardins</p>
    <h1 class="display-xl">Histórias,<br><em>dicas e sabores</em></h1>
    <p class="lead">Novidades das lojas, roteiros gastronômicos e o que acontece no shopping mais charmoso da cidade.</p>
  </section>

  <section class="wrap">
    <a class="feature-post" href="${POSTS[0].slug}.html">
      <img src="${postImg(POSTS[0], 0)}" alt="">
      <div>
        <span class="tag">${esc(POSTS[0].cat)}</span>
        <h2 class="display">${esc(POSTS[0].title)}</h2>
        <p>${esc(POSTS[0].excerpt)}</p>
        <span class="btn btn--gold">Ler post</span>
      </div>
    </a>
  </section>

  <section class="section wrap">
    <div class="posts">${POSTS.slice(1).map((p) => postCard(p)).join('')}
    </div>
  </section>`;

write('blog/index.html', page({ title: 'Blog', description: 'Novidades, roteiros e dicas do Jardins Open Mall.', body: blogBody }));

for (const p of POSTS) {
  const blocks = p.body.map(([type, v]) => {
    if (type === 'img') return `<img src="${postImg(p, v)}" alt="" loading="lazy">`;
    return `<${type}>${esc(v)}</${type}>`;
  }).join('\n      ');
  const others = POSTS.filter((o) => o !== p).slice(0, 3);

  const body = `
  <article class="article">
    <header class="article__head wrap">
      <a class="crumb crumb--dark" href="index.html">← Blog do Jardins</a>
      <div class="row"><span class="tag">${esc(p.cat)}</span><time datetime="${p.date}">${fmtDate(p.date)}</time></div>
      <h1 class="display">${esc(p.title)}</h1>
    </header>
    <img class="article__cover" src="${postImg(p, 0)}" alt="">
    <div class="article__body">
      ${blocks}
    </div>
  </article>

  <section class="section wrap">
    <div class="split"><h2 class="display">Leia <em>também</em></h2><a class="btn btn--outline" href="index.html">Todos os posts</a></div>
    <div class="posts">${others.map((o) => postCard(o)).join('')}
    </div>
  </section>`;

  write(`blog/${p.slug}.html`, page({ title: p.title, description: p.excerpt, body, image: postImg(p, 0) }));
}

/* ---------- Home: últimos posts ---------- */
const START = '<!-- posts:start -->';
const END = '<!-- posts:end -->';
if (index.includes(START)) {
  const cards = POSTS.slice(0, 5).map((p) => eventCard(p).replace(/\.\.\/assets/g, 'assets')).join('');
  const updated = index.replace(new RegExp(`${START}[\\s\\S]*?${END}`), `${START}${cards}\n      ${END}`);
  fs.writeFileSync(path.join(ROOT, 'index.html'), updated);
}

console.log(`${STORES.length} lojas, ${POSTS.length} posts gerados.`);
