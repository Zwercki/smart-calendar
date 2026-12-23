import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { endOfYear, format, startOfWeek, startOfYear } from 'date-fns';
import { de } from 'date-fns/locale';
import { X } from 'lucide-react';
import type { CalendarEvent, CalendarItem } from '../../types/calendar';
import { getCalendarColorVars } from '../../utils/calendarColors';
import {
  addDays,
  eventOccursOnDay,
  formatDayTitle,
  formatTime,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfDay,
  WEEK_STARTS_ON,
  WEEKDAY_LABELS_SHORT,
} from '../../utils/dateUtils';

interface YearViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  calendarById: Map<string, CalendarItem>;
  onSelectMonth: (date: Date) => void;
  onOpenDayView: (date: Date) => void;
  onSelectEvent: (event: CalendarEvent) => void;
}

interface AnchorRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface SelectedDayState {
  date: Date;
  year: number;
  monthIndex: number;
  anchorRect: AnchorRect;
}

const MAX_DOTS_PER_DAY = 3;
const GRID_CELL_COUNT = 42; // Exakt 6 Zeilen × 7 Spalten
const POPOVER_WIDTH_PX = 280;
const POPOVER_ESTIMATED_HEIGHT_PX = 260;

function getFixedSixWeekGrid(monthStart: Date): Date[] {
  const gridStart = startOfWeek(monthStart, { weekStartsOn: WEEK_STARTS_ON });
  return Array.from({ length: GRID_CELL_COUNT }, (_, index) => addDays(gridStart, index));
}

function getPopoverPosition(anchor: AnchorRect): { left: number; top: number } {
  const gap = 8;
  const padding = 12;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;

  let left = anchor.right + gap;
  if (left + POPOVER_WIDTH_PX > vw - padding) {
    left = anchor.left - POPOVER_WIDTH_PX - gap;
  }
  left = Math.max(padding, Math.min(left, vw - POPOVER_WIDTH_PX - padding));

  const minTop = 72;
  const maxTop = Math.max(minTop, vh - POPOVER_ESTIMATED_HEIGHT_PX - padding);
  const top = Math.max(minTop, Math.min(anchor.top - 8, maxTop));

  return { left, top };
}

