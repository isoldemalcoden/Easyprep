/** Rezepte aus den Bild-Transkripten (recipes.extra.json): Zutaten, Nährwerte und Haltbarkeit wie dort angegeben. */
import { parseIngredient } from '../domain/ingredients';
import type { Recipe } from '../domain/types';
import { stepFromText } from '../services/screening/parser';
import data from './recipes.extra.json';

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Setzt Platzhalter, damit Mengen im Schritt mitskalieren (nur erste Nennung). Nicht, wenn davor
 * schon eine Menge oder ein Teil steht („1 EL Öl“, „halbe Sojasoße“, „restlichen Dill“).
 */
function withAmounts(steps: string[], ingredients: Recipe['ingredients']): string[] {
  const out = [...steps];
  for (const i of [...ingredients].sort((a, b) => b.name.length - a.name.length)) {
    if (i.amount === null || /[{}:]/.test(i.name)) continue;
    const re = new RegExp(`(?<![\\p{L}{-])${escape(i.name)}(?![\\p{L}}-])`, 'u');
    for (let n = 0; n < out.length; n++) {
      const hit = re.exec(out[n]);
      if (!hit) continue;
      const before = out[n].slice(0, hit.index);
      const inside = before.lastIndexOf('{') > before.lastIndexOf('}');
      if (!inside && !/(\d\s*\p{L}*|halbe\p{L}*|rest\p{L}*|etwas|übrige\p{L}*)\s+$/iu.test(before)) {
        out[n] = `${before}{${i.name}}${out[n].slice(hit.index + i.name.length)}`;
      }
      break;
    }
  }
  return out;
}

export const EXTRA_RECIPES: Recipe[] = data.map((d) => {
  const ingredients = d.ingredients.map((l) =>
    l.startsWith('~') ? { ...parseIngredient(l.slice(1)), estimated: true } : parseIngredient(l));
  const steps = withAmounts(d.steps, ingredients).map(stepFromText);
  if (d.tm && steps[0]) steps[0] = { ...steps[0], tm: `${steps[0].text} Thermomix-Hinweis: ${d.tm}` };
  const [kcal, protein, carbs, fat] = d.nutrition ?? [];
  return {
    id: d.id, title: d.title, categoryId: d.categoryId, servings: d.servings, minutes: d.minutes,
    ingredients, steps,
    storage: { fridgeDays: d.days, freezable: d.freeze, tip: d.tip },
    ...(d.nutrition ? { given: { kcal, protein, carbs, fat } } : {}),
    labels: d.labels as Recipe['labels'],
    uploadedBy: d.by, source: { type: 'seed', ref: d.ref }, status: 'seed',
    createdAt: '2027-01-01T00:00:00.000Z',
  };
});
