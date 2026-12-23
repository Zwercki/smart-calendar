import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import { addHours, parseISO } from 'date-fns';
import {
  AlignLeft,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  GripHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CalendarEvent,
  CalendarItem,
  CreateEventInput,
  UpdateEventInput,
} from '../../types/calendar';
import { getCalendarColorVars } from '../../utils/calendarColors';
import {
  allDayRangeToUtcIso,
  combineLocalDateTimeToUtcIso,
  toLocalDateInput,
  toLocalTimeInput,
} from '../../utils/dateUtils';
import { formatReminderLabel, REMINDER_OPTIONS } from '../../utils/reminders';

interface EventModalProps {
  open: boolean;
  editingEvent: CalendarEvent | null;
  initialDate: Date;
  initialHour: number | null;
  calendars: CalendarItem[];
  boundsRef: RefObject<HTMLElement | null>;
  sidebarOpen: boolean;
  onClose: () => void;
  onCreate: (input: CreateEventInput) => void;
  onUpdate: (eventId: string, input: UpdateEventInput) => void;
  onDelete: (eventId: string) => void;
}

const KEYBOARD_STEP_PX = 16;
const VIEWPORT_MARGIN_PX = 8;
const MAX_DESCRIPTION_HEIGHT_PX = 160;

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

function getDefaultCalendarId(calendars: CalendarItem[]): string {
  return calendars.find((c) => c.is_default)?.id ?? calendars[0]?.id ?? '';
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
        reminderMinutes: editingEvent.reminder_minutes ?? null,
      };
    }
    const defaults = getDefaultTimes(initialDate, initialHour);
    return {
      title: '',
      calendarId: getDefaultCalendarId(calendars),
      allDay: false,
      startDate: defaults.startDate,
      startTime: defaults.startTime,
      endDate: defaults.endDate,
      endTime: defaults.endTime,
      description: '',
      reminderMinutes: null as number | null,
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
  const [reminderMinutes, setReminderMinutes] = useState<number | null>(
    initialValues.reminderMinutes,
  );
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  // Beschreibung wächst ab einer Zeile automatisch mit
  useLayoutEffect(() => {
    const textarea = descriptionRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    const nextHeight = Math.min(textarea.scrollHeight, MAX_DESCRIPTION_HEIGHT_PX);
    textarea.style.height = `${nextHeight}px`;
  }, [description]);

  const selectedCalendar =
    calendars.find((c) => c.id === calendarId) ??
    calendars.find((c) => c.is_default) ??
    calendars[0];
  const selectedColorVars = getCalendarColorVars(selectedCalendar?.color ?? 'blue');

  const handleSelectReminder = (minutes: number | null) => {
    setReminderMinutes(minutes);
    if (
      minutes !== null &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      void Notification.requestPermission();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (title.trim().length === 0) {
      setError('Bitte gib einen Titel für den Termin ein.');
      return;
    }

    const effectiveCalendarId = selectedCalendar?.id ?? calendarId;
    if (!effectiveCalendarId) {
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
      calendar_id: effectiveCalendarId,
      title: title.trim(),
      description: description.trim(),
      start_time: startIso,
      end_time: endIso,
      all_day: allDay,
      reminder_minutes: reminderMinutes,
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
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pt-3 pb-4 cal-scroll">
        {/* Titel – eingerückt auf die rechte Spalte */}
        <div className="pl-10 pr-1">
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
            className="w-full border-b-2 border-outline-variant/60 bg-transparent pb-1.5 text-xl font-medium text-on-surface placeholder:text-on-surface-variant/65 transition-colors focus:border-primary focus:outline-none"
          />
        </div>

        {/* Datum & Uhrzeit */}
        <div className="flex items-start gap-3">
          <span
            className="mt-2 flex h-7 w-7 shrink-0 items-center justify-center text-on-surface-variant"
            aria-hidden="true"
          >
            <Clock className="h-5 w-5" />
          </span>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                id="event-start-date"
                type="date"
                aria-label="Startdatum"
                value={startDate}
                onChange={(e) => {
                  const next = e.target.value;
                  setStartDate(next);
                  if (endDate < next) setEndDate(next);
                }}
                required
                className="min-h-9 min-w-0 rounded-md bg-surface-container px-2.5 text-sm text-on-surface transition-colors hover:bg-surface-high focus:bg-surface-high focus:outline-2 focus:outline-primary"
              />
              {!allDay && (
                <>
                  <input
                    id="event-start-time"
                    type="time"
                    aria-label="Startzeit"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                    className="min-h-9 w-[92px] rounded-md bg-surface-container px-2 text-sm text-on-surface transition-colors hover:bg-surface-high focus:bg-surface-high focus:outline-2 focus:outline-primary"
                  />
                  <span className="text-xs text-on-surface-variant" aria-hidden="true">
                    –
                  </span>
                  <input
                    id="event-end-time"
                    type="time"
                    aria-label="Endzeit"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                    className="min-h-9 w-[92px] rounded-md bg-surface-container px-2 text-sm text-on-surface transition-colors hover:bg-surface-high focus:bg-surface-high focus:outline-2 focus:outline-primary"
                  />
                </>
              )}
              {(allDay || endDate !== startDate) && (
                <input
                  id="event-end-date"
                  type="date"
                  aria-label="Enddatum"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                  className="min-h-9 min-w-0 rounded-md bg-surface-container px-2.5 text-sm text-on-surface transition-colors hover:bg-surface-high focus:bg-surface-high focus:outline-2 focus:outline-primary"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="event-all-day"
                className="inline-flex cursor-pointer items-center gap-2 rounded-full px-2 py-1 text-xs font-medium text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
              >
                <input
                  id="event-all-day"
                  type="checkbox"
                  checked={allDay}
                  onChange={(e) => setAllDay(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                <span>Ganztägig</span>
              </label>

              {!allDay && endDate === startDate && (
                <button
                  type="button"
                  onClick={() => {
                    const nextEnd = new Date(`${startDate}T12:00:00`);
                    nextEnd.setDate(nextEnd.getDate() + 1);
                    setEndDate(toLocalDateInput(nextEnd));
                  }}
                  className="rounded-full px-2 py-1 text-xs font-medium text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
                >
                  + Enddatum
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Beschreibung / Infos – startet einzeilig und wächst automatisch */}
        <div className="flex items-start gap-3">
          <span
            className="mt-2 flex h-7 w-7 shrink-0 items-center justify-center text-on-surface-variant"
            aria-hidden="true"
          >
            <AlignLeft className="h-5 w-5" />
          </span>

          <div className="min-w-0 flex-1">
            <label htmlFor="event-description" className="sr-only">
              Beschreibung
            </label>
            <textarea
              ref={descriptionRef}
              id="event-description"
              rows={1}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Beschreibung hinzufügen"
              className="block w-full resize-none overflow-y-auto rounded-md bg-transparent px-2.5 py-2 text-sm leading-relaxed text-on-surface placeholder:text-on-surface-variant/70 transition-colors hover:bg-surface-container/70 focus:bg-surface-container focus:outline-none cal-scroll"
            />
          </div>
        </div>

        {/* Kalender & Benachrichtigung – kompakt, auf Klick erweiterbar */}
        <div className="flex items-start gap-3">
          <span
            className="mt-2 flex h-7 w-7 shrink-0 items-center justify-center text-on-surface-variant"
            aria-hidden="true"
          >
            <Calendar className="h-5 w-5" />
          </span>

          <div className="min-w-0 flex-1">
            {!detailsExpanded ? (
              <button
                type="button"
                onClick={() => setDetailsExpanded(true)}
                aria-expanded={false}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors hover:bg-surface-container"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: selectedColorVars.base }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-sm font-medium text-on-surface">
                      {selectedCalendar?.name ?? 'Kalender wählen'}
                    </span>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-on-surface-variant">
                    <Bell className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{formatReminderLabel(reminderMinutes)}</span>
                  </p>
                </div>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-on-surface-variant"
                  aria-hidden="true"
                />
              </button>
            ) : (
              <div className="space-y-3 rounded-lg bg-surface-container p-3">
                {/* Kalender-Auswahl */}
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
                    Kalender
                  </p>
                  <div className="flex flex-col gap-0.5" role="radiogroup" aria-label="Kalender">
                    {calendars.map((calendar) => {
                      const active = calendar.id === selectedCalendar?.id;
                      const colorVars = getCalendarColorVars(calendar.color);
                      return (
                        <button
                          key={calendar.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setCalendarId(calendar.id)}
                          className={`flex min-h-9 w-full items-center justify-between gap-2 rounded-md px-2.5 text-left text-sm transition-colors ${
                            active
                              ? 'bg-secondary-container font-medium text-on-secondary-container'
                              : 'text-on-surface hover:bg-surface-high'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span
                              className="h-3 w-3 shrink-0 rounded-full"
                              style={{ backgroundColor: colorVars.base }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{calendar.name}</span>
                          </span>
                          {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Benachrichtigungs-Auswahl */}
                <div className="border-t border-outline-variant/40 pt-2.5">
                  <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Benachrichtigung</span>
                  </p>
                  <div
                    className="grid grid-cols-1 gap-0.5"
                    role="radiogroup"
                    aria-label="Benachrichtigung"
                  >
                    {REMINDER_OPTIONS.map((option) => {
                      const active = reminderMinutes === option.minutes;
                      return (
                        <button
                          key={option.minutes === null ? 'none' : String(option.minutes)}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => handleSelectReminder(option.minutes)}
                          className={`flex min-h-8 w-full items-center justify-between rounded-md px-2.5 text-left text-xs font-medium transition-colors ${
                            active
                              ? 'bg-secondary-container text-on-secondary-container'
                              : 'text-on-surface hover:bg-surface-high'
                          }`}
                        >
                          <span>{option.label}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setDetailsExpanded(false)}
                    className="rounded-full px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary-container/60"
                  >
                    Fertig
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg bg-error-container px-3.5 py-2 text-xs font-medium text-on-error-container"
          >
            {error}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-outline-variant/30 bg-surface-low px-4 py-2.5 rounded-b-xl">
        <div>
          {editingEvent && (
            <button
              type="button"
              onClick={handleDelete}
              aria-label="Termin löschen"
              title="Termin löschen"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-error transition-colors hover:bg-error-container/60"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Löschen</span>
            </button>
          )}
        </div>

        <button
          type="submit"
          className="min-h-10 rounded-full bg-primary px-6 text-sm font-semibold text-on-primary shadow-m3-1 transition-opacity hover:opacity-95"
        >
          Speichern
        </button>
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
  boundsRef,
  sidebarOpen,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: EventModalProps) {
  const windowRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLButtonElement>(null);
  const liveRegionRef = useRef<HTMLDivElement>(null);
  const posRef = useRef<{ left: number; top: number } | null>(null);
  const dragOffsetRef = useRef<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const clampPosition = useCallback(
    (left: number, top: number) => {
      const el = windowRef.current;
      const width = el?.offsetWidth ?? 420;
      const height = el?.offsetHeight ?? 320;
      const boundsRect = boundsRef.current?.getBoundingClientRect();

      const minLeft = Math.max(VIEWPORT_MARGIN_PX, (boundsRect?.left ?? 0) + VIEWPORT_MARGIN_PX);
      const maxLeft = Math.max(minLeft, window.innerWidth - width - VIEWPORT_MARGIN_PX);
      const minTop = Math.max(VIEWPORT_MARGIN_PX, (boundsRect?.top ?? 0) + 4);
      const maxTop = Math.max(minTop, window.innerHeight - height - VIEWPORT_MARGIN_PX);

      return {
        left: Math.max(minLeft, Math.min(left, maxLeft)),
        top: Math.max(minTop, Math.min(top, maxTop)),
      };
    },
    [boundsRef],
  );

  const applyPosition = useCallback(
    (left: number, top: number) => {
      const el = windowRef.current;
      if (!el) return;
      const clamped = clampPosition(left, top);
      posRef.current = clamped;
      el.style.left = `${clamped.left}px`;
      el.style.top = `${clamped.top}px`;
    },
    [clampPosition],
  );

  const announce = useCallback((message: string) => {
    const region = liveRegionRef.current;
    if (!region) return;
    region.textContent = message;
    window.setTimeout(() => {
      if (region.textContent === message) region.textContent = '';
    }, 1000);
  }, []);

  // Initiale Positionierung beim Öffnen: mittig über dem Kalender
  useLayoutEffect(() => {
    if (!open) {
      posRef.current = null;
      return;
    }
    const el = windowRef.current;
    if (!el) return;

    const boundsRect = boundsRef.current?.getBoundingClientRect();
    const width = el.offsetWidth;
    const areaLeft = boundsRect?.left ?? 0;
    const areaWidth = boundsRect?.width ?? window.innerWidth;
    const areaTop = boundsRect?.top ?? 0;

    const initialLeft = areaLeft + (areaWidth - width) / 2;
    const initialTop = areaTop + 28;
    applyPosition(initialLeft, initialTop);
  }, [open, boundsRef, applyPosition]);

  // Re-Clamping bei Viewport-Resize, Sidebar-Toggle & Größenänderungen (z. B. Aufklappen)
  useEffect(() => {
    if (!open) return;

    const reclamp = () => {
      if (!posRef.current) return;
      applyPosition(posRef.current.left, posRef.current.top);
    };

    const el = windowRef.current;
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(reclamp) : null;
    if (el && observer) {
      observer.observe(el);
    }

    const boundsEl = boundsRef.current;
    if (boundsEl && observer) {
      observer.observe(boundsEl);
    }

    window.addEventListener('resize', reclamp);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', reclamp);
    };
  }, [open, sidebarOpen, boundsRef, applyPosition]);

  // Escape schließt das Fenster
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const handleHeaderPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const button = target.closest('button, input, select, textarea, a');
    if (event.button !== 0 || (button && button !== handleRef.current)) return;

    const el = windowRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    dragOffsetRef.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleHeaderPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId) || !dragOffsetRef.current) return;
    if (!dragging) setDragging(true);
    applyPosition(event.clientX - dragOffsetRef.current.x, event.clientY - dragOffsetRef.current.y);
  };

  const handleHeaderLostCapture = () => {
    dragOffsetRef.current = null;
    setDragging(false);
  };

  const handleHandleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const current = posRef.current;
    if (!current) return;

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      applyPosition(current.left - KEYBOARD_STEP_PX, current.top);
      announce('Terminfenster nach links verschoben');
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      applyPosition(current.left + KEYBOARD_STEP_PX, current.top);
      announce('Terminfenster nach rechts verschoben');
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      applyPosition(current.left, current.top - KEYBOARD_STEP_PX);
      announce('Terminfenster nach oben verschoben');
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      applyPosition(current.left, current.top + KEYBOARD_STEP_PX);
      announce('Terminfenster nach unten verschoben');
    }
  };

  if (!open) {
    return <div ref={liveRegionRef} className="sr-only" aria-live="polite" />;
  }

  const formKey = editingEvent
    ? `edit-${editingEvent.id}`
    : `new-${initialDate.toISOString()}-${initialHour ?? 'auto'}`;

  return (
    <>
      <div ref={liveRegionRef} className="sr-only" aria-live="polite" />
      <section
        ref={windowRef}
        aria-labelledby="event-window-title"
        className="fixed z-40 m-0 flex max-h-[calc(100dvh-5rem)] w-[min(420px,calc(100vw-1rem))] flex-col rounded-xl bg-surface-low text-on-surface shadow-m3-3 ring-1 ring-outline-variant/45"
      >
        {/* Intuitive, deutlich abgesetzte Drag-Kante oben */}
        <div
          onPointerDown={handleHeaderPointerDown}
          onPointerMove={handleHeaderPointerMove}
          onLostPointerCapture={handleHeaderLostCapture}
          style={{ touchAction: 'none', WebkitUserSelect: 'none', userSelect: 'none' }}
          className={`flex shrink-0 items-center justify-between gap-2 rounded-t-xl border-b border-outline-variant/40 bg-surface-container px-2.5 py-1.5 ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <span id="event-window-title" className="sr-only">
            {editingEvent ? 'Termin bearbeiten' : 'Neuer Termin'}
          </span>

          {/* Platzhalter links für symmetrische zentrierte Griff-Pill */}
          <span className="h-8 w-8 shrink-0" aria-hidden="true" />

          <button
            ref={handleRef}
            type="button"
            onKeyDown={handleHandleKeyDown}
            aria-label="Terminfenster verschieben. Pfeiltasten zum Bewegen verwenden."
            title="Ziehen zum Verschieben"
            style={{ touchAction: 'none', WebkitUserSelect: 'none', userSelect: 'none' }}
            className={`flex h-7 items-center gap-1.5 rounded-full px-3 text-on-surface-variant transition-colors hover:bg-surface-highest hover:text-on-surface focus-visible:outline-2 focus-visible:outline-primary ${
              dragging ? 'cursor-grabbing bg-surface-highest text-on-surface' : 'cursor-grab'
            }`}
          >
            <GripHorizontal className="h-4 w-4" aria-hidden="true" />
            <span className="h-1 w-8 rounded-full bg-outline/60" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            title="Schließen"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-highest hover:text-on-surface"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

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
      </section>
    </>
  );
}
