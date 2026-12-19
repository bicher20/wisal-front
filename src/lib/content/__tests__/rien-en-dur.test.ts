import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * Audit « rien en dur » du site (décision du 18/12/2026, lot 4 du 19/12/2026) : aucun texte visible écrit en dur.
 * Un texte passe par le dictionnaire (t, tf, tm, tMeta, ct, cm, msg, clabel…) ou appartient à une exception justifiée :
 *  - table de valeurs par défaut du dictionnaire, précédée de « // @dictionnaire <clé> » (le texte du code reste le repli) ;
 *  - exception de code, précédée de « // rien-en-dur: <raison> » ;
 *  - fichier entier listé ci-dessous (EXCEPTIONS_FICHIERS), avec sa raison ;
 *  - données structurées JSON-LD (objets à « @type ») et fil d'Ariane des robots (breadcrumbLd), non affichés ;
 *  - jetons techniques (fuseau horaire, en-têtes HTTP, types GeoJSON) : TECHNIQUE.
 * Un nouveau texte en dur fait échouer ce test : le passer par le dictionnaire (voir docs/rubriques/contenu-editable.md
 * de l'API, § 16) ou justifier l'exception.
 */
const SRC = path.resolve(__dirname, '../../..');

export const EXCEPTIONS_FICHIERS: Record<string, string> = {
  'app/apercu/page.tsx': 'Aperçu des brouillons réservé à l’équipe (outil interne, non public).',
  'app/api/revalidate/route.ts': 'Point d’accès technique API → site (réponses JSON, aucun écran).',
  'app/robots.ts': 'Noms des robots d’indexation (identifiants techniques).',
  'app/sitemaps/[name]/route.ts': 'Réponse technique « introuvable » aux robots (plan du site XML).',
  'app/media/rss.xml/route.ts': 'Type de contenu HTTP du flux RSS (technique).',
  'lib/content/defaults.ts': 'Blocs par défaut des pages CMS (repli si la page n’est pas publiée) : modifiables dans l’admin (Pages).',
  'lib/content/menus.ts': 'Menus par défaut (repli tant que l’équipe n’a pas publié ses menus) : modifiables dans l’admin (Menus).',
  'lib/content/cities.ts': 'Liste « villes » par défaut du dictionnaire (repli).',
  'lib/rubrics.ts': 'Liste « rubriques » par défaut du dictionnaire (repli).',
  'lib/espace/my-ads-texts.ts': 'Textes par défaut des clés espace.annonces/cessions/reventes du dictionnaire (repli).',
  'lib/seo/city-metadata.ts': 'Modèles par défaut des clés ville.* du dictionnaire (repli).',
  'lib/academy/data-fallback.ts': 'Repli de /api/academy/meta quand l’API ne répond pas (libellés servis par l’API, modifiables).',
  'lib/equip/data.ts': 'Repli de /api/equip/meta quand l’API ne répond pas (libellés servis par l’API, modifiables).',
  'lib/geo/cities.ts': 'Centres géographiques des villes (donnée technique pour la carte, pas une liste affichée).',
  'lib/legal/data.ts': 'Titres de secours des pages légales (le titre affiché vient de la page CMS publiée).',
  'lib/seo/site.ts': 'Identité de l’entité Wisal.ma pour les moteurs (nom, éditeur, RC, ville) : doit rester identique partout (NAP) ; texte légal tenu à jour avec les mentions légales.',
  'lib/seo/sitemap.ts': 'Gabarits XML des plans du site (balises techniques).',
  'lib/seo/llms.ts': 'Fichier llms.txt pour les moteurs génératifs (non affiché aux visiteurs) ; noms de rubriques et phrases factuelles.',
  'lib/media/rss.ts': 'Gabarit XML du flux RSS (balises) ; titres et textes viennent du CMS et du dictionnaire.',
  'lib/maps/clusters.ts': 'Types GeoJSON (technique).',
  'lib/maps/maplibre-adapter.ts': 'Types GeoJSON (technique).',
};

/** Jetons techniques jamais affichés comme texte. */
const TECHNIQUE = /^(Africa\/Casablanca|ApiError|Accept|Feature|FeatureCollection|Point|Polygon|application\/[a-z+]+(; ?charset=utf-8)?)$/;

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === '__tests__' ? [] : files(path.join(dir, e.name))) : /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [path.join(dir, e.name)] : []));

