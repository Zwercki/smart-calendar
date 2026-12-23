import { useCallback, useEffect, useState } from 'react';
import type { CalendarEvent, CreateEventInput, UpdateEventInput } from '../types/calendar';
import {
  createEvent as createEventService,
  deleteEvent as deleteEventService,
  fetchEventsInRange,
  updateEvent as updateEventService,
} from '../services/eventService';

interface UseEventsOptions {
  userId: string | null;
  rangeStartIso: string;
  rangeEndIso: string;
  onError: (message: string) => void;
}

interface UseEventsResult {
  events: CalendarEvent[];
  loading: boolean;
  createEvent: (input: CreateEventInput) => Promise<void>;
  updateEvent: (eventId: string, input: UpdateEventInput) => Promise<void>;
  deleteEvent: (eventId: string) => Promise<void>;
  refreshEvents: () => Promise<void>;
}

export function useEvents({
  userId,
  rangeStartIso,
  rangeEndIso,
  onError,
}: UseEventsOptions): UseEventsResult {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const refreshEvents = useCallback(async () => {
    if (!userId) {
      setEvents([]);
      return;
    }

    setLoading(true);
    try {
      const items = await fetchEventsInRange(rangeStartIso, rangeEndIso);
      setEvents(items);
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Termine konnten nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  }, [userId, rangeStartIso, rangeEndIso, onError]);

  useEffect(() => {
    if (!userId) {
      return;
    }

    let active = true;
    fetchEventsInRange(rangeStartIso, rangeEndIso)
      .then((items) => {
        if (!active) return;
        setEvents(items);
      })
      .catch((error: unknown) => {
        if (!active) return;
        onError(error instanceof Error ? error.message : 'Termine konnten nicht geladen werden.');
      });

    return () => {
      active = false;
    };
  }, [userId, rangeStartIso, rangeEndIso, onError]);

  const createEvent = useCallback(
    async (input: CreateEventInput) => {
      if (!userId) return;

      const tempId = `temp-evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const optimisticEvent: CalendarEvent = {
        id: tempId,
        calendar_id: input.calendar_id,
        title: input.title.trim(),
        description: input.description.trim(),
        start_time: input.start_time,
        end_time: input.end_time,
        all_day: input.all_day,
        rrule: input.rrule ?? null,
        reminder_minutes: input.reminder_minutes ?? null,
        created_by: userId,
        created_at: new Date().toISOString(),
      };

      setEvents((prev) => [...prev, optimisticEvent]);

      try {
        const created = await createEventService(userId, input);
        setEvents((prev) => prev.map((event) => (event.id === tempId ? created : event)));
      } catch (error) {
        setEvents((prev) => prev.filter((event) => event.id !== tempId));
        onError(
          error instanceof Error ? error.message : 'Der Termin konnte nicht gespeichert werden.',
        );
      }
    },
    [userId, onError],
  );

  const updateEvent = useCallback(
    async (eventId: string, input: UpdateEventInput) => {
      let previousEvent: CalendarEvent | undefined;

      setEvents((prev) =>
        prev.map((event) => {
          if (event.id !== eventId) return event;
          previousEvent = event;
          return {
            ...event,
            ...input,
            title: input.title !== undefined ? input.title.trim() : event.title,
            description:
              input.description !== undefined ? input.description.trim() : event.description,
          };
        }),
      );

      if (eventId.startsWith('temp-')) return;

      try {
        const updated = await updateEventService(eventId, input);
        setEvents((prev) => prev.map((event) => (event.id === eventId ? updated : event)));
      } catch (error) {
        if (previousEvent) {
          const rollback = previousEvent;
          setEvents((prev) => prev.map((event) => (event.id === eventId ? rollback : event)));
        }
        onError(
          error instanceof Error ? error.message : 'Der Termin konnte nicht aktualisiert werden.',
        );
      }
    },
    [onError],
  );

  const deleteEvent = useCallback(
    async (eventId: string) => {
      let removedEvent: CalendarEvent | undefined;
      let removedIndex = -1;

      setEvents((prev) => {
        removedIndex = prev.findIndex((event) => event.id === eventId);
        if (removedIndex === -1) return prev;
        removedEvent = prev[removedIndex];
        return prev.filter((event) => event.id !== eventId);
      });

      if (eventId.startsWith('temp-')) return;

      try {
        await deleteEventService(eventId);
      } catch (error) {
        if (removedEvent) {
          const restore = removedEvent;
          const index = removedIndex;
          setEvents((prev) => {
            if (prev.some((event) => event.id === restore.id)) return prev;
            const next = [...prev];
            next.splice(Math.max(0, Math.min(index, next.length)), 0, restore);
            return next;
          });
        }
        onError(error instanceof Error ? error.message : 'Der Termin konnte nicht gelöscht werden.');
      }
    },
    [onError],
  );

  return {
    events,
    loading,
    createEvent,
    updateEvent,
    deleteEvent,
    refreshEvents,
  };
}
