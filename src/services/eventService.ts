import type { CalendarEvent, CreateEventInput, UpdateEventInput } from '../types/calendar';
import { requireSupabase } from './supabase';

export async function fetchEventsInRange(
  rangeStartIso: string,
  rangeEndIso: string,
): Promise<CalendarEvent[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('events')
    .select(
      'id, calendar_id, title, description, start_time, end_time, all_day, rrule, reminder_minutes, created_by, created_at',
    )
    .lte('start_time', rangeEndIso)
    .gte('end_time', rangeStartIso)
    .order('start_time', { ascending: true });

  if (error) {
    throw new Error('Termine konnten nicht geladen werden.');
  }
  return (data ?? []) as CalendarEvent[];
}

export async function createEvent(
  createdBy: string,
  input: CreateEventInput,
): Promise<CalendarEvent> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('events')
    .insert({
      calendar_id: input.calendar_id,
      title: input.title.trim(),
      description: input.description.trim(),
      start_time: input.start_time,
      end_time: input.end_time,
      all_day: input.all_day,
      rrule: input.rrule ?? null,
      reminder_minutes: input.reminder_minutes ?? null,
      created_by: createdBy,
    })
    .select(
      'id, calendar_id, title, description, start_time, end_time, all_day, rrule, reminder_minutes, created_by, created_at',
    )
    .single();

  if (error) {
    throw new Error('Der Termin konnte nicht gespeichert werden.');
  }
  return data as CalendarEvent;
}

export async function updateEvent(
  eventId: string,
  input: UpdateEventInput,
): Promise<CalendarEvent> {
  const client = requireSupabase();
  const payload: UpdateEventInput = { ...input };
  if (typeof payload.title === 'string') {
    payload.title = payload.title.trim();
  }
  if (typeof payload.description === 'string') {
    payload.description = payload.description.trim();
  }

  const { data, error } = await client
    .from('events')
    .update(payload)
    .eq('id', eventId)
    .select(
      'id, calendar_id, title, description, start_time, end_time, all_day, rrule, reminder_minutes, created_by, created_at',
    )
    .single();

  if (error) {
    throw new Error('Der Termin konnte nicht aktualisiert werden.');
  }
  return data as CalendarEvent;
}

export async function deleteEvent(eventId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('events').delete().eq('id', eventId);

  if (error) {
    throw new Error('Der Termin konnte nicht gelöscht werden.');
  }
}
