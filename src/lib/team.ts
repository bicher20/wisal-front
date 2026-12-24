import { dictRecord } from '@/lib/content/current';

/** Rôles d'une structure, du plus large au plus limité. */
// @dictionnaire option.roles_structure
export const ORG_ROLES: Record<string, string> = dictRecord('option.roles_structure', { owner: 'Propriétaire', admin: 'Administrateur', member: 'Membre' });

export type TeamMember = { userId: string; firstName: string; lastName: string; email: string; role: 'owner' | 'admin' | 'member' };
export type TeamInvitation = { id: string; email: string; role: 'admin' | 'member'; sentAt: string; expiresAt: string; expired: boolean };

/** Mêmes règles que l'API : le propriétaire ne se retire pas, et lui seul touche aux administrateurs. */
export const canRemove = (viewer: string, target: TeamMember['role']) => (viewer === 'owner' ? target !== 'owner' : viewer === 'admin' && target === 'member');
export const canInvite = (viewer: string, role: TeamInvitation['role']) => viewer === 'owner' || (viewer === 'admin' && role === 'member');
