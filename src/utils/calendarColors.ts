import type { CalendarColorKey } from '../types/calendar';

export interface CalendarColorOption {
  key: CalendarColorKey;
  label: string;
  base: string;
  container: string;
  onContainer: string;
}

export const CALENDAR_COLOR_OPTIONS: readonly CalendarColorOption[] = [
  {
    key: 'blue',
    label: 'Blau',
    base: 'var(--cal-color-blue)',
    container: 'var(--cal-color-blue-container)',
    onContainer: 'var(--cal-color-blue-on-container)',
  },
  {
    key: 'teal',
    label: 'Petrol',
    base: 'var(--cal-color-teal)',
    container: 'var(--cal-color-teal-container)',
    onContainer: 'var(--cal-color-teal-on-container)',
  },
  {
    key: 'violet',
    label: 'Violett',
    base: 'var(--cal-color-violet)',
    container: 'var(--cal-color-violet-container)',
    onContainer: 'var(--cal-color-violet-on-container)',
  },
  {
    key: 'rose',
    label: 'Beere',
    base: 'var(--cal-color-rose)',
    container: 'var(--cal-color-rose-container)',
    onContainer: 'var(--cal-color-rose-on-container)',
  },
  {
    key: 'amber',
    label: 'Bernstein',
    base: 'var(--cal-color-amber)',
    container: 'var(--cal-color-amber-container)',
    onContainer: 'var(--cal-color-amber-on-container)',
  },
  {
    key: 'emerald',
    label: 'Smaragd',
    base: 'var(--cal-color-emerald)',
    container: 'var(--cal-color-emerald-container)',
    onContainer: 'var(--cal-color-emerald-on-container)',
  },
  {
    key: 'indigo',
    label: 'Indigo',
    base: 'var(--cal-color-indigo)',
    container: 'var(--cal-color-indigo-container)',
    onContainer: 'var(--cal-color-indigo-on-container)',
  },
  {
    key: 'coral',
    label: 'Koralle',
    base: 'var(--cal-color-coral)',
    container: 'var(--cal-color-coral-container)',
    onContainer: 'var(--cal-color-coral-on-container)',
  },
];

const COLOR_MAP: Record<string, CalendarColorOption> = Object.fromEntries(
  CALENDAR_COLOR_OPTIONS.map((option) => [option.key, option]),
);

const DEFAULT_COLOR: CalendarColorOption = CALENDAR_COLOR_OPTIONS[0];

export function getCalendarColorVars(color: string): CalendarColorOption {
  return COLOR_MAP[color] ?? DEFAULT_COLOR;
}
