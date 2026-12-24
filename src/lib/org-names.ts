import { useDictionary } from './content/use-dictionary';
import { sameName } from './identity';

/** Types de structure ; modifiables dans l'admin (Libellés et listes). */
// @dictionnaire option.type_structure
const ORG_TYPES: Record<string, string> = { cabinet: 'Cabinet', agency: 'Agence', supplier: 'Fournisseur', lab: 'Laboratoire', training_org: 'Organisme de formation', advertiser: 'Annonceur', design_firm: 'Agence de conception', contractor: 'Entreprise de travaux' };

type Org = { id: string; name: string; type?: string | undefined; city?: string | null | undefined };

/** Nom affiché de chaque structure dans un choix, par identifiant. Deux structures du même nom : type et ville ajoutés. */
export function useOrgNames(orgs: Org[]): (id: string) => string {
  const { record } = useDictionary();
  const types = record('option.type_structure', ORG_TYPES);
  return (id) => {
    const org = orgs.find((o) => o.id === id);
    if (!org) return '';
    const details = [org.type && types[org.type], org.city].filter(Boolean).join(', ');
    return details && orgs.some((o) => o.id !== id && sameName(o.name, org.name)) ? `${org.name} (${details})` : org.name;
  };
}
