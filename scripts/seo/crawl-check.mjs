#!/usr/bin/env node
/**
 * Porte SEO : explore le site comme un robot IA (GPTBot, sans JavaScript) et échoue si une page indexable
 * n'a pas de titre, de description ou d'URL canonique. Vérifie aussi robots.txt, sitemap.xml (index + sections) et llms.txt.
 * Usage : BASE=http://localhost:3000 MAX=150 node scripts/seo/crawl-check.mjs
 */
const BASE = process.env.BASE ?? 'http://localhost:3000';
const MAX = Number(process.env.MAX ?? 150);
const UA = 'Mozilla/5.0 (compatible; GPTBot/1.1; +https://openai.com/gptbot)';
const PRIVATE = /^\/(espace|connexion|inscription|mot-de-passe|api|paiement|_next|admin)|\/publier$|^\/supply\/(panier|commande|suivi)|\.(png|jpe?g|svg|ico|webp|xml|txt)$/;
const decode = (t) => t.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const get = (h, re) => (h.match(re) ?? [])[1] ?? null;
const fetchText = async (p) => {
  const r = await fetch(BASE + p, { headers: { 'user-agent': UA }, redirect: 'manual', signal: AbortSignal.timeout(120000) });
  return { status: r.status, type: r.headers.get('content-type') ?? '', text: await r.text() };
};
let fail = 0;
const bad = (msg) => { fail++; console.log(`✗ ${msg}`); };

