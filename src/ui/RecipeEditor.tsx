import { useState } from 'preact/hooks';
import { recipeToText } from '../data/backup';
import type { AppState } from '../data/repository';
import { parseIngredient } from '../domain/ingredients';
import { SEASONS, seasonsOf } from '../domain/recipe';
import type { Recipe } from '../domain/types';
import { parseRecipeText, stepFromText } from '../services/screening/parser';
import { Sheet } from './common';
import { update } from './store';

export function RecipeEditor({ s, recipe, admin, onClose }: { s: AppState; recipe: Recipe; admin?: boolean; onClose: () => void }) {
  const [r, setR] = useState(recipe);
  const initial = recipeToText(recipe);
  const [ingredients, setIngredients] = useState(initial.ingredients);
  const [steps, setSteps] = useState(initial.steps);
  const [paste, setPaste] = useState('');
  const set = (patch: Partial<Recipe>) => setR({ ...r, ...patch });

  const save = () => {
    const lines = (t: string) => t.split('\n').map((l) => l.trim()).filter(Boolean);
    const next: Recipe = {
      ...r,
      // Unveränderte Felder behalten (inkl. Zeiten und Thermomix-Varianten)
      ingredients: ingredients === initial.ingredients ? r.ingredients : lines(ingredients).map(parseIngredient),
      steps: steps === initial.steps ? r.steps : lines(steps).map((l) => recipe.steps.find((x) => x.text === l) ?? stepFromText(l)),
      status: r.status === 'seed' ? 'seed' : 'reviewed',
      reviewNotes: undefined,
    };
    if (ingredients !== initial.ingredients || next.servings !== recipe.servings) delete next.given;
    update((x) => ({ recipes: x.recipes.map((y) => (y.id === next.id ? next : y)) }));
    onClose();
  };

  return (
    <Sheet title="Rezept bearbeiten" onClose={onClose}>
      {r.status === 'needs-review' && (
        <>
          <label>Rezepttext einfügen (optional)<textarea rows={4} value={paste} onInput={(e) => setPaste(e.currentTarget.value)} /></label>
          <button disabled={!paste.trim()} onClick={() => {
            const d = parseRecipeText(paste);
            if (d.title) set({ title: d.title });
            const t = recipeToText({ ...r, ingredients: d.ingredients, steps: d.steps });
            setIngredients(t.ingredients); setSteps(t.steps);
          }}>Text auswerten</button>
        </>
      )}
      <label>Titel<input value={r.title} onInput={(e) => set({ title: e.currentTarget.value })} /></label>
      <label>Kategorie
        <select value={r.categoryId} onChange={(e) => set({ categoryId: e.currentTarget.value })}>
          {s.categories.map((c) => <option value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label>Portionen<input type="number" min="1" max="50" value={r.servings} onInput={(e) => set({ servings: Math.min(50, Math.max(1, Number(e.currentTarget.value) || 1)) })} /></label>
      <label>Kochzeit (Min.)<input type="number" min="0" value={r.minutes} onInput={(e) => set({ minutes: Math.max(0, Number(e.currentTarget.value) || 0) })} /></label>
      <label>Haltbarkeit im Kühlschrank (Tage)<input type="number" min="0" max="30" value={r.storage.fridgeDays} onInput={(e) => set({ storage: { ...r.storage, fridgeDays: Math.max(0, Number(e.currentTarget.value) || 0) } })} /></label>
      <fieldset class="panel">
        <legend>Saison</legend>
        {SEASONS.map((season) => (
          <label class="check">
            <input type="checkbox" checked={seasonsOf(r).includes(season)}
              onChange={(e) => set({ seasons: e.currentTarget.checked ? [...seasonsOf(r), season] : seasonsOf(r).filter((x) => x !== season) })} />
            {season}
          </label>
        ))}
      </fieldset>
      <label>Zutaten (eine pro Zeile)<textarea rows={8} value={ingredients} onInput={(e) => setIngredients(e.currentTarget.value)} /></label>
      <label>Schritte (einer pro Zeile)<textarea rows={8} value={steps} onInput={(e) => setSteps(e.currentTarget.value)} /></label>
      {admin && (
        <>
          <label>Uploader<input value={r.uploadedBy} onInput={(e) => set({ uploadedBy: e.currentTarget.value })} /></label>
          <label>Quelle<input value={r.source.ref} onInput={(e) => set({ source: { ...r.source, ref: e.currentTarget.value } })} /></label>
        </>
      )}
      <button class="primary" disabled={!r.title.trim()} onClick={save}>Speichern</button>
    </Sheet>
  );
}
