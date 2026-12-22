import type { CalendarItem, CreateCalendarInput } from '../types/calendar';
import { requireSupabase } from './supabase';

export async function fetchCalendars(): Promise<CalendarItem[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('calendars')
    .select('id, owner_id, name, color, is_default, created_at')
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error('Kalender konnten nicht geladen werden.');
  }
  return (data ?? []) as CalendarItem[];
}

export async function createCalendar(
  ownerId: string,
  input: CreateCalendarInput,
): Promise<CalendarItem> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('calendars')
    .insert({
      owner_id: ownerId,
      name: input.name.trim(),
      color: input.color,
      is_default: false,
    })
    .select('id, owner_id, name, color, is_default, created_at')
    .single();

  if (error) {
    throw new Error('Der Kalender konnte nicht angelegt werden.');
  }
  return data as CalendarItem;
}
