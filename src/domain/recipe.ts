import { catalogItem, grams, lookup, slug } from './ingredients';
import type { Ingredient, Nutrition, Recipe, Season, Unit } from './types';

export const SEASONS: Season[] = ['Frühling', 'Sommer', 'Herbst', 'Winter'];
export const currentSeason = (d = new Date()): Season => SEASONS[Math.floor(((d.getMonth() + 10) % 12) / 3)];

const SEASON_HINTS: [Season, RegExp][] = [
  ['Frühling', /spargel|bärlauch|rhabarber/i],
  ['Sommer', /erdbeer|wassermelone|pfirsich|aprikose|grill/i],
  ['Herbst', /kürbis(?!kern)|maronen|zwetschge|pflaume|rotkohl|wirsing|austernpilz/i],
  ['Winter', /spekulatius|lebkuchen|maronen|grünkohl|rotkohl|glühwein|advent|weihnacht|wirsing|schmorbraten|rouladen|camembert/i],
];

/** Gepflegte Angabe, sonst Vorschlag aus Titel und Zutaten (für Importe). */
export function seasonsOf(r: Recipe): Season[] {
  if (r.seasons) return r.seasons;
  const text = `${r.title} ${r.ingredients.map((i) => i.name).join(' ')}`;
  return SEASON_HINTS.filter(([, re]) => re.test(text)).map(([s]) => s);
}

export function nutrition(r: Recipe): Nutrition {
  if (r.given) return { ...r.given, coverage: 1 };
  const total = [0, 0, 0, 0];
  let known = 0;
  for (const i of r.ingredients) {
    const item = catalogItem(i.key);
    if (!item) continue;
    known++;
    item.per100.forEach((v, n) => (total[n] += (v * grams(i)) / 100));
  }
  const [kcal, protein, carbs, fat] = total.map((v) => Math.round(v / Math.max(1, r.servings)));
  return { kcal, protein, carbs, fat, coverage: r.ingredients.length ? known / r.ingredients.length : 0 };
}

export type Tag = 'Fisch' | '10 Min.' | 'High Protein' | 'Vegan' | 'Vegetarisch';
export const ALL_TAGS: Tag[] = ['Fisch', '10 Min.', 'High Protein', 'Vegan', 'Vegetarisch'];

export function tags(r: Recipe): Tag[] {
  const items = r.ingredients.map((i) => catalogItem(i.key));
  // Ernährungs-Tags nur, wenn wirklich jede Zutat bekannt ist
  const complete = items.length > 0 && items.every(Boolean);
  const out: Tag[] = [];
  if (items.some((i) => i?.kind === 'fish' && i.key !== 'worcestershiresauce')) out.push('Fisch');
  if ((r.minutes > 0 && r.minutes <= 10) || r.labels?.includes('10 Min.')) out.push('10 Min.');
  if (nutrition(r).protein >= 30 || r.labels?.includes('High Protein')) out.push('High Protein');
  if (complete && items.every((i) => i!.kind === 'plant')) out.push('Vegan');
  if (complete && items.every((i) => i!.kind === 'plant' || i!.kind === 'animal')) out.push('Vegetarisch');
  // Angaben der Quelle ergänzen die berechneten Tags
  return ALL_TAGS.filter((t) => out.includes(t) || r.labels?.includes(t));
}

export function formatAmount(amount: number | null, unit: Unit): string {
  if (amount === null) return 'nach Geschmack';
  let v: number;
  if (unit === 'g' || unit === 'ml') v = amount >= 100 ? Math.round(amount / 5) * 5 : Math.round(amount);
  else if (unit === 'kg' || unit === 'l') v = Math.round(amount * 100) / 100;
  else v = Math.max(0.25, Math.round(amount * 4) / 4);
  const whole = Math.floor(v);
  const frac = ({ 0.25: '¼', 0.5: '½', 0.75: '¾' } as Record<number, string>)[v - whole];
  const num = frac && !['g', 'ml', 'kg', 'l'].includes(unit) ? `${whole || ''}${frac}` : String(v).replace('.', ',');
  const plural = v > 1 ? ({ Dose: 'Dosen', Zehe: 'Zehen', Scheibe: 'Scheiben', Prise: 'Prisen' } as Record<string, string>)[unit] : undefined;
  return unit && unit !== 'Stk' ? `${num} ${plural ?? unit}` : num;
}

export const scale = (i: Ingredient, factor: number): Ingredient => ({ ...i, amount: i.amount === null ? null : i.amount * factor });

// [Einzahl, Mehrzahl] für Stückzahlen
const FORMS: Record<string, [string, string]> = {
  eier: ['Ei', 'Eier'], karotten: ['Karotte', 'Karotten'], zwiebel: ['Zwiebel', 'Zwiebeln'], tomaten: ['Tomate', 'Tomaten'],
  tortillas: ['Tortilla', 'Tortillas'], brezen: ['Breze', 'Brezen'], lorbeerblatt: ['Lorbeerblatt', 'Lorbeerblätter'],
  kartoffeln: ['Kartoffel', 'Kartoffeln'], zitrone: ['Zitrone', 'Zitronen'], semmel: ['Semmel', 'Semmeln'],
};

export function countedName(key: string, name: string, amount: number, unit: Unit): string {
  // Nur die reine Grundform beugen, damit z. B. „Rote Zwiebel“ erhalten bleibt
  const forms = unit === 'Stk' && FORMS[key]?.includes(name) ? FORMS[key] : undefined;
  return forms ? forms[amount > 1 ? 1 : 0] : name;
}

export function ingredientLabel(i: Ingredient): string {
  return i.amount === null ? i.name : `${formatAmount(i.amount, i.unit)} ${countedName(i.key, i.name, i.amount, i.unit)}`;
}

const findIngredient = (r: Recipe, ref: string) => {
  const key = lookup(ref)?.key ?? slug(ref);
  return r.ingredients.find((i) => i.key === key);
};

/** Ersetzt {zutat} bzw. {zutat:0.5} durch skalierte Menge und Name. Unbekanntes bleibt sichtbar. */
export function fillText(r: Recipe, text: string, persons: number): string {
  return text.replace(/\{([^}:]+)(?::([\d.]+))?\}/g, (all, ref: string, part?: string) => {
    const i = findIngredient(r, ref);
    return i ? ingredientLabel(scale(i, (persons / r.servings) * Number(part ?? 1))) : all;
  });
}

export function ingredientTextLine(i: Ingredient): string {
  if (i.amount === null) return i.name;
  return `${String(Math.round(i.amount * 100) / 100).replace('.', ',')} ${i.unit === 'Stk' ? '' : i.unit + ' '}${i.name}`;
}
