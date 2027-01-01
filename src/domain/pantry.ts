import { lookup, slug } from './ingredients';
import type { Recipe } from './types';

const BASICS = new Set(['salz', 'pfeffer', 'wasser', 'oel', 'olivenoel']);

export interface PantryMatch { recipe: Recipe; have: string[]; missing: string[] }

export function pantrySearch(recipes: Recipe[], input: string): PantryMatch[] {
  const terms = input.split(/[,;\n]+/).map((t) => t.trim()).filter(Boolean);
  const keys = terms.map((t) => ({ key: lookup(t)?.key, text: slug(t) }));
  return recipes
    .map((recipe) => {
      const have: string[] = [];
      const missing: string[] = [];
      for (const i of recipe.ingredients) {
        if (BASICS.has(i.key)) continue;
        const hit = keys.some((k) => k.key === i.key || (!k.key && k.text.length >= 3 && slug(i.name).includes(k.text)));
        (hit ? have : missing).push(i.name);
      }
      return { recipe, have, missing };
    })
    .filter((m) => m.have.length)
    .sort((a, b) => a.missing.length - b.missing.length || b.have.length - a.have.length);
}
