import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ROOT = path.resolve(__dirname, '../../..');
const SHA = 'a'.repeat(40);
const bash = spawnSync('bash', ['-c', 'echo ok'], { encoding: 'utf8' }).stdout?.trim() === 'ok';
let dir = '';

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'wisal-docker-'));
  // Faux docker : refuse tout lancement sans --rm ni point d'entrée remplacé, puis répond comme l'image décrite par le test
  writeFileSync(path.join(dir, 'docker'), '#!/usr/bin/env bash\n[ "$1 $2 $3 $5" = "run --rm --entrypoint img" ] || exit 64\ncase "$4" in\n  cat) [ -n "$FAUX_VERSION" ] || exit 1; echo "$FAUX_VERSION" ;;\n  find) printf "%s" "$FAUX_RESTES" ;;\n  *) exit 64 ;;\nesac\n');
  chmodSync(path.join(dir, 'docker'), 0o755);
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const run = (FAUX_VERSION: string, FAUX_RESTES = '', attendu = SHA) => {
  const PATH = `${dir}${path.delimiter}${process.env.PATH ?? process.env.Path ?? ''}`;
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== 'PATH'));
  const r = spawnSync('bash', ['scripts/verifier-image.sh', 'img', attendu], { cwd: ROOT, encoding: 'utf8', env: { ...env, PATH, FAUX_VERSION, FAUX_RESTES } as unknown as NodeJS.ProcessEnv });
  return { code: r.status, out: r.stdout };
};

describe.skipIf(!bash)('Contrôle de l’image construite (A12-10)', () => {
  it('bon commit, aucun reste de Git : réussi', () => {
    expect(run(SHA)).toMatchObject({ code: 0 });
  });
  it.each([['autre commit', 'b'.repeat(40), ''], ['« inconnu »', 'inconnu', ''], ['fichier absent', '', ''], ['dossier .git', SHA, '/app/.git']])('%s : échec', (_cas, version, restes) => {
    expect(run(version, restes).code).not.toBe(0);
  });
  it('commit attendu vide ou abrégé : échec, jamais une comparaison trompeuse', () => {
    expect(run('abc', '', 'abc').code).not.toBe(0);
  });
});

describe('Job « image » de la CI', () => {
  const ci = readFileSync(path.join(ROOT, '.github/workflows/ci.yml'), 'utf8').replace(/\r/g, '');
  const job = ci.slice(ci.indexOf('\n  image:'));
  it('le commit est passé à la construction, puis relu dans l’image', () => {
    expect(job).toMatch(/build-args: \|\n\s+WISAL_COMMIT=\$\{\{ github\.sha \}\}/);
    expect(job).toMatch(/load: \$\{\{ github\.ref != 'refs\/heads\/main' \}\}/);
    expect(job).toMatch(/run: bash scripts\/verifier-image\.sh "\$IMAGE" "\$GITHUB_SHA"/);
    expect(job.indexOf('verifier-image.sh')).toBeGreaterThan(job.indexOf('docker/build-push-action'));
  });
  it('droits et étiquettes publiées inchangés', () => {
    expect(job).toMatch(/permissions:\n\s+contents: read\n\s+packages: write\n\s+steps:/);
    expect(job).toContain("ghcr.io/bicher20/wisal-front:${{ github.sha }}\n            ${{ steps.main.outputs.dernier == 'oui' && 'ghcr.io/bicher20/wisal-front:latest' || '' }}");
  });
});
