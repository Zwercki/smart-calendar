import { useState, type FormEvent } from 'react';
import { CalendarDays, Eye, EyeOff, Loader2, Moon, ShieldAlert, Sun } from 'lucide-react';
import type { ResolvedTheme } from '../../hooks/useTheme';

type AuthMode = 'login' | 'register';

interface AuthScreenProps {
  isConfigured: boolean;
  resolvedTheme: ResolvedTheme;
  onToggleTheme: () => void;
  onSignIn: (username: string, password: string) => Promise<string | null>;
  onSignUp: (username: string, password: string) => Promise<string | null>;
}

export function AuthScreen({
  isConfigured,
  resolvedTheme,
  onToggleTheme,
  onSignIn,
  onSignUp,
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isLogin = mode === 'login';

  const handleModeSwitch = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const authError = isLogin
        ? await onSignIn(username, password)
        : await onSignUp(username, password);

      if (authError) {
        setError(authError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-dvh items-center justify-center bg-surface-low px-4 py-8 pt-safe pb-safe">
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={
          resolvedTheme === 'dark' ? 'Zum hellen Design wechseln' : 'Zum dunklen Design wechseln'
        }
        title={
          resolvedTheme === 'dark' ? 'Zum hellen Design wechseln' : 'Zum dunklen Design wechseln'
        }
        className="fixed right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-surface-container text-on-surface-variant shadow-m3-1 transition-colors hover:bg-surface-highest hover:text-on-surface"
      >
        {resolvedTheme === 'dark' ? (
          <Sun className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Moon className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      <section className="w-full max-w-md rounded-xl bg-surface-lowest p-6 shadow-m3-2 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
            <CalendarDays className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-on-surface">Kalender</h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            {isLogin
              ? 'Melde dich mit deinem Benutzernamen an.'
              : 'Erstelle ein neues Konto in wenigen Sekunden.'}
          </p>
        </div>

        {!isConfigured && (
          <div
            role="alert"
            className="mb-5 flex gap-3 rounded-lg bg-error-container p-4 text-sm text-on-error-container"
          >
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Supabase ist noch nicht konfiguriert</p>
              <p className="mt-1 text-xs leading-relaxed">
                Kopiere <code>.env.example</code> nach <code>.env</code> und trage deine{' '}
                <code>VITE_SUPABASE_URL</code> sowie deinen <code>VITE_SUPABASE_ANON_KEY</code>{' '}
                ein. Führe danach <code>supabase/schema.sql</code> im Supabase SQL-Editor aus.
              </p>
            </div>
          </div>
        )}

        <div
          className="mb-6 grid grid-cols-2 rounded-full bg-surface-container p-1"
          role="tablist"
          aria-label="Anmelde-Modus"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isLogin}
            onClick={() => handleModeSwitch('login')}
            className={`min-h-10 rounded-full px-4 text-sm font-medium transition-colors ${
              isLogin
                ? 'bg-primary-container text-on-primary-container shadow-m3-1'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Anmelden
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isLogin}
            onClick={() => handleModeSwitch('register')}
            className={`min-h-10 rounded-full px-4 text-sm font-medium transition-colors ${
              !isLogin
                ? 'bg-primary-container text-on-primary-container shadow-m3-1'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Konto erstellen
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="auth-username"
              className="mb-1.5 block text-sm font-medium text-on-surface"
            >
              Benutzername
            </label>
            <input
              id="auth-username"
              name="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="none"
              enterKeyHint="next"
              minLength={3}
              maxLength={32}
              pattern="[a-zA-Z0-9_]{3,32}"
              required
              placeholder="z. B. max_mustermann"
              aria-describedby="auth-username-hint"
              className="min-h-12 w-full rounded-lg bg-surface-container px-4 text-base text-on-surface placeholder:text-on-surface-variant/70 transition-colors focus:bg-surface-high focus:outline-2 focus:outline-primary"
            />
            <p id="auth-username-hint" className="mt-1 text-xs text-on-surface-variant">
              Mindestens 3 Zeichen (Buchstaben, Zahlen, Unterstriche).
            </p>
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1.5 block text-sm font-medium text-on-surface"
            >
              Passwort
            </label>
            <div className="relative">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                enterKeyHint="done"
                minLength={isLogin ? 1 : 8}
                required
                placeholder="Mindestens 8 Zeichen"
                aria-describedby={!isLogin ? 'auth-password-hint' : undefined}
                className="min-h-12 w-full rounded-lg bg-surface-container py-2 pl-4 pr-12 text-base text-on-surface placeholder:text-on-surface-variant/70 transition-colors focus:bg-surface-high focus:outline-2 focus:outline-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Passwort verbergen' : 'Passwort anzeigen'}
                aria-pressed={showPassword}
                className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-on-surface/10"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Eye className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
            {!isLogin && (
              <p id="auth-password-hint" className="mt-1 text-xs text-on-surface-variant">
                Mindestens 8 Zeichen. Wird sicher gehasht bei Supabase Auth gespeichert.
              </p>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-error-container px-4 py-3 text-sm font-medium text-on-error-container"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !isConfigured}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-on-primary shadow-m3-1 transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{isLogin ? 'Anmelden' : 'Konto erstellen'}</span>
          </button>
        </form>
      </section>
    </main>
  );
}
