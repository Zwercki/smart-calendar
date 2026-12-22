import type { CalendarEvent, CalendarItem } from '../../types/calendar';
import { getCalendarColorVars } from '../../utils/calendarColors';
import {
  eventOccursOnDay,
  formatTime,
  getMonthGridDays,
  isSameMonth,
  isToday,
  WEEKDAY_LABELS_SHORT,
} from '../../utils/dateUtils';

interface MonthViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  calendarById: Map<string, CalendarItem>;
  onSelectDayForCreate: (date: Date) => void;
  onSelectEvent: (event: CalendarEvent) => void;
  onOpenDayView: (date: Date) => void;
}

const MAX_VISIBLE_EVENTS = 3;

export function MonthView({
  currentDate,
  events,
  calendarById,
  onSelectDayForCreate,
  onSelectEvent,
  onOpenDayView,
}: MonthViewProps) {
  const days = getMonthGridDays(currentDate);
  const weekCount = Math.ceil(days.length / 7);

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface-lowest">
      {/* Wochentags-Header (Mo–So) */}
      <div className="grid shrink-0 grid-cols-7 border-b border-outline-variant/40 bg-surface-lowest">
        {WEEKDAY_LABELS_SHORT.map((label) => (
          <div
            key={label}
            className="py-2 text-center text-xs font-semibold uppercase tracking-wide text-on-surface-variant"
          >
            {label}
          </div>
        ))}
      </div>

      {/* Monats-Grid */}
      <div
        className="grid min-h-0 flex-1 grid-cols-7 overflow-y-auto cal-scroll"
        style={{ gridTemplateRows: `repeat(${weekCount}, minmax(96px, 1fr))` }}
      >
        {days.map((day, idx) => {
          const inMonth = isSameMonth(day, currentDate);
          const today = isToday(day);
          const dayEvents = events
            .filter((event) => eventOccursOnDay(event, day))
            .sort((a, b) => {
              if (a.all_day !== b.all_day) return a.all_day ? -1 : 1;
              return a.start_time.localeCompare(b.start_time);
            });
          const visibleEvents = dayEvents.slice(0, MAX_VISIBLE_EVENTS);
          const remainingCount = dayEvents.length - visibleEvents.length;

          const isLastCol = (idx + 1) % 7 === 0;

          return (
            <div
              key={day.toISOString()}
              onClick={() => onSelectDayForCreate(day)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectDayForCreate(day);
                }
              }}
              aria-label={`Termin am ${day.toLocaleDateString('de-DE', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })} erstellen`}
              className={`group flex min-w-0 cursor-pointer flex-col border-b border-outline-variant/35 p-1 text-left transition-colors hover:bg-surface-low/80 sm:p-1.5 ${
                isLastCol ? '' : 'border-r border-outline-variant/35'
              } ${inMonth ? 'bg-surface-lowest' : 'bg-surface-low/50'}`}
            >
              <div className="mb-1 flex items-center justify-center sm:justify-start">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                    today
                      ? 'bg-primary text-on-primary'
                      : inMonth
                        ? 'text-on-surface'
                        : 'text-on-surface-variant/65'
                  }`}
                >
                  {day.getDate()}
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-0.5 overflow-hidden">
                {visibleEvents.map((event) => {
                  const cal = calendarById.get(event.calendar_id);
                  const colorVars = getCalendarColorVars(cal?.color ?? 'blue');
                  const isOptimistic = event.id.startsWith('temp-');

                  return (
                    <button
                      key={event.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEvent(event);
                      }}
                      title={
                        event.all_day
                          ? `${event.title} (Ganztägig)`
                          : `${formatTime(event.start_time)} ${event.title}`
                      }
                      style={{
                        backgroundColor: event.all_day ? colorVars.base : colorVars.container,
                        color: event.all_day
                          ? 'var(--md-sys-color-on-primary)'
                          : colorVars.onContainer,
                      }}
                      className={`flex w-full items-center gap-1 truncate rounded-sm px-1.5 py-0.5 text-left text-[11px] font-medium leading-tight transition-opacity hover:opacity-85 sm:text-xs ${
                        isOptimistic ? 'opacity-75' : ''
                      }`}
                    >
                      {!event.all_day && (
                        <span
                          className="hidden h-1.5 w-1.5 shrink-0 rounded-full sm:inline-block"
                          style={{ backgroundColor: colorVars.base }}
                          aria-hidden="true"
                        />
                      )}
                      {!event.all_day && (
                        <span className="hidden shrink-0 font-normal opacity-80 sm:inline">
                          {formatTime(event.start_time)}
                        </span>
                      )}
                      <span className="truncate">{event.title}</span>
                    </button>
                  );
                })}

                {remainingCount > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenDayView(day);
                    }}
                    className="mt-0.5 rounded-sm px-1.5 py-0.5 text-left text-[11px] font-semibold text-on-surface-variant transition-colors hover:bg-surface-high hover:text-on-surface"
                  >
                    +{remainingCount} weitere
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
