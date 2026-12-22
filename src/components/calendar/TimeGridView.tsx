import { useEffect, useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';
import type { CalendarEvent, CalendarItem } from '../../types/calendar';
import { getCalendarColorVars } from '../../utils/calendarColors';
import {
  eventOccursOnDay,
  formatHourLabel,
  formatTime,
  getWeekDays,
  isToday,
} from '../../utils/dateUtils';
import { layoutDayEvents } from '../../utils/eventLayout';

interface TimeGridViewProps {
  mode: 'week' | 'day';
  currentDate: Date;
  events: CalendarEvent[];
  calendarById: Map<string, CalendarItem>;
  onSelectSlotForCreate: (date: Date, hour: number) => void;
  onSelectEvent: (event: CalendarEvent) => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT_PX = 56;
const TOTAL_HEIGHT_PX = HOURS.length * HOUR_HEIGHT_PX;

export function TimeGridView({
  mode,
  currentDate,
  events,
  calendarById,
  onSelectSlotForCreate,
  onSelectEvent,
}: TimeGridViewProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  // Rote Linie für die aktuelle Uhrzeit jede Minute aktualisieren
  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  // Beim ersten Öffnen angenehm zu 07:00 Uhr scrollen
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container && container.scrollTop === 0) {
      container.scrollTop = 7 * HOUR_HEIGHT_PX - 16;
    }
  }, []);

  const days = useMemo(
    () => (mode === 'week' ? getWeekDays(currentDate) : [currentDate]),
    [mode, currentDate],
  );

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowTopPercent = (nowMinutes / (24 * 60)) * 100;
  const colTemplate =
    mode === 'week'
      ? '52px repeat(7, minmax(110px, 1fr))'
      : '52px minmax(0, 1fr)';

  const hasAnyAllDay = days.some((day) =>
    events.some((event) => event.all_day && eventOccursOnDay(event, day)),
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface-lowest">
      <div ref={scrollContainerRef} className="min-h-0 flex-1 overflow-auto cal-scroll">
        <div className={mode === 'week' ? 'min-w-[820px]' : 'w-full'}>
          {/* Fixierter Tages-Header + Ganztägig-Zeile */}
          <div className="sticky top-0 z-20 bg-surface-lowest shadow-m3-1">
            <div
              className="grid border-b border-outline-variant/40"
              style={{ gridTemplateColumns: colTemplate }}
            >
              <div className="flex items-end justify-end pb-1 pr-2 text-[10px] font-medium text-on-surface-variant">
                GMT{format(currentDate, 'xxx')}
              </div>
              {days.map((day) => {
                const today = isToday(day);
                return (
                  <div
                    key={day.toISOString()}
                    className="flex flex-col items-center gap-0.5 py-2"
                  >
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-wide ${
                        today ? 'text-primary' : 'text-on-surface-variant'
                      }`}
                    >
                      {format(day, 'EEE', { locale: de }).replace('.', '')}
                    </span>
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full text-base font-semibold ${
                        today ? 'bg-primary text-on-primary' : 'text-on-surface'
                      }`}
                    >
                      {day.getDate()}
                    </span>
                  </div>
                );
              })}
            </div>

            {hasAnyAllDay && (
              <div
                className="grid border-b border-outline-variant/40 bg-surface-low/60"
                style={{ gridTemplateColumns: colTemplate }}
              >
                <div className="flex items-center justify-end pr-2 text-[10px] font-medium text-on-surface-variant">
                  Ganztag
                </div>
                {days.map((day) => {
                  const allDayEvents = events.filter(
                    (event) => event.all_day && eventOccursOnDay(event, day),
                  );
                  return (
                    <div
                      key={day.toISOString()}
                      className="flex flex-col gap-1 border-l border-outline-variant/30 p-1"
                    >
                      {allDayEvents.map((event) => {
                        const cal = calendarById.get(event.calendar_id);
                        const colorVars = getCalendarColorVars(cal?.color ?? 'blue');
                        return (
                          <button
                            key={event.id}
                            type="button"
                            onClick={() => onSelectEvent(event)}
                            style={{
                              backgroundColor: colorVars.base,
                              color: 'var(--md-sys-color-on-primary)',
                            }}
                            className="truncate rounded-sm px-2 py-0.5 text-left text-xs font-medium transition-opacity hover:opacity-90"
                          >
                            {event.title}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 00:00–24:00 Stundenraster */}
          <div
            className="relative grid"
            style={{ gridTemplateColumns: colTemplate, height: `${TOTAL_HEIGHT_PX}px` }}
          >
            {/* Zeitachse links */}
            <div className="relative select-none bg-surface-lowest">
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  style={{ top: `${hour * HOUR_HEIGHT_PX}px` }}
                  className="absolute right-2 -translate-y-1/2 text-[11px] font-medium text-on-surface-variant"
                >
                  {hour === 0 ? '' : formatHourLabel(hour)}
                </div>
              ))}
            </div>

            {/* Tages-Spalten */}
            {days.map((day) => {
              const dayEvents = events.filter((event) => eventOccursOnDay(event, day));
              const positionedEvents = layoutDayEvents(dayEvents, day);
              const today = isToday(day);

              return (
                <div
                  key={day.toISOString()}
                  className="relative border-l border-outline-variant/35"
                >
                  {/* Klickbare Stundenslots */}
                  {HOURS.map((hour) => (
                    <button
                      key={hour}
                      type="button"
                      onClick={() => onSelectSlotForCreate(day, hour)}
                      aria-label={`Termin am ${format(day, 'd. MMMM', { locale: de })} um ${formatHourLabel(hour)} Uhr erstellen`}
                      style={{ height: `${HOUR_HEIGHT_PX}px` }}
                      className="block w-full border-b border-outline-variant/30 transition-colors hover:bg-surface-low/80"
                    />
                  ))}

                  {/* Positionierte Events */}
                  {positionedEvents.map((item) => {
                    const cal = calendarById.get(item.event.calendar_id);
                    const colorVars = getCalendarColorVars(cal?.color ?? 'blue');
                    const widthPercent = 100 / item.columnCount;
                    const leftPercent = item.columnIndex * widthPercent;
                    const isShort = item.endMinutes - item.startMinutes <= 40;
                    const isOptimistic = item.event.id.startsWith('temp-');

                    return (
                      <button
                        key={item.event.id}
                        type="button"
                        onClick={() => onSelectEvent(item.event)}
                        style={{
                          top: `${item.topPercent}%`,
                          height: `${item.heightPercent}%`,
                          left: `calc(${leftPercent}% + 2px)`,
                          width: `calc(${widthPercent}% - 4px)`,
                          backgroundColor: colorVars.container,
                          color: colorVars.onContainer,
                          borderLeft: `3px solid ${colorVars.base}`,
                        }}
                        className={`absolute z-10 overflow-hidden rounded-sm px-1.5 py-1 text-left shadow-m3-1 transition-all hover:z-20 hover:shadow-m3-2 ${
                          isOptimistic ? 'opacity-75' : ''
                        }`}
                      >
                        <div className="truncate text-xs font-semibold leading-tight">
                          {item.event.title}
                        </div>
                        {!isShort && (
                          <div className="truncate text-[11px] opacity-85">
                            {formatTime(item.event.start_time)}–{formatTime(item.event.end_time)}
                          </div>
                        )}
                      </button>
                    );
                  })}

                  {/* Rote Linie für aktuelle Uhrzeit */}
                  {today && (
                    <div
                      aria-hidden="true"
                      style={{ top: `${nowTopPercent}%` }}
                      className="pointer-events-none absolute left-0 right-0 z-30 flex -translate-y-1/2 items-center"
                    >
                      <span className="-ml-1.5 h-3 w-3 shrink-0 rounded-full bg-now" />
                      <span className="h-0.5 flex-1 bg-now" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
