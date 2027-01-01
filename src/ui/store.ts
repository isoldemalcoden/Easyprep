import { useEffect, useState } from 'preact/hooks';
import { migrateLegacy } from '../data/backup';
import { KeyValueRecordStore, loadState, saveState, type AppState, type KeyValue } from '../data/repository';
import { LocalAuthProvider, RemoteAuthProvider, type AuthProvider } from '../services/auth/AuthProvider';
import { newId } from '../services/screening/platformDeps';

const memory = new Map<string, string>();
/** localStorage mit Rückfall auf den Arbeitsspeicher (z. B. privater Modus) */
const kv: KeyValue = (() => {
  try { localStorage.getItem('x'); return localStorage; }
  catch { return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => void memory.set(k, v) }; }
})();

export const records = new KeyValueRecordStore(kv);
export const auth: AuthProvider = import.meta.env.VITE_AUTH_URL
  ? new RemoteAuthProvider(import.meta.env.VITE_AUTH_URL)
  : new LocalAuthProvider(records, import.meta.env.VITE_ADMIN_HASH);

let state: AppState | null = null;
const listeners = new Set<() => void>();
let queue = Promise.resolve();
export let saveError = '';

function commit(next: AppState) {
  state = next;
  listeners.forEach((l) => l());
  queue = queue.then(() => saveState(records, next)).then(
    () => { saveError = ''; },
    () => { saveError = 'Speichern fehlgeschlagen (Speicher voll?). Bitte Backup exportieren.'; listeners.forEach((l) => l()); },
  );
}

export const update = (fn: (s: AppState) => Partial<AppState>) => { if (state) commit({ ...state, ...fn(state) }); };

export function useStore(): AppState | null {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    if (state) l();
    else loadState(records).then((s) => { if (!state) commit(migrateLegacy(s, kv, newId)); });
    return () => void listeners.delete(l);
  }, []);
  return state;
}

export const me = (s: AppState) => s.household.members.find((m) => m.id === s.currentUser) ?? s.household.members[0];
