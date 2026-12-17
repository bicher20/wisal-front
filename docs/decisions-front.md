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
