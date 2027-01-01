import { catalogItem } from './ingredients';
import type { PlanEntry, Recipe } from './types';

export const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

/**
 * Ordnet ein Rezept mehreren Tagen zu. Meal-Prep: einmal am ersten Tag kochen,
 * sonst jeden Tag frisch.
 */
export function assign(recipeId: string, days: number[], persons: number, mealPrep: boolean, newId: () => string): PlanEntry[] {
  const sorted = [...days].sort((a, b) => a - b);
  return sorted.map((day) => ({ id: newId(), recipeId, day, cookDay: mealPrep ? sorted[0] : day, persons }));
}

/** Annahme: Einkauf am Montag, Woche Mo–So. */
export function warnings(plan: PlanEntry[], recipes: Recipe[]): { entryId: string; text: string }[] {
  const out: { entryId: string; text: string }[] = [];
  for (const e of plan) {
    const r = recipes.find((x) => x.id === e.recipeId);
    if (!r) continue;
    const age = e.day - e.cookDay;
    if (age > r.storage.fridgeDays) {
      out.push({
        entryId: e.id,
        text: `${r.title} (${DAYS[e.day]}): ${age} Tage nach dem Kochen, im Kühlschrank nur ca. ${r.storage.fridgeDays} Tage. ${r.storage.freezable ? 'Portion einfrieren.' : 'Besser frisch kochen.'}`,
      });
    }
    const fresh = r.ingredients
      .map((i) => catalogItem(i.key))
      .filter((c) => c && ((c.kind === 'fish' && c.aisle === 'Fisch' && c.key !== 'thunfisch') || (c.aisle === 'Fleisch & Wurst' && /hack|brust|gulasch|cevapcici/.test(c.key))));
    if (fresh.length && e.cookDay >= 2 && e.day === e.cookDay) {
      out.push({
        entryId: e.id,
        text: `${r.title} (${DAYS[e.cookDay]}): ${fresh.map((c) => c!.name).join(', ')} erst kurz vorher kaufen oder direkt einfrieren.`,
      });
    }
  }
  return out;
}
