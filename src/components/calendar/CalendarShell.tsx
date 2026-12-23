import { useCallback, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { useCalendars } from '../../hooks/useCalendars';
import { useEventReminders } from '../../hooks/useEventReminders';
import { useEvents } from '../../hooks/useEvents';
import type { ResolvedTheme, ThemePreference } from '../../hooks/useTheme';
import type { CalendarEvent, CalendarItem, CalendarView } from '../../types/calendar';
import { getVisibleDateRange, shiftDate } from '../../utils/dateUtils';
import { AccountSettingsModal } from '../modals/AccountSettingsModal';
import { CreateCalendarModal } from '../modals/CreateCalendarModal';
import { EventModal } from '../modals/EventModal';
import { Toast, type ToastMessage } from '../ui/Toast';
import { BottomNav } from './BottomNav';
import { MonthView } from './MonthView';
import { Sidebar } from './Sidebar';
import { TimeGridView } from './TimeGridView';
import { TopBar } from './TopBar';
import { YearView } from './YearView';

interface CalendarShellProps {
  userId: string;
  username: string;
  avatarUrl: string | null;
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  onChangeTheme: (theme: ThemePreference) => void;
  onUpdateUsername: (newUsername: string) => Promise<string | null>;
  onUpdatePassword: (currentPassword: string, newPassword: string) => Promise<string | null>;
  onUploadAvatar: (file: File) => Promise<string | null>;
  onRemoveAvatar: () => Promise<string | null>;
  onSignOut: () => void;
}

export function CalendarShell({
  userId,
  username,
  avatarUrl,
  theme,
  resolvedTheme,
  onChangeTheme,
  onUpdateUsername,
  onUpdatePassword,
  onUploadAvatar,
  onRemoveAvatar,
  onSignOut,
}: CalendarShellProps) {
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [view, setView] = useState<CalendarView>('month');
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [modalInitialDate, setModalInitialDate] = useState<Date>(() => new Date());
  const [modalInitialHour, setModalInitialHour] = useState<number | null>(null);

  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastIdRef = useRef(0);
  const calendarAreaRef = useRef<HTMLElement>(null);

  const showError = useCallback((text: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, text, tone: 'error' });
  }, []);

  const showInfo = useCallback((text: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, text, tone: 'info' });
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const visibleRange = useMemo(() => getVisibleDateRange(currentDate, view), [currentDate, view]);
  const rangeStartIso = visibleRange.start.toISOString();
  const rangeEndIso = visibleRange.end.toISOString();

  const { calendars, visibleCalendarIds, toggleCalendarVisibility, createCalendar } = useCalendars({
    userId,
    onError: showError,
  });

  const { events, createEvent, updateEvent, deleteEvent } = useEvents({
    userId,
    rangeStartIso,
    rangeEndIso,
    onError: showError,
  });

  useEventReminders({ events, onNotify: showInfo });

  const calendarById = useMemo(() => {
    const map = new Map<string, CalendarItem>();
    for (const cal of calendars) {
      map.set(cal.id, cal);
    }
    return map;
  }, [calendars]);

  const visibleEvents = useMemo(
    () => events.filter((event) => visibleCalendarIds.has(event.calendar_id)),
    [events, visibleCalendarIds],
  );

  const handleToggleSidebar = useCallback(() => {
    if (window.matchMedia('(min-width: 768px)').matches) {
      setDesktopSidebarOpen((prev) => !prev);
    } else {
      setMobileSidebarOpen((prev) => !prev);
    }
  }, []);

  const handleOpenCreateEvent = useCallback(
    (date?: Date, hour: number | null = null) => {
      setEditingEvent(null);
      setModalInitialDate(date ?? currentDate);
      setModalInitialHour(hour);
      setEventModalOpen(true);
    },
    [currentDate],
  );

  // Bei erneutem Klick auf "Neuer Termin" wird das offene Fenster geschlossen (kein neues geöffnet)
  const handleToggleCreateEvent = useCallback(() => {
    if (eventModalOpen) {
      setEventModalOpen(false);
      return;
    }
    handleOpenCreateEvent(currentDate, null);
  }, [eventModalOpen, handleOpenCreateEvent, currentDate]);

  const handleSelectEvent = useCallback((event: CalendarEvent) => {
    setEditingEvent(event);
    setEventModalOpen(true);
  }, []);

  const handleOpenDayView = useCallback((date: Date) => {
    setCurrentDate(date);
    setView('day');
  }, []);

  const handleOpenMonthView = useCallback((date: Date) => {
    setCurrentDate(date);
    setView('month');
  }, []);

  const handleSignOut = useCallback(() => {
    void onSignOut();
  }, [onSignOut]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-surface-low text-on-surface">
      <TopBar
        currentDate={currentDate}
        view={view}
        username={username}
        avatarUrl={avatarUrl}
        sidebarOpen={desktopSidebarOpen}
        theme={theme}
        resolvedTheme={resolvedTheme}
        onChangeTheme={onChangeTheme}
        onToggleSidebar={handleToggleSidebar}
        onToday={() => setCurrentDate(new Date())}
        onNavigate={(direction) => setCurrentDate((prev) => shiftDate(prev, view, direction))}
        onChangeView={setView}
        onOpenAccountSettings={() => setAccountModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          desktopOpen={desktopSidebarOpen}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          selectedDate={currentDate}
          onSelectDate={setCurrentDate}
          calendars={calendars}
          visibleCalendarIds={visibleCalendarIds}
          onToggleCalendar={toggleCalendarVisibility}
          onOpenCreateCalendar={() => setCalendarModalOpen(true)}
          onOpenCreateEvent={handleToggleCreateEvent}
        />

        <main
          ref={calendarAreaRef}
          className="min-h-0 min-w-0 flex-1 overflow-hidden md:pb-3 md:pr-3"
        >
          <div className="h-full w-full overflow-hidden bg-surface-lowest md:rounded-xl md:shadow-m3-1">
            {view === 'year' ? (
              <YearView
                currentDate={currentDate}
                events={visibleEvents}
                calendarById={calendarById}
                onSelectMonth={handleOpenMonthView}
                onOpenDayView={handleOpenDayView}
                onSelectEvent={handleSelectEvent}
              />
            ) : view === 'month' ? (
              <MonthView
                currentDate={currentDate}
                events={visibleEvents}
                calendarById={calendarById}
                onSelectDayForCreate={(date) => handleOpenCreateEvent(date, null)}
                onSelectEvent={handleSelectEvent}
                onOpenDayView={handleOpenDayView}
              />
            ) : (
              <TimeGridView
                mode={view}
                currentDate={currentDate}
                events={visibleEvents}
                calendarById={calendarById}
                onSelectSlotForCreate={(date, hour) => handleOpenCreateEvent(date, hour)}
                onSelectEvent={handleSelectEvent}
              />
            )}
          </div>
        </main>
      </div>

      {/* M3 Floating Action Button (FAB) */}
      <button
        type="button"
        onClick={handleToggleCreateEvent}
        aria-label="Neuen Termin erstellen"
        className="fixed right-4 z-30 flex h-14 w-14 items-center justify-center rounded-lg bg-primary-container text-on-primary-container shadow-m3-2 transition-all hover:shadow-m3-3 active:scale-95 bottom-safe-fab md:right-6 md:hidden"
      >
        <Plus className="h-6 w-6" aria-hidden="true" />
      </button>

      <BottomNav
        view={view}
        onChangeView={setView}
        onOpenDrawer={() => setMobileSidebarOpen(true)}
      />

      <EventModal
        open={eventModalOpen}
        editingEvent={editingEvent}
        initialDate={modalInitialDate}
        initialHour={modalInitialHour}
        calendars={calendars}
        boundsRef={calendarAreaRef}
        sidebarOpen={desktopSidebarOpen}
        onClose={() => setEventModalOpen(false)}
        onCreate={(input) => {
          void createEvent(input);
        }}
        onUpdate={(eventId, input) => {
          void updateEvent(eventId, input);
        }}
        onDelete={(eventId) => {
          void deleteEvent(eventId);
        }}
      />

      <CreateCalendarModal
        open={calendarModalOpen}
        onClose={() => setCalendarModalOpen(false)}
        onCreate={(input) => {
          void createCalendar(input);
        }}
      />

      <AccountSettingsModal
        open={accountModalOpen}
        username={username}
        avatarUrl={avatarUrl}
        onClose={() => setAccountModalOpen(false)}
        onUpdateUsername={onUpdateUsername}
        onUpdatePassword={onUpdatePassword}
        onUploadAvatar={onUploadAvatar}
        onRemoveAvatar={onRemoveAvatar}
      />

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
