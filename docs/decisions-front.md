# Décisions du site public (wisal-front)

Chaque choix visible par l'utilisateur est validé avec Marouane ou tranché par un benchmark des meilleures plateformes (consigne du 17/12/2026).

## Charte graphique du client — 17/12/2026 (remplace les couleurs ci-dessous)
- Logo officiel **Wisal.ma — « L’écosystème dentaire au Maroc »** fourni par le client, redessiné en vectoriel (`public/brand/*.svg` : logo complet, compact, symbole, versions blanches, icône) ; lettres converties en tracés, aucune police requise. Source : `/home/claude/brand/logo.mjs`.
- Couleurs mesurées sur le logo : marine `#02315F` (titres, texte de marque), bleu royal `#054A87` (boutons, liens ; blanc dessus 9,0:1), sarcelle `#06A8A2` → `#027373` (dégradé « .ma », décoratif ; vérifié/succès en `#027373`, blanc dessus 5,7:1). Le sarcelle clair n'est jamais utilisé pour du texte (2,9:1 sur blanc).
- Police des titres : **Lexend** (la plus proche du logo, « a » à une seule panse), auto-hébergée ; texte courant : Figtree.
- Favicon, icône Apple et image de partage générées depuis le symbole et le logo.

## Identité visuelle — 17/12/2026 (première version, remplacée)
- Bibliothèque : **HeroUI v3** (piste B choisie par Marouane), icônes Phosphor, polices auto-hébergées (Bricolage Grotesque pour les titres, Figtree pour le texte).
- Couleurs **« full medical »** (demande de Marouane, palette choisie par benchmark) : bleu clinique `#0B5FA5` (principal), vert d'eau `#0F766E` (vérifié, succès), fonds ardoise bleutés `#F5F8FB`.
  Le bleu domine dans la santé (deux logos santé sur trois, Doctolib) car il évoque confiance et calme ; le vert d'eau apporte le côté « soin ».
- Contrastes vérifiés WCAG AA : texte blanc sur bleu 6,6:1 ; badges vert 4,9:1 ; textes secondaires ≥ 4,7:1.
- Toutes les couleurs passent par les variables de `src/app/globals.css` : aucune couleur en dur dans les composants.

## Parcours — 17/12/2026 (benchmark : Mubawab, Avito, SeLoger, Zillow, Rightmove, Baymard)
- **Contact d'annonce sans compte** (nom, téléphone, email, message), comme Mubawab, SeLoger et Zillow. Piège à robots invisible + limites côté API. La création du compte est proposée après l'envoi ; la demande est rattachée automatiquement au compte créé avec le même email.
- **Barre de contact fixe sur mobile** (prix + « Contacter ») sur la fiche annonce ; elle s'efface quand le formulaire est à l'écran.
- **Filtres** : listes déroulantes HeroUI identiques partout (ville, type, budget, surface, tri) ; sur mobile, panneau plein écran depuis le bas avec bouton « Voir les résultats ». Les choix courts et exclusifs (type de transaction, ascenseur, parking) restent en boutons.
- **Type de compte à l'inscription** : liste déroulante avec une courte explication par profil (demande de Marouane).
- **Espace connecté** (`/espace`) : menu latéral sur ordinateur, onglets défilants sur mobile ; aperçu, demandes, messages avec l'équipe Wisal, favoris, crédits, profil et sécurité.

