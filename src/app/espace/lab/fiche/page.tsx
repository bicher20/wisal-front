import type { Metadata } from 'next';
import Link from 'next/link';
import { PageTitle } from '@/components/account/account-shell';
import { ProfileEditorPage } from '@/components/lab/profile-editor';

export const metadata: Metadata = { title: 'Fiche laboratoire' };

export default function LabProfilePage() {
  return (
    <>
      <Link href="/espace/lab" className="mb-2 inline-block text-sm font-semibold text-subtle hover:text-ink">← Laboratoire</Link>
      <PageTitle title="Fiche laboratoire" subtitle="Votre présentation dans l’annuaire des laboratoires : travaux, matériaux, villes desservies, délais et photos." />
      <ProfileEditorPage />
    </>
  );
}
