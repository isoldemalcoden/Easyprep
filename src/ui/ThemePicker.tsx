import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import type { Theme } from '../domain/types';
import { update } from './store';

const THEMES: { id: Theme; label: string; bg: string }[] = [
  { id: 'pastell', label: 'Pastell', bg: '#FDFCC4' },
  { id: 'weihnachten', label: 'Weihnachten', bg: '#1E4533' },
  { id: 'herbst', label: 'Herbst', bg: '#8A4B25' },
];

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', THEMES.find((t) => t.id === theme)!.bg);
  // Dark = helle Statusleisten-Symbole auf dunklem Grund
  if (Capacitor.isNativePlatform()) void SystemBars.setStyle({ style: theme === 'pastell' ? SystemBarsStyle.Light : SystemBarsStyle.Dark });
}

export function ThemePicker({ value }: { value: Theme }) {
  return (
    <div class="chips" role="group" aria-label="Farbschema">
      {THEMES.map((t) => (
        <button class="chip" aria-pressed={value === t.id} onClick={() => update((s) => ({ settings: { ...s.settings, theme: t.id } }))}>
          <span class="dot" style={{ background: t.bg }} />{t.label}
        </button>
      ))}
    </div>
  );
}
