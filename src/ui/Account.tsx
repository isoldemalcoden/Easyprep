/** Profil, Einstellungen, Beitritt, Backup und Admin-Bereich (kein fünfter Tab). */
import { useEffect, useState } from 'preact/hooks';
import { exportBackup, importBackup } from '../data/backup';
import { PASTELS, type AppState } from '../data/repository';
import { slug } from '../domain/ingredients';
import type { Category, Role } from '../domain/types';
import { MIN_LENGTH } from '../services/auth/AuthProvider';
import { inviteActive, redeem, removeMember, revokeInvite, rotateInvites, setRole } from '../services/household';
import { exportFile } from '../services/platform';
import { mergeRecipes } from '../services/screening/dedupe';
import { newId } from '../services/screening/platformDeps';
import { catColor, Icon, Sheet, Stepper } from './common';
import { RecipeEditor } from './RecipeEditor';
import { auth, me, update } from './store';
import { LANGS } from './i18n';
import { INVITE_BASE } from './Week';

export function Account({ s, invite, onClose }: { s: AppState; invite: string; onClose: () => void }) {
  const [join, setJoin] = useState(invite);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [admin, setAdmin] = useState(false);
  const user = me(s);
  const settings = (patch: Partial<AppState['settings']>) => update((x) => ({ settings: { ...x.settings, ...patch } }));

  if (admin) return <Admin s={s} onClose={() => setAdmin(false)} />;
  return (
    <Sheet title="Profil und Einstellungen" onClose={onClose}>
      <label>Sprache
        <select value={s.settings.language} onChange={(e) => settings({ language: e.currentTarget.value as AppState['settings']['language'] })}>
          {LANGS.map(([id, label]) => <option value={id}>{label}</option>)}
        </select>
      </label>
      <label>Aktives Profil
        <select value={user.id} onChange={(e) => update(() => ({ currentUser: e.currentTarget.value }))}>
          {s.household.members.map((m) => <option value={m.id}>{m.name} ({m.role})</option>)}
        </select>
      </label>
      <label>Anzeigename
        <input value={user.name} onChange={(e) => {
          const next = e.currentTarget.value.trim();
          if (next) update((x) => ({ household: { ...x.household, members: x.household.members.map((m) => (m.id === user.id ? { ...m, name: next } : m)) } }));
        }} />
      </label>
      <h3>Meine Vorgaben</h3>
      <Stepper label="Standard-Portionen" value={s.settings.persons} onChange={(persons) => settings({ persons })} />
      <label>Ernährung (Filter-Voreinstellung)
        <select value={s.settings.diet} onChange={(e) => settings({ diet: e.currentTarget.value as AppState['settings']['diet'] })}>
          <option value="alle">Alles</option><option value="vegetarisch">Vegetarisch</option><option value="vegan">Vegan</option>
        </select>
      </label>
      <label class="check"><input type="checkbox" checked={s.settings.warnings} onChange={(e) => settings({ warnings: e.currentTarget.checked })} /> Haltbarkeitswarnungen anzeigen</label>

      <h3>Haushalt beitreten</h3>
      <input placeholder="Einladungslink oder Haushaltscode" aria-label="Einladungslink oder Code" value={join} onInput={(e) => setJoin(e.currentTarget.value)} />
      <input placeholder="Dein Name" aria-label="Name für den Beitritt" value={name} onInput={(e) => setName(e.currentTarget.value)} />
      <button disabled={!join.trim() || !name.trim()} onClick={async () => {
        try {
          const id = newId();
          const household = await redeem(s.household, join, name, id);
          update(() => ({ household, currentUser: id }));
          setJoin(''); setName(''); setMessage('Beigetreten');
        } catch (e) { setMessage((e as Error).message); }
      }}>Beitreten</button>

      <h3>Backup</h3>
      <div class="chips">
        <button onClick={() => exportFile('easyprep-backup.json', exportBackup(s), 'application/json').catch(() => {})}>JSON exportieren</button>
        <label class="button">JSON importieren
          <input type="file" accept=".json,application/json" hidden onChange={async (e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = '';
            if (!file) return;
            try {
              const next = importBackup(s, await file.text(), newId);
              update(() => next); setMessage('Backup eingespielt');
            } catch (err) { setMessage(`Import fehlgeschlagen: ${(err as Error).message}`); }
          }} />
        </label>
      </div>
      <p role="status">{message}</p>
      {user.role === 'admin' && <button class="primary" onClick={() => setAdmin(true)}>Admin-Bereich</button>}
    </Sheet>
  );
}

