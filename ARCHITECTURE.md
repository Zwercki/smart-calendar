# ARCHITECTURE.md – Kalender-Web-App (v1)

## Überblick

Dieser Prototyp ist eine moderne, schnelle Custom-Kalender-Web-App im Stil von **Material Design 3 (Material You)**, inspiriert von Google Kalender. Die Architektur ist darauf ausgelegt, von zwei Entwicklern parallel mit unterschiedlichen KI-Tools konsistent weiterentwickelt und später über **Capacitor** als Android/iOS-App verpackt zu werden.

## Tech-Stack

| Schicht | Technologie |
| --- | --- |
| UI-Framework | React 19 + TypeScript (Strict Mode) |
| Bundler | Vite |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) + M3 CSS-Variablen |
| Icons | `lucide-react` |
| Datumslogik | `date-fns` (`de`-Locale, Wochenstart immer Montag) |
| Backend / Auth / DB | Supabase (`@supabase/supabase-js`) |
| Qualität | ESLint (Flat Config), Prettier, `.editorconfig` |
| Mobile-Target (geplant) | Capacitor (Safe-Area-Insets via `viewport-fit=cover`, Bottom Navigation Bar) |

## Ordnerstruktur

```text
Calendar/
├── AGENTS.md                 # Verbindliche Projektregeln (Single Source of Truth)
├── CLAUDE.md                 # Verweis auf @AGENTS.md für Claude Code
├── ARCHITECTURE.md           # Diese Architektur-Dokumentation
├── .editorconfig             # LF, 2 Spaces, UTF-8
├── .env.example              # Vorlage für Supabase-Umgebungsvariablen
├── .prettierrc               # Einheitliche Code-Formatierung
├── eslint.config.js          # ESLint 9 Flat Config
├── index.html                # HTML-Einstiegspunkt (lang="de", viewport-fit=cover)
├── supabase/
│   └── schema.sql            # Vollständiges DB-Schema, Trigger & RLS-Policies
└── src/
    ├── main.tsx              # React-Root
    ├── App.tsx               # Auth-Gate (ohne Session nur Login/Registrierung)
    ├── index.css             # Tailwind v4 @theme-Bindung & Basis-/Dialog-Styles
    ├── styles/
    │   └── tokens.css        # Zentrale M3-Farb-, Radius-, Typo- & Kalender-Tokens
    ├── types/
    │   └── calendar.ts       # Domänen-Typen (Profile, CalendarItem, CalendarEvent, ...)
    ├── utils/
    │   ├── calendarColors.ts # Mapping von Farb-Schlüsseln auf CSS-Variablen (keine Hexwerte)
    │   ├── dateUtils.ts      # date-fns Helfer (Mo–So, UTC <-> Lokal, deutsche Formatierung)
    │   └── eventLayout.ts    # Überlappungs- & Positionsberechnung für Wochen-/Tagesansicht
    ├── services/
    │   ├── supabase.ts       # Supabase-Client & Konfigurationsprüfung
    │   ├── authService.ts    # Username -> Dummy-Email Auth & Fehlerübersetzung
    │   ├── calendarService.ts# CRUD für Kalender
    │   └── eventService.ts   # CRUD für Events
    ├── hooks/
    │   ├── useAuth.ts        # Session-, User- & Profilverwaltung
    │   ├── useCalendars.ts   # Kalenderliste, Sichtbarkeits-Filter, optimistisches Erstellen
    │   └── useEvents.ts      # Zeitraum-Laden & optimistisches Event-CRUD mit Rollback
    └── components/
        ├── auth/
        │   └── AuthScreen.tsx
        ├── calendar/
        │   ├── BottomNav.tsx
        │   ├── CalendarShell.tsx
        │   ├── MiniCalendar.tsx
        │   ├── MonthView.tsx
        │   ├── Sidebar.tsx
        │   ├── TimeGridView.tsx
        │   └── TopBar.tsx
        ├── modals/
        │   ├── CreateCalendarModal.tsx
        │   ├── Dialog.tsx
        │   └── EventModal.tsx
        └── ui/
            └── Toast.tsx
```

## Coding-Regeln

