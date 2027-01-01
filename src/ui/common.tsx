import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { PASTELS } from '../data/repository';

/** Gespeichert bleibt die Pastellfarbe; Weihnachten und Herbst ersetzen sie per CSS-Variable. */
export const catColor = (hex?: string) => (hex ? `var(--cat-${PASTELS.indexOf(hex)}, ${hex})` : undefined);

/** Offene Ebenen; die Android-Zurück-Taste schließt jeweils die oberste. */
export const backStack: { current: () => void }[] = [];

const PATHS = {
  menu: 'M4 4h6v16H6a2 2 0 0 1-2-2zM14 4h6v14a2 2 0 0 1-2 2h-4z',
  cart: 'M3 4h2l2.5 11h10l2.5-8H6M9 20h.01M17 20h.01',
  calendar: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 3v4M16 3v4M4 10h16',
  pot: 'M4 10h16v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zM2 10h20M9 6V3M15 6V3',
  plus: 'M12 5v14M5 12h14',
  heart: 'M12 20S3.500 14.500 3.500 8.800A4.500 4.500 0 0 1 12 6.700a4.500 4.500 0 0 1 8.500 2.100C20.500 14.500 12 20 12 20z',
  palette: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.4.3-2.8 1.8-2.8H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10zM7.500 11h.01M10 7h.01M15 7.500h.01',
  close: 'M6 6l12 12M18 6L6 18',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  star: 'M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1-4.5-4.3 6.1-.8z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  warn: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
};

export function Icon({ name, filled }: { name: keyof typeof PATHS; filled?: boolean }) {
  return (
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ComponentChildren }) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    backStack.push(close);
    return () => void backStack.splice(backStack.indexOf(close), 1);
  }, []);
  return (
    <div class="sheet" role="dialog" aria-modal="true" aria-label={title}>
      <header class="sheet-head">
        <h2>{title}</h2>
        <button class="icon-btn" onClick={onClose} aria-label="Schließen"><Icon name="close" /></button>
      </header>
      <div class="sheet-body">{children}</div>
    </div>
  );
}

export function Stepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div class="stepper" role="group" aria-label={label}>
      <button onClick={() => onChange(Math.max(1, value - 1))} aria-label={`${label} verringern`}>−</button>
      <span>{value} {value === 1 ? 'Person' : 'Personen'}</span>
      <button onClick={() => onChange(Math.min(20, value + 1))} aria-label={`${label} erhöhen`}>+</button>
    </div>
  );
}
