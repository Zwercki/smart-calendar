import { useState, type FormEvent } from 'react';
import { addHours, parseISO } from 'date-fns';
import { Trash2, X } from 'lucide-react';
import type {
  CalendarEvent,
  CalendarItem,
  CreateEventInput,
  UpdateEventInput,
} from '../../types/calendar';
import {
  allDayRangeToUtcIso,
  combineLocalDateTimeToUtcIso,
  toLocalDateInput,
  toLocalTimeInput,
} from '../../utils/dateUtils';
import { Dialog } from './Dialog';

interface EventModalProps {
  open: boolean;
  editingEvent: CalendarEvent | null;
  initialDate: Date;
  initialHour: number | null;
  calendars: CalendarItem[];
  onClose: () => void;
  onCreate: (input: CreateEventInput) => void;
  onUpdate: (eventId: string, input: UpdateEventInput) => void;
  onDelete: (eventId: string) => void;
}

function getDefaultTimes(initialDate: Date, initialHour: number | null) {
  const start = new Date(initialDate);
  if (initialHour !== null) {
    start.setHours(initialHour, 0, 0, 0);
  } else {
    const now = new Date();
    const nextHour = Math.min(23, now.getHours() + 1);
    start.setHours(nextHour, 0, 0, 0);
  }
  const end = addHours(start, 1);
  return {
    startDate: toLocalDateInput(start),
    startTime: toLocalTimeInput(start),
    endDate: toLocalDateInput(end),
    endTime: toLocalTimeInput(end),
  };
}

interface EventFormProps {
  editingEvent: CalendarEvent | null;
  initialDate: Date;
  initialHour: number | null;
  calendars: CalendarItem[];
  onClose: () => void;
  onCreate: (input: CreateEventInput) => void;
  onUpdate: (eventId: string, input: UpdateEventInput) => void;
  onDelete: (eventId: string) => void;
}

