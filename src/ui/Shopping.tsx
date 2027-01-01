import { useState } from 'preact/hooks';
import type { AppState } from '../data/repository';
import { aggregate, csv, grouped, itemLabel, plainText, trelloChecklist, trelloMarkdown } from '../domain/shopping';
import { copy, exportFile, shareText } from '../services/platform';
import { update } from './store';

export function Shopping({ s }: { s: AppState }) {
  const [message, setMessage] = useState('');
  const items = aggregate(s.recipes, s.plan, s.extras);
  const run = (fn: () => Promise<unknown>, ok: string) => () =>
    fn().then(() => setMessage(ok), (e) => { if (e?.name !== 'AbortError') setMessage('Das hat nicht geklappt.'); });

  if (!items.length) return <p class="empty">Noch leer. Plane Rezepte ein oder füge sie im Rezept zur Einkaufsliste hinzu.</p>;
  return (
    <>
      <p class="muted">Aus Wochenplan ({s.plan.length}) und einzeln hinzugefügten Rezepten ({s.extras.length})</p>
      {grouped(items).map(([aisle, list]) => (
        <section class="panel">
          <h3>{aisle}</h3>
          {list.map((i) => (
            <label class={`check ${s.checked.includes(i.id) ? 'done' : ''}`} key={i.id}>
              <input type="checkbox" checked={s.checked.includes(i.id)}
                onChange={() => update((x) => ({ checked: x.checked.includes(i.id) ? x.checked.filter((c) => c !== i.id) : [...x.checked, i.id] }))} />
              <span>{itemLabel(i)}<small>{i.recipes.join(', ')}</small></span>
            </label>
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
