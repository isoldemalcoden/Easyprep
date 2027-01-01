import { App as NativeApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/800.css';
import './ui/styles.css';
import { Account } from './ui/Account';
import { backStack, Icon } from './ui/common';
import { Cook } from './ui/Cook';
import { setLang } from './ui/i18n';
import { Menu } from './ui/Menu';
import { Shopping } from './ui/Shopping';
import { applyTheme, ThemePicker } from './ui/ThemePicker';
import { saveError, useStore } from './ui/store';
import { Week } from './ui/Week';

const TABS = [
  ['menu', 'Menü Auswahl', 'menu', Menu],
  ['shopping', 'Einkaufsliste', 'cart', Shopping],
  ['week', 'Wochenplan', 'calendar', Week],
  ['cook', 'Ablaufplan', 'pot', Cook],
] as const;

function App() {
  const s = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('menu');
  const [invite, setInvite] = useState(() => (location.search.includes('invite=') ? location.href : ''));
  const [account, setAccount] = useState(!!invite);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const open = (url?: string) => { if (url?.includes('invite=')) { setInvite(url); setAccount(true); } };
    NativeApp.getLaunchUrl().then((r) => open(r?.url));
    const sub = NativeApp.addListener('appUrlOpen', (e) => open(e.url));
    const back = NativeApp.addListener('backButton', () => {
      const top = backStack[backStack.length - 1];
      if (top) top.current();
      else void NativeApp.minimizeApp();
    });
    return () => { void sub.then((x) => x.remove()); void back.then((x) => x.remove()); };
  }, []);

  const [themes, setThemes] = useState(false);
  useEffect(() => { if (s) applyTheme(s.settings.theme); }, [s?.settings.theme]);

  if (s) setLang(s.settings.language);

  if (!s) return <p class="empty">Lädt …</p>;
  const View = TABS.find((t) => t[0] === tab)![3];
  return (
    <>
      <header class="top">
        <h1>EasyPrep</h1>
        <div class="row">
          <button class="icon-btn" onClick={() => setThemes(!themes)} aria-label="Farbschema wählen" aria-expanded={themes}><Icon name="palette" /></button>
          <button class="icon-btn" onClick={() => setAccount(true)} aria-label="Profil und Einstellungen"><Icon name="user" /></button>
        </div>
      </header>
      {themes && <div class="top"><ThemePicker value={s.settings.theme} /></div>}
      {saveError && <p class="notice" role="alert">{saveError}</p>}
      <main><View s={s} /></main>
      <nav aria-label="Hauptnavigation">
        {TABS.map(([id, label, icon]) => (
          <button aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); scrollTo(0, 0); }}>
            <Icon name={icon} /><span>{label}</span>
          </button>
        ))}
      </nav>
      {account && <Account s={s} invite={invite} onClose={() => { setAccount(false); setInvite(''); }} />}
    </>
  );
}

render(<App />, document.getElementById('app')!);