function Login({ onOk }: { onOk: () => void }) {
  const [setup, setSetup] = useState(false);
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { auth.needsSetup().then(setSetup); }, []);
  return (
    <form onSubmit={async (e) => {
      e.preventDefault();
      try {
        if (setup) {
          if (pw !== again) throw new Error('Passwörter stimmen nicht überein');
          await auth.setup(pw);
        }
        if (await auth.verify(pw)) onOk(); else setError('Falsches Passwort');
      } catch (err) { setError((err as Error).message); }
    }}>
      <label>{setup ? `Neues Admin-Passwort (mind. ${MIN_LENGTH} Zeichen)` : 'Admin-Passwort'}
        <input type="password" value={pw} onInput={(e) => setPw(e.currentTarget.value)} />
      </label>
      {setup && <label>Passwort wiederholen<input type="password" value={again} onInput={(e) => setAgain(e.currentTarget.value)} /></label>}
      <button class="primary">{setup ? 'Passwort festlegen' : 'Entsperren'}</button>
      <p role="alert">{error}</p>
    </form>
  );
}

function Admin({ s, onClose }: { s: AppState; onClose: () => void }) {
  // Entsperrung gilt nur, solange der Bereich offen ist
  const [unlocked, setUnlocked] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [edit, setEdit] = useState<string>();
  const [link, setLink] = useState('');
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const editing = s.recipes.find((r) => r.id === edit);
  if (editing) return <RecipeEditor s={s} recipe={editing} admin onClose={() => setEdit(undefined)} />;
  if (!unlocked) return <Sheet title="Admin-Bereich" onClose={onClose}><Login onOk={() => setUnlocked(true)} /></Sheet>;

  const cats = [...s.categories].sort((a, b) => a.order - b.order);
  const patch = (id: string, p: Partial<Category>) => update((x) => ({ categories: x.categories.map((c) => (c.id === id ? { ...c, ...p } : c)) }));
  const move = (i: number, by: number) => {
    const next = [...cats];
    const [c] = next.splice(i, 1);
    next.splice(i + by, 0, c);
    update(() => ({ categories: next.map((x, order) => ({ ...x, order })) }));
  };
  const household = (fn: () => AppState['household']) => {
    try { const h = fn(); update(() => ({ household: h })); setMessage(''); }
    catch (e) { setMessage((e as Error).message); }
  };
  const remove = (ids: string[]) => ({
    recipes: s.recipes.filter((r) => !ids.includes(r.id)),
    plan: s.plan.filter((e) => !ids.includes(e.recipeId)),
    extras: s.extras.filter((e) => !ids.includes(e.recipeId)),
    deletedSeeds: [...s.deletedSeeds, ...ids],
  });

  return (
    <Sheet title="Admin-Bereich" onClose={onClose}>
      <h3>Kategorien</h3>
      {cats.map((c, i) => (
        <div class="admin-row" key={c.id}>
          <input value={c.name} aria-label="Name" onChange={(e) => e.currentTarget.value.trim() && patch(c.id, { name: e.currentTarget.value.trim() })} />
          <div class="swatches">
            {PASTELS.map((p) => <button class="swatch" style={{ background: catColor(p) }} aria-label={`Farbe ${p}`} aria-pressed={c.color === p} onClick={() => patch(c.id, { color: p })} />)}
          </div>
          <button class="icon-btn" disabled={!i} aria-label="Nach oben" onClick={() => move(i, -1)}><Icon name="up" /></button>
          <button class="icon-btn" disabled={i === cats.length - 1} aria-label="Nach unten" onClick={() => move(i, 1)}><Icon name="down" /></button>
          <label class="check"><input type="checkbox" checked={c.hidden} onChange={(e) => patch(c.id, { hidden: e.currentTarget.checked })} /> aus</label>
        </div>
      ))}
      <div class="row">
        <input placeholder="Neue Kategorie" aria-label="Neue Kategorie" value={newCategory} onInput={(e) => setNewCategory(e.currentTarget.value)} />
        <button disabled={!newCategory.trim()} onClick={() => {
          update((x) => ({ categories: [...x.categories, { id: `${slug(newCategory)}-${newId().slice(0, 4)}`, name: newCategory.trim(), color: PASTELS[x.categories.length % 5], order: x.categories.length, hidden: false }] }));
          setNewCategory('');
        }}>Anlegen</button>
      </div>

      <h3>Mitglieder und Codes</h3>
      {s.household.members.map((m) => (
        <div class="row" key={m.id}>
          <span>{m.name}</span>
          <select value={m.role} aria-label={`Rolle von ${m.name}`} onChange={(e) => household(() => setRole(s.household, m.id, e.currentTarget.value as Role))}>
            <option value="admin">admin</option><option value="user">user</option>
          </select>
          <button disabled={m.id === me(s).id} onClick={() => household(() => removeMember(s.household, m.id))}>Entfernen</button>
        </div>
      ))}
      {s.household.invites.filter((i) => inviteActive(i)).map((i) => (
        <div class="row">
          <span><strong class="code">{i.code}</strong><small>bis {new Date(i.expiresAt).toLocaleDateString('de-DE')}</small></span>
          <button onClick={() => household(() => revokeInvite(s.household, i.code))}>Widerrufen</button>
        </div>
      ))}
      <button onClick={async () => {
        const res = await rotateInvites(s.household, me(s).name, 7, INVITE_BASE);
        update(() => ({ household: res.household })); setLink(res.link);
      }}>Code rotieren (alte widerrufen)</button>
      {link && <p class="break">{link}</p>}
      <p role="alert">{message}</p>

      <h3>Rezepte ({s.recipes.length})</h3>
      <input type="search" placeholder="Rezept suchen" aria-label="Rezepte durchsuchen" value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
      {s.recipes.filter((r) => r.title.toLowerCase().includes(query.toLowerCase())).map((r) => (
        <div class="admin-row" key={r.id}>
          <span>{r.title}<small>{r.uploadedBy} · {r.status}</small></span>
          <button onClick={() => setEdit(r.id)}>Bearbeiten</button>
          <select aria-label={`${r.title} zusammenführen`} value="" onChange={(e) => {
            const target = s.recipes.find((x) => x.id === e.currentTarget.value);
            e.currentTarget.value = '';
            if (!target || !confirm(`„${r.title}“ in „${target.title}“ zusammenführen?`)) return;
            const move = <T extends { recipeId: string }>(l: T[]) => l.map((x) => (x.recipeId === r.id ? { ...x, recipeId: target.id } : x));
            const merged = mergeRecipes(target, r);
            update(() => ({
              ...remove([r.id]),
              recipes: s.recipes.filter((x) => x.id !== r.id).map((x) => (x.id === target.id ? merged : x)),
              plan: move(s.plan), extras: move(s.extras), favorites: s.favorites.map((f) => f.replace(`|${r.id}`, `|${target.id}`)), comments: move(s.comments), ratings: move(s.ratings),
            }));
          }}>
            <option value="">Zusammenführen in …</option>
            {s.recipes.filter((x) => x.id !== r.id).map((x) => <option value={x.id}>{x.title}{x.id === r.duplicateOf ? ' (mögl. Duplikat)' : ''}</option>)}
          </select>
          <button onClick={() => confirm(`„${r.title}“ löschen?`) && update(() => remove([r.id]))}>Löschen</button>
        </div>
      ))}
    </Sheet>
  );
}
