import { slug } from '../../domain/ingredients';
import type { Recipe } from '../../domain/types';

const tokens = (s: string) => new Set(slug(s).split('-').filter((t) => t.length > 2 && !['mit', 'und', 'der', 'die'].includes(t)));

function jaccard(a: Set<string>, b: Set<string>): number {
  const inter = [...a].filter((x) => b.has(x)).length;
  return inter / (a.size + b.size - inter || 1);
}

export function findDuplicate(candidate: Recipe, existing: Recipe[]): Recipe | undefined {
  return existing.find((r) => {
    if (r.id === candidate.id) return false;
    if (candidate.source.type === 'link' && r.source.ref === candidate.source.ref) return true;
    const title = jaccard(tokens(r.title), tokens(candidate.title));
    const ing = jaccard(new Set(r.ingredients.map((i) => i.key)), new Set(candidate.ingredients.map((i) => i.key)));
    return title >= 0.8 || (title >= 0.4 && ing >= 0.6);
  });
}

/** Führt `drop` in `keep` zusammen: fehlende Angaben werden ergänzt. */
export function mergeRecipes(keep: Recipe, drop: Recipe): Recipe {
  return {
    ...keep,
    ingredients: keep.ingredients.length ? keep.ingredients : drop.ingredients,
    steps: keep.steps.length ? keep.steps : drop.steps,
    duplicateOf: undefined,
    reviewNotes: undefined,
    status: keep.status === 'needs-review' ? 'reviewed' : keep.status,
  };
}
