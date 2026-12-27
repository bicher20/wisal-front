'use client';

import { Button } from '@heroui/react';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { UUID } from '@/lib/cabinet/adresse';
import { projetsOuverts, useCreation, useEtapes, useProjets } from '@/lib/cabinet/api';
import { adopterBrouillons, BROUILLON_VIDE, commence, effacerBrouillon, effacerSansCompte, garderBrouillon, lireBrouillons, type Brouillon, type BrouillonGarde } from '@/lib/cabinet/brouillon';
import { CREATION as SUITE } from '@/lib/cabinet/entree';
import { etapesAChoisir, renseignes, reperesApi } from '@/lib/cabinet/etapes';
import { TYPE } from '@/lib/cabinet/textes';
import { KINDS, SANS_REPERE, type ItemInput, type Kind, type RefKind, type Step } from '@/lib/cabinet/types';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { Form } from '@/components/forms/form';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useSendKey } from '@/lib/send-key';
import { loginHref, useMe } from '@/lib/session';
import { ChampsReperes } from './champs-reperes';
import { ChoixEtapes, ChoixType } from './creation-ecrans';
import { RepriseBrouillons, RepriseSansCompte } from './reprise-brouillon';

const AJOUTABLES: RefKind[] = ['listing', 'product', 'professional'];
/** `?ajouter=listing:<id>` : la fiche d'où vient la personne entre dans le projet dès sa création. */
function elementDemande(v: string | null): ItemInput[] {
  const [kind, refId] = (v ?? '').split(':');
  const k = AJOUTABLES.find((x) => x === kind);
  return k && refId && UUID.test(refId) ? [{ kind: k, refId }] : [];
}

/** Contenu envoyé à l'API : seulement ce que la personne a dit. */
export const corps = (b: BrouillonGarde, etapes: readonly Step[]) => ({
  kind: b.kind,
  ...renseignes(reperesApi(b.reperes)),
  steps: etapesAChoisir(etapes).flatMap((step) => (b.marques[step] ? [{ step, mark: b.marques[step] }] : [])),
  items: b.items,
});

/**
 * Création en trois écrans, la même avec ou sans compte. `onBrouillon` : la page publique montre le parcours à mesure de la
 * saisie. Sans compte, « Enregistrer » passe par l'inscription, et la saisie est retrouvée ensuite (brouillon de l'onglet).
 */
