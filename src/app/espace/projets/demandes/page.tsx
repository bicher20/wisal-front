import { redirect } from 'next/navigation';

/** Les demandes d'aménagement et de travaux hors projet sont sur la liste des projets. */
export default function Page() {
  redirect('/espace/projets');
}
