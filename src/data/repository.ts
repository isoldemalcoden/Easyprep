/**
 * Persistenz als Sammlungen von Datensätzen mit `id`. Das entspricht einer SQLite-Tabelle
 * (collection, id, json) – ein SQLite-Adapter muss nur `RecordStore` implementieren.
 */
import type { Category, Comment, Household, ManualItem, PlanEntry, Rating, Recipe, Settings, ShoppingExtra } from '../domain/types';
import { SEED_RECIPES } from './recipes.seed';

export interface RecordStore {
  all<T extends { id: string }>(collection: string): Promise<T[]>;
  replace<T extends { id: string }>(collection: string, rows: T[]): Promise<void>;
}

export interface KeyValue { getItem(k: string): string | null; setItem(k: string, v: string): void }

export class KeyValueRecordStore implements RecordStore {
  constructor(private kv: KeyValue, private prefix = 'easyprep.v1.') {}
  async all<T>(collection: string): Promise<T[]> {
    const raw = this.kv.getItem(this.prefix + collection);
    if (!raw) return [];
    try {
      return JSON.parse(raw) as T[];
    } catch {
      // Defekte Daten sichern, bevor sie beim nächsten Speichern überschrieben werden
      this.kv.setItem(`${this.prefix}${collection}.corrupt`, raw);
      return [];
    }
  }
  async replace<T>(collection: string, rows: T[]) { this.kv.setItem(this.prefix + collection, JSON.stringify(rows)); }
}

/** Optionaler Cloud-Abgleich; Standard ist „aus“. */
export interface CloudSync { push(state: AppState): Promise<void>; pull(): Promise<Partial<AppState> | null> }
export const noSync: CloudSync = { push: async () => {}, pull: async () => null };

export interface AppState {
  recipes: Recipe[];
  categories: Category[];
  plan: PlanEntry[];
  extras: ShoppingExtra[];
  comments: Comment[];
  ratings: Rating[];
  checked: string[];
  manual: ManualItem[];
  /** „mitgliedId|rezeptId“ */
  favorites: string[];
  household: Household;
  currentUser: string;
  settings: Settings;
  deletedSeeds: string[];
  migrated: boolean;
}

export const PASTELS = ['#BBE8FD', '#BBF2CD', '#FEDFBC', '#FFD0DC', '#E0D0FB'];

const CATEGORIES: Category[] = [
  ['pasta', 'Pasta'], ['ofen', 'Aus dem Ofen'], ['pfanne', 'Pfanne & Topf'], ['klassiker', 'Klassiker'],
  ['suppen', 'Suppen'], ['salate', 'Salate & Bowls'], ['fruehstueck', 'Frühstück'], ['suesses', 'Süßes & Snacks'],
].map(([id, name], order) => ({ id, name, order, hidden: false, color: PASTELS[order % PASTELS.length] }));

export const initialState = (): AppState => ({
  recipes: SEED_RECIPES,
  categories: CATEGORIES,
  plan: [], extras: [], comments: [], ratings: [], checked: [], manual: [], favorites: [],
  household: { id: 'home', name: 'Mein Haushalt', members: [{ id: 'me', name: 'Ich', role: 'admin' }], invites: [] },
  currentUser: 'me',
  settings: { persons: 2, diet: 'alle', warnings: true, thermomix: false, theme: 'pastell', language: 'de' },
  deletedSeeds: [],
  migrated: false,
});

const LISTS = ['recipes', 'categories', 'plan', 'extras', 'comments', 'ratings'] as const;

export async function loadState(store: RecordStore): Promise<AppState> {
  const state = initialState();
  const meta = (await store.all<{ id: string } & Partial<AppState>>('meta'))[0];
  if (!meta) return state;
  for (const key of LISTS) {
    const rows = await store.all<{ id: string; value: never }>(key);
    if (key !== 'recipes' && key !== 'categories') state[key] = rows.map((r) => r.value);
    else if (rows.length) state[key] = rows.map((r) => r.value);
  }
  const { id: _, ...rest } = meta;
  Object.assign(state, rest);
  state.settings = { ...initialState().settings, ...state.settings };
  // Neue Standard-Kategorien aus App-Updates ergänzen
  state.categories = [...state.categories, ...CATEGORIES.filter((c) => !state.categories.some((x) => x.id === c.id))];
  // Neue Start-Rezepte aus App-Updates ergänzen, gelöschte bleiben gelöscht
  const have = new Set(state.recipes.map((r) => r.id));
  state.recipes = [...state.recipes, ...SEED_RECIPES.filter((r) => !have.has(r.id) && !state.deletedSeeds.includes(r.id))];
  return state;
}

export async function saveState(store: RecordStore, s: AppState): Promise<void> {
  for (const key of LISTS) {
    await store.replace(key, (s[key] as object[]).map((value, n) => ({ id: (value as { id?: string }).id ?? String(n), value })));
  }
  const { checked, manual, favorites, household, currentUser, settings, deletedSeeds, migrated } = s;
  await store.replace('meta', [{ id: 'meta', checked, manual, favorites, household, currentUser, settings, deletedSeeds, migrated }]);
}
