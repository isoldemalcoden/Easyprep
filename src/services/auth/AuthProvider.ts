/**
 * Passwortprüfung für den Admin-Bereich.
 * Die lokale Variante ist nur eine Bedienschranke: wer Zugriff auf das Gerät hat, kann sie umgehen.
 * Für echte Sicherheit RemoteAuthProvider verwenden und Rechte serverseitig prüfen.
 */
import type { RecordStore } from '../../data/repository';
import { hex, pbkdf2 } from './crypto';

export interface AuthProvider {
  needsSetup(): Promise<boolean>;
  setup(password: string): Promise<void>;
  /** false bei falschem Passwort; wirft bei Sperre oder Netzfehler */
  verify(password: string): Promise<boolean>;
}

const ITERATIONS = 310_000;
export const MIN_LENGTH = 8;

export class LocalAuthProvider implements AuthProvider {
  private fails = 0;
  private lockedUntil = 0;

  /** buildHash: optional „iterationen:salt:hash“ aus VITE_ADMIN_HASH */
  constructor(private store: RecordStore, private buildHash?: string) {}

  private async record(): Promise<string | undefined> {
    return this.buildHash || (await this.store.all<{ id: string; value: string }>('auth'))[0]?.value;
  }

  async needsSetup() { return !(await this.record()); }

  async setup(password: string) {
    if (!(await this.needsSetup())) throw new Error('Passwort ist bereits gesetzt');
    if (password.length < MIN_LENGTH) throw new Error(`Mindestens ${MIN_LENGTH} Zeichen`);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const value = `${ITERATIONS}:${salt}:${await pbkdf2(password, salt, ITERATIONS)}`;
    await this.store.replace('auth', [{ id: 'admin', value }]);
  }

  async verify(password: string) {
    if (Date.now() < this.lockedUntil) throw new Error('Zu viele Fehlversuche. Bitte kurz warten.');
    const [iterations, salt, hash] = (await this.record())?.split(':') ?? [];
    const ok = !!hash && (await pbkdf2(password, salt, Number(iterations))) === hash;
    this.fails = ok ? 0 : this.fails + 1;
    if (this.fails >= 5) { this.fails = 0; this.lockedUntil = Date.now() + 60_000; }
    return ok;
  }
}

/** Erwartet POST {password} → 200 {"ok":true}, z. B. eine Supabase Edge Function. */
export class RemoteAuthProvider implements AuthProvider {
  constructor(private url: string) {}
  async needsSetup() { return false; }
  async setup(): Promise<void> { throw new Error('Das Passwort wird im Backend verwaltet'); }
  async verify(password: string) {
    const res = await fetch(this.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password }) });
    if (res.status === 401 || res.status === 403) return false;
    if (!res.ok) throw new Error(`Backend nicht erreichbar (HTTP ${res.status})`);
    return (await res.json()).ok === true;
  }
}
