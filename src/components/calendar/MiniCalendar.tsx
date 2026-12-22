import { useState } from 'react';
import { addMonths, subMonths } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  formatMonthYear,
  getMonthGridDays,
  isSameDay,
  isSameMonth,
  isToday,
  WEEKDAY_LABELS_SHORT,
} from '../../utils/dateUtils';

interface MiniCalendarProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
}

export function MiniCalendar({ selectedDate, onSelectDate }: MiniCalendarProps) {
  const [monthOffset, setMonthOffset] = useState(0);
  const [lastSelectedKey, setLastSelectedKey] = useState(
    () => `${selectedDate.getFullYear()}-${selectedDate.getMonth()}-${selectedDate.getDate()}`,
  );

  const selectedKey = `${selectedDate.getFullYear()}-${selectedDate.getMonth()}-${selectedDate.getDate()}`;
  if (selectedKey !== lastSelectedKey) {
    setLastSelectedKey(selectedKey);
    setMonthOffset(0);
  }

  const displayMonth =
    monthOffset === 0
      ? selectedDate
      : monthOffset > 0
        ? addMonths(selectedDate, monthOffset)
        : subMonths(selectedDate, Math.abs(monthOffset));

  const days = getMonthGridDays(displayMonth);

  return (
    <section aria-label="Mini-Kalender" className="select-none">
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="text-sm font-semibold text-on-surface">
          {formatMonthYear(displayMonth)}
        </span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setMonthOffset((prev) => prev - 1)}
            aria-label="Vorheriger Monat"
            className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-high"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setMonthOffset((prev) => prev + 1)}
            aria-label="Nächster Monat"
            className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-high"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-y-0.5 text-center">
        {WEEKDAY_LABELS_SHORT.map((label) => (
          <div
            key={label}
            className="py-1 text-[11px] font-medium text-on-surface-variant"
            aria-hidden="true"
          >
            {label}
          </div>
        ))}
        {days.map((day) => {
          const inCurrentMonth = isSameMonth(day, displayMonth);
          const today = isToday(day);
          const selected = isSameDay(day, selectedDate);

          let buttonClass =
            'mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors ';
          if (today) {
            buttonClass += 'bg-primary text-on-primary';
          } else if (selected) {
            buttonClass += 'bg-primary-container text-on-primary-container font-semibold';
          } else if (inCurrentMonth) {
            buttonClass += 'text-on-surface hover:bg-surface-high';
          } else {
            buttonClass += 'text-on-surface-variant/60 hover:bg-surface-high';
          }

          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onSelectDate(day)}
              aria-label={day.toLocaleDateString('de-DE', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
              aria-current={today ? 'date' : undefined}
              className={buttonClass}
            >
              {day.getDate()}
            </button>
          );
        })}
      </div>
    </section>
  );
}
