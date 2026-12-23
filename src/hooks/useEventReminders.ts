import { useEffect, useRef } from 'react';
import { parseISO } from 'date-fns';
import type { CalendarEvent } from '../types/calendar';
import { formatTime } from '../utils/dateUtils';

interface UseEventRemindersOptions {
  events: CalendarEvent[];
  onNotify: (message: string) => void;
}

const CHECK_INTERVAL_MS = 30_000;
const TRIGGER_GRACE_MS = 60_000;

export function useEventReminders({ events, onNotify }: UseEventRemindersOptions) {
  const triggeredRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const checkReminders = () => {
      const nowMs = Date.now();

      for (const event of events) {
        if (event.reminder_minutes === null || event.reminder_minutes === undefined) continue;

        const key = `${event.id}:${event.start_time}:${event.reminder_minutes}`;
        if (triggeredRef.current.has(key)) continue;

        const startMs = parseISO(event.start_time).getTime();
        const triggerMs = startMs - event.reminder_minutes * 60_000;

        if (nowMs >= triggerMs && nowMs <= startMs + TRIGGER_GRACE_MS) {
          triggeredRef.current.add(key);

          const timeText = event.all_day ? 'Ganztägig' : `um ${formatTime(event.start_time)} Uhr`;
          const body = `${event.title} (${timeText})`;

          onNotify(`Erinnerung: ${body}`);

          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            try {
              new Notification(event.title, {
                body: `Beginnt ${timeText}`,
              });
            } catch {
              // Browser-Benachrichtigung kann in manchen Umgebungen blockiert sein
            }
          }
        }
      }
    };

    checkReminders();
    const timer = window.setInterval(checkReminders, CHECK_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [events, onNotify]);
}
