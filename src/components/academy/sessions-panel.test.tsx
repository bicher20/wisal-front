// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import type { CourseDetail, PublicSession } from '@/lib/academy/types';
import { SessionsPanel } from './sessions-panel';

const session = { id: 's1', startsAt: '2099-01-10T09:00:00.000Z', endsAt: '2099-01-10T17:00:00.000Z', city: 'Rabat', venue: null, price: 0, capacity: 10, seatsLeft: 4, full: false, status: 'scheduled', cancelReason: null, registrationOpen: true, myRegistration: null, onlineUrl: null } as unknown as PublicSession;
const course = (over: object = {}) => ({ id: 'c1', slug: 'implantologie', title: 'Implantologie', format: 'in_person', organization: { id: 'o1', name: 'Institut Fictif', city: null, verified: false }, canManage: false, myRegistration: null, sessions: [session, { ...session, id: 's2' }], ...over }) as unknown as CourseDetail;
const open = (c: CourseDetail, me: object = { body: ME }) => {
  fakeApi({ 'GET /api/auth/me': me, 'GET /api/academy/courses/implantologie': { body: c } });
  renderScreen(<SessionsPanel initial={c} />);
};
const NOTICE = /sont transmis à Institut Fictif/;
beforeEach(setupScreen);

describe('Inscription : partage des coordonnées annoncé avant de valider (A03-4)', () => {
  it('l’organisme est nommé, une seule fois, avant le premier bouton', async () => {
    open(course());
    const [button] = await screen.findAllByRole('button', { name: 'S’inscrire' });
    const notice = screen.getByText(NOTICE);
    expect(notice.textContent).toContain('voit seulement votre nom tant que votre inscription n’est pas confirmée');
    expect(screen.getByText(/ne peut pas s’en servir pour de la publicité sans votre accord séparé/)).toBeTruthy();
    expect(notice.compareDocumentPosition(button!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('formation en ligne : même information', async () => {
    open(course({ format: 'elearning', sessions: [], elearningPrice: 0 }));
    await screen.findByRole('button', { name: 'Accéder à la formation' });
    expect(screen.getByText(NOTICE)).toBeTruthy();
  });

  it('rien à valider (déjà inscrit, organisateur) : pas de texte inutile', async () => {
    open(course({ canManage: true }));
    await screen.findAllByText('Vous gérez cette formation.');
    expect(screen.queryByText(NOTICE)).toBeNull();
  });
});
