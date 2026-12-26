// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, renderScreen, setupScreen } from '@/lib/__tests__/ecran';
import { Form } from './form';

beforeEach(() => {
  setupScreen();
  fakeApi({ 'GET /api/auth/me': { status: 401 }, 'POST /api/auth/refresh': { status: 401 } });
});
const ecran = (protege: boolean) => (
  <>
    <Form protege={protege} saisie={{ nom: 'essai', pour: 'x' }}><input name="ville" aria-label="Ville" /></Form>
    <a href="/immo" onClick={(e) => { e.preventDefault(); suivi(); }}>Annonces</a>
  </>
);
const suivi = vi.fn();
const partir = () => {
  suivi.mockClear();
  fireEvent.click(screen.getByText('Annonces'));
  const e = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(e);
  return { suivi: suivi.mock.calls.length === 1, retenu: e.defaultPrevented };
};

describe('Quitter un long formulaire', () => {
  it('modifié : question posée, et le refus garde la page ; intact ou en cours d’envoi : rien', () => {
    const question = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const vue = renderScreen(ecran(true));
    expect(partir()).toEqual({ suivi: true, retenu: false });
    expect(question).not.toHaveBeenCalled();
    fireEvent.focusIn(screen.getByLabelText('Ville'));
    fireEvent.change(screen.getByLabelText('Ville'), { target: { value: 'Fès' } });
    expect(partir()).toEqual({ suivi: false, retenu: true });
    question.mockReturnValue(true);
    expect(partir().suivi).toBe(true);
    vue.unmount();
    renderScreen(ecran(false));
    fireEvent.change(screen.getByLabelText('Ville'), { target: { value: 'Fès' } });
    expect(partir()).toEqual({ suivi: true, retenu: false });
  });
});
