import { useState, type FormEvent } from 'react';
import { Check, X } from 'lucide-react';
import type { CalendarColorKey, CreateCalendarInput } from '../../types/calendar';
import { CALENDAR_COLOR_OPTIONS } from '../../utils/calendarColors';
import { Dialog } from './Dialog';

interface CreateCalendarModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: CreateCalendarInput) => void;
}

interface CreateCalendarFormProps {
  onClose: () => void;
  onCreate: (input: CreateCalendarInput) => void;
}

function CreateCalendarForm({ onClose, onCreate }: CreateCalendarFormProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState<CalendarColorKey>('teal');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (name.trim().length === 0) {
      setError('Bitte gib einen Namen für den Kalender ein.');
      return;
    }
    onCreate({ name: name.trim(), color });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 px-6 pb-6">
      <div>
        <label
          htmlFor="new-calendar-name"
          className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-on-surface-variant"
        >
          Name
        </label>
        <input
          id="new-calendar-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="z. B. Arbeit, Sport, Familie"
          autoFocus
          required
          className="min-h-12 w-full rounded-lg bg-surface-container px-4 text-base text-on-surface placeholder:text-on-surface-variant/70 focus:bg-surface-high focus:outline-2 focus:outline-primary"
        />
      </div>

      <fieldset>
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
          Farbe
        </legend>
        <div className="grid grid-cols-4 gap-3">
          {CALENDAR_COLOR_OPTIONS.map((option) => {
            const selected = color === option.key;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => setColor(option.key)}
                aria-label={option.label}
                aria-pressed={selected}
                style={{ backgroundColor: option.base }}
                className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full transition-transform hover:scale-105 ${
                  selected ? 'ring-2 ring-on-surface ring-offset-2 ring-offset-surface-low' : ''
                }`}
              >
                {selected && (
                  <Check
                    className="h-5 w-5 stroke-[3]"
                    style={{ color: 'var(--md-sys-color-on-primary)' }}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-error-container px-4 py-2.5 text-sm font-medium text-on-error-container"
        >
          {error}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 rounded-full px-5 text-sm font-medium text-on-surface-variant transition-colors hover:bg-surface-high"
        >
          Abbrechen
        </button>
        <button
          type="submit"
          className="min-h-11 rounded-full bg-primary px-6 text-sm font-semibold text-on-primary shadow-m3-1 transition-opacity hover:opacity-95"
        >
          Anlegen
        </button>
      </div>
    </form>
  );
}

export function CreateCalendarModal({ open, onClose, onCreate }: CreateCalendarModalProps) {
  return (
    <Dialog open={open} onClose={onClose} labelledBy="create-calendar-title" maxWidthClass="max-w-sm">
      <div className="flex items-center justify-between px-6 pt-5 pb-3">
        <h1 id="create-calendar-title" className="text-xl font-semibold text-on-surface">
          Neuer Kalender
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Schließen"
          className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-high"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {open && <CreateCalendarForm onClose={onClose} onCreate={onCreate} />}
    </Dialog>
  );
}
