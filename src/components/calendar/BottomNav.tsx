import { Calendar, CalendarDays, CalendarRange, Grid2x2, PanelLeft } from 'lucide-react';
import type { CalendarView } from '../../types/calendar';

interface BottomNavProps {
  view: CalendarView;
  onChangeView: (view: CalendarView) => void;
  onOpenDrawer: () => void;
}

const ITEMS: ReadonlyArray<{
  value: CalendarView;
  label: string;
  Icon: typeof Calendar;
}> = [
  { value: 'day', label: 'Tag', Icon: Calendar },
  { value: 'week', label: 'Woche', Icon: CalendarRange },
  { value: 'month', label: 'Monat', Icon: CalendarDays },
  { value: 'year', label: 'Jahr', Icon: Grid2x2 },
];

export function BottomNav({ view, onChangeView, onOpenDrawer }: BottomNavProps) {
  return (
    <nav
      aria-label="Mobile Navigation"
      className="flex shrink-0 items-center justify-around bg-surface-container px-2 pt-2 pb-2 pb-safe md:hidden"
    >
      {ITEMS.map(({ value, label, Icon }) => {
        const active = view === value;
        return (
          <button
            key={value}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => onChangeView(value)}
            className="flex min-h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-lg px-1 text-xs font-medium text-on-surface-variant"
          >
            <span
              className={`flex h-8 w-12 items-center justify-center rounded-full transition-colors ${
                active ? 'bg-secondary-container text-on-secondary-container' : ''
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className={active ? 'font-semibold text-on-surface' : ''}>{label}</span>
          </button>
        );
      })}

      <button
        type="button"
        onClick={onOpenDrawer}
        className="flex min-h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-lg px-1 text-xs font-medium text-on-surface-variant"
      >
        <span className="flex h-8 w-12 items-center justify-center rounded-full">
          <PanelLeft className="h-5 w-5" aria-hidden="true" />
        </span>
        <span>Kalender</span>
      </button>
    </nav>
  );
}
