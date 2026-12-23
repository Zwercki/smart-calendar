-- Migration: Benachrichtigungen (Erinnerungen) für Termine hinzufügen
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS reminder_minutes INTEGER NULL
  CONSTRAINT events_reminder_non_negative CHECK (reminder_minutes IS NULL OR reminder_minutes >= 0);
