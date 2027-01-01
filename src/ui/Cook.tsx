import { useState } from 'preact/hooks';
import type { AppState } from '../data/repository';
import { schedule } from '../domain/cooking';
import { DAYS } from '../domain/plan';
import { update } from './store';

export function Cook({ s }: { s: AppState }) {
  const planned = [...new Set(s.plan.map((e) => e.cookDay))].sort((a, b) => a - b);
  const [day, setDay] = useState<number>(planned[0] ?? -1);
  const [picked, setPicked] = useState('');
  const [done, setDone] = useState<string[]>([]);
  const tm = s.settings.thermomix;

  // Vorgekochte Portionen eines Rezepts zu einer Menge zusammenfassen
  const sums = new Map<string, number>();
  if (picked) sums.set(picked, s.settings.persons);
  else s.plan.filter((e) => e.cookDay === day).forEach((e) => sums.set(e.recipeId, (sums.get(e.recipeId) ?? 0) + e.persons));
  const jobs = [...sums].flatMap(([id, persons]) => {
    const recipe = s.recipes.find((r) => r.id === id);
    return recipe ? [{ recipe, persons }] : [];
  });
  const steps = schedule(jobs, tm);
  const total = Math.max(0, ...steps.map((x) => x.end));

  return (
    <>
      <fieldset class="panel">
        <legend>Küchenmaschine</legend>
        {[[false, 'Ohne Thermomix / Monsieur Cuisine'], [true, 'Mit Thermomix / Monsieur Cuisine']].map(([value, label]) => (
          <label class="check">
            <input type="radio" name="tm" checked={tm === value} onChange={() => update((x) => ({ settings: { ...x.settings, thermomix: value as boolean } }))} />
            {label as string}
          </label>
        ))}
        {tm && <p class="muted">Angaben für Thermomix TM6. Füllgrenze des Mixtopfs beachten, besonders bei vielen Portionen. Bei Monsieur Cuisine Stufen, Temperaturen und Füllmenge mit der Anleitung abgleichen.</p>}
      </fieldset>
      {planned.length > 0 && (
        <div class="chips">
          {planned.map((d) => <button class="chip" aria-pressed={!picked && day === d} onClick={() => { setDay(d); setPicked(''); setDone([]); }}>{DAYS[d]} kochen</button>)}
        </div>
      )}
      <label>Oder einzelnes Rezept
        <select value={picked} onChange={(e) => { setPicked(e.currentTarget.value); setDone([]); }}>
          <option value="">aus dem Wochenplan</option>
          {[...s.recipes].sort((a, b) => a.title.localeCompare(b.title, 'de')).map((r) => <option value={r.id}>{r.title}</option>)}
        </select>
      </label>
      {!steps.length && <p class="empty">Wähle einen Kochtag oder ein Rezept mit Zubereitungsschritten.</p>}
      {steps.length > 0 && <p class="muted">{jobs.map((j) => `${j.recipe.title} (${j.persons} Pers.)`).join(', ')} · ca. {total} Min.</p>}
      <ol class="timeline">
        {steps.map((x) => {
          const key = `${x.recipe}|${x.start}|${x.text}`;
          return (
            <li key={key} class={done.includes(key) ? 'done' : ''}>
              <label class="check">
                <input type="checkbox" checked={done.includes(key)} onChange={() => setDone(done.includes(key) ? done.filter((k) => k !== key) : [...done, key])} />
                <span>
                  <small>ab Min. {x.start} · {x.end - x.start} Min.{x.passive ? ' · läuft nebenbei' : ''}{jobs.length > 1 ? ` · ${x.recipe}` : ''}</small>
                  {x.text}
                </span>
              </label>
            </li>
          );
        })}
      </ol>
    </>
  );
}
