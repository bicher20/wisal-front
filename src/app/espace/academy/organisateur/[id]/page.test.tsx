// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, ME, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import ManageCourse from './page';

vi.mock('next/navigation', () => ({ useParams: () => ({ id: 'c1' }), useRouter: () => ({ push: () => {} }) }));
vi.mock('@/components/academy/course-form', () => ({ CourseForm: () => null }));

const FULL = 'Des personnes sont inscrites à une session à venir : annulez d’abord cette session (elles seront prévenues), puis archivez la formation.';
const session = { id: 's1', startsAt: '2099-01-10T09:00:00.000Z', endsAt: '2099-01-10T17:00:00.000Z', city: 'Rabat', venue: null, price: 0, capacity: 10, seatsTaken: 2, waitlisted: 0, status: 'scheduled', cancelReason: null };
const COURSE = { id: 'c1', slug: 'formation', title: 'Implantologie', status: 'published', format: 'in_person', organizationId: 'o1', rejectionReason: null, sessions: [session] };
const ARCHIVE = '/api/academy/manage/courses/c1/archive';
const open = (archive: { status?: number; body: unknown }) =>
  fakeApi({
    'GET /api/auth/me': { body: ME },
    'GET /api/academy/meta': { body: {} },
    'GET /api/academy/manage/courses': { body: { items: [] } },
    'GET /api/academy/manage/courses/c1': { body: COURSE },
    'GET /api/academy/manage/sessions/s1/registrations': { body: { items: [] } },
    'POST /api/academy/manage/sessions/s1/cancel': { body: {} },
    [`POST ${ARCHIVE}`]: archive,
  });

beforeEach(setupScreen);

describe('Archiver une formation (lot B2 : COURSE_HAS_ATTENDEES)', () => {
  it('des inscrits à venir : message de l’API gardé à l’écran, lien vers les sessions, retiré après l’annulation', async () => {
    open({ status: 409, body: { code: 'COURSE_HAS_ATTENDEES', message: FULL } });
    renderScreen(<ManageCourse />);
    fireEvent.click(await screen.findByRole('button', { name: 'Archiver' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(FULL);
    expect(screen.getByRole('link', { name: 'Voir les sessions à annuler' }).getAttribute('href')).toBe('#sessions');
    expect(document.getElementById('sessions')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Voir les inscrits' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Annuler cette session' }));
    fireEvent.change(screen.getByLabelText(/^Motif de l’annulation/), { target: { value: 'Salle indisponible' } });
    fireEvent.click(screen.getByRole('button', { name: 'Annuler la session' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('API actuelle, sans ce code : l’archivage réussit sans avertissement', async () => {
    const api = open({ body: { status: 'archived' } });
    renderScreen(<ManageCourse />);
    fireEvent.click(await screen.findByRole('button', { name: 'Archiver' }));
    await waitFor(() => expect(api.of('POST', ARCHIVE)).toHaveLength(1));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('Coordonnées des inscrits (lot B2 : nulles avant la confirmation)', () => {
  it('jamais de lien « mailto:null » : dit quand les coordonnées seront visibles', async () => {
    const person = { message: null, createdAt: '2026-07-01T10:00:00.000Z', promotedAt: null, lastName: 'Fictif' };
    fakeApi({
      'GET /api/auth/me': { body: ME },
      'GET /api/academy/meta': { body: {} },
      'GET /api/academy/manage/courses': { body: { items: [] } },
      'GET /api/academy/manage/courses/c1': { body: COURSE },
      'GET /api/academy/manage/sessions/s1/registrations': {
        body: { items: [
          { ...person, id: 'r1', firstName: 'Confirmé', status: 'confirmed', email: 'confirme@exemple.test', phone: '+212600000001' },
          { ...person, id: 'r2', firstName: 'Attente', status: 'waitlisted', email: null, phone: null },
          { ...person, id: 'r3', firstName: 'Paiement', status: 'pending_payment', email: null, phone: null },
        ] },
      },
    });
    renderScreen(<ManageCourse />);
    fireEvent.click(await screen.findByRole('button', { name: 'Voir les inscrits' }));
    await screen.findByText('Attente Fictif');
    expect([...document.querySelectorAll('a[href^="mailto:"]')].map((a) => a.getAttribute('href'))).toEqual(['mailto:confirme@exemple.test']);
    expect(screen.getAllByText('Coordonnées visibles une fois l’inscription confirmée.')).toHaveLength(2);
  });
});
