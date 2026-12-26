'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Switch, toast } from '@heroui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { LoadFailure } from '@/components/load-failure';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';

type Category = { key: string; label: string; description: string; email: boolean; inApp: boolean; channels: ('email' | 'inApp')[] };
export type Preferences = {
  categories: Category[];
  locked: { key: string; label: string; description: string }[];
  emailPaused: boolean;
  emailBlocked: string | null;
};

const QK = ['notification-preferences'];

function Toggle({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <Switch isSelected={checked} onChange={onChange} isDisabled={disabled} aria-label={label}>
      <Switch.Content>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
      </Switch.Content>
    </Switch>
  );
}

/**
 * Préférences par type de message et par canal (e-mail, notification sur le site), enregistrées à chaque changement,
 * comme GitHub ou LinkedIn. Les messages liés au compte (codes, commandes, reçus) ne se désactivent pas.
 */
export function NotificationPreferences() {
  const { t: tf } = useDictionary();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: QK, queryFn: () => clientFetch<Preferences>('/api/account/notification-preferences') });
  const save = useMutation({
    mutationFn: (body: { categories?: Record<string, { email?: boolean; inApp?: boolean }>; resumeEmails?: boolean }) => clientFetch<Preferences>('/api/account/notification-preferences', { method: 'PUT', body }),
    onSuccess: (data, v) => {
      qc.setQueryData(QK, data);
      toast.success(v.resumeEmails ? tf('espace.notifications.les_e_mails_reprennent', 'Les e-mails reprennent.') : tf('espace.notifications.preference_enregistree', 'Préférence enregistrée'));
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const set = (key: string, channel: 'email' | 'inApp', value: boolean) => save.mutate({ categories: { [key]: { [channel]: value } } });

  return (
    <>
      <div id="preferences" className="mb-4 scroll-mt-24">
        <h2 className="text-xl font-bold text-brand-ink">{tf('espace.notifications.preferences_titre', 'Préférences de notification')}</h2>
        <p className="mt-1 text-sm text-subtle">{tf('espace.notifications.choisissez_ce_que_wisal_vous_envoie_par', 'Choisissez ce que Wisal vous envoie, par e-mail ou dans la cloche du site.')}</p>
      </div>
      {q.isPending ? (
        // `key` : le squelette est retiré, pas transformé en tableau ; sinon le navigateur compte tout le bloc comme déplacé (CLS)
        <div key="attente" className="h-80 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />
      ) : !q.data ? (
        <LoadFailure error={q.error} onRetry={() => void q.refetch()}>{tf('espace.notifications.impossible_de_charger_vos_preferences', 'Impossible de charger vos préférences. Réessayez dans un instant.')}</LoadFailure>
      ) : (
        <div className="grid gap-5">
          {q.data.emailPaused && (
            <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] shadow-card bg-card p-4">
              <p className="text-sm text-ink">{tf('espace.notifications.vous_vous_etes_desinscrit_e_depuis_un_e', 'Vous vous êtes désinscrit(e) depuis un e-mail : seuls les messages liés à votre compte vous parviennent par e-mail.')}</p>
              <Button size="sm" className="bg-brand font-semibold text-white" isPending={save.isPending && save.variables?.resumeEmails} onPress={() => save.mutate({ resumeEmails: true })}>
                {tf('espace.notifications.reprendre_les_e_mails', 'Reprendre les e-mails')}</Button>
            </div>
          )}
          {q.data.emailBlocked && (
            <p role="alert" className="rounded-[var(--radius)] shadow-card bg-card p-4 text-sm text-ink">
              {tf('espace.notifications.les_e_mails_ne_parviennent_plus_a_votre', 'Les e-mails ne parviennent plus à votre adresse (rejet ou signalement). Vérifiez-la dans') + ' '}<Link href="/espace/profil" className="font-semibold text-brand-ink underline">{tf('espace.notifications.profil_et_securite', 'Profil et sécurité')}</Link>{' ' + tf('espace.notifications.ou_ecrivez_nous', 'ou écrivez-nous.')}</p>
          )}
          <section className="overflow-hidden rounded-[var(--radius)] shadow-card bg-card">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">{tf('espace.notifications.preferences_de_notification_par_type_et', 'Préférences de notification par type et par canal')}</caption>
              <thead className="border-b border-line bg-page text-xs uppercase tracking-wide text-subtle">
                <tr>
                  <th scope="col" className="p-4 font-semibold">
                    {tf('espace.notifications.type_de_message', 'Type de message')}</th>
                  <th scope="col" className="w-24 p-4 text-center font-semibold">
                    {tf('espace.notifications.e_mail', 'E-mail')}</th>
                  <th scope="col" className="w-24 p-4 text-center font-semibold">
                    {tf('espace.notifications.sur_le_site', 'Sur le site')}</th>
                </tr>
              </thead>
              <tbody>
                {q.data.categories.map((c) => (
                  <tr key={c.key} className="border-b border-line last:border-0" data-testid={`pref-${c.key}`}>
                    <th scope="row" className="p-4 align-top font-normal">
                      <span className="block font-semibold text-ink">{c.label}</span>
                      <span className="block text-subtle">{c.description}</span>
                    </th>
                    <td className="p-4 text-center align-top">
                      <div className="flex justify-center">
                        <Toggle label={tf('espace.notifications.label_par_e_mail', '{label} par e-mail', { label: c.label })} checked={c.email} onChange={(v) => set(c.key, 'email', v)} disabled={save.isPending} />
                      </div>
                    </td>
                    <td className="p-4 text-center align-top">
                      {c.channels.includes('inApp') ? (
                        <div className="flex justify-center">
                          <Toggle label={tf('espace.notifications.label_sur_le_site', '{label} sur le site', { label: c.label })} checked={c.inApp} onChange={(v) => set(c.key, 'inApp', v)} disabled={save.isPending} />
                        </div>
                      ) : (
                        <>
                          <span className="text-subtle-2" aria-hidden>—</span>
                          <span className="sr-only">{tf('espace.notifications.non_concerne', 'Non concerné')}</span>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {q.data.locked.map((c) => (
                  <tr key={c.key} className="border-b border-line bg-page/50 last:border-0">
                    <th scope="row" className="p-4 align-top font-normal">
                      <span className="block font-semibold text-ink">{c.label}</span>
                      <span className="block text-subtle">{c.description}</span>
                    </th>
                    <td colSpan={2} className="p-4 text-center align-top text-xs font-semibold text-subtle">
                      {tf('espace.notifications.toujours_envoyes', 'Toujours envoyés')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <p className="text-sm text-subtle">
            {tf('espace.notifications.les_alertes_de_recherche_se_reglent_dans', 'Les alertes de recherche se règlent dans') + ' '}<Link href="/espace/alertes" className="font-semibold text-brand-ink underline">{tf('espace.notifications.alertes', 'Alertes')}</Link>.
          </p>
        </div>
      )}
    </>
  );
}
