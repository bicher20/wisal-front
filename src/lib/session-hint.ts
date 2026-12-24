/**
 * Indice « session probablement ouverte » (#33, CLS du panneau « Postuler »).
 * Les cookies de session sont httpOnly et les pages publiques sont pré-rendues : le serveur ne sait pas qui est connecté.
 * Le navigateur garde donc un simple drapeau (localStorage, aucune donnée personnelle), écrit par useMe, et un script
 * en ligne le lit avant le premier affichage pour montrer le squelette de la bonne hauteur. L'API reste la seule autorité.
 */
export const SESSION_HINT_KEY = 'wisal.session';

/** Identifiant du compte ouvert dans ce navigateur (rien d'autre) : un onglet apprend ainsi qu'un autre a changé de compte. */
export const SESSION_ACCOUNT_KEY = 'wisal.session.compte';

/** Posé par une déconnexion voulue, retiré à la connexion : les autres onglets savent que ce n'est pas une session expirée. */
export const SESSION_LEFT_KEY = 'wisal.session.quittee';

/** Attribut des squelettes : `guest` visible par défaut, `user` masqué tant que l'indice n'est pas posé. */
export const SKELETON_ATTR = 'data-session-skeleton';

/** Script en ligne (contenu constant, aucune donnée injectée) : ajoute une règle CSS dans <head> si l'indice est présent. */
export const SESSION_HINT_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(SESSION_HINT_KEY)})==='1'&&!document.getElementById('wisal-session-hint')){var s=document.createElement('style');s.id='wisal-session-hint';s.textContent='[${SKELETON_ATTR}=guest]{display:none}[${SKELETON_ATTR}=user]{display:block}';document.head.appendChild(s)}}catch(e){}`;
