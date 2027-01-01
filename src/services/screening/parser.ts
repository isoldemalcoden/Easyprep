import { parseIngredient } from '../../domain/ingredients';
import type { Ingredient, Step } from '../../domain/types';

export interface Draft {
  title: string;
  servings: number;
  minutes: number;
  ingredients: Ingredient[];
  steps: Step[];
}

const ING_HEAD = /^\s*(zutaten|ingredients|du brauchst|das brauchst du)\b/i;
const STEP_HEAD = /^\s*(zubereitung|anleitung|so geht'?s|schritte|instructions|method)\b/i;
const NOISE = /^(\d{1,2}[:.]\d{2}|\d{1,3}\s?%|[^A-Za-zÄÖÜäöü0-9]+)$/;
const QUANTITY = /^\s*[•*\-–]?\s*(\d|½|¼|¾|salz\b|pfeffer\b|prise\b)/i;

export function stepFromText(text: string): Step {
  const clean = text.replace(/^\s*(\d+[.)]|[•*\-–])\s*/, '').trim();
  const m = clean.match(/(\d+)\s*(?:-\s*\d+\s*)?(min|minuten|stunden?|std)\b/i);
  const minutes = m ? Number(m[1]) * (/^s/i.test(m[2]) ? 60 : 1) : 5;
  return { text: clean, minutes, passive: /\b(backen|köcheln|ziehen|schmoren|ruhen|kühlen|quellen|garen)\b/i.test(clean) };
}

export function parseRecipeText(raw: string): Draft {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !NOISE.test(l));
  const all = lines.join('\n');
  const servings = Number(all.match(/(\d{1,2})\s*(portionen|personen|servings)/i)?.[1] ?? 0);
  const minutes = Number(all.match(/(\d{1,3})\s*(min\b|minuten)/i)?.[1] ?? 0);

  const title = lines.find((l) => l.length >= 4 && l.length <= 80 && /[a-zäöü]{3}/i.test(l)
    && !ING_HEAD.test(l) && !STEP_HEAD.test(l) && !QUANTITY.test(l)) ?? '';

  const ingredientLines: string[] = [];
  const stepLines: string[] = [];
  let mode: 'none' | 'ing' | 'step' = 'none';
  const hasHeads = lines.some((l) => ING_HEAD.test(l) || STEP_HEAD.test(l));
  for (const l of lines) {
    if (ING_HEAD.test(l)) { mode = 'ing'; continue; }
    if (STEP_HEAD.test(l)) { mode = 'step'; continue; }
    if (l === title) continue;
    if (/^(für\s+)?\d{1,2}\s*(portionen|personen|servings)\b/i.test(l)) continue;
    if (mode === 'ing') ingredientLines.push(l);
    else if (mode === 'step') {
      // Umbrochene Zeilen dem vorherigen Schritt zuordnen
      const last = stepLines.length - 1;
      if (last >= 0 && !/^(\d+[.)]|[•*\-–])/.test(l) && !/[.!?]$/.test(stepLines[last])) stepLines[last] += ` ${l}`;
      else stepLines.push(l);
    } else if (!hasHeads) {
      if (QUANTITY.test(l) && l.length < 60) ingredientLines.push(l);
      else if (l.length > 30) stepLines.push(l);
    }
  }
  return {
    title,
    servings,
    minutes,
    ingredients: ingredientLines.filter((l) => l.length < 90).map(parseIngredient).filter((i) => i.name.length > 1),
    steps: stepLines.filter((l) => l.length > 3).map(stepFromText),
  };
}

export function suggestCategory(title: string, ingredients: Ingredient[]): string {
  const t = title.toLowerCase();
  if (/suppe|eintopf/.test(t)) return 'suppen';
  if (/salat|bowl/.test(t)) return 'salate';
  if (/müsli|oats|porridge|frühstück/.test(t)) return 'fruehstueck';
  if (/auflauf|blech|ofen|pizza|flammkuchen|quiche|gratin|pie/.test(t)) return 'ofen';
  if (/spaghetti|pasta|nudel|penne|fusilli|lasagne/.test(t) || ingredients.some((i) => /spaghetti|fusilli/.test(i.key))) return 'pasta';
  return 'pfanne';
}
