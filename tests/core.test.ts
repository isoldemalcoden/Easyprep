import { describe, expect, it } from 'vitest';
import { exportBackup, importBackup, migrateLegacy } from '../src/data/backup';
import { SEED_RECIPES } from '../src/data/recipes.seed';
import { initialState, KeyValueRecordStore, loadState, saveState } from '../src/data/repository';
import { schedule } from '../src/domain/cooking';
import { catalogItem, lookup, parseIngredient } from '../src/domain/ingredients';
import { assign, warnings } from '../src/domain/plan';
import { currentSeason, fillText, seasonsOf, tags } from '../src/domain/recipe';
import { aggregate, csv, guessAisle, itemLabel } from '../src/domain/shopping';
import { LocalAuthProvider } from '../src/services/auth/AuthProvider';
import { createInvite, redeem, revokeInvite, rotateInvites, setRole } from '../src/services/household';
import { parseLinks, screen } from '../src/services/screening';
import { extractJsonLd } from '../src/services/screening/jsonld';
import { parseRecipeText } from '../src/services/screening/parser';

let n = 0;
const id = () => `id${++n}`;
const seed = (x: string) => SEED_RECIPES.find((r) => r.id === x)!;
const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('Start-Rezepte', () => {
  it('haben eindeutige IDs, Zutaten, Schritte und auflösbare Platzhalter', () => {
    expect(SEED_RECIPES).toHaveLength(104);
    expect(new Set(SEED_RECIPES.map((r) => r.id)).size).toBe(104);
    const problems: string[] = [];
    for (const r of SEED_RECIPES) {
      if (!r.steps.length || r.ingredients.length < 3 || !(r.minutes > 0)) problems.push(`${r.id}: unvollständig`);
      for (const i of r.ingredients) if (r.createdAt.startsWith('2026') && !catalogItem(i.key)) problems.push(`${r.id}: unbekannt ${i.name}`);
      for (const s of r.steps) {
        for (const t of [s.text, s.tm ?? '']) if (/[{}]/.test(fillText(r, t, 3))) problems.push(`${r.id}: ${fillText(r, t, 3)}`);
        if (!(s.minutes > 0)) problems.push(`${r.id}: Zeit fehlt`);
      }
    }
    expect(problems).toEqual([]);
  });
  it('jeder Filter liefert Treffer, Ernährungs-Tags stimmen', () => {
    for (const t of ['Fisch', '10 Min.', 'High Protein', 'Vegan', 'Vegetarisch'] as const) {
      expect(SEED_RECIPES.some((r) => tags(r).includes(t)), t).toBe(true);
    }
    expect(tags(seed('dense-bean-salad'))).toContain('Vegan');
    expect(tags(seed('chili-con-carne'))).not.toContain('Vegetarisch');
    expect(tags(seed('antioxidantien-salat'))).toContain('Vegan');
  });
});

describe('Saison', () => {
  it('bestimmt die Jahreszeit und filtert passend', () => {
    expect([0, 2, 5, 8, 11].map((m) => currentSeason(new Date(2026, m, 15)))).toEqual(['Winter', 'Frühling', 'Sommer', 'Herbst', 'Winter']);
    expect(seasonsOf(seed('spekulatius-cheesecake-oats'))).toEqual(['Winter']);
    expect(seasonsOf({ ...seed('flammkuchen'), seasons: undefined, title: 'Lebkuchen-Tiramisu' })).toContain('Winter');
  });
});

describe('Neue Rezepte', () => {
  it('übernimmt Angaben und skaliert im Text', () => {
    expect(tags(seed('pannacotta-fuer-10-kleine-glaeschen'))).not.toContain('Vegetarisch');
    expect(fillText(seed('lachsnudeln'), seed('lachsnudeln').steps.map((s) => s.text).join(' '), 8)).toContain('1000 g');
    expect(seed('fettuccine-mit-pesto-knusprigem-haehnchen').given!.protein).toBeLessThan(80);
  });
});