1. **Strikte Schichttrennung:** UI-Komponenten (`src/components/`) kennen Supabase nicht direkt. Sie sprechen ausschließlich über Props und Hooks (`src/hooks/`).
2. **TypeScript Strict Mode:** `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` sind aktiv. Keine ungeprüften `any`-Typen.
3. **Design-Tokens:** Alle Farben, Radien und Schatten stammen aus `src/styles/tokens.css` und Tailwind-`@theme`-Tokens. Niemals Hexwerte in Komponenten schreiben.
4. **Zeitzonen:** In Supabase liegen alle Zeitstempel als UTC `TIMESTAMPTZ`. Die Umrechnung in/aus lokaler Zeit erfolgt zentral in `src/utils/dateUtils.ts`.
5. **Wochenstart:** Überall gilt Montag (`weekStartsOn: 1`) mit `de`-Locale.
6. **Barrierefreie Modals:** Native `<dialog>`-Elemente über `src/components/modals/Dialog.tsx` (`showModal()`, `closedby="any"` inkl. Pointer-Fallback, `overscroll-behavior: contain`).

## Authentifizierung (F12-sicher)

- Nutzer geben im Frontend ausschließlich **Benutzername** (`^[a-zA-Z0-9_]{3,32}$`) und **Passwort** (mind. 8 Zeichen) ein.
- `authService.ts` bildet den Benutzernamen intern auf `<lowercase_username>@calendar.internal` ab und ruft ausschließlich `supabase.auth.signUp` bzw. `supabase.auth.signInWithPassword` auf.
- Passwörter werden niemals im State, `localStorage` oder einer eigenen Datenbanktabelle gespeichert.
- Der echte Benutzername wird in `public.profiles` gespeichert (automatisch durch Postgres-Trigger `handle_new_user`).
- **Wichtige Supabase-Einstellung:** Im Supabase Dashboard unter *Authentication → Providers → Email* muss **„Confirm email“ deaktiviert** sein, damit sofortige Registrierung/Anmeldung mit interner `.internal`-Adresse funktioniert.

## Datenbank-Schema & Sicherheit (RLS)

- Schema-Datei: `supabase/schema.sql`.
- Tabellen: `profiles`, `calendars`, `calendar_members` (vorbereitet für späteres Teilen mit Rollen `owner` | `editor` | `viewer`), `events`.
- **RLS ist auf allen 4 Tabellen aktiviert.** Hilfsfunktionen (`is_calendar_owner`, `is_calendar_member`, `can_edit_calendar`) laufen als `SECURITY DEFINER` mit fixiertem `search_path = public`, um zirkuläre RLS-Rekursionen zu vermeiden.
- Trigger `handle_new_user` legt bei jeder Registrierung automatisch Profil, Standard-Kalender („Privat“, `blue`) und `owner`-Mitgliedschaft an.

## Optimistic UI

- `useEvents` und `useCalendars` aktualisieren den UI-State sofort mit einer temporären Client-ID (`temp-...`).
- Läuft der Supabase-Request erfolgreich durch, wird der temporäre Eintrag durch den Server-Datensatz ersetzt.
- Schlägt ein Request fehl, wird der vorherige State sauber zurückgerollt und eine deutsche Fehlermeldung über den M3-Toast angezeigt.

## Capacitor-Vorbereitung

- `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />`
- Safe-Area-Padding (`env(safe-area-inset-*)`) auf Top-Bar, Bottom Navigation Bar und FAB.
- Mobile-First Bottom Navigation Bar (`md:hidden`) statt permanenter Sidebar; Touch-Targets ≥ 44px.
- Kein Abhängigkeit von Server-Side-Rendering oder Node-APIs im Client-Bundle.

## Design-System (Material Design 3)

- Getönte Surface-Stufen (`surface`, `surface-container-low`, `surface-container`, `surface-container-high`, `surface-container-highest`) statt harter Rahmen/Schatten.
- Großzügige Rundungen (`16px` für Cards/Inputs, `28px` für Modals, `full`/Pill für aktive Nav-Elemente und Buttons).
- M3 Floating Action Button (FAB) für „+ Neuer Termin“.
- 8 aufeinander abgestimmte Kalender-Farb-Tokens (`blue`, `teal`, `violet`, `rose`, `amber`, `emerald`, `indigo`, `coral`), jeweils mit Container- und On-Container-Variante für hohen Kontrast.