// 1. Fichiers pour robots
const robots = await fetchText('/robots.txt');
if (robots.status !== 200) bad(`robots.txt ${robots.status}`);
for (const must of ['User-Agent: *', 'GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'Disallow: /espace', 'Sitemap: ']) if (!robots.text.includes(must)) bad(`robots.txt sans « ${must} »`);
if (/Disallow: \/\s*$/m.test(robots.text)) bad('robots.txt bloque tout le site');
const index = await fetchText('/sitemap.xml');
if (index.status !== 200 || !index.text.includes('<sitemapindex')) bad(`sitemap.xml ${index.status} (index attendu)`);
const sectionUrls = [...index.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const sitemapPaths = [];
for (const s of sectionUrls) {
  const r = await fetchText(s);
  // Chemin + paramètres : les pages catégories Supply sont des URL à paramètre (/supply?categorie=gants)
  const locs = [...r.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => { const u = new URL(decode(m[1])); return u.pathname + u.search; });
  if (r.status !== 200 || !r.text.startsWith('<?xml') || !r.text.includes('<urlset')) bad(`${s} ${r.status} invalide`);
  if (locs.length > 50000) bad(`${s} dépasse 50 000 URL`);
  sitemapPaths.push(...locs);
  console.log(`  ${s} : ${locs.length} URL`);
}
for (const f of ['/llms.txt', '/llms-full.txt']) {
  const r = await fetchText(f);
  if (r.status !== 200 || !r.text.startsWith('# ') || !r.text.includes('\n> ') || !r.type.startsWith('text/plain')) bad(`${f} ${r.status} format llms.txt invalide`);
}

// 2. Exploration : pages fixes + plan du site + liens internes
const seen = new Set();
const queue = ['/', ...new Set([...sitemapPaths.slice(0, 60), ...sitemapPaths.filter((p) => p.includes('?'))])];
const rows = [];
while (queue.length && seen.size < MAX) {
  const path = queue.shift();
  if (seen.has(path) || PRIVATE.test(path)) continue;
  seen.add(path);
  let r;
  try { r = await fetchText(path); } catch (e) { bad(`${path} : ${e.message}`); continue; }
  if (r.status >= 300 && r.status < 400) continue;
  const head = r.text.slice(0, Math.max(r.text.indexOf('</head>'), 0) || 30000);
  const title = get(head, /<title>([^<]*)<\/title>/);
  const desc = get(head, /<meta name="description" content="([^"]*)"/);
  const canonical = get(head, /<link rel="canonical" href="([^"]*)"/);
  const robotsMeta = get(head, /<meta name="robots" content="([^"]*)"/) ?? '';
  const indexable = r.status === 200 && !/noindex/.test(robotsMeta);
  const h1 = (r.text.match(/<h1[\s>]/g) ?? []).length;
  if (r.status === 404 && sitemapPaths.includes(path)) bad(`${path} est dans le plan du site mais répond 404`);
  if (r.status === 404) bad(`${path} : lien interne mort (404)`);
  if (r.status >= 500) bad(`${path} : erreur ${r.status}`);
  if (indexable) {
    if (!title) bad(`${path} : indexable sans <title> dans le <head>`);
    if (!desc) bad(`${path} : indexable sans meta description`);
    if (!canonical) bad(`${path} : indexable sans canonical`);
    if (h1 !== 1) console.log(`  ⚠ ${path} : ${h1} balise(s) h1`);
    // Longueur affichée par Google : 70 à 160 caractères (au-delà, coupée dans les résultats)
    const dlen = desc ? [...decode(desc)].length : 0;
    if (desc && dlen > 160) bad(`${path} : description de ${dlen} caractères (> 160)`);
    if (desc && dlen < 70) console.log(`  ⚠ ${path} : description de ${dlen} caractères (< 70)`);
  }
  if (sitemapPaths.includes(path) && !indexable) bad(`${path} est dans le plan du site mais n'est pas indexable (${r.status} ${robotsMeta})`);
  rows.push(`${r.status} ${indexable ? 'index  ' : 'noindex'} ${path}`);
  for (const m of r.text.matchAll(/href="(\/[^"#?]*)(\?[^"#]*)?"/g)) if (!seen.has(m[1]) && !queue.includes(m[1]) && !PRIVATE.test(m[1])) queue.push(m[1]);
}
// 3. Règle canonical / noindex des listes filtrables (docs/decisions-front.md) : VILLE = ville avec une page ville indexable
const VILLE = process.env.VILLE ?? 'Casablanca';
const vslug = VILLE.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
const RULES = [
  [`/immo?city=${encodeURIComponent(VILLE)}`, `/immo/ville/${vslug}`],
  [`/immo?city=${encodeURIComponent(VILLE)}&category=office`, `/immo/ville/${vslug}`],
  ['/immo?maxPrice=20000', '/immo'],
  ['/immo?page=2', '/immo?page=2'],
  ['/immo?sort=price_desc', 'noindex'],
  ['/immo?q=plateau', 'noindex'],
  [`/immo?city=${encodeURIComponent(VILLE)}&page=2`, 'noindex'],
  ['/transfer?transaction=full_sale', '/transfer'],
  ['/transfer?sort=recent', 'noindex'],
  ['/career?category=dentist', '/career'],
  ['/career?sort=recent', 'noindex'],
  ['/supply?marque=x', '/supply'],
  ['/supply?tri=prix_asc', 'noindex'],
  ['/equip?category=x', '/equip'],
  ['/equip?page=2', '/equip?page=2'],
  ['/equip?q=fauteuil', 'noindex'],
  ['/equip/occasion?page=2', '/equip/occasion?page=2'],
  ['/equip/occasion?sort=recent', 'noindex'],
  ['/academy?theme=x', '/academy'],
  ['/academy?page=2', '/academy?page=2'],
  ['/academy?sort=recent', 'noindex'],
];
// Page catégorie Supply du plan du site : canonical vers elle-même, et la catégorie + un filtre y renvoie
const supplyCat = sitemapPaths.find((p) => p.startsWith('/supply?categorie='));
if (supplyCat) RULES.push([supplyCat, supplyCat], [`${supplyCat}&marque=x`, supplyCat]);
else console.log('  ⚠ aucune page catégorie Supply dans le plan du site (catalogue vide ?)');
for (const [url, want] of RULES) {
  const r = await fetchText(url);
  const head = r.text.slice(0, Math.max(r.text.indexOf('</head>'), 0) || 30000);
  const canonical = get(head, /<link rel="canonical" href="([^"]*)"/);
  const noindex = /noindex/.test(get(head, /<meta name="robots" content="([^"]*)"/) ?? '');
  const got = noindex ? (canonical ? `noindex + canonical ${canonical}` : 'noindex') : canonical ? decode(new URL(canonical).pathname + new URL(canonical).search) : 'aucun canonical';
  if (got !== want) bad(`${url} : attendu ${want}, obtenu ${got}`);
  else rows.push(`règle ${url} → ${got}`);
}

console.log(rows.join('\n'));
console.log(`\n${seen.size} pages explorées, ${sitemapPaths.length} URL dans les plans du site. ${fail ? `${fail} erreur(s).` : 'Aucune erreur.'}`);
process.exit(fail ? 1 : 0);
