import { useCallback, useEffect, useState } from 'react';
import type { CalendarItem, CreateCalendarInput } from '../types/calendar';
import { createCalendar as createCalendarService, fetchCalendars } from '../services/calendarService';

interface UseCalendarsOptions {
  userId: string | null;
  onError: (message: string) => void;
}

interface UseCalendarsResult {
  calendars: CalendarItem[];
  visibleCalendarIds: Set<string>;
  loading: boolean;
  toggleCalendarVisibility: (calendarId: string) => void;
  createCalendar: (input: CreateCalendarInput) => Promise<CalendarItem | null>;
  refreshCalendars: () => Promise<void>;
}

export function useCalendars({ userId, onError }: UseCalendarsOptions): UseCalendarsResult {
  const [calendars, setCalendars] = useState<CalendarItem[]>([]);
  const [visibleCalendarIds, setVisibleCalendarIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState<boolean>(false);

  const refreshCalendars = useCallback(async () => {
    if (!userId) {
      setCalendars([]);
      setVisibleCalendarIds(new Set());
      return;
    }

    setLoading(true);
    try {
      const items = await fetchCalendars();
      setCalendars(items);
      setVisibleCalendarIds((prev) => {
        if (prev.size === 0) {
          return new Set(items.map((item) => item.id));
        }
        const next = new Set<string>();
        const knownIds = new Set(items.map((i) => i.id));
        for (const id of prev) {
          if (knownIds.has(id)) next.add(id);
        }
        for (const item of items) {
          if (!prev.has(item.id) && next.size === 0) {
            next.add(item.id);
          }
        }
        return next.size > 0 ? next : new Set(items.map((item) => item.id));
      });
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Kalender konnten nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  }, [userId, onError]);

  useEffect(() => {
    if (!userId) {
      return;
    }

    let active = true;
    fetchCalendars()
      .then((items) => {
        if (!active) return;
        setCalendars(items);
        setVisibleCalendarIds((prev) => {
          if (prev.size === 0) {
            return new Set(items.map((item) => item.id));
          }
          const next = new Set<string>();
          const knownIds = new Set(items.map((i) => i.id));
          for (const id of prev) {
            if (knownIds.has(id)) next.add(id);
          }
          return next.size > 0 ? next : new Set(items.map((item) => item.id));
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        onError(error instanceof Error ? error.message : 'Kalender konnten nicht geladen werden.');
      });

    return () => {
      active = false;
    };
  }, [userId, onError]);

  const toggleCalendarVisibility = useCallback((calendarId: string) => {
    setVisibleCalendarIds((prev) => {
      const next = new Set(prev);
      if (next.has(calendarId)) {
        next.delete(calendarId);
      } else {
        next.add(calendarId);
      }
      return next;
    });
  }, []);

  const createCalendar = useCallback(
    async (input: CreateCalendarInput): Promise<CalendarItem | null> => {
      if (!userId) return null;

      const tempId = `temp-cal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const optimisticCalendar: CalendarItem = {
        id: tempId,
        owner_id: userId,
        name: input.name.trim(),
        color: input.color,
        is_default: false,
        created_at: new Date().toISOString(),
      };

      setCalendars((prev) => [...prev, optimisticCalendar]);
      setVisibleCalendarIds((prev) => {
        const next = new Set(prev);
        next.add(tempId);
        return next;
      });

      try {
        const created = await createCalendarService(userId, input);
        setCalendars((prev) => prev.map((item) => (item.id === tempId ? created : item)));
        setVisibleCalendarIds((prev) => {
          const next = new Set(prev);
          next.delete(tempId);
          next.add(created.id);
          return next;
        });
        return created;
      } catch (error) {
        setCalendars((prev) => prev.filter((item) => item.id !== tempId));
        setVisibleCalendarIds((prev) => {
          const next = new Set(prev);
          next.delete(tempId);
          return next;
        });
        onError(
          error instanceof Error ? error.message : 'Der Kalender konnte nicht angelegt werden.',
        );
        return null;
      }
    },
    [userId, onError],
  );

  return {
    calendars,
    visibleCalendarIds,
    loading,
    toggleCalendarVisibility,
    createCalendar,
    refreshCalendars,
  };
}
