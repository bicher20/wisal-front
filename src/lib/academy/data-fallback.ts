import type { AcademyMeta } from './types';

/** Libellés de secours si l'API ne répond pas (formats et publics). */
export const FALLBACK_META: AcademyMeta = {
  themes: {},
  formats: { in_person: 'Présentiel', live_online: 'En ligne (direct)', elearning: 'E-learning (à votre rythme)' },
  audiences: { dentist: 'Chirurgiens-dentistes', assistant: 'Assistant(e)s dentaires', prosthetist: 'Prothésistes', student: 'Étudiants' },
  levels: {},
  languages: {},
  cities: [],
};
