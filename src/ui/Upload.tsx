import { useState } from 'preact/hooks';
import type { AppState } from '../data/repository';
import type { Recipe } from '../domain/types';
import { parseLinks, screen, type Input } from '../services/screening';
import { platformDeps } from '../services/screening/platformDeps';
import { Sheet } from './common';
import { me, update } from './store';

export function Upload({ s, onClose, onOpen }: { s: AppState; onClose: () => void; onOpen: (id: string) => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [links, setLinks] = useState('');
  const [progress, setProgress] = useState('');
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Recipe[]>([]);
  const urls = parseLinks(links);
  const add = (list: FileList | null | undefined) => setFiles((old) => [...old, ...[...(list ?? [])].filter((f) => f.type.startsWith('image/'))]);

  const run = async () => {
    setBusy(true);
    setResults([]);
    const inputs: Input[] = [
      ...files.map((f) => ({ type: 'image' as const, file: f, name: f.name })),
      ...urls.map((url) => ({ type: 'link' as const, url })),
    ];
    setProgress(`0 von ${inputs.length} verarbeitet`);
    await screen(inputs, me(s).name, s.recipes, platformDeps, (r, done, total) => {
      update((x) => ({ recipes: [r, ...x.recipes] }));
      setResults((old) => [...old, r]);
      setProgress(`${done} von ${total} verarbeitet`);
    });
    setFiles([]); setLinks(''); setBusy(false);
  };

  return (
    <Sheet title="Rezepte importieren" onClose={onClose}>
      <label class="dropzone" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer?.files); }}>
        Fotos oder Screenshots auswählen oder hierher ziehen
        <input type="file" accept="image/*" multiple onChange={(e) => { add(e.currentTarget.files); e.currentTarget.value = ''; }} />
      </label>
      {files.length > 0 && <p>{files.length} Bild(er): {files.map((f) => f.name).join(', ')}</p>}
      <label>Rezept-Links (mehrere möglich)<textarea rows={4} placeholder="https://…" value={links} onInput={(e) => setLinks(e.currentTarget.value)} /></label>
      <button class="primary" disabled={busy || (!files.length && !urls.length)} onClick={run}>
        {busy ? 'Wird geprüft …' : `${files.length + urls.length} importieren`}
      </button>
      <p role="status">{progress}</p>
      <ul class="cards">
        {results.map((r) => (
          <li key={r.id}>
            <button class="card" onClick={() => onOpen(r.id)}>
              <span class={`tag ${r.status}`}>{r.status}</span>
              <strong>{r.title}</strong>
              <span class="muted">{r.reviewNotes?.join(' · ') ?? `${r.ingredients.length} Zutaten, ${r.steps.length} Schritte`}</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
