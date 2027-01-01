/**
 * JSON-Backup und einmalige Migration. Importdateien gelten als nicht vertrauenswürdig:
 * jedes Feld wird geprüft. Passwort, Haushalt, Rollen und Einladungen sind nie Teil des Backups.
 */
import { parseIngredient, slug } from '../domain/ingredients';
import { ingredientTextLine, SEASONS } from '../domain/recipe';
import { AISLES } from '../domain/shopping';
import type { Category, Recipe, Step } from '../domain/types';
import { PASTELS, type AppState, type KeyValue } from './repository';

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v.slice(0, 2000) : fallback);
const num = (v: unknown, fallback: number, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

export function exportBackup(s: AppState): string {
  const { recipes, categories, plan, extras, comments, ratings, manual, favorites, settings } = s;
  return JSON.stringify({ app: 'EasyPrep', version: 1, recipes, categories, plan, extras, comments, ratings, manual, favorites, settings }, null, 2);
}

export function sanitizeRecipe(v: unknown, newId: () => string): Recipe | null {
  const r = obj(v);
  const title = str(r.title ?? r.name).trim();
  if (!title) return null;
  const ingredients = list(r.ingredients ?? r.zutaten).map((i) => {
    if (typeof i === 'string') return parseIngredient(i);
    const o = obj(i);
    const name = str(o.name);
    const amount = typeof o.amount === 'number' || typeof o.amount === 'string' ? `${o.amount} ` : '';
    const parsed = parseIngredient(`${amount}${amount ? str(o.unit) : ''} ${name}`.trim());
    return o.estimated === true ? { ...parsed, estimated: true } : parsed;
  }).filter((i) => i.name);
  const steps: Step[] = list(r.steps ?? r.zubereitung).map((s) => {
    const o = obj(s);
    return {
      text: typeof s === 'string' ? s.slice(0, 2000) : str(o.text),
      minutes: num(o.minutes, 5, 0, 1440), passive: o.passive === true,
      ...(str(o.tm) ? { tm: str(o.tm) } : {}),
    };
  }).filter((s) => s.text);
  const source = obj(r.source);
  const storage = obj(r.storage);
  const status = str(r.status);
  return {
    id: str(r.id) || newId(),
    title,
    categoryId: str(r.categoryId, 'pfanne'),
    servings: num(r.servings ?? r.portions, 2, 1, 50),
    minutes: num(r.minutes ?? r.time, 30, 0, 1440),
    ingredients,
    steps,
    storage: { fridgeDays: num(storage.fridgeDays, 1, 0, 30), freezable: storage.freezable === true, tip: str(storage.tip) },
    uploadedBy: str(r.uploadedBy, 'Import'),
    source: { type: (['seed', 'image', 'link', 'manual'].includes(str(source.type)) ? source.type : 'manual') as Recipe['source']['type'], ref: str(source.ref) },
    status: (['seed', 'auto-imported', 'needs-review', 'reviewed'].includes(status) ? status : 'needs-review') as Recipe['status'],
    createdAt: str(r.createdAt) || new Date().toISOString(),
    ...(r.given ? { given: {
      kcal: num(obj(r.given).kcal, 0, 0, 10000), protein: num(obj(r.given).protein, 0, 0, 1000),
      carbs: num(obj(r.given).carbs, 0, 0, 1000), fat: num(obj(r.given).fat, 0, 0, 1000),
    } } : {}),
    ...(Array.isArray(r.seasons) ? { seasons: SEASONS.filter((x) => list(r.seasons).includes(x)) } : {}),
    ...(Array.isArray(r.labels) ? { labels: (['Fisch', '10 Min.', 'High Protein', 'Vegan', 'Vegetarisch'] as const).filter((x) => list(r.labels).includes(x)) } : {}),
  };
}

const merge = <T extends { id: string }>(current: T[], incoming: T[]) => [...new Map([...current, ...incoming].map((x) => [x.id, x])).values()];

export function importBackup(state: AppState, json: string, newId: () => string): AppState {
  const data = obj(JSON.parse(json));
  if (data.app !== 'EasyPrep') throw new Error('Keine EasyPrep-Sicherung');
  const recipes = list(data.recipes).map((r) => sanitizeRecipe(r, newId)).filter((r): r is Recipe => !!r);
  const categories: Category[] = list(data.categories).map((c, n) => {
    const o = obj(c);
    return {
      id: str(o.id) || newId(), name: str(o.name, 'Kategorie'), order: num(o.order, n, 0, 999), hidden: o.hidden === true,
      color: /^#[0-9a-f]{6}$/i.test(str(o.color)) ? str(o.color) : PASTELS[0],
    };
  });
  const allRecipes = merge(state.recipes, recipes);
  const ids = new Set(allRecipes.map((r) => r.id));
  const entry = (v: unknown) => {
    const o = obj(v);
    return ids.has(str(o.recipeId)) ? { id: str(o.id) || newId(), recipeId: str(o.recipeId), persons: num(o.persons, 2, 1, 50), o } : null;
  };
  const plan = list(data.plan).flatMap((v) => {
    const e = entry(v);
    if (!e) return [];
    const { o, ...rest } = e;
    const day = Math.round(num(o.day, 0, 0, 6));
    return [{ ...rest, day, cookDay: Math.round(num(o.cookDay, day, 0, day)) }];
  });
  const extras = list(data.extras).flatMap((v) => {
    const e = entry(v);
    return e ? [{ id: e.id, recipeId: e.recipeId, persons: e.persons }] : [];
  });
  const comments = list(data.comments).map((c) => {
    const o = obj(c);
    return { id: str(o.id) || newId(), recipeId: str(o.recipeId), author: str(o.author), text: str(o.text), createdAt: str(o.createdAt) };
  }).filter((c) => ids.has(c.recipeId) && c.text);
  const ratings = list(data.ratings).map((c) => {
    const o = obj(c);
    return { recipeId: str(o.recipeId), author: str(o.author), stars: Math.round(num(o.stars, 3, 1, 5)) };
  }).filter((c) => ids.has(c.recipeId));
  const manual = list(data.manual).map((m) => {
    const o = obj(m);
    return { id: str(o.id) || newId(), name: str(o.name).trim(), aisle: AISLES.find((a) => a === o.aisle) ?? 'Sonstiges' };
  }).filter((m) => m.name);
  const s = obj(data.settings);
  return {
    ...state,
    recipes: allRecipes,
    categories: merge(state.categories, categories),
    plan: merge(state.plan, plan),
    extras: merge(state.extras, extras),
    comments: merge(state.comments, comments),
    manual: merge(state.manual, manual),
    favorites: [...new Set([...state.favorites, ...list(data.favorites).map((f) => str(f)).filter((f) => ids.has(f.split('|')[1]))])],
    ratings: [...new Map([...state.ratings, ...ratings].map((x) => [`${x.recipeId}|${x.author}`, x])).values()],
    settings: {
      persons: num(s.persons, state.settings.persons, 1, 50),
      diet: (['alle', 'vegetarisch', 'vegan'].includes(str(s.diet)) ? s.diet : state.settings.diet) as AppState['settings']['diet'],
      warnings: typeof s.warnings === 'boolean' ? s.warnings : state.settings.warnings,
      thermomix: typeof s.thermomix === 'boolean' ? s.thermomix : state.settings.thermomix,
      language: (['de', 'en', 'es'].includes(str(s.language)) ? s.language : state.settings.language) as AppState['settings']['language'],
      theme: (['pastell', 'weihnachten', 'herbst'].includes(str(s.theme)) ? s.theme : state.settings.theme) as AppState['settings']['theme'],
    },
    deletedSeeds: state.deletedSeeds.filter((id) => !recipes.some((r) => r.id === id)),
  };
}

/** Schlüssel des alten Web-Prototyps – Annahme, an die echten Namen anpassen. */
export const LEGACY_KEYS = ['easyprep_recipes', 'mealprep_recipes', 'recipes'];

export function migrateLegacy(state: AppState, kv: KeyValue, newId: () => string): AppState {
  if (state.migrated) return state;
  const titles = new Set(state.recipes.map((r) => slug(r.title)));
  const found: Recipe[] = [];
  for (const key of LEGACY_KEYS) {
    let rows: unknown[] = [];
    try { rows = list(JSON.parse(kv.getItem(key) ?? '[]')); } catch { continue; }
    for (const row of rows) {
      const r = sanitizeRecipe({ ...obj(row), id: undefined }, newId);
      if (r && !titles.has(slug(r.title))) { titles.add(slug(r.title)); found.push(r); }
    }
  }
  // Alte Daten bleiben unangetastet liegen
  return { ...state, recipes: [...state.recipes, ...found], migrated: true };
}

export const recipeToText = (r: Recipe) => ({
  ingredients: r.ingredients.map(ingredientTextLine).join('\n'),
  steps: r.steps.map((s) => s.text).join('\n'),
});
