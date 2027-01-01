import { useState } from 'preact/hooks';
import type { AppState } from '../data/repository';
import { pantrySearch } from '../domain/pantry';
import { assign, DAYS } from '../domain/plan';
import { ALL_TAGS, currentSeason, ingredientLabel, nutrition, scale, seasonsOf, tags, type Tag } from '../domain/recipe';
import type { Recipe } from '../domain/types';
import { newId } from '../services/screening/platformDeps';
import { catColor, Icon, Sheet, Stepper } from './common';
import { RecipeEditor } from './RecipeEditor';
import { me, update } from './store';
import { Upload } from './Upload';

const STATUS: Record<Recipe['status'], string> = { seed: 'Start-Rezept', 'auto-imported': 'auto-imported', 'needs-review': 'needs-review', reviewed: 'geprüft' };

const average = (s: AppState, id: string) => {
  const list = s.ratings.filter((r) => r.recipeId === id);
  return list.length ? list.reduce((n, r) => n + r.stars, 0) / list.length : 0;
};

const isFavorite = (s: AppState, id: string) => s.favorites.includes(`${me(s).id}|${id}`);

function Heart({ s, id }: { s: AppState; id: string }) {
  const on = isFavorite(s, id);
  const key = `${me(s).id}|${id}`;
  return (
    <button class="icon-btn heart" aria-pressed={on} aria-label={on ? 'Aus Favoriten entfernen' : 'Zu Favoriten'}
      onClick={() => update((x) => ({ favorites: on ? x.favorites.filter((f) => f !== key) : [...x.favorites, key] }))}>
      <Icon name="heart" filled={on} />
    </button>
  );
}

