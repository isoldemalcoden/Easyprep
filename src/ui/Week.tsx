import { useState } from 'preact/hooks';
import type { AppState } from '../data/repository';
import { DAYS, warnings } from '../domain/plan';
import { shareText } from '../services/platform';
import { createInvite, inviteActive } from '../services/household';
import { Icon } from './common';
import { me, update } from './store';

export const INVITE_BASE = import.meta.env.VITE_INVITE_BASE_URL || 'easyprep://join';

export function Week({ s }: { s: AppState }) {
  const [link, setLink] = useState('');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const warn = s.settings.warnings ? warnings(s.plan, s.recipes) : [];
  const active = s.household.invites.filter((i) => inviteActive(i));

  return (
    <>
      {DAYS.map((day, d) => {
        const entries = s.plan.filter((e) => e.day === d);
        return (
          <section class="panel day">
            <h3>{day}</h3>
            {!entries.length && <p class="muted">Nichts geplant</p>}
            {entries.map((e) => {
              const r = s.recipes.find((x) => x.id === e.recipeId);
              if (!r) return null;
              return (
                <div key={e.id}>
                  <div class="row">
                    <span>{r.title}<small>{e.persons} Pers.{e.cookDay !== e.day ? ` · vorgekocht am ${DAYS[e.cookDay]}` : ''}</small></span>
                    <button class="icon-btn" aria-label={`${r.title} entfernen`} onClick={() => update((x) => ({ plan: x.plan.filter((y) => y.id !== e.id) }))}><Icon name="close" /></button>
                  </div>
                  {warn.filter((w) => w.entryId === e.id).map((w) => <div class="notice"><Icon name="warn" /> {w.text}</div>)}
                  <small class="muted">{r.storage.tip}</small>
                </div>
              );
            })}
          </section>
        );
      })}
      {s.plan.length > 0 && <button onClick={() => update(() => ({ plan: [], checked: [] }))}>Woche leeren</button>}

      <section class="panel">
        <h3>Haushalt teilen</h3>
        <p class="muted">Mitglieder: {s.household.members.map((m) => m.name).join(', ')}</p>
        <p class="notice">Prototyp ohne Server: Einladungen gelten nur auf diesem Gerät. Wochenpläne anderer Geräte werden noch nicht synchronisiert.</p>
        <button class="primary" onClick={async () => {
          const res = await createInvite(s.household, me(s).name, 7, INVITE_BASE);
          update(() => ({ household: res.household }));
          setLink(res.link); setCode(res.invite.code); setMessage('');
        }}>Einladung erstellen (7 Tage)</button>
        {link && (
          <>
            <p>Haushaltscode: <strong class="code">{code}</strong></p>
            <p class="break">{link}</p>
            <button onClick={() => shareText('EasyPrep-Einladung', `Komm in unseren EasyPrep-Haushalt: ${link}\nCode: ${code}`).then(() => setMessage('Geteilt oder kopiert'), () => {})}>Einladung teilen</button>
          </>
        )}
        <p role="status">{message}</p>
        {active.length > 0 && <p class="muted">Aktive Codes: {active.map((i) => `${i.code} (bis ${new Date(i.expiresAt).toLocaleDateString('de-DE')})`).join(', ')}. Widerruf im Admin-Bereich.</p>}
      </section>
    </>
  );
}
