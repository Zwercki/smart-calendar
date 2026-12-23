import { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import type { ResolvedTheme, ThemePreference } from '../../hooks/useTheme';
import type { CalendarView } from '../../types/calendar';
import { formatViewTitle } from '../../utils/dateUtils';

interface TopBarProps {
  currentDate: Date;
  view: CalendarView;
  username: string;
  avatarUrl: string | null;
  sidebarOpen: boolean;
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  onChangeTheme: (theme: ThemePreference) => void;
  onToggleSidebar: () => void;
  onToday: () => void;
  onNavigate: (direction: -1 | 1) => void;
  onChangeView: (view: CalendarView) => void;
  onOpenAccountSettings: () => void;
  onSignOut: () => void;
}

const VIEW_OPTIONS: ReadonlyArray<{ value: CalendarView; label: string }> = [
  { value: 'day', label: 'Tag' },
  { value: 'week', label: 'Woche' },
  { value: 'month', label: 'Monat' },
  { value: 'year', label: 'Jahr' },
];

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: string;
  Icon: typeof Monitor;
}> = [
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'light', label: 'Hell', Icon: Sun },
  { value: 'dark', label: 'Dunkel', Icon: Moon },
];

export function TopBar({
  currentDate,
  view,
  username,
  avatarUrl,
  sidebarOpen,
  theme,
  resolvedTheme,
  onChangeTheme,
  onToggleSidebar,
  onToday,
  onNavigate,
  onChangeView,
  onOpenAccountSettings,
  onSignOut,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const viewMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen && !viewMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuOpen && menuRef.current && !menuRef.current.contains(target)) {
        setMenuOpen(false);
      }
      if (viewMenuOpen && viewMenuRef.current && !viewMenuRef.current.contains(target)) {
        setViewMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setViewMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen, viewMenuOpen]);

  const initial = username.trim().charAt(0).toUpperCase() || 'U';
  const showAvatarImage = Boolean(avatarUrl) && avatarUrl !== failedAvatarUrl;
  const title = formatViewTitle(currentDate, view);
  const currentViewLabel =
    VIEW_OPTIONS.find((option) => option.value === view)?.label ?? 'Monat';

  return (
    <header className="flex min-h-16 shrink-0 items-center justify-between gap-2 bg-surface-low px-2 py-2 pt-safe sm:px-4 md:gap-0 md:pl-0 md:pr-4">
      <div className="flex min-w-0 flex-1 items-center">
        {/* Brand-Block: Auf Desktop bei offener Sidebar exakt w-72, damit Heute/Pfeile/Datum links mit dem Kalender abschließen */}
        <div
          className={`flex shrink-0 items-center gap-1 transition-[width] duration-200 md:gap-2 md:pl-4 ${
            sidebarOpen ? 'md:w-72 md:pr-4' : 'md:w-auto md:pr-3'
          }`}
        >
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Seitenleiste umschalten"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-high"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="hidden items-center gap-2 md:flex">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-on-surface">Kalender</span>
          </div>
        </div>

        {/* Navigations-Block: Heute, Zurück/Vor, Datum – bündig mit der linken Kante des Kalenders */}
        <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2">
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
      </div>

      {/* Rechts: Ansichts-Dropdown & User-Menü */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="relative hidden md:block" ref={viewMenuRef}>
          <button
            type="button"
            onClick={() => {
              setViewMenuOpen((prev) => !prev);
              setMenuOpen(false);
            }}
            aria-expanded={viewMenuOpen}
            aria-haspopup="menu"
            aria-label={`Kalenderansicht wechseln (aktuell: ${currentViewLabel})`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-surface-container px-4 text-sm font-medium text-on-surface transition-colors hover:bg-surface-highest"
          >
            <span>{currentViewLabel}</span>
            <ChevronDown
              className={`h-4 w-4 text-on-surface-variant transition-transform ${
                viewMenuOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {viewMenuOpen && (
            <div
              role="menu"
              aria-label="Kalenderansicht wählen"
              className="absolute right-0 top-12 z-50 w-40 rounded-lg bg-surface-lowest p-1.5 shadow-m3-3 ring-1 ring-outline-variant/40"
            >
              {VIEW_OPTIONS.map((option) => {
                const active = view === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      onChangeView(option.value);
                      setViewMenuOpen(false);
                    }}
                    className={`flex min-h-10 w-full items-center justify-between rounded-md px-3 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    <span>{option.label}</span>
                    {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => {
              setMenuOpen((prev) => !prev);
              setViewMenuOpen(false);
            }}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={`Benutzermenü für ${username}`}
            className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-primary-container text-sm font-bold text-on-primary-container transition-all hover:shadow-m3-1"
          >
            {showAvatarImage ? (
              <img
                src={avatarUrl ?? ''}
                alt=""
                onError={() => setFailedAvatarUrl(avatarUrl)}
                className="h-full w-full object-cover"
              />
            ) : (
              initial
            )}
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-12 z-50 w-64 rounded-lg bg-surface-lowest p-2 shadow-m3-3 ring-1 ring-outline-variant/40"
            >
              <div className="mb-2 flex items-center gap-3 rounded-md bg-surface-container px-3 py-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-container text-sm font-bold text-on-primary-container">
                  {showAvatarImage ? (
                    <img
                      src={avatarUrl ?? ''}
                      alt=""
                      onError={() => setFailedAvatarUrl(avatarUrl)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initial
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-on-surface-variant">
                    Angemeldet als
                  </p>
                  <p className="truncate text-sm font-semibold text-on-surface">{username}</p>
                </div>
              </div>

              <div className="mb-2 px-1">
                <p className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-wide text-on-surface-variant">
                  Darstellung
                </p>
                <div
                  role="group"
                  aria-label="Farbschema wählen"
                  className="grid grid-cols-3 gap-0.5 rounded-full bg-surface-container p-1"
                >
                  {THEME_OPTIONS.map(({ value, label, Icon }) => {
                    const active = theme === value;
                    const ariaLabel =
                      value === 'system'
                        ? `System (aktuell ${resolvedTheme === 'dark' ? 'Dunkel' : 'Hell'})`
                        : label;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={active}
                        aria-label={ariaLabel}
                        title={ariaLabel}
                        onClick={() => onChangeTheme(value)}
                        className={`flex min-h-9 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1 text-[11px] font-medium transition-colors ${
                          active
                            ? 'bg-secondary-container text-on-secondary-container'
                            : 'text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAccountSettings();
                }}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-sm font-medium text-on-surface transition-colors hover:bg-surface-container"
              >
                <Settings className="h-4 w-4 text-on-surface-variant" aria-hidden="true" />
                <span>Kontoeinstellungen</span>
              </button>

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
