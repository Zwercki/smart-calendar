export type CalendarView = 'month' | 'week' | 'day';

export type CalendarColorKey =
  | 'blue'
  | 'teal'
  | 'violet'
  | 'rose'
  | 'amber'
  | 'emerald'
  | 'indigo'
  | 'coral';

export interface Profile {
  id: string;
  username: string;
  created_at: string;
}

export interface CalendarItem {
  id: string;
  owner_id: string;
  name: string;
  color: string;
  is_default: boolean;
  created_at: string;
}

export interface CalendarEvent {
  id: string;
  calendar_id: string;
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  all_day: boolean;
  rrule: string | null;
  created_by: string;
  created_at: string;
}

export interface CreateCalendarInput {
  name: string;
  color: CalendarColorKey;
}

export interface CreateEventInput {
  calendar_id: string;
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  all_day: boolean;
  rrule?: string | null;
}

export interface UpdateEventInput {
  calendar_id?: string;
  title?: string;
  description?: string;
  start_time?: string;
  end_time?: string;
  all_day?: boolean;
  rrule?: string | null;
}