export function YearView({
  currentDate,
  events,
  calendarById,
  onSelectMonth,
  onOpenDayView,
  onSelectEvent,
}: YearViewProps) {
  const year = currentDate.getFullYear();
  const [selectedDay, setSelectedDay] = useState<SelectedDayState | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const activeSelection = selectedDay && selectedDay.year === year ? selectedDay : null;

  useEffect(() => {
    if (!activeSelection) return;

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (popoverRef.current?.contains(target)) return;
      if (target.closest('[data-year-day="true"]')) return;
      setSelectedDay(null);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedDay(null);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeSelection]);

  const months = useMemo(
    () => Array.from({ length: 12 }, (_, monthIndex) => new Date(year, monthIndex, 1)),
    [year],
  );

  // Einmalig pro Jahr & Event-Änderung alle Tages-Farbpunkte vorberechnen
  const dayColorsMap = useMemo(() => {
    const map = new Map<string, string[]>();
    const yearStart = startOfDay(startOfYear(new Date(year, 0, 1)));
    const yearEnd = startOfDay(endOfYear(new Date(year, 0, 1)));

    for (const event of events) {
      const eventStart = startOfDay(parseISO(event.start_time));
      const eventEnd = startOfDay(parseISO(event.end_time));
      const clampedStart = eventStart < yearStart ? yearStart : eventStart;
      const clampedEnd = eventEnd > yearEnd ? yearEnd : eventEnd;

      if (clampedEnd < clampedStart) continue;

      const colorKey = calendarById.get(event.calendar_id)?.color ?? 'blue';
      let cursor = clampedStart;
      while (cursor <= clampedEnd) {
        const key = format(cursor, 'yyyy-MM-dd');
        const list = map.get(key);
        if (!list) {
          map.set(key, [colorKey]);
        } else if (list.length < MAX_DOTS_PER_DAY && !list.includes(colorKey)) {
          list.push(colorKey);
        }
        cursor = addDays(cursor, 1);
      }
    }

    return map;
  }, [year, events, calendarById]);

  const selectedDayEvents = useMemo(() => {
    if (!activeSelection) return [];
    return events
      .filter((event) => eventOccursOnDay(event, activeSelection.date))
      .sort((a, b) => {
        if (a.all_day !== b.all_day) return a.all_day ? -1 : 1;
        return a.start_time.localeCompare(b.start_time);
      });
  }, [activeSelection, events]);

  const handleDayClick = (
    event: ReactMouseEvent<HTMLButtonElement>,
    day: Date,
    monthIndex: number,
  ) => {
    if (
      activeSelection &&
      activeSelection.monthIndex === monthIndex &&
      isSameDay(activeSelection.date, day)
    ) {
      setSelectedDay(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    setSelectedDay({
      date: day,
      year,
      monthIndex,
      anchorRect: {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
      },
    });
  };

  const handleDayDoubleClick = (day: Date) => {
    setSelectedDay(null);
    onOpenDayView(day);
  };

  const popoverPosition = activeSelection ? getPopoverPosition(activeSelection.anchorRect) : null;

  return (
    <div className="relative h-full min-h-0 overflow-hidden bg-surface-lowest p-2.5 sm:p-3">
      <div className="grid h-full min-h-0 grid-cols-3 grid-rows-4 gap-2 md:grid-cols-4 md:grid-rows-3 md:gap-2.5">
        {months.map((monthStart, monthIndex) => {
          const monthLabel = format(monthStart, 'MMMM', { locale: de });
          const capitalizedMonth = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);
          const days = getFixedSixWeekGrid(monthStart);

          return (
            <section
              key={monthIndex}
              aria-label={`${capitalizedMonth} ${year}`}
              className="flex min-h-0 min-w-0 flex-col rounded-lg bg-surface-low/65 px-2 py-1.5"
            >
              <button
                type="button"
                onClick={() => onSelectMonth(monthStart)}
                className="mb-1 shrink-0 self-start rounded-full px-2 py-0.5 text-left text-xs font-semibold text-on-surface transition-colors hover:bg-surface-high sm:text-[13px]"
              >
                {capitalizedMonth}
              </button>

              <div className="grid shrink-0 grid-cols-7 text-center" aria-hidden="true">
                {WEEKDAY_LABELS_SHORT.map((label) => (
                  <div
                    key={label}
                    className="pb-0.5 text-[9px] font-semibold uppercase tracking-wide text-on-surface-variant sm:text-[10px]"
                  >
                    {label}
                  </div>
                ))}
              </div>

              {/* Einheitlicher 6×7-Block – skaliert ohne Scrollen in die verfügbare Höhe */}
              <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6">
                {days.map((day) => {
                  const inMonth = isSameMonth(day, monthStart);
                  const today = isToday(day);
                  const isSelected =
                    activeSelection !== null &&
                    activeSelection.monthIndex === monthIndex &&
                    isSameDay(activeSelection.date, day);
                  const dateKey = format(day, 'yyyy-MM-dd');
                  const dotColors = inMonth ? dayColorsMap.get(dateKey) : undefined;

                  let numberClass =
                    'flex h-5 w-5 items-center justify-center rounded-full text-[10px] leading-none transition-colors sm:h-5 sm:w-5 sm:text-[11px] ';
                  if (today) {
                    numberClass += 'bg-primary font-semibold text-on-primary';
                  } else if (isSelected) {
                    numberClass += 'bg-secondary-container font-semibold text-on-secondary-container';
                  } else if (inMonth) {
                    numberClass += 'font-medium text-on-surface';
                  } else {
                    numberClass += 'font-normal text-on-surface-variant/40';
                  }

                  return (
                    <button
                      key={`${monthIndex}-${day.toISOString()}`}
                      type="button"
                      data-year-day="true"
                      onClick={(e) => handleDayClick(e, day, monthIndex)}
                      onDoubleClick={() => handleDayDoubleClick(day)}
                      aria-current={today ? 'date' : undefined}
                      aria-pressed={isSelected}
                      aria-label={day.toLocaleDateString('de-DE', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                      className="flex min-h-0 flex-col items-center justify-center gap-0.5 rounded-sm transition-colors hover:bg-surface-high/80"
                    >
                      <span className={numberClass}>{day.getDate()}</span>
                      <span
                        className="flex h-1 items-center justify-center gap-0.5"
                        aria-hidden="true"
                      >
                        {dotColors?.map((colorKey) => (
                          <span
                            key={colorKey}
                            className="h-1 w-1 rounded-full"
                            style={{ backgroundColor: getCalendarColorVars(colorKey).base }}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Kompakte Tages-Vorschau bei Einzelklick (Doppelklick öffnet Tagesansicht) */}
      {activeSelection && popoverPosition && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={formatDayTitle(activeSelection.date)}
          style={{
            left: `${popoverPosition.left}px`,
            top: `${popoverPosition.top}px`,
            width: `${POPOVER_WIDTH_PX}px`,
          }}
          className="fixed z-40 rounded-lg bg-surface-lowest p-3 text-on-surface shadow-m3-3 ring-1 ring-outline-variant/45"
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <h2 className="text-sm font-semibold leading-snug text-on-surface">
              {formatDayTitle(activeSelection.date)}
            </h2>
            <button
              type="button"
              onClick={() => setSelectedDay(null)}
              aria-label="Vorschau schließen"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-high hover:text-on-surface"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {selectedDayEvents.length === 0 ? (
            <p className="rounded-md bg-surface-container px-3 py-2.5 text-xs text-on-surface-variant">
              Nichts geplant
            </p>
          ) : (
            <ul className="max-h-44 space-y-1 overflow-y-auto cal-scroll">
              {selectedDayEvents.map((event) => {
                const colorVars = getCalendarColorVars(
                  calendarById.get(event.calendar_id)?.color ?? 'blue',
                );
                const timeRange = event.all_day
                  ? 'Ganztägig'
                  : `${formatTime(event.start_time)} – ${formatTime(event.end_time)}`;

                return (
                  <li key={event.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDay(null);
                        onSelectEvent(event);
                      }}
                      className="flex w-full items-start gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-surface-container"
                    >
                      <span
                        className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: colorVars.base }}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium text-on-surface">
                          {event.title}
                        </span>
                        <span className="block text-[11px] text-on-surface-variant">
                          {timeRange}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <p className="mt-2 border-t border-outline-variant/30 pt-2 text-[11px] text-on-surface-variant">
            Doppelklick auf einen Tag öffnet die Tagesansicht.
          </p>
        </div>
      )}
    </div>
  );
}
