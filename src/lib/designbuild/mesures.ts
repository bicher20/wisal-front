import type { DesignBuildMeta, Rubric, SizeField, SizeRules } from './types';

/**
 * Surface et fauteuils : demandés quand le local est choisi, facultatifs tant qu'il est cherché (27/12/2026). La règle vient de l'API
 * (`sizeRules` de `/api/pros/meta`) ; cette copie ne sert que si l'API ne la donne pas.
 */
export const SIZE_RULES_DEFAULT: SizeRules = { unknownPremises: ['searching'], required: { design: ['surfaceM2', 'chairs'], build: ['surfaceM2'] } };

export function sizeState(meta: Pick<DesignBuildMeta, 'sizeRules'>, rubric: Rubric, premises: string | null) {
  const rules = meta.sizeRules ?? SIZE_RULES_DEFAULT;
  const searching = premises !== null && rules.unknownPremises.includes(premises);
  return {
    /** Local encore cherché : « je ne sais pas encore » est une réponse. */
    searching,
    /** Local choisi. Sans réponse sur le local, rien n'est encore exigé : cette réponse l'est déjà. */
    chosen: premises !== null && !searching,
    required: (field: SizeField) => premises !== null && !searching && rules.required[rubric].includes(field),
  };
}
