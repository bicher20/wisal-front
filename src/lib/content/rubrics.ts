import { RUBRICS, type Rubric } from '../rubrics';
import { getDictionary } from './dictionary';
import type { Dictionary } from './shared';

/** Les 12 rubriques avec le nom et la description modifiés dans l'admin (liste « rubriques »). Adresses inchangées. */
export function rubricsFrom(d: Dictionary): Rubric[] {
  const items = d.lists.rubriques ?? [];
  return RUBRICS.map((r) => {
    const o = items.find((i) => i.value === r.key);
    return o ? { ...r, label: o.label || r.label, description: o.description || r.description } : r;
  });
}

export async function getRubrics(): Promise<Rubric[]> {
  return rubricsFrom(await getDictionary());
}
