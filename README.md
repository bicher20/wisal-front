# Wisal — site public

Site public de Wisal (« Tout le dentaire, connecté ») : Next.js 16 (App Router, Cache Components), React 19, Tailwind 4, HeroUI v3.
L'API se trouve dans le dépôt `wisal-backend`. Règles de travail : voir [AGENTS.md](AGENTS.md).

## Démarrer en local

```bash
npm ci
cp .env.example .env.local   # puis compléter
npm run dev                  # http://localhost:3000 (l'API doit tourner sur http://localhost:4000)
```

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run lint` | ESLint |
| `npm run typecheck` | Vérification TypeScript |
| `npm test` | Tests unitaires (Vitest) |
| `npm run build` | Build de production (sortie `standalone`) |

Le build ne dépend pas d'une API joignable : si elle ne répond pas, les listes s'affichent vides et sont recalculées à la demande dès que l'API répond (cache de quelques secondes seulement).

## Variables d'environnement

| Variable | Moment | Rôle |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | build | URL publique de l'API (navigateur), ex. `https://api.<domaine>` |
| `NEXT_PUBLIC_SITE_URL` | build | URL du site (liens canoniques, sitemap), ex. `https://www.<domaine>` |
| `NEXT_PUBLIC_MEDIA_URL` | build | URL des médias publics, ex. `https://media.<domaine>` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | build | Identifiant client Google (public). Vide : bouton Google masqué |
| `NEXT_PUBLIC_TILES_URL` | build | Serveur de tuiles Wisal (carte PMTiles de secours), ex. `https://tiles.<domaine>`. Vide : pas de carte de secours |
| `NEXT_PUBLIC_TILES_STYLE` | build | Style de la carte, relatif au serveur de tuiles (par défaut `style.json`) |
| `API_INTERNAL_URL` | exécution | URL de l'API vue par le serveur Next (réseau Docker), ex. `http://api:4000` |
| `API_INTERNAL_TOKEN` | exécution | Jeton partagé avec l'API (≥ 32 caractères) : les rendus serveur du site échappent à la limite par IP. Jamais exposé au navigateur |
| `REVALIDATE_TOKEN` | exécution | Secret de la route `POST /api/revalidate` appelée par l'API après une publication (≥ 32 caractères) |

Les variables `NEXT_PUBLIC_*` sont figées dans le code au moment du build. Aucune donnée secrète ne doit y figurer.

## Image Docker

```bash
docker build \
  --build-arg NEXT_PUBLIC_API_URL=https://api.<domaine> \
  --build-arg NEXT_PUBLIC_SITE_URL=https://www.<domaine> \
  --build-arg NEXT_PUBLIC_MEDIA_URL=https://media.<domaine> \
  --build-arg NEXT_PUBLIC_GOOGLE_CLIENT_ID=<identifiant client> \
  -t wisal-front .
docker run -p 3000:3000 -e API_INTERNAL_URL=http://api:4000 wisal-front
```

L'image tourne avec un utilisateur non root et expose un contrôle de santé (`HEALTHCHECK`).
La CI publie `ghcr.io/bicher20/wisal-front` (valeurs d'exemple) pour vérifier que l'image se construit ; pour la production, reconstruire avec les URL du domaine final.

## CI

GitHub Actions (`.github/workflows/ci.yml`) : lint, types, tests, build, puis image Docker poussée sur ghcr.io à chaque push sur `main`.

## Déploiement

**Déploiement** : dépôt séparé `bicher20/wisal-deploy` (guide de mise en ligne, compose Dokploy, versions déployées dans `versions.env`). Dokploy construit ce dépôt avec son `Dockerfile` depuis la branche d'environnement `production` (ou `recette`), placée sur le commit choisi par `wisal-deploy/scripts/versions.sh publier` : ne jamais committer sur ces deux branches. Arguments de construction (`NEXT_PUBLIC_*`) : `docs/09-deploiement.md` § 8 de wisal-deploy.
