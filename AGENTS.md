# AGENTS.md – Verbindliche Regeln für KI-Assistenten & Entwickler

Diese Datei ist die zentrale **Single Source of Truth** für dieses Repository. Sie wird von Antigravity (Gemini) automatisch geladen und über `CLAUDE.md` (`@AGENTS.md`) direkt von Claude Code eingebunden.

## 1. Tech-Stack & Projektstruktur

- **Frontend:** React + TypeScript (Strict Mode) + Vite + Tailwind CSS v4 + `lucide-react` + `date-fns` (Locale `de`, Wochenstart immer **Montag** / `weekStartsOn: 1`).
- **Backend / Auth / DB:** `@supabase/supabase-js` (PostgreSQL mit Row Level Security).
- **Zielplattform:** Web-App (Desktop & Mobile First), vorbereitet für spätere Paketierung als Android/iOS-App über Capacitor.

```text
src/
  components/    # Reine UI-Komponenten (Auth, Kalender-Views, Modals, Layout)
  hooks/         # State-, Session- und Optimistic-UI-Hooks (verbinden UI & Services)
  services/      # Ausschließlich hier liegen Supabase-Client und API-/Auth-Aufrufe
  styles/        # Zentrale Material-Design-3-Tokens (tokens.css)
  types/         # Gemeinsame TypeScript-Typdefinitionen
  utils/         # Reine Hilfsfunktionen (Datum, Farben, Layout)
supabase/
  schema.sql     # Aktuelles vollständiges Datenbank-Schema inkl. Trigger & RLS
```

**Verbindliche Schichttrennung:**
- Dateien in `src/components/` dürfen **niemals** direkt `@supabase/supabase-js` oder `src/services/supabase` importieren.
- Alle Datenbank- und Auth-Zugriffe gehören ausschließlich in `src/services/` und werden über Hooks in `src/hooks/` an die UI gereicht.

## 2. Design-Tokens (Material Design 3)

- Alle Farben, Eckenradien, Schatten und Typografie-Stufen werden zentral als semantische CSS-Variablen in `src/styles/tokens.css` definiert (`--md-sys-color-*`, `--cal-color-*`, `--md-sys-shape-*`) und in `src/index.css` über `@theme` an Tailwind v4 gebunden.
- **Keine Hardcoded-Hexwerte** (`#...`) in Komponenten (`src/components/`) oder TS/TSX-Logik. Immer die definierten Tokens bzw. Tailwind-Utilities verwenden.
- Modals verwenden das native `<dialog>`-Element (`showModal()`); Popover/Menüs nutzen semantische HTML-Elemente.

## 3. Package-Manager

- Verwende **ausschließlich `npm`**.
- Erzeuge niemals `yarn.lock`, `pnpm-lock.yaml` oder `bun.lockb`.

## 4. Konflikt-Vermeidung

- Ändere **ausschließlich Dateien, die für die aktuelle Aufgabe nötig sind**.
- Keine ungefragten Refactorings, Umbenennungen, Formatierungs-Wellen oder Umstrukturierungen in fremden Dateien.
- Halte bestehende Code-Konventionen (`.editorconfig`, `.prettierrc`, ESLint) strikt ein.

## 5. Git-Workflow

- **Niemals direkt auf `main` committen.**
- Jede Aufgabe wird auf einem eigenen Feature-Branch umgesetzt (`feat/<kurzname>` oder `fix/<kurzname>`).
- Vor jedem Commit müssen folgende Prüfungen ohne Fehler durchlaufen:
  ```bash
  npm run lint
  npm run build
  ```

## 6. Datenbank-Änderungen

- Jede Änderung am Supabase-Schema (Tabellen, Spalten, Indizes, Trigger, RLS-Policies) muss **sofort** in `supabase/schema.sql` (oder als neue nummerierte Datei in `supabase/migrations/`) dokumentiert werden, damit beide Entwickler jederzeit denselben Datenbank-Stand reproduzieren können.
- Row Level Security (RLS) muss auf **jeder** Tabelle aktiviert sein.
- Alle Zeitstempel werden in UTC (`TIMESTAMPTZ`) gespeichert und erst im Frontend in die lokale Zeitzone umgerechnet.

### Deployment (Vercel)

- Das Projekt wird automatisch über Vercel deployt, sobald Änderungen in `main` gemergt werden.
- Führe **keine** manuellen Deployments (`vercel --prod`) aus und committe niemals `.vercel/` oder `.env`.
- Wenn eine neue Umgebungsvariable (`VITE_*`) eingeführt wird, dokumentiere sie zwingend in `.env.example` und weise am Ende deiner Antwort explizit darauf hin, dass sie im Vercel-Dashboard nachgetragen werden muss.
- Falls später Client-Side-Routing (z. B. React Router mit Unterpfaden) ergänzt wird, erstelle eine `vercel.json` mit Fallback-Rewrite auf `index.html`.