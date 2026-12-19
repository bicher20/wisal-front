import { Fragment, type ReactNode } from 'react';

/** Insère un élément (lien…) à la place de la variable `{name}` d'un texte du dictionnaire. */
export function withLink(text: string, name: string, node: ReactNode): ReactNode {
  const parts = text.split(`{${name}}`);
  return parts.map((p, i) => (
    <Fragment key={i}>
      {p}
      {i < parts.length - 1 && node}
    </Fragment>
  ));
}
