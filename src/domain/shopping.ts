import { catalogItem, parseIngredient } from './ingredients';
import { countedName, formatAmount } from './recipe';
import type { Aisle, ManualItem, PlanEntry, Recipe, ShoppingExtra, Unit } from './types';

export interface ShoppingItem { id: string; name: string; aisle: Aisle; amount: number | null; unit: Unit; recipes: string[]; manualId?: string }

export const AISLES: Aisle[] = [
  'Obst & Gemüse', 'Brot & Backwaren', 'Fleisch & Wurst', 'Fisch', 'Kühlregal', 'Tiefkühl',
  'Trockenwaren', 'Konserven & Gläser', 'Gewürze, Öle & Saucen', 'Getränke', 'Drogerie', 'Sonstiges',
];

function normalize(amount: number | null, unit: Unit): [number | null, Unit] {
  if (amount === null) return [null, ''];
  if (unit === 'kg') return [amount * 1000, 'g'];
  if (unit === 'l') return [amount * 1000, 'ml'];
  return [amount, unit];
}

export function aggregate(recipes: Recipe[], plan: PlanEntry[], extras: ShoppingExtra[], manual: ManualItem[] = []): ShoppingItem[] {
  const map = new Map<string, ShoppingItem>();
  for (const { recipeId, persons } of [...plan, ...extras]) {
    const r = recipes.find((x) => x.id === recipeId);
    if (!r) continue;
    for (const i of r.ingredients) {
      if (i.key === 'wasser') continue;
      const [amount, unit] = normalize(i.amount === null ? null : (i.amount * persons) / r.servings, i.unit);
      const id = `${i.key}|${unit}`;
      const item = catalogItem(i.key);
      const cur = map.get(id) ?? { id, name: item?.name ?? i.name, aisle: item?.aisle ?? 'Sonstiges', amount: amount === null ? null : 0, unit, recipes: [] };
      if (amount !== null) cur.amount = (cur.amount ?? 0) + amount;
      if (!cur.recipes.includes(r.title)) cur.recipes.push(r.title);
      map.set(id, cur);
    }
  }
  for (const m of manual) {
    map.set(`manual|${m.id}`, { id: `manual|${m.id}`, manualId: m.id, name: m.name, aisle: m.aisle, amount: null, unit: '', recipes: [] });
  }
  return [...map.values()].sort((a, b) => AISLES.indexOf(a.aisle) - AISLES.indexOf(b.aisle) || a.name.localeCompare(b.name, 'de'));
}

const DRINKS = /wasser|sprudel|saft|schorle|cola|limo|bier|wein|sekt|kaffee|tee\b|getränk|smoothie/i;
const DRUGSTORE = /shampoo|duschgel|seife|zahn|deo|creme\b|windel|tampon|binden|rasier|toilettenpapier|klopapier|taschentücher|küchenrolle|spülmittel|waschmittel|weichspüler|müllbeutel|putz|reiniger|schwamm|alufolie|backpapier/i;

/** Abteilung für selbst eingetragene Artikel */
export function guessAisle(text: string): Aisle {
  const known = catalogItem(parseIngredient(text).key);
  if (known && known.key !== 'wasser') return known.aisle;
  return DRUGSTORE.test(text) ? 'Drogerie' : DRINKS.test(text) ? 'Getränke' : 'Sonstiges';
}

export const itemLabel = (i: ShoppingItem) => (i.amount === null ? i.name : `${formatAmount(i.amount, i.unit)} ${countedName(i.id.split('|')[0], i.name, i.amount, i.unit)}`);

export function grouped(items: ShoppingItem[]): [Aisle, ShoppingItem[]][] {
  return AISLES.map((a) => [a, items.filter((i) => i.aisle === a)] as [Aisle, ShoppingItem[]]).filter(([, l]) => l.length);
}

export const plainText = (items: ShoppingItem[]) =>
  grouped(items).map(([a, l]) => `${a}\n${l.map((i) => `- ${itemLabel(i)}`).join('\n')}`).join('\n\n');

/** Eine Zeile je Eintrag: Trello legt beim Einfügen in eine Checkliste je Zeile einen Punkt an. */
export const trelloChecklist = (items: ShoppingItem[]) => items.map(itemLabel).join('\n');

export const trelloMarkdown = (items: ShoppingItem[]) =>
  '# Einkaufsliste\n\n' + grouped(items).map(([a, l]) => `## ${a}\n\n${l.map((i) => `- [ ] ${itemLabel(i)}`).join('\n')}`).join('\n\n') + '\n';

export function csv(items: ShoppingItem[]): string {
  // Schutz gegen Formel-Injektion in Tabellenprogrammen (Namen stammen teils aus Importen)
  const cell = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  const rows = items.map((i) => [i.name, i.amount === null ? '' : formatAmount(i.amount, ''), i.unit, i.aisle, i.recipes.join(' + ')]);
  return [['Artikel', 'Menge', 'Einheit', 'Abteilung', 'Rezepte'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}
