import { fillText } from './recipe';
import type { Recipe, Step } from './types';

export interface ScheduledStep { recipe: string; start: number; end: number; passive: boolean; text: string }

/**
 * Eine Person kocht: aktive Schritte laufen nacheinander, passive (Ofen, Köcheln) parallel.
 * Gewählt wird immer das Rezept mit der längsten Restzeit (kritischer Pfad). Mit Küchenmaschine
 * gibt es nur ein Gerät, TM-Schritte verschiedener Rezepte überlappen daher nicht.
 */
export function schedule(jobs: { recipe: Recipe; persons: number }[], useTm: boolean): ScheduledStep[] {
  const state = jobs.map((j) => ({ ...j, next: 0, ready: 0 }));
  const rest = (s: (typeof state)[number]) => s.recipe.steps.slice(s.next).reduce((n, x) => n + x.minutes, 0);
  const out: ScheduledStep[] = [];
  let cook = 0;
  let machine = 0;
  const usesTm = (s: Step) => useTm && !!s.tm;
  for (;;) {
    const open = state.filter((s) => s.next < s.recipe.steps.length);
    if (!open.length) return out.sort((a, b) => a.start - b.start);
    const startOf = (s: (typeof state)[number]) => Math.max(cook, s.ready, usesTm(s.recipe.steps[s.next]) ? machine : 0);
    open.sort((a, b) => startOf(a) - startOf(b) || rest(b) - rest(a));
    const job = open[0];
    const start = startOf(job);
    const step = job.recipe.steps[job.next++];
    const end = start + step.minutes;
    job.ready = end;
    if (!step.passive) cook = end;
    if (usesTm(step)) machine = end;
    out.push({
      recipe: job.recipe.title, start, end, passive: step.passive,
      text: fillText(job.recipe, usesTm(step) ? step.tm! : step.text, job.persons),
    });
  }
}