## Technique
- Next 16 (Cache Components) : pages publiques pré-rendues et mises en cache (`'use cache'`), validation de navigation instantanée activée sur les pages publiques (`export const instant = true`) ; l'espace connecté est rendu dans le navigateur.
- Le site se construit sans API joignable (CI) : réponses vides mises en cache quelques secondes seulement.
- Carte : tuiles OpenStreetMap provisoires. **À décider avant la mise en ligne** : fournisseur de tuiles de production (OSM interdit l'usage intensif) — à valider avec Marouane.
- Connexion Google : identifiant client public dans `NEXT_PUBLIC_GOOGLE_CLIENT_ID` ; origines autorisées à ajouter par Marouane dans la console Google.

## SEO des listes filtrables — 18/12/2026 (canonical, noindex, pagination)
Sources : Google Search Central, « Managing crawling of faceted navigation URLs » (developers.google.com/crawling/docs/faceted-navigation) et « Pagination, incremental page loading » (developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading), consultées le 18/12/2026 ; pratique des grands portails immobiliers (Zillow, Rightmove, SeLoger, Mubawab) qui exposent une URL propre par ville comme page d’atterrissage (le traitement exact de leurs filtres n’a pas été audité page par page : la règle ci-dessous suit d’abord Google).
Règle commune (`src/lib/seo/search-metadata.ts`, testée dans `src/lib/__tests__/search-metadata.test.ts`, vérifiée par `scripts/seo/crawl-check.mjs`) :

| URL | Traitement |
|---|---|
| `/immo` (sans filtre, ou `page=1`) | page de base, titre/description de l'admin (SEO des rubriques) |
| `/immo?city=Fès` (ville seule, connue) | canonical → `/immo/ville/fes` (même titre/description que la page ville) ; si la page ville est encore mince (noindex), la recherche l'est aussi |
| `/immo?city=Fès&category=…` (autres filtres) | canonical → page ville si la ville est connue, sinon `/immo` |
| `/immo?page=3` (pagination seule) | canonical propre `/immo?page=3`, titre « — page 3 » (Google : ne pas canonicaliser vers la page 1) |
| tri (`sort`, `tri`), recherche libre (`q`), page invalide ou page ≥ 2 d'une liste filtrée | `noindex, follow`, **sans** canonical croisé (Google déconseille de mêler les deux signaux) |

- Même règle pour `/transfer` et `/career` (pages villes `/transfer/ville/…`, `/career/ville/…`).
- `/supply` : pas de pages villes ; une **catégorie seule** (`/supply?categorie=gants`) est une page de base indexable (titre « Gants : consommables dentaires en ligne ») ; marque, prix, stock, promo → canonical vers la catégorie ou `/supply` ; tri et recherche en noindex ; catégorie inconnue en noindex.
- Les fils d'Ariane des fiches Immo, Transfer et Career mènent désormais à la page ville (`/immo/ville/…`), comme leur JSON-LD, et non plus à `/immo?city=…`.
- Descriptions : 70 à 160 caractères, rédigées en phrases complètes (plus de troncature « … » sur les accueils de rubrique) ; `crawl-check` échoue au-delà de 160.

## Simplification UX 18/12 (agent UX-SIMPLE ; accord global de Marouane : choix appuyés par benchmark)
Audit mesuré au navigateur (49 pages × 390 px et 1440 px, 6 profils) : voir `AUDIT-UX.md` de l'agent. Mesures avant → après dans le rapport.
- **Email : correction de faute de frappe proposée** (« gmial.com » → « gmail.com », un toucher sur « Corriger », jamais imposée) à l'inscription, à la connexion et au mot de passe oublié. Réf. : Mailcheck (Kickstarter, Mailchimp), Baymard (validation en ligne). Une faute dans le domaine bloquait au code de confirmation.
- **Mot de passe affichable** (« Afficher / Masquer ») partout où on le saisit (inscription, connexion, nouveau mot de passe, profil). Réf. : Google, Airbnb, Stripe ; NN/g « Stop password masking ». Masqué par défaut.
- **« Modifier l’adresse » sur l’écran du code** : retour au formulaire **déjà rempli** (mot de passe et case CGU compris). Avant : impasse, il fallait recharger et tout ressaisir. Réf. : Stripe, Doctolib (lien « Modifier » à côté de l’adresse).
- **« Mot de passe oublié ? » reprend l’email** déjà saisi sur la connexion. Réf. : Google, Amazon.
- **« Se connecter » de l’en-tête revient à la page consultée** (filtres compris), comme les liens internes le faisaient déjà. Réf. : Amazon (return_to), Leboncoin.
- **Cibles tactiles ≥ 44 px sur écran tactile** : boutons HeroUI (40/36 px), liens-boutons, puces de choix, libellés des cases à cocher, liens du pied de page. Uniquement `@media (pointer: coarse)` : le bureau ne change pas. Réf. : Apple HIG (44 pt), WCAG 2.5.5, Material (48 dp). 1 118 → 231 petites cibles sur les 49 pages mobiles (restent : logo large, lien d’évitement, fils d’Ariane, liens dans le texte — conformes WCAG 2.5.8 AA).
- **Exemples préfixés « Ex. : »** (téléphone, surface, fauteuils, budget) : un exemple nu (« 120 ») ressemblait à une valeur déjà saisie. Réf. : NN/g « Placeholders in form fields are harmful ».
- **Pied de page : les 12 rubriques** (6 auparavant ; Supply, Lab, Design, Build, Campus, Media manquaient), en 3 colonnes sur mobile.
- **Espace connecté : « Que voulez-vous faire ? »** en tête de l’aperçu, actions selon le profil choisi à l’inscription (agence/propriétaire : publier une annonce ; laboratoire : compléter sa fiche ; organisme : proposer une formation ; repreneur : cabinets à reprendre ; dentiste : local, financement, bon de laboratoire, consommables, recrutement, formation). L’état vide « Dernières demandes » explique ce qui apparaîtra. « Crédits CV » affiché aux seuls praticiens. Réf. : tableau de bord hôte Airbnb, Malt/LinkedIn (profil à compléter), Leboncoin (« Déposer une annonce » toujours à portée).
- **Bon de travail Lab : laboratoire habituel présélectionné** (celui du dernier bon, modifiable) et recherche au fil de la frappe (bouton « Rechercher » supprimé). Réf. : « Racheter » d’Amazon, carnet de fournisseurs des logiciels de cabinet.
- Non changé, à l’avis de Marouane : case CGU obligatoire à l’inscription (alternative : mention « En créant votre compte, vous acceptez… » sous le bouton, comme Airbnb et Doctolib) ; connexion sans mot de passe (code e-mail) qui demande un nouveau point d’API et une revue sécurité ; noms anglais des rubriques sans description dans le menu bureau.

## Reliquats SEO et performance — 18/12/2026 (#31 à #34)
- **Supply, pages catégories (#31)** : les catégories qui contiennent au moins un produit actif (directement ou par une sous-catégorie) figurent dans `sitemaps/supply.xml` (`/supply?categorie=<slug>`, date = produit modifié le plus récemment ; API `GET /api/seo/sitemap/supply`). Titre, description, **h1** (« Gants pour cabinet dentaire »), fil d'Ariane visible et JSON-LD `BreadcrumbList` (Accueil › Supply › catégorie parente › catégorie) viennent d'une seule fonction, `supplyCategorySeo` (`src/lib/seo/supply.ts`). Le rappel « parente › catégorie » au-dessus des résultats est retiré (doublon du fil d'Ariane).
- **/immo, LCP mobile (#32)** : à 390 px l'élément LCP est la photo de la première carte de l'encart « À la une », chargée en différé (`loading=lazy`) pendant que les deux premières cartes de résultats, plus bas, étaient préchargées. Une seule photo est désormais prioritaire au-dessus de la ligne de flottaison : la première de l'encart s'il existe, sinon les deux premières cartes de résultats. La carte était déjà chargée seulement dans le navigateur (`next/dynamic`, `ssr: false`) après l'hydratation : rien à changer de ce côté.
- **Career, panneau « Postuler » (#33)** : les cookies de session sont httpOnly et la fiche est pré-rendue, le serveur ne sait donc pas qui est connecté. `useMe` pose un simple indice dans le navigateur (`localStorage['wisal.session']`, aucune donnée personnelle, retiré dès que l'API répond 401) ; un script en ligne au contenu constant le lit avant le premier affichage et choisit le squelette du visiteur ou celui du formulaire connecté. Tous les états connectés (lecture de la candidature et du profil, formulaire avec ou sans CV de profil, « Vous avez postulé ») partagent un cadre dont la hauteur est fixée par une copie invisible du formulaire le plus haut : le panneau ne change plus de hauteur. L'API reste la seule autorité (l'indice ne sert qu'à l'affichage).
- **Lab (#34)** : pas de pages villes Lab pour l'instant. Lab est un annuaire de professionnels comme Design et Build, qui n'en ont pas ; les pages villes restent réservées aux annonces (Immo, Transfer, Career), et la règle « indexée à partir de 3 annonces » donnerait aujourd'hui des pages toutes en noindex (un seul laboratoire publié, sans ville). Le fil d'Ariane de la fiche laboratoire devient « Accueil / Lab / <laboratoire> », comme son JSON-LD et comme les fiches Design/Build, sans lien vers `/lab?city=`. À reconsidérer quand une ville comptera au moins 3 laboratoires vérifiés publiés (même modèle que `/immo/ville/<ville>`, noindex sous le seuil).
