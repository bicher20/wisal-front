import type { Me } from '../session';

/** « En mon nom » dans le choix ; l'API attend alors `organizationId: null`. */
export const IN_MY_NAME = 'me';

type Org = NonNullable<Me['organizations']>[number];

/** Structures au nom desquelles l'API accepte une annonce : celles que la personne possède ou administre (publishingOrganization). */
export const publishingOrgs = (me: Me | null | undefined): Org[] => (me?.organizations ?? []).filter((o) => o.role === 'owner' || o.role === 'admin');

/**
 * Choix proposé d'avance pour l'Immobilier et l'Emploi : ce que l'API ferait sans choix, quand il n'y a pas de doute (sa seule
 * structure, sinon la seule qu'elle administre). Sinon vide : la personne choisit. Une cession ne doit rien proposer d'avance.
 */
export function defaultPublishAs(orgs: Org[]): string {
  const own = orgs.filter((o) => o.role === 'owner');
  return own.length === 1 ? own[0]!.id : orgs.length === 1 ? orgs[0]!.id : '';
}

/** Choix encore valable : « en mon nom », ou une structure que la personne administre toujours. */
export const isValidChoice = (orgs: Org[], choice: string | undefined): choice is string => choice === IN_MY_NAME || orgs.some((o) => o.id === choice);

/** Champ à joindre à la création, toujours explicite : sans lui, l'API choisirait une structure à la place de la personne. */
export const publishAsBody = (orgs: Org[], choice: string): { organizationId: string | null } => ({ organizationId: orgs.length && choice !== IN_MY_NAME ? choice : null });