const FR = /[A-Za-zÀ-ÿœ’]{2,}/;
const NONVIS_ATTR = new Set(['className', 'href', 'name', 'id', 'autoComplete', 'data-testid', 'type', 'inputMode', 'key', 'rel', 'target', 'role', 'htmlFor', 'src', 'method', 'action', 'pattern', 'accept', 'lang', 'dir', 'sizes', 'as', 'variant', 'size', 'color', 'fill', 'stroke', 'viewBox', 'd', 'xmlns', 'loading', 'fetchPriority', 'referrerPolicy', 'sandbox', 'allow', 'encType', 'form', 'step', 'min', 'max', 'enterKeyHint', 'autoCapitalize', 'spellCheck', 'charSet', 'content', 'property', 'httpEquiv', 'media', 'strategy', 'crossOrigin', 'integrity', 'tone', 'icon', 'position', 'align', 'placement', 'radius', 'shape', 'width', 'height', 'style', 'aria-describedby', 'aria-labelledby', 'aria-controls', 'aria-current', 'aria-live', 'aria-hidden', 'aria-expanded', 'aria-haspopup', 'data-e2e', 'scroll', 'prefetch', 'priority', 'quality', 'mode', 'kind', 'slot', 'orientation', 'layout', 'transition', 'animation', 'rubric', 'locale']);
/** Appels du dictionnaire : leur clé et leur texte par défaut ne sont pas « en dur ». */
const DICT_CALLS = new Set(['t', 'tf', 'tm', 'tMeta', 'ct', 'cm', 'clabel', 'cdescription', 'msg', 'label', 'description', 'labels', 'record', 'list', 'free', 'fill', 'withLink', 'dictRecord', 'dictLabels']);
const CSS = /^[\sa-z0-9_\-:[\]()/.%!#&>*=,'"+]*$/;
const TECH = /^[a-z0-9_.\-/:#?&=%@+*[\]()!,|^$\\{}<> ]*$/;

type Finding = { file: string; line: number; text: string };

function audit(root = SRC): { findings: Finding[]; markers: { file: string; line: number; reason: string }[] } {
  const findings: Finding[] = [];
  const markers: { file: string; line: number; reason: string }[] = [];
  for (const f of files(root)) {
    const rel = path.relative(root, f).split(path.sep).join('/');
    if (EXCEPTIONS_FICHIERS[rel]) continue;
    const src = readFileSync(f, 'utf8');
    const sf = ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const lineOf = (n: ts.Node) => sf.getLineAndCharacterOfPosition(n.getStart()).line + 1;
    const comment = (n: ts.Node) => src.slice(n.getFullStart(), n.getStart());
    const exempt = (n: ts.Node): boolean => {
      for (let p: ts.Node | undefined = n; p; p = p.parent) {
        if (ts.isStatement(p) || ts.isPropertyAssignment(p) || ts.isVariableDeclaration(p) || ts.isClassElement(p)) {
          const c = comment(p);
          if (/@dictionnaire [a-z0-9_.-]+/.test(c)) return true;
          const r = /rien-en-dur: (.+)/.exec(c);
          if (r) {
            markers.push({ file: rel, line: lineOf(p), reason: r[1]!.trim() });
            return true;
          }
        }
        // JSON-LD : objet à « @type » / « @context » (données structurées, non affichées)
        if (ts.isObjectLiteralExpression(p) && p.properties.some((x) => ts.isPropertyAssignment(x) && /^['"]@(type|context)['"]$/.test(x.name.getText()))) return true;
        if (ts.isCallExpression(p) && /(^|\.)\w+Ld$/.test(p.expression.getText())) return true;
        // Fil d'Ariane : { t: ['clé', 'texte par défaut'] }
        if (ts.isPropertyAssignment(p) && p.name.getText() === 't' && ts.isArrayLiteralExpression(ts.isAsExpression(p.initializer) ? p.initializer.expression : p.initializer)) return true;
      }
      return false;
    };
    const skipLiteral = (n: ts.Node): boolean => {
      const p = n.parent;
      if (!p) return true;
      if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isLiteralTypeNode(p) || ts.isExternalModuleReference(p)) return true;
      if (ts.isPropertyAssignment(p) && p.name === n) return true;
      if (ts.isElementAccessExpression(p) && p.argumentExpression === n) return true;
      if (ts.isJsxAttribute(p)) return NONVIS_ATTR.has(p.name.getText());
      if (ts.isJsxExpression(p) && p.parent && ts.isJsxAttribute(p.parent)) return NONVIS_ATTR.has(p.parent.name.getText());
      if (ts.isBinaryExpression(p) && ['===', '!==', '==', '!=', 'in'].includes(p.operatorToken.getText())) return true;
      if (ts.isCaseClause(p)) return true;
      if (ts.isCallExpression(p)) {
        const callee = p.expression.getText();
        const name = callee.split('.').pop()!;
        if (DICT_CALLS.has(name) && p.arguments.indexOf(n as ts.Expression) <= (name === 'clabel' || name === 'cdescription' ? 2 : 1)) return true;
        if (/^(console\.|cn$|clsx|twMerge|clientFetch|serverGet|serverFetch|fetch|router\.|redirect|notFound|permanentRedirect|cacheTag|cacheLife|revalidateTag|revalidatePath|document\.|window\.|localStorage|sessionStorage|Intl\.|z\.|Symbol)/.test(callee)) return true;
        if (/\.(get|set|has|delete|append|replace|split|join|startsWith|endsWith|includes|indexOf|test|match|toLocaleString|toLocaleDateString|toLocaleTimeString|format|push|refresh|prefetch|addEventListener|removeEventListener|setAttribute|getAttribute|querySelector|querySelectorAll|closest|matches|setRequestHeader|open)$/.test(callee)) return true;
      }
      if (ts.isNewExpression(p) && /^(Error|TypeError|RangeError|URL|RegExp|Intl\.\w+|Date|Set|Map)$/.test(p.expression.getText())) return true;
      if (ts.isThrowStatement(p)) return true;
      return false;
    };
    const report = (n: ts.Node, text: string) => {
      if (TECHNIQUE.test(text.trim()) || exempt(n)) return;
      findings.push({ file: rel, line: lineOf(n), text: text.replace(/\s+/g, ' ').trim().slice(0, 120) });
    };
    const visit = (n: ts.Node) => {
      if (ts.isJsxText(n)) {
        const t = n.getText().trim();
        if (t && FR.test(t)) report(n, t);
      } else if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && FR.test(n.text) && !TECH.test(n.text) && !skipLiteral(n)) {
        if (/\s|[À-ÿœ’]|^[A-ZÉ][a-zà-ÿ]{2,}/.test(n.text)) report(n, n.text);
      } else if (ts.isTemplateExpression(n)) {
        const raw = [n.head.text, ...n.templateSpans.map((s) => s.literal.text)].join(' ');
        if (FR.test(raw) && !CSS.test(raw) && /[A-Za-zÀ-ÿ]{3,}\s+[A-Za-zÀ-ÿ]{2,}|[À-ÿ]/.test(raw) && !skipLiteral(n)) report(n, n.getText());
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return { findings, markers };
}

describe('rien en dur : textes du site', () => {
  it('aucun texte visible écrit en dur hors dictionnaire et exceptions justifiées', () => {
    const { findings, markers } = audit();
    // Liste des exceptions (visible dans la sortie de la CI)
    console.info(`Exceptions : ${Object.keys(EXCEPTIONS_FICHIERS).length} fichiers, ${markers.length} repères « rien-en-dur: »`);
    expect(findings.map((f) => `${f.file}:${f.line} ${f.text}`)).toEqual([]);
  });

  it('contrôle négatif : un texte en dur est détecté, un texte du dictionnaire ou justifié ne l’est pas', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'rien-en-dur-'));
    writeFileSync(
      path.join(dir, 'x.tsx'),
      [
        "export function X({ tf }: { tf: (k: string, d: string) => string }) {",
        "  return (<div><p>Bonjour tout le monde</p><p>{tf('site.x', 'Texte du dictionnaire')}</p><Y label=\"Libellé en dur\" /></div>);",
        "}",
        "// rien-en-dur: exemple justifié",
        "export const Z = 'Phrase justifiée';",
        "// @dictionnaire option.exemple",
        "export const D = { a: 'Valeur par défaut' };",
      ].join('\n'),
    );
    const { findings, markers } = audit(dir);
    expect(findings.map((f) => f.text).sort()).toEqual(['Bonjour tout le monde', 'Libellé en dur']);
    expect(markers.map((m) => m.reason)).toEqual(['exemple justifié']);
  });
});
