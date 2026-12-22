import { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Plus,
} from 'lucide-react';
import type { CalendarView } from '../../types/calendar';
import { formatViewTitle } from '../../utils/dateUtils';

interface TopBarProps {
  currentDate: Date;
  view: CalendarView;
  username: string;
  onToggleSidebar: () => void;
  onToday: () => void;
  onNavigate: (direction: -1 | 1) => void;
  onChangeView: (view: CalendarView) => void;
  onOpenCreateEvent: () => void;
  onSignOut: () => void;
}

const VIEW_OPTIONS: ReadonlyArray<{ value: CalendarView; label: string }> = [
  { value: 'month', label: 'Monat' },
  { value: 'week', label: 'Woche' },
  { value: 'day', label: 'Tag' },
];

export function TopBar({
  currentDate,
  view,
  username,
  onToggleSidebar,
  onToday,
  onNavigate,
  onChangeView,
  onOpenCreateEvent,
  onSignOut,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const initial = username.trim().charAt(0).toUpperCase() || 'U';
  const title = formatViewTitle(currentDate, view);

  return (
    <header className="flex min-h-16 shrink-0 items-center justify-between gap-2 bg-surface-low px-2 py-2 pt-safe sm:px-4">
      {/* Links: Toggle, Logo, Heute, Pfeile, Titel */}
      <div className="flex min-w-0 items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Seitenleiste umschalten"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-high"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="hidden items-center gap-2 pr-2 lg:flex">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="text-lg font-semibold tracking-tight text-on-surface">Kalender</span>
        </div>

        <button
          type="button"
          onClick={onToday}
          className="min-h-10 shrink-0 rounded-full bg-surface-container px-3.5 text-sm font-medium text-on-surface transition-colors hover:bg-surface-highest sm:px-4"
        >
          Heute
        </button>

        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={() => onNavigate(-1)}
            aria-label="Zurück"
            className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-high"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate(1)}
            aria-label="Vor"
            className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-high"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <h1 className="truncate pl-1 text-base font-semibold text-on-surface sm:text-lg">
          {title}
        </h1>
      </div>

      {/* Rechts: Ansichts-Umschalter (Desktop), + Neuer Termin, User-Menü */}
      <div className="flex shrink-0 items-center gap-2">
        <nav
          aria-label="Kalenderansicht wählen"
          className="hidden items-center rounded-full bg-surface-container p-1 md:flex"
        >
          {VIEW_OPTIONS.map((option) => {
            const active = view === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeView(option.value)}
                className={`min-h-9 rounded-full px-4 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onOpenCreateEvent}
          className="hidden min-h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-on-primary shadow-m3-1 transition-opacity hover:opacity-95 sm:inline-flex"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span className="hidden lg:inline">Neuer Termin</span>
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={`Benutzermenü für ${username}`}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-container text-sm font-bold text-on-primary-container transition-all hover:shadow-m3-1"
          >
            {initial}
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-12 z-50 w-56 rounded-lg bg-surface-lowest p-2 shadow-m3-3"
            >
              <div className="mb-1 rounded-md bg-surface-container px-3 py-2.5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-on-surface-variant">
                  Angemeldet als
                </p>
                <p className="truncate text-sm font-semibold text-on-surface">{username}</p>
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onSignOut();
                }}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-sm font-medium text-error transition-colors hover:bg-error-container/50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Abmelden</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
