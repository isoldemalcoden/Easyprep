/**
 * Haushalt, Rollen und Einladungen. Alle Funktionen sind rein (Household rein, Household raus),
 * damit sie später unverändert serverseitig laufen können. Ohne Backend gilt eine Einladung
 * nur auf dem Gerät, das sie erzeugt hat.
 */
import type { Household, Invite, Role } from '../domain/types';
import { randomCode, sha256 } from './auth/crypto';

export const inviteActive = (i: Invite, now = new Date()) => !i.revoked && new Date(i.expiresAt) > now;

export async function createInvite(h: Household, by: string, days: number, baseUrl: string, now = new Date()) {
  const code = randomCode(8);
  const token = randomCode(24);
  const invite: Invite = { code, tokenHash: await sha256(token), expiresAt: new Date(now.getTime() + days * 86_400_000).toISOString(), revoked: false, createdBy: by };
  const link = `${baseUrl}?invite=${code}&token=${token}`;
  return { household: { ...h, invites: [...h.invites, invite] }, invite, link };
}

export const revokeInvite = (h: Household, code: string): Household =>
  ({ ...h, invites: h.invites.map((i) => (i.code === code ? { ...i, revoked: true } : i)) });

/** Rotation: alle bisherigen Codes widerrufen, dann neu erzeugen. */
export const rotateInvites = (h: Household, by: string, days: number, baseUrl: string) =>
  createInvite({ ...h, invites: h.invites.map((i) => ({ ...i, revoked: true })) }, by, days, baseUrl);

/** Akzeptiert einen Einladungslink oder einen nackten Code. */
export function parseInvite(input: string): { code: string; token?: string } | null {
  const text = input.trim();
  const code = text.match(/[?&]invite=([A-Za-z0-9]+)/)?.[1];
  if (code) return { code: code.toUpperCase(), token: text.match(/[?&]token=([A-Za-z0-9]+)/)?.[1] };
  return /^[A-Za-z0-9]{8}$/.test(text) ? { code: text.toUpperCase() } : null;
}

export async function redeem(h: Household, input: string, name: string, memberId: string, now = new Date()): Promise<Household> {
  const parsed = parseInvite(input);
  if (!parsed) throw new Error('Kein gültiger Link oder Code');
  const invite = h.invites.find((i) => i.code === parsed.code);
  if (!invite) throw new Error('Code auf diesem Gerät unbekannt. Geräteübergreifendes Teilen braucht ein Backend.');
  if (invite.revoked) throw new Error('Dieser Code wurde widerrufen');
  if (!inviteActive(invite, now)) throw new Error('Dieser Code ist abgelaufen');
  if (parsed.token && (await sha256(parsed.token)) !== invite.tokenHash) throw new Error('Token stimmt nicht');
  if (!name.trim()) throw new Error('Bitte einen Namen eingeben');
  if (h.members.some((m) => m.name.toLowerCase() === name.trim().toLowerCase())) throw new Error('Name ist schon vergeben');
  return { ...h, members: [...h.members, { id: memberId, name: name.trim(), role: 'user' }] };
}

const admins = (h: Household) => h.members.filter((m) => m.role === 'admin').length;

export function setRole(h: Household, id: string, role: Role): Household {
  if (role === 'user' && admins(h) === 1 && h.members.find((m) => m.id === id)?.role === 'admin') throw new Error('Mindestens ein Admin muss bleiben');
  return { ...h, members: h.members.map((m) => (m.id === id ? { ...m, role } : m)) };
}

export function removeMember(h: Household, id: string): Household {
  setRole(h, id, 'user'); // prüft den letzten Admin
  return { ...h, members: h.members.filter((m) => m.id !== id) };
}