function EventForm({
  editingEvent,
  initialDate,
  initialHour,
  calendars,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: EventFormProps) {
  const initialValues = (() => {
    if (editingEvent) {
      const start = parseISO(editingEvent.start_time);
      const end = parseISO(editingEvent.end_time);
      return {
        title: editingEvent.title,
        calendarId: editingEvent.calendar_id,
        allDay: editingEvent.all_day,
        startDate: toLocalDateInput(start),
        startTime: toLocalTimeInput(start),
        endDate: toLocalDateInput(end),
        endTime: toLocalTimeInput(end),
        description: editingEvent.description ?? '',
      };
    }
    const defaults = getDefaultTimes(initialDate, initialHour);
    return {
      title: '',
      calendarId: calendars[0]?.id ?? '',
      allDay: false,
      startDate: defaults.startDate,
      startTime: defaults.startTime,
      endDate: defaults.endDate,
      endTime: defaults.endTime,
      description: '',
    };
  })();

  const [title, setTitle] = useState(initialValues.title);
  const [calendarId, setCalendarId] = useState(initialValues.calendarId);
  const [allDay, setAllDay] = useState(initialValues.allDay);
  const [startDate, setStartDate] = useState(initialValues.startDate);
  const [startTime, setStartTime] = useState(initialValues.startTime);
  const [endDate, setEndDate] = useState(initialValues.endDate);
  const [endTime, setEndTime] = useState(initialValues.endTime);
  const [description, setDescription] = useState(initialValues.description);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (title.trim().length === 0) {
      setError('Bitte gib einen Titel für den Termin ein.');
      return;
    }

    if (!calendarId) {
      setError('Bitte wähle einen Kalender aus.');
      return;
    }

    let startIso: string;
    let endIso: string;

    if (allDay) {
      if (endDate < startDate) {
        setError('Das Enddatum darf nicht vor dem Startdatum liegen.');
        return;
      }
      const range = allDayRangeToUtcIso(startDate, endDate);
      startIso = range.startIso;
      endIso = range.endIso;
    } else {
      startIso = combineLocalDateTimeToUtcIso(startDate, startTime);
      endIso = combineLocalDateTimeToUtcIso(endDate, endTime);
      if (new Date(endIso).getTime() < new Date(startIso).getTime()) {
        setError('Das Ende darf nicht vor dem Start liegen.');
        return;
      }
    }

    const payload: CreateEventInput = {
      calendar_id: calendarId,
      title: title.trim(),
      description: description.trim(),
      start_time: startIso,
      end_time: endIso,
      all_day: allDay,
    };

    if (editingEvent) {
      onUpdate(editingEvent.id, payload);
    } else {
      onCreate(payload);
    }
    onClose();
  };

  const handleDelete = () => {
    if (!editingEvent) return;
    onDelete(editingEvent.id);
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto px-6 pb-6 cal-scroll">
      <div>
        <label htmlFor="event-title" className="sr-only">
          Titel
        </label>
        <input
          id="event-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titel hinzufügen"
          autoFocus
          required
          className="min-h-12 w-full rounded-lg bg-surface-container px-4 text-base font-medium text-on-surface placeholder:text-on-surface-variant/70 focus:bg-surface-high focus:outline-2 focus:outline-primary"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="event-calendar"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-on-surface-variant"
          >
            Kalender
          </label>
          <select
            id="event-calendar"
            value={calendarId}
            onChange={(e) => setCalendarId(e.target.value)}
            required
            className="min-h-11 w-full rounded-lg bg-surface-container px-3 text-sm text-on-surface focus:bg-surface-high focus:outline-2 focus:outline-primary"
          >
            {calendars.map((calendar) => (
              <option key={calendar.id} value={calendar.id}>
                {calendar.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <label
            htmlFor="event-all-day"
            className="flex min-h-11 w-full cursor-pointer items-center justify-between rounded-lg bg-surface-container px-3.5 text-sm font-medium text-on-surface"
          >
            <span>Ganztägig</span>
            <input
              id="event-all-day"
              type="checkbox"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
              className="h-5 w-5 accent-primary"
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="event-start-date"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-on-surface-variant"
          >
            Start
          </label>
          <div className="flex gap-2">
            <input
              id="event-start-date"
              type="date"
              value={startDate}
              onChange={(e) => {
                const next = e.target.value;
                setStartDate(next);
                if (endDate < next) setEndDate(next);
              }}
              required
              className="min-h-11 min-w-0 flex-1 rounded-lg bg-surface-container px-3 text-sm text-on-surface focus:bg-surface-high focus:outline-2 focus:outline-primary"
            />
            {!allDay && (
              <input
                id="event-start-time"
                type="time"
                aria-label="Startzeit"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="min-h-11 w-28 rounded-lg bg-surface-container px-3 text-sm text-on-surface focus:bg-surface-high focus:outline-2 focus:outline-primary"
              />
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="event-end-date"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-on-surface-variant"
          >
            Ende
          </label>
          <div className="flex gap-2">
            <input
              id="event-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
              className="min-h-11 min-w-0 flex-1 rounded-lg bg-surface-container px-3 text-sm text-on-surface focus:bg-surface-high focus:outline-2 focus:outline-primary"
            />
            {!allDay && (
              <input
                id="event-end-time"
                type="time"
                aria-label="Endzeit"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="min-h-11 w-28 rounded-lg bg-surface-container px-3 text-sm text-on-surface focus:bg-surface-high focus:outline-2 focus:outline-primary"
              />
            )}
          </div>
        </div>
      </div>

      <div>
        <label
          htmlFor="event-description"
          className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-on-surface-variant"
        >
          Beschreibung
        </label>
        <textarea
          id="event-description"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optionale Notizen oder Details..."
          className="w-full resize-none rounded-lg bg-surface-container px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:bg-surface-high focus:outline-2 focus:outline-primary"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-error-container px-4 py-2.5 text-sm font-medium text-on-error-container"
        >
          {error}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 pt-2">
        <div>
          {editingEvent && (
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-error transition-colors hover:bg-error-container/60"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Löschen</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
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
            Speichern
          </button>
        </div>
      </div>
    </form>
  );
}

export function EventModal({
  open,
  editingEvent,
  initialDate,
  initialHour,
  calendars,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: EventModalProps) {
  const formKey = editingEvent
    ? `edit-${editingEvent.id}`
    : `new-${initialDate.toISOString()}-${initialHour ?? 'auto'}`;

  return (
    <Dialog open={open} onClose={onClose} labelledBy="event-modal-title">
      <div className="flex items-center justify-between px-6 pt-5 pb-3">
        <h1 id="event-modal-title" className="text-xl font-semibold text-on-surface">
          {editingEvent ? 'Termin bearbeiten' : 'Neuer Termin'}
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

      {open && (
        <EventForm
          key={formKey}
          editingEvent={editingEvent}
          initialDate={initialDate}
          initialHour={initialHour}
          calendars={calendars}
          onClose={onClose}
          onCreate={onCreate}
          onUpdate={onUpdate}
          onDelete={onDelete}
        />
      )}
    </Dialog>
  );
}
