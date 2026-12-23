import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
  subMonths,
  subWeeks,
  subYears,
} from 'date-fns';
import { de } from 'date-fns/locale';
import type { CalendarEvent, CalendarView } from '../types/calendar';

export const WEEK_STARTS_ON = 1 as const;

export const WEEKDAY_LABELS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;

export function getMonthGridDays(date: Date): Date[] {
  const monthStart = startOfMonth(date);
  const monthEnd = endOfMonth(date);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: WEEK_STARTS_ON });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: WEEK_STARTS_ON });
  return eachDayOfInterval({ start: gridStart, end: gridEnd });
}

export function getWeekDays(date: Date): Date[] {
  const weekStart = startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON });
  const weekEnd = endOfWeek(date, { weekStartsOn: WEEK_STARTS_ON });
  return eachDayOfInterval({ start: weekStart, end: weekEnd });
}

export function getVisibleDateRange(date: Date, view: CalendarView): { start: Date; end: Date } {
  if (view === 'year') {
    return { start: startOfDay(startOfYear(date)), end: endOfDay(endOfYear(date)) };
  }
  if (view === 'month') {
    const start = startOfWeek(startOfMonth(date), { weekStartsOn: WEEK_STARTS_ON });
    const end = endOfWeek(endOfMonth(date), { weekStartsOn: WEEK_STARTS_ON });
    return { start: startOfDay(subDays(start, 7)), end: endOfDay(addDays(end, 7)) };
  }
  if (view === 'week') {
    const start = startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON });
    const end = endOfWeek(date, { weekStartsOn: WEEK_STARTS_ON });
    return { start: startOfDay(subDays(start, 2)), end: endOfDay(addDays(end, 2)) };
  }
  return { start: startOfDay(subDays(date, 1)), end: endOfDay(addDays(date, 1)) };
}

export function shiftDate(date: Date, view: CalendarView, direction: -1 | 1): Date {
  if (view === 'year') {
    return direction === 1 ? addYears(date, 1) : subYears(date, 1);
  }
  if (view === 'month') {
    return direction === 1 ? addMonths(date, 1) : subMonths(date, 1);
  }
  if (view === 'week') {
    return direction === 1 ? addWeeks(date, 1) : subWeeks(date, 1);
  }
  return direction === 1 ? addDays(date, 1) : subDays(date, 1);
}

export function formatMonthYear(date: Date): string {
  const formatted = format(date, 'MMMM yyyy', { locale: de });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatWeekRange(date: Date): string {
  const start = startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON });
  const end = endOfWeek(date, { weekStartsOn: WEEK_STARTS_ON });
  if (isSameMonth(start, end)) {
    return `${format(start, 'd.', { locale: de })}–${format(end, 'd. MMMM yyyy', { locale: de })}`;
  }
  if (start.getFullYear() === end.getFullYear()) {
    return `${format(start, 'd. MMM', { locale: de })} – ${format(end, 'd. MMM yyyy', { locale: de })}`;
  }
  return `${format(start, 'd. MMM yyyy', { locale: de })} – ${format(end, 'd. MMM yyyy', { locale: de })}`;
}

export function formatDayTitle(date: Date): string {
  return format(date, 'EEEE, d. MMMM yyyy', { locale: de });
}

export function formatViewTitle(date: Date, view: CalendarView): string {
  if (view === 'year') return format(date, 'yyyy', { locale: de });
  if (view === 'month') return formatMonthYear(date);
  if (view === 'week') return formatWeekRange(date);
  return formatDayTitle(date);
}

export function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'HH:mm', { locale: de });
}

export function toLocalDateInput(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function toLocalTimeInput(date: Date): string {
  return format(date, 'HH:mm');
}

export function combineLocalDateTimeToUtcIso(dateStr: string, timeStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hour, minute] = timeStr.split(':').map(Number);
  const localDate = new Date(year, (month ?? 1) - 1, day ?? 1, hour ?? 0, minute ?? 0, 0, 0);
  return localDate.toISOString();
}

export function allDayRangeToUtcIso(
  startDateStr: string,
  endDateStr: string,
): { startIso: string; endIso: string } {
  const [sy, sm, sd] = startDateStr.split('-').map(Number);
  const [ey, em, ed] = endDateStr.split('-').map(Number);
  const start = new Date(sy, (sm ?? 1) - 1, sd ?? 1, 0, 0, 0, 0);
  const end = new Date(ey, (em ?? 1) - 1, ed ?? 1, 23, 59, 59, 999);
  return { startIso: start.toISOString(), endIso: end.toISOString() };
}

export function eventOccursOnDay(event: CalendarEvent, day: Date): boolean {
  const eventStart = parseISO(event.start_time);
  const eventEnd = parseISO(event.end_time);
  const dayStart = startOfDay(day);
  const dayEnd = endOfDay(day);
  return eventStart.getTime() <= dayEnd.getTime() && eventEnd.getTime() >= dayStart.getTime();
}

export function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

export { isSameDay, isSameMonth, isToday, parseISO, addDays, startOfDay, endOfDay };
