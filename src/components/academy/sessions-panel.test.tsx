// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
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
    const notice = await screen.findByText(NOTICE);
    expect(notice.textContent).toContain('voit seulement votre nom tant que votre inscription n’est pas confirmée');
    expect(screen.getByText(/ne peut pas s’en servir pour de la publicité sans votre accord séparé/)).toBeTruthy();
    expect(notice.compareDocumentPosition(button!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('formation en ligne : même information', async () => {
    open(course({ format: 'elearning', sessions: [], elearningPrice: 0 }));
    await screen.findByRole('button', { name: 'Accéder à la formation' });
    expect(await screen.findByText(NOTICE)).toBeTruthy();
  });

  it('rien à valider (déjà inscrit, organisateur) : pas de texte inutile', async () => {
    open(course({ canManage: true }));
    await screen.findAllByText('Vous gérez cette formation.');
    expect(screen.queryByText(NOTICE)).toBeNull();
  });
});

describe('Preuve de l’information lue avant l’inscription (A03-4)', () => {
  const NOTICE_PATH = 'GET /api/academy/courses/c1/contact-notice';
  const REGISTER = '/api/academy/sessions/s1/register';
  const notice = (version: string, text: string) => ({ body: { name: 'Institut Fictif', version, text } });
  const start = (routes: Parameters<typeof fakeApi>[0], c = course({ sessions: [session] })) => {
    const api = fakeApi({ 'GET /api/auth/me': { body: ME }, 'GET /api/academy/courses/implantologie': { body: c }, ...routes });
    renderScreen(<SessionsPanel initial={c} />);
    return api;
  };
  const body = (api: ReturnType<typeof fakeApi>, i = 0) => api.of('POST', REGISTER)[i]!.body as Record<string, unknown>;

  it('le texte de l’API remplace celui du site, et sa version part avec l’inscription', async () => {
    const api = start({ [NOTICE_PATH]: notice('v1', 'Texte exact <b>de l’API</b>.'), [`POST ${REGISTER}`]: { status: 201, body: { id: 'r', status: 'confirmed', payment: null } } });
    expect(await screen.findByText('Texte exact <b>de l’API</b>.')).toBeTruthy();
    expect(screen.queryByText(NOTICE)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'S’inscrire' }));
    await waitFor(() => expect(api.of('POST', REGISTER)).toHaveLength(1));
    expect(body(api).contactNoticeVersion).toBe('v1');
  });

  it('formation en ligne : même preuve', async () => {
    const api = start({ [NOTICE_PATH]: notice('v1', 'Texte exact.'), 'POST /api/academy/courses/c1/enroll': { status: 201, body: { id: 'r', status: 'confirmed', payment: null } } }, course({ format: 'elearning', sessions: [], elearningPrice: 0 }));
    await screen.findByText('Texte exact.');
    fireEvent.click(screen.getByRole('button', { name: 'Accéder à la formation' }));
    await waitFor(() => expect(api.of('POST', '/api/academy/courses/c1/enroll').map((c) => (c.body as Record<string, unknown>).contactNoticeVersion)).toEqual(['v1']));
  });

  it('texte changé : relu et montré, aucune inscription sans un nouveau clic', async () => {
    let n = 1;
    const api = start({
      [NOTICE_PATH]: () => notice(`v${n}`, `Texte numéro ${n}.`),
      [`POST ${REGISTER}`]: () => (n === 1 ? ((n = 2), { status: 409, body: { code: 'CONSENT_TEXT_CHANGED', message: 'Le texte a changé : relisez-le.' } }) : { status: 201, body: { id: 'r', status: 'confirmed', payment: null } }),
    });
    await screen.findByText('Texte numéro 1.');
    fireEvent.click(screen.getByRole('button', { name: 'S’inscrire' }));
    await screen.findByText('Texte numéro 2.');
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Vous n’êtes pas encore inscrit');
    expect(document.activeElement).toBe(alert);
    await act(() => new Promise((r) => setTimeout(r, 80)));
    expect(api.of('POST', REGISTER)).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'S’inscrire' }));
    await waitFor(() => expect(api.of('POST', REGISTER)).toHaveLength(2));
    expect(body(api, 1).contactNoticeVersion).toBe('v2');
  });

  it.each([404, 503])('API sans ce texte (%i) : celui du site, inscription possible, aucune version inventée', async (status) => {
    const api = start({ [NOTICE_PATH]: { status }, [`POST ${REGISTER}`]: { status: 201, body: { id: 'r', status: 'confirmed', payment: null } } });
    await screen.findByText(NOTICE);
    fireEvent.click(screen.getByRole('button', { name: 'S’inscrire' }));
    await waitFor(() => expect(api.of('POST', REGISTER)).toHaveLength(1));
    expect(body(api)).not.toHaveProperty('contactNoticeVersion');
  });
});
