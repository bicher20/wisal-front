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
  const locs = [...r.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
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
const queue = ['/', ...sitemapPaths.slice(0, 60)];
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
    if (desc && (desc.length < 50 || desc.length > 170)) console.log(`  ⚠ ${path} : description de ${desc.length} caractères`);
  }
  if (sitemapPaths.includes(path) && !indexable) bad(`${path} est dans le plan du site mais n'est pas indexable (${r.status} ${robotsMeta})`);
  rows.push(`${r.status} ${indexable ? 'index  ' : 'noindex'} ${path}`);
  for (const m of r.text.matchAll(/href="(\/[^"#?]*)(\?[^"#]*)?"/g)) if (!seen.has(m[1]) && !queue.includes(m[1]) && !PRIVATE.test(m[1])) queue.push(m[1]);
}
console.log(rows.join('\n'));
console.log(`\n${seen.size} pages explorées, ${sitemapPaths.length} URL dans les plans du site. ${fail ? `${fail} erreur(s).` : 'Aucune erreur.'}`);
process.exit(fail ? 1 : 0);
