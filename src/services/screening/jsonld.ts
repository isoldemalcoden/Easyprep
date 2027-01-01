import { parseIngredient } from '../../domain/ingredients';
import { stepFromText, type Draft } from './parser';

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', frac12: '½', frac14: '¼', frac34: '¾' };

/** Ergebnis ist reiner Text; die Oberfläche rendert ihn nie als HTML. */
export const plain = (v: unknown): string =>
  String(v ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(x?)([0-9a-f]+);/gi, (all, hex, n) => {
      const code = parseInt(n, hex ? 16 : 10);
      return code <= 0x10ffff ? String.fromCodePoint(code) : all;
    })
    .replace(/&([a-zA-Z0-9]+);/g, (all, n) => ENTITIES[n] ?? all)
    .replace(/\s+/g, ' ')
    .trim();

function findRecipe(node: unknown, depth = 0): Record<string, unknown> | undefined {
  if (!node || typeof node !== 'object' || depth > 8) return;
  const obj = node as Record<string, unknown>;
  if (!Array.isArray(node) && ([] as unknown[]).concat(obj['@type']).includes('Recipe')) return obj;
  for (const child of Object.values(obj)) {
    const hit = findRecipe(child, depth + 1);
    if (hit) return hit;
  }
}

export function isoMinutes(v: unknown): number {
  const m = String(v ?? '').match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+S)?)?$/i);
  return m ? Number(m[1] ?? 0) * 1440 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
}

function instructionTexts(v: unknown): string[] {
  if (typeof v === 'string') return v.split(/\n+|<\/(?:p|li)>/i).map(plain);
  if (Array.isArray(v)) return v.flatMap(instructionTexts);
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return o.itemListElement ? instructionTexts(o.itemListElement) : [plain(o.text ?? o.name)];
  }
  return [];
}

export function extractJsonLd(html: string): Draft | null {
  const blocks = html.matchAll(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const [, body] of blocks) {
    let data: unknown;
    try { data = JSON.parse(body.trim()); } catch { continue; }
    const r = findRecipe(data);
    if (!r) continue;
    return {
      title: plain(r.name),
      servings: parseInt(String(([] as unknown[]).concat(r.recipeYield)[0] ?? '').match(/\d+/)?.[0] ?? '0', 10),
      minutes: isoMinutes(r.totalTime) || isoMinutes(r.prepTime) + isoMinutes(r.cookTime),
      ingredients: ([] as unknown[]).concat(r.recipeIngredient ?? r.ingredients ?? []).map(plain).filter(Boolean).map(parseIngredient),
      steps: instructionTexts(r.recipeInstructions).filter((t) => t.length > 3).map(stepFromText),
    };
  }
  return null;
}
