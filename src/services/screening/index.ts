/** Screening-Dienst: nimmt Bilder und Links an und liefert sofort importierbare Rezepte. */
import { catalogItem } from '../../domain/ingredients';
import type { Recipe } from '../../domain/types';
import { findDuplicate } from './dedupe';
import { extractJsonLd } from './jsonld';
import { parseRecipeText, suggestCategory, type Draft } from './parser';

export interface FetchResult { status: number; body: string }
export interface ScreeningDeps {
  ocr(file: Blob): Promise<string>;
  fetchPage(url: string): Promise<FetchResult>;
  newId(): string;
}
export type Input = { type: 'image'; file: Blob; name: string } | { type: 'link'; url: string };

export function parseLinks(text: string): string[] {
  return [...new Set(text.match(/https?:\/\/[^\s<>"']+/gi) ?? [])];
}

export function toRecipe(draft: Draft, source: Recipe['source'], uploadedBy: string, id: string, problems: string[] = []): Recipe {
  const notes = [...problems];
  if (!problems.length) {
    if (!draft.title) notes.push('Titel nicht erkannt');
    if (draft.ingredients.length < 2) notes.push('Zu wenige Zutaten erkannt');
    if (!draft.steps.length) notes.push('Keine Zubereitungsschritte erkannt');
    const unknown = draft.ingredients.filter((i) => !catalogItem(i.key)).length;
    if (draft.ingredients.length && unknown / draft.ingredients.length > 0.4) notes.push('Viele unbekannte Zutaten, Nährwerte unsicher');
  }
  if (!draft.servings && !problems.length) notes.push('Portionszahl nicht erkannt, 2 angenommen');
  return {
    id,
    title: draft.title.slice(0, 120) || 'Unbenanntes Rezept',
    categoryId: suggestCategory(draft.title, draft.ingredients),
    servings: draft.servings > 0 && draft.servings <= 50 ? draft.servings : 2,
    minutes: draft.minutes || draft.steps.reduce((n, s) => n + s.minutes, 0),
    ingredients: draft.ingredients,
    steps: draft.steps,
    storage: { fridgeDays: 1, freezable: false, tip: 'Haltbarkeit unbekannt, rasch verbrauchen.' },
    uploadedBy,
    source,
    status: notes.length ? 'needs-review' : 'auto-imported',
    reviewNotes: notes.length ? notes : undefined,
    createdAt: new Date().toISOString(),
  };
}

const EMPTY: Draft = { title: '', servings: 0, minutes: 0, ingredients: [], steps: [] };

async function screenOne(input: Input, uploadedBy: string, deps: ScreeningDeps): Promise<Recipe> {
  if (input.type === 'image') {
    const source = { type: 'image' as const, ref: input.name };
    try {
      return toRecipe(parseRecipeText(await deps.ocr(input.file)), source, uploadedBy, deps.newId());
    } catch {
      return toRecipe({ ...EMPTY, title: input.name }, source, uploadedBy, deps.newId(), ['Texterkennung fehlgeschlagen, bitte manuell ergänzen']);
    }
  }
  const source = { type: 'link' as const, ref: input.url };
  const fail = (reason: string) => {
    const host = input.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
    return toRecipe({ ...EMPTY, title: `Rezept von ${host}` }, source, uploadedBy, deps.newId(), [reason]);
  };
  try {
    if (!/^https?:\/\//i.test(input.url)) return fail('Nur http(s)-Links werden unterstützt');
    const res = await deps.fetchPage(input.url);
    if ([401, 403, 429, 503].includes(res.status)) return fail(`Seite blockiert automatische Abrufe (HTTP ${res.status}). Screenshot hochladen oder Text einfügen.`);
    if (res.status >= 400) return fail(`Seite nicht erreichbar (HTTP ${res.status})`);
    const draft = extractJsonLd(res.body);
    return draft ? toRecipe(draft, source, uploadedBy, deps.newId()) : fail('Keine Rezeptdaten (JSON-LD) auf der Seite gefunden');
  } catch {
    return fail('Abruf fehlgeschlagen (offline, CORS oder Bot-Schutz)');
  }
}

/** Verarbeitet nacheinander; jedes Ergebnis wird über onResult sofort gespeichert. */
export async function screen(inputs: Input[], uploadedBy: string, existing: Recipe[], deps: ScreeningDeps,
  onResult: (r: Recipe, done: number, total: number) => void): Promise<void> {
  const known = [...existing];
  for (const [n, input] of inputs.entries()) {
    const r = await screenOne(input, uploadedBy, deps);
    const dup = r.ingredients.length || r.source.type === 'link' ? findDuplicate(r, known) : undefined;
    if (dup) {
      r.duplicateOf = dup.id;
      r.status = 'needs-review';
      r.reviewNotes = [...(r.reviewNotes ?? []), `Mögliches Duplikat von „${dup.title}“`];
    }
    known.push(r);
    onResult(r, n + 1, inputs.length);
  }
}