describe('Zutaten und Einkauf', () => {
  it('ordnet eigene Artikel ein und speichert sie', async () => {
    expect(['Shampoo', '6 Flaschen Wasser', 'Orangensaft', '1 l Milch', 'Batterien'].map(guessAisle)).toEqual(['Drogerie', 'Getränke', 'Getränke', 'Kühlregal', 'Sonstiges']);
    const store = new KeyValueRecordStore(memory());
    const s = { ...initialState(), manual: [{ id: 'm', name: 'Shampoo', aisle: 'Drogerie' as const }] };
    await saveState(store, s);
    expect((await loadState(store)).manual).toEqual(s.manual);
    expect(importBackup(initialState(), exportBackup(s), id).manual).toEqual(s.manual);
    expect(aggregate([], [], [], s.manual)).toHaveLength(1);
  });
  it('liest Mengen und Einheiten', () => {
    expect(parseIngredient('½ TL Zimt')).toMatchObject({ amount: 0.5, unit: 'TL', key: 'zimt' });
    expect(parseIngredient('1 1/2').amount).not.toBeNaN();
    expect(parseIngredient('1,5 kg Kartoffeln')).toMatchObject({ amount: 1.5, unit: 'kg' });
    expect(parseIngredient('2 Eier')).toMatchObject({ amount: 2, unit: 'Stk', key: 'eier' });
    expect(parseIngredient('Salz')).toMatchObject({ amount: null });
    expect(lookup('Hafermilch')).toBeUndefined();
  });
  it('unbekannte Zutaten verhindern Ernährungs-Tags', () => {
    const r = { ...seed('dense-bean-salad'), ingredients: [parseIngredient('200 g Entenbrustfilet')] };
    expect(tags(r)).not.toContain('Vegan');
    expect(tags(r)).not.toContain('Vegetarisch');
  });
  it('skaliert im Text', () => {
    expect(fillText(seed('nudel-lachs-auflauf'), '{nudeln} und {zwiebel}', 2)).toBe('180 g Nudeln und ½ Zwiebel');
  });
  it('summiert gleiche Zutaten und entschärft CSV-Formeln', () => {
    const items = aggregate(SEED_RECIPES, [{ id: 'a', recipeId: 'flammkuchen', day: 0, cookDay: 0, persons: 4 }], [{ id: 'b', recipeId: 'crunchwraps', persons: 4 }]);
    expect(itemLabel(items.find((i) => i.id === 'zwiebel|Stk')!)).toBe('2 Zwiebeln');
    expect(csv([{ id: 'x|', name: '=1+1', aisle: 'Sonstiges', amount: null, unit: '', recipes: [] }])).toContain(`"'=1+1"`);
  });
});

describe('Wochenplan und Ablauf', () => {
  it('warnt bei zu altem Meal-Prep', () => {
    const plan = assign('nudel-lachs-auflauf', [3, 0], 2, true, id);
    expect(plan.map((p) => p.cookDay)).toEqual([0, 0]);
    expect(warnings(plan, SEED_RECIPES)).toHaveLength(1);
  });
  it('aktive Schritte überlappen nicht, passive schon', () => {
    const jobs = ['nudel-lachs-auflauf', 'flammkuchen'].map((x) => ({ recipe: seed(x), persons: 2 }));
    const steps = schedule(jobs, true);
    const active = steps.filter((s) => !s.passive);
    active.slice(1).forEach((s, i) => expect(s.start).toBeGreaterThanOrEqual(active[i].end));
    expect(Math.max(...steps.map((s) => s.end))).toBeLessThan(jobs.flatMap((j) => j.recipe.steps).reduce((a, s) => a + s.minutes, 0));
    expect(steps.some((s) => s.text.includes('Stufe'))).toBe(true);
    expect(schedule(jobs, false).some((s) => s.text.includes('Stufe 5'))).toBe(false);
  });
});

