/**
 * Jeton d'une invitation, gardé le temps de se connecter ou de créer son compte : l'inscription peut recharger la page. Cet
 * onglet seulement, sans adresse ni nom. Effacé dès que l'invitation est acceptée, refusée ou finie, et à la déconnexion.
 */
const KEY = 'wisal.invitation';
/** Repli sans stockage (navigation privée stricte) : tant que la page n'est pas rechargée. */
let memory: string | null = null;

export const INVITATION_TOKEN = /^[A-Za-z0-9_-]{20,100}$/;

export function keepInvitation(token: string) {
  memory = token;
  try {
    sessionStorage.setItem(KEY, token);
  } catch {
    // voir `memory`
  }
}
export function pendingInvitation(): string | null {
  try {
    return sessionStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}
export function forgetInvitation() {
  memory = null;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // rien n'a été écrit
  }
}
