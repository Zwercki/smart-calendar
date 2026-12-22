import { Check, Plus, X } from 'lucide-react';
import type { CalendarItem } from '../../types/calendar';
import { getCalendarColorVars } from '../../utils/calendarColors';
import { MiniCalendar } from './MiniCalendar';

interface SidebarProps {
  desktopOpen: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  calendars: CalendarItem[];
  visibleCalendarIds: Set<string>;
  onToggleCalendar: (calendarId: string) => void;
  onOpenCreateCalendar: () => void;
  onOpenCreateEvent: () => void;
}

export function Sidebar({
  desktopOpen,
  mobileOpen,
  onCloseMobile,
  selectedDate,
  onSelectDate,
  calendars,
  visibleCalendarIds,
  onToggleCalendar,
  onOpenCreateCalendar,
  onOpenCreateEvent,
}: SidebarProps) {
  const sidebarBody = (
    <div className="flex h-full flex-col gap-6 overflow-y-auto px-4 py-4 cal-scroll">
      <div className="flex items-center justify-between md:hidden">
        <span className="text-base font-semibold text-on-surface">Kalender</span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Seitenleiste schließen"
          className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-high"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          onOpenCreateEvent();
          onCloseMobile();
        }}
        className="hidden min-h-12 items-center gap-3 self-start rounded-lg bg-primary-container px-5 text-sm font-semibold text-on-primary-container shadow-m3-1 transition-all hover:shadow-m3-2 md:inline-flex"
      >
        <Plus className="h-5 w-5" aria-hidden="true" />
        <span>Neuer Termin</span>
      </button>

      <MiniCalendar
        selectedDate={selectedDate}
        onSelectDate={(date) => {
          onSelectDate(date);
          onCloseMobile();
        }}
      />

      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
            Meine Kalender
          </h2>
          <button
            type="button"
            onClick={onOpenCreateCalendar}
            aria-label="Neuen Kalender anlegen"
            title="Neuen Kalender anlegen"
            className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-high hover:text-on-surface"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="space-y-1">
          {calendars.map((calendar) => {
            const colorVars = getCalendarColorVars(calendar.color);
            const checked = visibleCalendarIds.has(calendar.id);

            return (
              <li key={calendar.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => onToggleCalendar(calendar.id)}
                  className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm text-on-surface transition-colors hover:bg-surface-container"
                >
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-sm transition-colors"
                    style={{
                      backgroundColor: checked ? colorVars.base : 'transparent',
                      border: `2px solid ${colorVars.base}`,
                      color: 'var(--md-sys-color-on-primary)',
                    }}
                    aria-hidden="true"
                  >
                    {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>
                  <span className="truncate font-medium">{calendar.name}</span>
                </button>
              </li>
            );
          })}

          {calendars.length === 0 && (
            <li className="px-2 py-2 text-xs text-on-surface-variant">
              Noch keine Kalender vorhanden.
            </li>
          )}
        </ul>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop-Sidebar (einklappbar) */}
      <aside
        aria-label="Kalender-Navigation"
        className={`hidden shrink-0 overflow-hidden bg-surface-low transition-all duration-200 md:block ${
          desktopOpen ? 'w-72' : 'w-0'
        }`}
      >
        <div className="h-full w-72">{sidebarBody}</div>
      </aside>

      {/* Mobiler Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-scrim"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            aria-label="Kalender-Navigation"
            className="relative z-10 h-full w-80 max-w-[85vw] rounded-r-xl bg-surface-low shadow-m3-3 pt-safe pb-safe"
          >
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
