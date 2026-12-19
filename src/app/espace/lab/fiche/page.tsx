import { dict } from '@/lib/content/dictionary';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageTitle } from '@/components/account/account-shell';
import { ProfileEditorPage } from '@/components/lab/profile-editor';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('espace.labo.fiche_laboratoire', 'Fiche laboratoire') };
}

export default async function LabProfilePage() {
  const { t: tf } = await dict();
  return (
    <>
      <Link href="/espace/lab" className="mb-2 inline-block text-sm font-semibold text-subtle hover:text-ink">{tf('espace.labo.laboratoire_2', '← Laboratoire')}</Link>
      <PageTitle title={tf('espace.labo.fiche_laboratoire', 'Fiche laboratoire')} subtitle={tf('espace.labo.votre_presentation_dans_l_annuaire_des', 'Votre présentation dans l’annuaire des laboratoires : travaux, matériaux, villes desservies, délais et photos.')} />
      <ProfileEditorPage />
    </>
  );
}
