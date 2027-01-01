import { useState } from 'preact/hooks';
import type { AppState } from '../data/repository';
import { AISLES, aggregate, csv, grouped, guessAisle, itemLabel, plainText, trelloChecklist, trelloMarkdown } from '../domain/shopping';
import { copy, exportFile, shareText } from '../services/platform';
import { newId } from '../services/screening/platformDeps';
import type { Aisle } from '../domain/types';
import { Icon } from './common';
import { update } from './store';

function AddItem() {
  const [name, setName] = useState('');
  const [aisle, setAisle] = useState<Aisle | ''>('');
  return (
    <form class="panel" onSubmit={(e) => {
      e.preventDefault();
      const text = name.trim();
      if (!text) return;
      update((x) => ({ manual: [...x.manual, { id: newId(), name: text, aisle: aisle || guessAisle(text) }] }));
      setName('');
    }}>
      <h3>Selbst hinzufügen</h3>
      <input value={name} placeholder="z. B. Shampoo oder 6 Flaschen Wasser" aria-label="Artikel" onInput={(e) => setName(e.currentTarget.value)} />
      <div class="row">
        <select value={aisle} aria-label="Abteilung" onChange={(e) => setAisle(e.currentTarget.value as Aisle | '')}>
          <option value="">Abteilung: automatisch</option>
          {AISLES.map((a) => <option value={a}>{a}</option>)}
        </select>
        <button class="primary" disabled={!name.trim()}><Icon name="plus" /> Hinzufügen</button>
      </div>
    </form>
  );
}

export function Shopping({ s }: { s: AppState }) {
  const [message, setMessage] = useState('');
  const items = aggregate(s.recipes, s.plan, s.extras, s.manual);
  const run = (fn: () => Promise<unknown>, ok: string) => () =>
    fn().then(() => setMessage(ok), (e) => { if (e?.name !== 'AbortError') setMessage('Das hat nicht geklappt.'); });

  if (!items.length) return (
    <>
      <AddItem />
      <p class="empty">Noch leer. Plane Rezepte ein, füge sie im Rezept hinzu oder trage oben selbst etwas ein.</p>
    </>
  );
  return (
    <>
      <AddItem />
      <p class="muted">Aus Wochenplan ({s.plan.length}) und einzeln hinzugefügten Rezepten ({s.extras.length})</p>
      {grouped(items).map(([aisle, list]) => (
        <section class="panel">
          <h3>{aisle}</h3>
          {list.map((i) => (
            <div class="row" key={i.id}>
            <label class={`check ${s.checked.includes(i.id) ? 'done' : ''}`}>
              <input type="checkbox" checked={s.checked.includes(i.id)}
                onChange={() => update((x) => ({ checked: x.checked.includes(i.id) ? x.checked.filter((c) => c !== i.id) : [...x.checked, i.id] }))} />
              <span>{itemLabel(i)}<small>{i.recipes.join(', ')}</small></span>
            </label>
            {i.manualId && (
              <button class="icon-btn" aria-label={`${i.name} entfernen`}
                onClick={() => update((x) => ({ manual: x.manual.filter((m) => m.id !== i.manualId), checked: x.checked.filter((c) => c !== i.id) }))}>
                <Icon name="close" />
              </button>
            )}
            </div>
          ))}
        </section>
      ))}
      <section class="panel">
        <h3>Teilen und Trello-Export</h3>
        <p class="muted">Exportiert werden die noch nicht abgehakten Artikel.</p>
        {(() => {
          const open = items.filter((i) => !s.checked.includes(i.id));
          return (
            <div class="chips">
              <button onClick={run(() => shareText('Einkaufsliste', plainText(open)), 'Geteilt oder kopiert')}>Teilen</button>
              <button onClick={run(() => copy(trelloChecklist(open)), 'Kopiert. In Trello in eine Checkliste einfügen.')}>Checkliste kopieren</button>
              <button onClick={run(() => exportFile('einkaufsliste.md', trelloMarkdown(open), 'text/markdown'), 'Markdown exportiert')}>Markdown</button>
              <button onClick={run(() => exportFile('einkaufsliste.csv', '\ufeff' + csv(open), 'text/csv'), 'CSV exportiert')}>CSV</button>
            </div>
          );
        })()}
        <p role="status">{message}</p>
      </section>
      <button onClick={() => update(() => ({ extras: [], checked: [] }))}>Einzelne Rezepte und Häkchen zurücksetzen</button>
    </>
  );
}
