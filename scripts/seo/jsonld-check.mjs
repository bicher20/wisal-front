#!/usr/bin/env node
/**
 * Porte SEO : valide le JSON-LD des pages selon les propriétés OBLIGATOIRES des résultats enrichis Google.
 * Usage : node scripts/seo/jsonld-check.mjs http://localhost:3000 /chemin1 /chemin2 …
 * Sources (consultées le 18/12/2026) :
 *  - JobPosting  https://developers.google.com/search/docs/appearance/structured-data/job-posting
 *  - Product     https://developers.google.com/search/docs/appearance/structured-data/product-snippet
 *  - Course      https://developers.google.com/search/docs/appearance/structured-data/course-info
 *  - Event       https://developers.google.com/search/docs/appearance/structured-data/event
 *  - Article     https://developers.google.com/search/docs/appearance/structured-data/article (aucune propriété obligatoire : on exige les recommandées headline, datePublished, author)
 *  - Breadcrumb  https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
 *  - FAQPage     https://developers.google.com/search/docs/appearance/structured-data/faqpage
 *  - LocalBusiness https://developers.google.com/search/docs/appearance/structured-data/local-business
 *  - Organization  https://developers.google.com/search/docs/appearance/structured-data/organization
 * Sortie : 1 si une propriété obligatoire manque, 0 sinon. Les avertissements (recommandées) n'échouent pas.
 */
const [base, ...paths] = process.argv.slice(2);
const UA = 'Mozilla/5.0 (compatible; GPTBot/1.1; +https://openai.com/gptbot)';
const has = (o, p) => p.split('.').reduce((v, k) => (v == null ? v : Array.isArray(v) ? v[0]?.[k] : v[k]), o) != null;

const RULES = {
  JobPosting: { required: ['title', 'description', 'datePosted', 'hiringOrganization.name', 'jobLocation.address.addressCountry'], recommended: ['validThrough', 'employmentType', 'baseSalary', 'directApply'] },
  Product: { required: ['name'], oneOf: [['offers', 'review', 'aggregateRating']], recommended: ['image', 'brand', 'offers.priceCurrency'] },
  Course: { required: ['name', 'description', 'provider.name'], recommended: ['offers', 'hasCourseInstance.courseMode'] },
  Event: { required: ['name', 'startDate', 'location'], recommended: ['location.address', 'eventAttendanceMode', 'organizer', 'image', 'endDate'] },
  EducationEvent: { required: ['name', 'startDate', 'location'], recommended: ['endDate'] },
  Article: { required: ['headline'], recommended: ['datePublished', 'author', 'image', 'dateModified'] },
  NewsArticle: { required: ['headline'], recommended: ['datePublished', 'author', 'image', 'dateModified'] },
  BreadcrumbList: { required: ['itemListElement.position', 'itemListElement.name'], recommended: ['itemListElement.item'] },
  FAQPage: { required: ['mainEntity.name', 'mainEntity.acceptedAnswer.text'], recommended: [] },
  LocalBusiness: { required: ['name', 'address'], recommended: ['image', 'url', 'telephone'] },
  ProfessionalService: { required: ['name', 'address'], recommended: ['image', 'url', 'areaServed'] },
  Organization: { required: ['name', 'url'], recommended: ['logo', 'legalName'] },
  WebSite: { required: ['name', 'url'], recommended: ['potentialAction'] },
  ItemList: { required: ['itemListElement.position', 'itemListElement.url'], recommended: [] },
  RealEstateListing: { required: ['name', 'url'], recommended: ['offers', 'datePosted', 'image'] },
};

let errors = 0;
const seen = {};
for (const path of paths) {
  const res = await fetch(base + path, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(120000) });
  const html = await res.text();
  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  const nodes = [];
  for (const b of blocks) {
    try {
      const j = JSON.parse(b[1]);
      for (const n of [].concat(j)) nodes.push(...[].concat(n['@graph'] ?? n));
    } catch (e) {
      console.log(`✗ ${path} : JSON-LD illisible (${e.message})`);
      errors++;
    }
  }
  const types = [];
  for (const n of nodes) {
    const type = [].concat(n['@type'])[0];
    types.push(type);
    seen[type] = (seen[type] ?? 0) + 1;
    const r = RULES[type];
    if (!r) continue;
    const missing = r.required.filter((p) => !has(n, p));
    for (const group of r.oneOf ?? []) if (!group.some((p) => has(n, p))) missing.push(`l'une de ${group.join('/')}`);
    const warn = r.recommended.filter((p) => !has(n, p));
    if (missing.length) {
      errors++;
      console.log(`✗ ${path} ${type} : obligatoire manquant → ${missing.join(', ')}`);
    }
    if (warn.length) console.log(`  ⚠ ${path} ${type} : recommandé absent → ${warn.join(', ')}`);
  }
  console.log(`${res.status} ${path} : ${types.join(', ') || 'aucun JSON-LD'}`);
}
console.log(`\nTypes vus : ${JSON.stringify(seen)}\n${errors ? `${errors} erreur(s)` : 'Aucune propriété obligatoire manquante.'}`);
process.exit(errors ? 1 : 0);