export function Menu({ s }: { s: AppState }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<Tag[]>(s.settings.diet === 'vegan' ? ['Vegan'] : s.settings.diet === 'vegetarisch' ? ['Vegetarisch'] : []);
  const [maxMinutes, setMax] = useState(180);
  const [pantry, setPantry] = useState('');
  const [category, setCategory] = useState('');
  const [seasonal, setSeasonal] = useState(false);
  const season = currentSeason();
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [uploader, setUploader] = useState('');
  const uploaders = [...new Set(s.recipes.map((r) => r.uploadedBy))].sort((a, b) => a.localeCompare(b, 'de'));
  const [open, setOpen] = useState<string>();
  const [upload, setUpload] = useState(false);

  const categories = [...s.categories].sort((a, b) => a.order - b.order);
  const hidden = new Set(categories.filter((c) => c.hidden).map((c) => c.id));
  const matches = pantry.trim() ? pantrySearch(s.recipes, pantry) : null;
  const base = matches ? matches.map((m) => m.recipe) : s.recipes;
  const shown = base.filter((r) =>
    !hidden.has(r.categoryId) && (!category || r.categoryId === category) && r.minutes <= (maxMinutes >= 180 ? 1440 : maxMinutes)
    && r.title.toLowerCase().includes(query.toLowerCase()) && active.every((t) => tags(r).includes(t))
    && (!seasonal || seasonsOf(r).includes(season))
    && (!onlyFavorites || isFavorite(s, r.id)) && (!uploader || r.uploadedBy === uploader));
  const selected = s.recipes.find((r) => r.id === open);

  return (
    <>
      <div class="row">
        <input type="search" placeholder="Rezept suchen" aria-label="Rezept suchen" value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
        <button class="primary" onClick={() => setUpload(true)}><Icon name="plus" /> Import</button>
      </div>
      <input placeholder="Was habe ich noch zu Hause? z. B. Lachs, Spinat" aria-label="Vorrat-Suche" value={pantry} onInput={(e) => setPantry(e.currentTarget.value)} />
      <div class="chips" aria-label="Filter">
        {ALL_TAGS.map((t) => (
          <button class="chip" aria-pressed={active.includes(t)} onClick={() => setActive(active.includes(t) ? active.filter((x) => x !== t) : [...active, t])}>{t}</button>
        ))}
        <button class="chip" aria-pressed={seasonal} onClick={() => setSeasonal(!seasonal)}>Saisonal</button>
        <button class="chip" aria-pressed={onlyFavorites} onClick={() => setOnlyFavorites(!onlyFavorites)}><Icon name="heart" /> Favoriten</button>
      </div>
      <div class="chips" aria-label="Kategorien">
        {categories.filter((c) => !c.hidden).map((c) => (
          <button class="chip" style={{ background: catColor(c.color) }} aria-pressed={category === c.id} onClick={() => setCategory(category === c.id ? '' : c.id)}>{c.name}</button>
        ))}
      </div>
      <select value={uploader} aria-label="Hochgeladen von" onChange={(e) => setUploader(e.currentTarget.value)}>
        <option value="">Rezepte von allen</option>
        {uploaders.map((u) => <option value={u}>Von {u}</option>)}
      </select>
      <label class="slider">Kochzeit bis {maxMinutes >= 180 ? 'beliebig' : `${maxMinutes} Min.`}
        <input type="range" min="10" max="180" step="5" value={maxMinutes} onInput={(e) => setMax(Number(e.currentTarget.value))} />
      </label>
      <Stepper label="Personen" value={s.settings.persons} onChange={(persons) => update((x) => ({ settings: { ...x.settings, persons } }))} />
      <p class="muted">{shown.length} Rezepte</p>
      <ul class="cards">
        {shown.map((r) => {
          const n = nutrition(r);
          const cat = s.categories.find((c) => c.id === r.categoryId);
          const stars = average(s, r.id);
          const match = matches?.find((m) => m.recipe.id === r.id);
          return (
            <li key={r.id} class="fav-item">
              <Heart s={s} id={r.id} />
              <button class="card" onClick={() => setOpen(r.id)}>
                <span class="tag" style={{ background: catColor(cat?.color) }}>{cat?.name ?? 'Ohne Kategorie'}</span>
                {r.status !== 'seed' && <span class={`tag ${r.status}`}>{STATUS[r.status]}</span>}
                <strong>{r.title}</strong>
                <span class="muted"><Icon name="clock" /> {r.minutes} Min. · {n.kcal} kcal · {n.protein} g Eiweiß{stars > 0 && ` · ${stars.toFixed(1)} von 5`}</span>
                <span class="muted">von {r.uploadedBy}</span>
                {match && <span class="muted">{match.missing.length ? `Es fehlt: ${match.missing.join(', ')}` : 'Alles da (ohne Grundzutaten)'}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {selected && <Detail s={s} r={selected} onClose={() => setOpen(undefined)} />}
      {upload && <Upload s={s} onClose={() => setUpload(false)} onOpen={(id) => { setUpload(false); setOpen(id); }} />}
    </>
  );
}

function Detail({ s, r, onClose }: { s: AppState; r: Recipe; onClose: () => void }) {
  const [persons, setPersons] = useState(s.settings.persons);
  const [days, setDays] = useState<number[]>([]);
  const [prep, setPrep] = useState(false);
  const [comment, setComment] = useState('');
  const [edit, setEdit] = useState(false);
  const [message, setMessage] = useState('');
  const n = nutrition(r);
  const user = me(s).name;
  const mine = s.ratings.find((x) => x.recipeId === r.id && x.author === user)?.stars ?? 0;

  if (edit) return <RecipeEditor s={s} recipe={r} onClose={() => setEdit(false)} />;
  return (
    <Sheet title={r.title} onClose={onClose}>
      {r.reviewNotes && <div class="notice"><Icon name="warn" /> {r.reviewNotes.join(' · ')}</div>}
      <Heart s={s} id={r.id} />
      <p class="muted">{r.minutes} Min. · hochgeladen von {r.uploadedBy}</p>
      <p class="muted">Quelle: {r.source.type === 'link' && /^https?:\/\//i.test(r.source.ref)
        ? <a href={r.source.ref} target="_blank" rel="noreferrer">{r.source.ref}</a> : r.source.ref}</p>
      <div class="chips">{tags(r).map((t) => <span class="tag">{t}</span>)}</div>
      {(r.uploadedBy === user || r.status === 'needs-review') && <button onClick={() => setEdit(true)}>Prüfen und bearbeiten</button>}

      <h3>Nährwerte pro Portion ({r.given ? 'laut Rezept' : 'geschätzt'})</h3>
      <dl class="nutrition">
        <div><dt>kcal</dt><dd>{n.kcal}</dd></div><div><dt>Eiweiß</dt><dd>{n.protein} g</dd></div>
        <div><dt>Kohlenhydr.</dt><dd>{n.carbs} g</dd></div><div><dt>Fett</dt><dd>{n.fat} g</dd></div>
      </dl>
      {n.coverage < 1 && <p class="muted">Unvollständig: nur {Math.round(n.coverage * 100)} % der Zutaten bekannt.</p>}

      <h3>Zutaten</h3>
      <Stepper label="Portionen" value={persons} onChange={setPersons} />
      <ul>{r.ingredients.map((i) => <li>{ingredientLabel(scale(i, persons / r.servings))}{i.estimated && ' *'}</li>)}</ul>
      {r.ingredients.some((i) => i.estimated) && <p class="muted">* Menge stand nicht im Original und wurde ergänzt.</p>}
      <button onClick={() => { update((x) => ({ extras: [...x.extras, { id: newId(), recipeId: r.id, persons }] })); setMessage('Zur Einkaufsliste hinzugefügt'); }}>
        <Icon name="cart" /> Zur Einkaufsliste
      </button>

      <h3>In den Wochenplan</h3>
      <div class="chips">
        {DAYS.map((d, i) => <button class="chip" aria-pressed={days.includes(i)} onClick={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i])}>{d}</button>)}
      </div>
      <label class="check"><input type="checkbox" checked={prep} onChange={(e) => setPrep(e.currentTarget.checked)} /> Vorkochen: einmal am ersten Tag für alle gewählten Tage</label>
      <button class="primary" disabled={!days.length} onClick={() => {
        update((x) => ({ plan: [...x.plan, ...assign(r.id, days, persons, prep, newId)] }));
        setDays([]); setMessage('Im Wochenplan eingetragen');
      }}>Einplanen</button>
      <p role="status">{message}</p>
      <p class="muted">Lagerung: {r.storage.tip} Kühlschrank ca. {r.storage.fridgeDays} Tage{r.storage.freezable ? ', einfrierbar' : ''}.</p>

      <h3>Bewertung</h3>
      <div class="stars">
        {[1, 2, 3, 4, 5].map((v) => (
          <button class="icon-btn" aria-label={`${v} Sterne`} aria-pressed={mine >= v}
            onClick={() => update((x) => ({ ratings: [...x.ratings.filter((y) => y.recipeId !== r.id || y.author !== user), { recipeId: r.id, author: user, stars: v }] }))}>
            <Icon name="star" filled={mine >= v} />
          </button>
        ))}
      </div>
      <h3>Kommentare</h3>
      <ul>{s.comments.filter((c) => c.recipeId === r.id).map((c) => <li><b>{c.author}:</b> {c.text}</li>)}</ul>
      <div class="row">
        <input value={comment} placeholder="Kommentar schreiben" aria-label="Kommentar" onInput={(e) => setComment(e.currentTarget.value)} />
        <button disabled={!comment.trim()} onClick={() => {
          update((x) => ({ comments: [...x.comments, { id: newId(), recipeId: r.id, author: user, text: comment.trim(), createdAt: new Date().toISOString() }] }));
          setComment('');
        }}>Senden</button>
      </div>
    </Sheet>
  );
}
