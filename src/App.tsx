import { Loader2 } from 'lucide-react';
import { AuthScreen } from './components/auth/AuthScreen';
import { CalendarShell } from './components/calendar/CalendarShell';
import { useAuth } from './hooks/useAuth';
import { useTheme } from './hooks/useTheme';

export function App() {
  const {
    session,
    user,
    username,
    avatarUrl,
    loading,
    isConfigured,
    signIn,
    signUp,
    signOut,
    updateUsername,
    updatePassword,
    uploadAvatar,
    removeAvatar,
  } = useAuth();
  const { theme, resolvedTheme, setTheme, toggleTheme } = useTheme();

  if (loading) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-3 bg-surface-low text-on-surface-variant">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
        <p className="text-sm font-medium">Kalender wird geladen…</p>
      </div>
    );
  }

  if (!session || !user) {
    return (
      <AuthScreen
        isConfigured={isConfigured}
        resolvedTheme={resolvedTheme}
        onToggleTheme={toggleTheme}
        onSignIn={signIn}
        onSignUp={signUp}
      />
    );
  }

  return (
    <CalendarShell
      userId={user.id}
      username={username}
      avatarUrl={avatarUrl}
      theme={theme}
      resolvedTheme={resolvedTheme}
      onChangeTheme={setTheme}
      onUpdateUsername={updateUsername}
      onUpdatePassword={updatePassword}
      onUploadAvatar={uploadAvatar}
      onRemoveAvatar={removeAvatar}
      onSignOut={() => void signOut()}
    />
  );
}
