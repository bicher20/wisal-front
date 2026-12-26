// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Messages from '@/app/espace/messages/page';
import { CreateAlertButton } from '@/components/alerts/create-alert-button';
import { ReportButton } from '@/components/immo/report-button';
import { OrderForm } from '@/components/lab/order-form';
import { ME, renderScreen, setupScreen } from './ecran';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }), usePathname: () => '/immo', useSearchParams: () => new URLSearchParams('lab=lab-1') }));
beforeEach(setupScreen);

const META = { workTypes: { x: { label: 'Couronne', category: 'c', teeth: 'none' } }, workCategories: { c: 'Fixe' }, materials: {}, shadeSystems: {}, files: { maxPerOrder: 5 } };
const READS: Record<string, unknown> = { '/api/auth/csrf': { csrfToken: 'j', idempotency: true }, '/api/auth/me': ME, '/api/lab/meta': META, '/api/lab/labs': { items: [{ id: 'lab-1', name: 'Labo Un', city: null }] } };

/** Réseau qui perd la réponse des `perdues` premiers envois ; rend la clé et le contenu de chaque envoi à `chemin`. */
function reseau(chemin: string, perdues: number) {
  const envois: { cle: string | null; corps: string }[] = [];
  vi.stubGlobal('fetch', async (u: string, init: RequestInit = {}) => {
    const path = new URL(u).pathname;
    if (init.method === 'POST' && path === chemin) {
      envois.push({ cle: new Headers(init.headers).get('Idempotency-Key'), corps: String(init.body) });
      if (envois.length <= perdues) throw new TypeError('Failed to fetch');
      return Response.json({ id: 'b1', reference: 'LAB-1' }, { status: 201 });
    }
    return Response.json(READS[path] ?? null, { status: path in READS ? 200 : 404 });
  });
  return envois;
}

type Ecran = { nom: string; chemin: string; ecran: ReactElement; preparer: () => Promise<void>; envoyer: () => void; changer?: () => void };
const ECRANS: Ecran[] = [
  {
    nom: 'bon de laboratoire', chemin: '/api/lab/orders', ecran: <OrderForm />,
    preparer: async () => {
      fireEvent.change(await screen.findByLabelText(/^Référence patient/), { target: { value: 'AB-0142' } });
      fireEvent.click(screen.getByRole('button', { name: /Type de travail/ }));
      fireEvent.click(await screen.findByRole('option', { name: /Couronne/ }));
    },
    envoyer: () => void fireEvent.submit(document.querySelector('form')!),
    changer: () => void fireEvent.change(screen.getByLabelText(/^Référence patient/), { target: { value: 'AB-0143' } }),
  },
  {
    nom: 'alerte de recherche', chemin: '/api/alerts', ecran: <CreateAlertButton rubric="immo" name="Locaux à Rabat" filters={{ city: 'Rabat' }} />,
    preparer: () => waitFor(() => expect((screen.getByTestId('create-alert') as HTMLButtonElement).disabled).toBe(false)),
    envoyer: () => void fireEvent.click(screen.getByTestId('create-alert')),
  },
  {
    nom: 'nouvelle conversation', chemin: '/api/chat', ecran: <Messages />,
    preparer: async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Nouveau message' }));
      fireEvent.change(await screen.findByLabelText(/^Objet/), { target: { value: 'Question' } });
      fireEvent.change(screen.getByLabelText(/^Message/), { target: { value: 'Bonjour' } });
    },
    envoyer: () => void fireEvent.submit(document.querySelector('form')!),
    changer: () => void fireEvent.change(screen.getByLabelText(/^Message/), { target: { value: 'Bonsoir' } }),
  },
  {
    nom: 'signalement d’une annonce', chemin: '/api/immo/listings/a1/report', ecran: <ReportButton listingId="a1" />,
    preparer: async () => {
      fireEvent.click(screen.getByRole('button', { name: /Signaler l’annonce/ }));
      await screen.findByRole('dialog');
    },
    envoyer: () => void fireEvent.click(screen.getByRole('button', { name: 'Envoyer' })),
    changer: () => void fireEvent.change(screen.getByLabelText(/^Précisions/), { target: { value: 'Autre précision' } }),
  },
];
const repos = () => new Promise((ok) => setTimeout(ok, 80));

describe('Réponse perdue (E8)', () => {
  const jouer = async (envoyer: () => void, envois: unknown[], n: number) => {
    envoyer();
    await waitFor(() => expect(envois).toHaveLength(n));
    await repos();
  };

  it.each(ECRANS)('$nom, même contenu renvoyé : même clé', async ({ chemin, ecran, preparer, envoyer }) => {
    const envois = reseau(chemin, 1);
    renderScreen(ecran);
    await preparer();
    await jouer(envoyer, envois, 1);
    await jouer(envoyer, envois, 2);
    expect(envois[0]!.cle).toMatch(/^[\w-]{16,128}$/);
    expect(envois[1]).toEqual(envois[0]);
  });

  it.each(ECRANS.filter((e) => e.changer))('$nom, contenu changé : nouvelle clé', async ({ chemin, ecran, preparer, envoyer, changer }) => {
    const envois = reseau(chemin, 1);
    renderScreen(ecran);
    await preparer();
    await jouer(envoyer, envois, 1);
    changer!();
    await jouer(envoyer, envois, 2);
    expect(envois[1]!.corps).not.toBe(envois[0]!.corps);
    expect(envois[1]!.cle).not.toBe(envois[0]!.cle);
  });
});

describe('Envoi réussi', () => {
  it('même signalement refait plus tard : nouvelle clé, pas l’ancienne réponse rejouée', async () => {
    const { chemin, ecran, preparer, envoyer } = ECRANS.find((e) => e.nom.startsWith('signalement'))!;
    const envois = reseau(chemin, 0);
    renderScreen(ecran);
    for (const n of [1, 2]) {
      await preparer();
      envoyer();
      await waitFor(() => expect(envois).toHaveLength(n));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }
    expect(envois[1]!.corps).toBe(envois[0]!.corps);
    expect(envois[1]!.cle).not.toBe(envois[0]!.cle);
  });
});