export function CreationProjet({ publique = false, onBrouillon }: { publique?: boolean; onBrouillon?: (b: Brouillon) => void }) {
  const { t: tf, tm } = useDictionary();
  const router = useRouter();
  const { data: me, isPending } = useMe();
  const compte = me?.id ?? null;
  const [b, setB] = useState<Brouillon | null>(null);
  const creer = useCreation();
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const { keyFor, forget } = useSendKey();
  const titre = useRef<HTMLHeadingElement>(null);
  const bouge = useRef(false);

  const etapes = useEtapes(b?.kind ?? 'creation');
  // Projets de la personne : elle voit qu'elle en a déjà un avant d'en créer un second
  const enCours = projetsOuverts(useProjets(!publique).data?.items)[0];
  /** Brouillons à reprendre ou à recommencer, avant toute question ; et ceux d'un visiteur, à reconnaître d'abord. */
  const [reprise, setReprise] = useState<BrouillonGarde[] | null>(null);
  const [choisi, setChoisi] = useState(false);
  const [sansCompte, setSansCompte] = useState<BrouillonGarde[] | null>(null);

  const montrer = (suivant: Brouillon) => {
    setReprise(null);
    setB(suivant);
  };
  /** Après un choix de la personne : le brouillon se garde, et le focus suit le titre. À l'arrivée, rien ne bouge. */
  const poser = (suivant: Brouillon) => {
    bouge.current = true;
    garderBrouillon(suivant);
    montrer(suivant);
  };
  const vierge = (kind: Kind | null, items: ItemInput[] = []): Brouillon => ({ ...BROUILLON_VIDE, compte, kind, ecran: kind ? 2 : 1, items });
  /** Brouillon commencé de ce type, avec la fiche d'où vient la personne. Rien ne vient jamais d'un autre type. */
  const gardes = (items: ItemInput[], kind?: Kind) => lireBrouillons(compte).filter((x) => commence(x) && (!kind || x.kind === kind)).map((x) => (items.length ? { ...x, items } : x));
  const choisirType = (kind: Kind, items: ItemInput[]) => {
    const commences = gardes(items, kind);
    if (!commences.length) return poser(vierge(kind, items));
    setB(null);
    setChoisi(true);
    setReprise(commences);
  };
  /** Arrivée : le type demandé par l'adresse (`?type=`), sinon les brouillons gardés, sinon la première question. */
  const arriver = () => {
    const q = new URLSearchParams(window.location.search);
    const items = elementDemande(q.get('ajouter'));
    const type = KINDS.find((k) => k === q.get('type'));
    const commences = gardes(items, type);
    if (commences.length) setReprise(commences);
    else montrer(vierge(type ?? null, items));
  };
  // Les brouillons et l'adresse n'existent que dans le navigateur, et dépendent du compte : lus une fois celui-ci connu
  const [arrive, setArrive] = useState(false);
  if (!arrive && !isPending && typeof window !== 'undefined') {
    setArrive(true);
    const visiteur = compte ? lireBrouillons(null) : [];
    if (visiteur.length) setSansCompte(visiteur);
    else arriver();
  }
  useEffect(() => {
    if (b) onBrouillon?.(b);
  }, [b, onBrouillon]);
  const ecran = b?.ecran;
  useEffect(() => {
    if (bouge.current) {
      titre.current?.focus({ preventScroll: true });
      titre.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [ecran]);

  const changer = useCallback((p: Partial<Brouillon>) => {
    if (!b) return;
    const suivant = { ...b, ...p, compte: compte ?? b.compte };
    if (p.ecran) bouge.current = true;
    setB(suivant);
    garderBrouillon(suivant);
  }, [b, compte]);

  const deja = !publique && enCours && (
    <p className="mb-6 rounded-2xl bg-brand-soft p-4 text-ink">
      {tf('projet.creation.deja', 'Vous avez déjà un projet en cours : {nom}.', { nom: enCours.name })}{' '}
      <Link href={`/espace/projets/${enCours.id}`} className="font-semibold text-brand-ink underline underline-offset-4">{tf('projet.creation.deja_ouvrir', 'Ouvrir ce projet')}</Link>
    </p>
  );

  if (sansCompte)
    return (
      <div>
        {deja}
        <RepriseSansCompte
          brouillons={sansCompte}
          onReprendre={() => {
            adopterBrouillons(compte!);
            setSansCompte(null);
            // Reconnu à l'instant : le plus récent s'ouvre sans reposer la question
            const [dernier] = lireBrouillons(compte);
            if (dernier) poser(dernier);
            else arriver();
          }}
          onEffacer={() => {
            effacerSansCompte();
            setSansCompte(null);
            arriver();
          }}
        />
      </div>
    );
  if (reprise)
    return (
      <div>
        {deja}
        <RepriseBrouillons
          brouillons={reprise}
          suivre={choisi}
          onContinuer={poser}
          onRecommencer={(x) => {
            effacerBrouillon(x);
            poser(vierge(x.kind));
          }}
          onAutre={() => {
            poser(vierge(null, elementDemande(new URLSearchParams(window.location.search).get('ajouter'))));
          }}
        />
      </div>
    );
  if (!b) return <div className="h-96 animate-pulse rounded-2xl bg-page" aria-busy />;

  const envoyer = () => {
    if (!b.kind || creer.isPending) return;
    const body = corps({ ...b, kind: b.kind }, etapes);
    creer.mutate({ body, key: keyFor(body) }, {
      onSuccess: (d) => {
        forget();
        effacerBrouillon({ compte, kind: b.kind });
        router.push(`/espace/projets/${d.id}`);
      },
      // Repère refusé : retour à l'écran qui le porte, chaque message sous son champ
      onError: (e) => {
        const refus = Object.fromEntries(Object.entries(fieldErrors(e)).filter(([k]) => k in SANS_REPERE));
        setErreurs(refus);
        if (Object.keys(refus).length) changer({ ecran: 2 });
      },
    });
  };
  const suivant = (e: FormEvent) => {
    e.preventDefault();
    if (b.ecran === 3) return envoyer();
    setErreurs({});
    creer.reset();
    changer({ ecran: 3 });
  };
  const titres = [tf('projet.creation.titre_1', 'Quel est votre projet ?'), tf('projet.creation.titre_2', 'Vos premiers repères'), tf('projet.creation.titre_3', 'Où en êtes-vous ?')];
  const aides = [
    null,
    tf('projet.creation.aide_2', 'Tout est facultatif. Ce que vous indiquez sera proposé dans vos demandes, et vous pourrez le changer.'),
    tf('projet.creation.aide_3', 'Une étape écartée peut être reprise à tout moment.'),
  ];

  return (
    <div>
      {deja}
      <p className="text-sm font-semibold text-subtle">{tf('projet.creation.ecran', 'Question {n} sur 3', { n: b.ecran })}{b.ecran > 1 && b.kind ? ` · ${tm(TYPE[b.kind].nom)}` : ''}</p>
      <div aria-hidden className="mt-2 grid grid-cols-3 gap-1.5">{[1, 2, 3].map((n) => <span key={n} className={`h-1.5 rounded-full ${n <= b.ecran ? 'bg-brand' : 'bg-default'}`} />)}</div>
      <h2 ref={titre} tabIndex={-1} className="mt-5 text-2xl font-bold text-brand-ink outline-none!">{titres[b.ecran - 1]}</h2>
      {aides[b.ecran - 1] && <p className="mt-1.5 text-subtle">{aides[b.ecran - 1]}</p>}

      <div className="mt-5">
        {b.ecran === 1 || !b.kind ? (
          <ChoixType value={b.kind} onChoisir={(k) => (k === b.kind ? changer({ ecran: 2 }) : choisirType(k, b.items))} />
        ) : (
          <Form onSubmit={suivant} validationErrors={erreurs} className="flex flex-col gap-6">
            {b.ecran === 2 ? <ChampsReperes value={b.reperes} onChange={(reperes) => changer({ reperes })} /> : <ChoixEtapes kind={b.kind} marques={b.marques} onChange={(marques) => changer({ marques })} />}
            {creer.error && !Object.keys(erreurs).length && <p role="alert" className="text-sm text-danger">{errorMessage(creer.error)}</p>}
            {b.ecran === 3 && b.items.length > 0 && (
              <p className="text-sm text-subtle">
                {tf('projet.creation.element', 'La fiche que vous consultiez sera ajoutée au projet.')}{' '}
                <button type="button" onClick={() => changer({ items: [] })} className="min-h-11 font-semibold text-brand-ink underline">{tf('projet.creation.element_non', 'Ne pas l’ajouter')}</button>
              </p>
            )}
            {b.ecran === 3 && !me ? (
              <EnregistrerSansCompte />
            ) : (
              <Button type="submit" isPending={creer.isPending} className="h-12 w-full bg-brand px-7 font-semibold text-white sm:w-auto sm:self-start">
                {b.ecran === 2 ? tf('projet.creation.continuer', 'Continuer') : publique ? tf('projet.creation.enregistrer', 'Enregistrer mon projet') : tf('projet.creation.creer', 'Créer mon projet')}
              </Button>
            )}
          </Form>
        )}
      </div>
      {b.ecran > 1 && (
        <button type="button" disabled={creer.isPending} onClick={() => changer({ ecran: b.ecran === 3 ? 2 : 1 })} className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-ink hover:underline">
          <ArrowLeft size={16} aria-hidden /> {tf('projet.creation.retour', 'Retour')}
        </button>
      )}
    </div>
  );
}

function EnregistrerSansCompte() {
  const { t: tf } = useDictionary();
  return (
    <div className="rounded-2xl bg-brand-soft p-5">
      <p className="font-semibold text-brand-ink">{tf('projet.public.garder', 'Gardez ce projet et suivez vos demandes')}</p>
      <p className="mt-1 text-sm text-subtle">{tf('projet.public.garder_aide', 'Il faut un compte, gratuit. Votre saisie vous attend juste après, dans cet onglet.')}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link href={`/inscription?suite=${encodeURIComponent(SUITE)}`} className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand px-7 font-semibold text-white hover:bg-brand-hover sm:w-auto">{tf('projet.creation.enregistrer', 'Enregistrer mon projet')}</Link>
        <Link href={loginHref(SUITE)} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-ink hover:underline">{tf('projet.public.deja_compte', 'J’ai déjà un compte')}</Link>
      </div>
    </div>
  );
}