describe('Screening', () => {
  const html = `<script type="application/ld+json">{"@graph":[{"@type":"Recipe","name":"Test &amp; Pasta","recipeYield":"4 Portionen","totalTime":"PT1H5M",
    "recipeIngredient":["400 g Spaghetti","2 Zehen Knoblauch"],"recipeInstructions":[{"@type":"HowToSection","itemListElement":[{"@type":"HowToStep","text":"10 Minuten kochen."}]}]}]}</script>`;
  it('liest JSON-LD', () => {
    expect(extractJsonLd(html)).toMatchObject({ title: 'Test & Pasta', servings: 4, minutes: 65 });
    expect(extractJsonLd('<p>nichts</p>')).toBeNull();
  });
  it('parst OCR-Text', () => {
    const d = parseRecipeText('9:41\nTomatensuppe\nfür 2 Personen\nZutaten\n500 g Tomaten\n1 Zwiebel\nZubereitung\n1. Zwiebel anschwitzen und\nTomaten zugeben.\n2. 15 Min. köcheln.');
    expect(d).toMatchObject({ title: 'Tomatensuppe', servings: 2 });
    expect(d.ingredients).toHaveLength(2);
    expect(d.steps).toHaveLength(2);
  });
  it('importiert sofort, markiert Blockaden und Duplikate', async () => {
    const out: { status: string; reviewNotes?: string[] }[] = [];
    const deps = { newId: id, ocr: async () => { throw new Error('x'); }, fetchPage: async (u: string) => (u.includes('block') ? { status: 403, body: '' } : { status: 200, body: html }) };
    const links = parseLinks('https://a.de/r https://block.de/x, https://a.de/r\nhttps://b.de/r');
    await screen(links.map((url) => ({ type: 'link' as const, url })), 'Ich', [], deps, (r) => out.push(r));
    expect(out.map((r) => r.status)).toEqual(['auto-imported', 'needs-review', 'needs-review']);
    expect(out[2].reviewNotes?.join()).toContain('Duplikat');
  });
});

describe('Rollen und Daten', () => {
  it('Einladung: gültig, falscher Token, widerrufen, abgelaufen, rotiert', async () => {
    const h = initialState().household;
    const a = await createInvite(h, 'Ich', 7, 'easyprep://join');
    expect((await redeem(a.household, a.link, 'Anna', 'u2')).members).toHaveLength(2);
    await expect(redeem(a.household, a.link + 'X', 'Anna', 'u2')).rejects.toThrow('Token');
    await expect(redeem(revokeInvite(a.household, a.invite.code), a.invite.code, 'Anna', 'u2')).rejects.toThrow('widerrufen');
    await expect(redeem(a.household, a.invite.code, 'Anna', 'u2', new Date(Date.now() + 8 * 864e5))).rejects.toThrow('abgelaufen');
    const b = await rotateInvites(a.household, 'Ich', 7, 'x');
    await expect(redeem(b.household, a.invite.code, 'Anna', 'u2')).rejects.toThrow();
    expect(() => setRole(h, 'me', 'user')).toThrow();
  });
  it('Admin-Passwort wird gehasht gespeichert', async () => {
    const kv = memory();
    const auth = new LocalAuthProvider(new KeyValueRecordStore(kv));
    await auth.setup('geheim-123');
    expect(await auth.verify('geheim-123')).toBe(true);
    expect(await auth.verify('falsch')).toBe(false);
    expect(kv.getItem('easyprep.v1.auth')).not.toContain('geheim');
    await expect(auth.setup('anderes-123')).rejects.toThrow();
  });
  it('speichert, lädt, sichert und migriert', async () => {
    const store = new KeyValueRecordStore(memory());
    const s = { ...initialState(), recipes: SEED_RECIPES.slice(1), deletedSeeds: [SEED_RECIPES[0].id], plan: assign('flammkuchen', [1], 2, false, id) };
    await saveState(store, s);
    const loaded = await loadState(store);
    expect(loaded.recipes).toHaveLength(103);
    expect(loaded.plan).toEqual(s.plan);
    const restored = importBackup(initialState(), exportBackup(loaded), id);
    expect(restored.plan).toEqual(s.plan);
    expect(() => importBackup(s, '{"app":"x"}', id)).toThrow();
    const kv = memory();
    kv.setItem('recipes', JSON.stringify([{ name: 'Omas Kuchen', ingredients: ['3 Eier'], steps: ['Backen.'] }]));
    const migrated = migrateLegacy(initialState(), kv, id);
    expect(migrated.recipes).toHaveLength(105);
    expect(migrateLegacy(migrated, kv, id).recipes).toHaveLength(105);
  });
});
