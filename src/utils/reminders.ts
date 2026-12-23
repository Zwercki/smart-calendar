export interface ReminderOption {
  minutes: number | null;
  label: string;
}

export const REMINDER_OPTIONS: readonly ReminderOption[] = [
  { minutes: null, label: 'Keine Benachrichtigung' },
  { minutes: 0, label: 'Zum Terminzeitpunkt' },
  { minutes: 10, label: '10 Minuten vorher' },
  { minutes: 30, label: '30 Minuten vorher' },
  { minutes: 60, label: '1 Stunde vorher' },
  { minutes: 1440, label: '1 Tag vorher' },
];

export function formatReminderLabel(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) {
    return 'Keine Benachrichtigung';
  }
  const match = REMINDER_OPTIONS.find((option) => option.minutes === minutes);
  if (match) return match.label;
  if (minutes === 0) return 'Zum Terminzeitpunkt';
  if (minutes < 60) return `${minutes} Minuten vorher`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} Stunde(n) vorher`;
  return `${Math.round(minutes / 1440)} Tag(e) vorher`;
}
