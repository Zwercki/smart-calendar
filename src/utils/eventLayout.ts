import { endOfDay, parseISO, startOfDay } from 'date-fns';
import type { CalendarEvent } from '../types/calendar';

const MINUTES_PER_DAY = 24 * 60;
const MIN_DURATION_MINUTES = 25;

export interface PositionedEvent {
  event: CalendarEvent;
  topPercent: number;
  heightPercent: number;
  columnIndex: number;
  columnCount: number;
  startMinutes: number;
  endMinutes: number;
}

/**
 * Berechnet vertikale Position und horizontale Spaltenaufteilung für alle
 * zeitgebundenen (nicht-ganztägigen) Events eines einzelnen Tages.
 */
export function layoutDayEvents(events: CalendarEvent[], day: Date): PositionedEvent[] {
  const dayStartMs = startOfDay(day).getTime();
  const dayEndMs = endOfDay(day).getTime();

  const items = events
    .filter((event) => !event.all_day)
    .map((event) => {
      const startMs = Math.max(parseISO(event.start_time).getTime(), dayStartMs);
      const endMs = Math.min(parseISO(event.end_time).getTime(), dayEndMs);
      const startMinutes = Math.max(0, (startMs - dayStartMs) / 60000);
      const rawEndMinutes = (endMs - dayStartMs) / 60000;
      const endMinutes = Math.min(
        MINUTES_PER_DAY,
        Math.max(startMinutes + MIN_DURATION_MINUTES, rawEndMinutes),
      );

      return { event, startMinutes, endMinutes };
    })
    .sort((a, b) => a.startMinutes - b.startMinutes || b.endMinutes - a.endMinutes);

  const result: PositionedEvent[] = [];
  let cluster: typeof items = [];
  let clusterEnd = -1;

  const flushCluster = (group: typeof items) => {
    if (group.length === 0) return;
    const columnEnds: number[] = [];
    const assigned: Array<{ item: (typeof items)[number]; col: number }> = [];

    for (const item of group) {
      let col = columnEnds.findIndex((end) => end <= item.startMinutes);
      if (col === -1) {
        col = columnEnds.length;
        columnEnds.push(item.endMinutes);
      } else {
        columnEnds[col] = item.endMinutes;
      }
      assigned.push({ item, col });
    }

    const columnCount = Math.max(1, columnEnds.length);
    for (const { item, col } of assigned) {
      result.push({
        event: item.event,
        topPercent: (item.startMinutes / MINUTES_PER_DAY) * 100,
        heightPercent: ((item.endMinutes - item.startMinutes) / MINUTES_PER_DAY) * 100,
        columnIndex: col,
        columnCount,
        startMinutes: item.startMinutes,
        endMinutes: item.endMinutes,
      });
    }
  };

  for (const item of items) {
    if (cluster.length === 0 || item.startMinutes < clusterEnd) {
      cluster.push(item);
      clusterEnd = Math.max(clusterEnd, item.endMinutes);
    } else {
      flushCluster(cluster);
      cluster = [item];
      clusterEnd = item.endMinutes;
    }
  }
  flushCluster(cluster);

  return result;
}
