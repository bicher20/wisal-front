import type { ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

/** Rendu d'un composant serveur dans un essai : les composants asynchrones imbriqués sont rendus un à un avant le HTML. */
export async function htmlServeur(el: ReactNode | Promise<ReactNode>): Promise<string> {
  const resoudre = async (x: unknown): Promise<unknown> => {
    const v = await x;
    if (Array.isArray(v)) return Promise.all(v.map(resoudre));
    if (v === null || typeof v !== 'object' || !('props' in v)) return v;
    const e = v as ReactElement<{ children?: unknown }>;
    if (typeof e.type === 'function' && e.type.constructor.name === 'AsyncFunction') return resoudre((e.type as (p: unknown) => unknown)(e.props));
    return { ...e, props: { ...e.props, children: await resoudre(e.props.children) } };
  };
  return renderToStaticMarkup((await resoudre(el)) as ReactElement);
}

/** Dictionnaire d'essai : le texte du code, variables remplies. */
export const dictEssai = {
  t: (_k: string, d: string, v?: Record<string, unknown>) => d.replace(/\{(\w+)\}/g, (_, k: string) => String(v?.[k] ?? `{${k}}`)),
  tm: (m: { fallback: string }) => m.fallback,
};
