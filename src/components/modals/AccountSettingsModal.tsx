import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Dialog } from './Dialog';

interface AccountSettingsModalProps {
  open: boolean;
  username: string;
  avatarUrl: string | null;
  onClose: () => void;
  onUpdateUsername: (newUsername: string) => Promise<string | null>;
  onUpdatePassword: (currentPassword: string, newPassword: string) => Promise<string | null>;
  onUploadAvatar: (file: File) => Promise<string | null>;
  onRemoveAvatar: () => Promise<string | null>;
}

interface StatusMessage {
  tone: 'error' | 'success';
  text: string;
}

function useIsTouchDevice(): boolean {
  const [isTouch, setIsTouch] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(pointer: coarse)').matches;
  });

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(pointer: coarse)');
    const handleChange = (event: MediaQueryListEvent) => setIsTouch(event.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  return isTouch;
}

interface AccountSettingsContentProps {
  username: string;
  avatarUrl: string | null;
  onUpdateUsername: (newUsername: string) => Promise<string | null>;
  onUpdatePassword: (currentPassword: string, newPassword: string) => Promise<string | null>;
  onUploadAvatar: (file: File) => Promise<string | null>;
  onRemoveAvatar: () => Promise<string | null>;
}

function AccountSettingsContent({
  username,
  avatarUrl,
  onUpdateUsername,
  onUpdatePassword,
  onUploadAvatar,
  onRemoveAvatar,
}: AccountSettingsContentProps) {
  const isTouchDevice = useIsTouchDevice();

  // Profilbild-State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarStatus, setAvatarStatus] = useState<StatusMessage | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  // Benutzername-State
  const [nextUsername, setNextUsername] = useState(username);
  const [usernameBusy, setUsernameBusy] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<StatusMessage | null>(null);

  // Passwort-State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<StatusMessage | null>(null);

  const initial = username.trim().charAt(0).toUpperCase() || 'U';
  const showAvatarImage = Boolean(avatarUrl) && avatarUrl !== failedAvatarUrl;
  const trimmedUsername = nextUsername.trim();
  const usernameUnchanged = trimmedUsername === username;

  const processAvatarFile = async (file: File | undefined) => {
    if (!file) return;
    setAvatarStatus(null);
    setAvatarBusy(true);
    try {
      const error = await onUploadAvatar(file);
      if (error) {
        setAvatarStatus({ tone: 'error', text: error });
      } else {
        setFailedAvatarUrl(null);
        setAvatarStatus({ tone: 'success', text: 'Profilbild gespeichert.' });
      }
    } finally {
      setAvatarBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarStatus(null);
    setAvatarBusy(true);
    try {
      const error = await onRemoveAvatar();
      if (error) {
        setAvatarStatus({ tone: 'error', text: error });
      } else {
        setFailedAvatarUrl(null);
        setAvatarStatus({ tone: 'success', text: 'Profilbild entfernt.' });
      }
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!dragActive) setDragActive(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    void processAvatarFile(file);
  };

  const handleUsernameSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (usernameUnchanged) return;
    setUsernameStatus(null);
    setUsernameBusy(true);
    try {
      const error = await onUpdateUsername(trimmedUsername);
      if (error) {
        setUsernameStatus({ tone: 'error', text: error });
      } else {
        setUsernameStatus({ tone: 'success', text: 'Benutzername aktualisiert.' });
      }
    } finally {
      setUsernameBusy(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordStatus(null);
    setPasswordBusy(true);
    try {
      const error = await onUpdatePassword(currentPassword, newPassword);
      if (error) {
        setPasswordStatus({ tone: 'error', text: error });
      } else {
        setCurrentPassword('');
        setNewPassword('');
        setPasswordStatus({ tone: 'success', text: 'Passwort erfolgreich geändert.' });
      }
    } finally {
      setPasswordBusy(false);
    }
  };

  const renderStatus = (status: StatusMessage | null) => {
    if (!status) return null;
    const isError = status.tone === 'error';
    return (
      <div
        role={isError ? 'alert' : 'status'}
        className={`flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-medium ${
          isError
            ? 'bg-error-container text-on-error-container'
            : 'bg-secondary-container text-on-secondary-container'
        }`}
      >
        {!isError && <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
        <span>{status.text}</span>
      </div>
    );
  };

  return (
    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pb-6 cal-scroll">
      {/* 1. Profilbild */}
      <section aria-labelledby="settings-avatar-heading" className="space-y-3">
        <h2
          id="settings-avatar-heading"
          className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant"
        >
          Profilbild
        </h2>

        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-primary-container text-on-primary-container shadow-m3-1">
            {showAvatarImage ? (
              <img
                src={avatarUrl ?? ''}
                alt={`Profilbild von ${username}`}
                onError={() => setFailedAvatarUrl(avatarUrl)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-2xl font-bold">
                {initial}
              </div>
            )}

            {avatarBusy && (
              <div className="absolute inset-0 flex items-center justify-center bg-scrim">
                <Loader2
                  className="h-6 w-6 animate-spin"
                  style={{ color: 'var(--md-sys-color-on-primary)' }}
                  aria-label="Wird aktualisiert"
                />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            {isTouchDevice ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={avatarBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-secondary-container px-4 text-xs font-semibold text-on-secondary-container transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  <ImageIcon className="h-4 w-4" aria-hidden="true" />
                  <span>Aus Fotos</span>
                </button>
                <button
                  type="button"
                  disabled={avatarBusy}
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-secondary-container px-4 text-xs font-semibold text-on-secondary-container transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Kamera</span>
                </button>
              </div>
            ) : (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => {
                  if (!avatarBusy) fileInputRef.current?.click();
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !avatarBusy) {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                aria-label="Profilbild hochladen oder hierher ziehen"
                className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-4 py-3 text-center transition-colors ${
                  dragActive
                    ? 'border-primary bg-primary-container/25 text-on-surface'
                    : 'border-outline-variant bg-surface-container/60 text-on-surface-variant hover:border-primary/60 hover:bg-surface-container'
                }`}
              >
                <Upload className="h-5 w-5" aria-hidden="true" />
                <span className="text-xs font-medium text-on-surface">
                  Bild hierher ziehen oder Datei auswählen
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  JPG, PNG, WebP oder GIF (max. 10 MB)
                </span>
              </div>
            )}

            {avatarUrl && (
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => void handleRemoveAvatar()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-error transition-colors hover:bg-error-container/60 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Profilbild entfernen</span>
              </button>
            )}
          </div>
        </div>

        {/* Versteckte Datei-Inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept={isTouchDevice ? 'image/*' : 'image/jpeg,image/png,image/webp,image/gif'}
          className="sr-only"
          onChange={(e) => void processAvatarFile(e.target.files?.[0])}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="user"
          className="sr-only"
          onChange={(e) => void processAvatarFile(e.target.files?.[0])}
        />

        {renderStatus(avatarStatus)}
      </section>

      <hr className="border-outline-variant/40" />

      {/* 2. Benutzername ändern */}
      <form onSubmit={(e) => void handleUsernameSubmit(e)} className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
          Benutzername
        </h2>

        <div>
          <label htmlFor="settings-username" className="sr-only">
            Neuer Benutzername
          </label>
          <input
            id="settings-username"
            name="username"
            type="text"
            value={nextUsername}
            onChange={(e) => setNextUsername(e.target.value)}
            autoComplete="username"
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="none"
            minLength={3}
            maxLength={32}
            pattern="[a-zA-Z0-9_]{3,32}"
            required
            className="min-h-11 w-full rounded-lg bg-surface-container px-4 text-sm text-on-surface transition-colors focus:bg-surface-high focus:outline-2 focus:outline-primary"
          />
          <p className="mt-1 text-[11px] text-on-surface-variant">
            Mindestens 3 Zeichen (Buchstaben, Zahlen, Unterstriche).
          </p>
        </div>

        {renderStatus(usernameStatus)}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={usernameBusy || usernameUnchanged || trimmedUsername.length < 3}
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-on-primary shadow-m3-1 transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {usernameBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>Speichern</span>
          </button>
        </div>
      </form>

      <hr className="border-outline-variant/40" />

      {/* 3. Passwort ändern */}
      <form onSubmit={(e) => void handlePasswordSubmit(e)} className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
          Passwort ändern
        </h2>

        <div>
          <label
            htmlFor="settings-current-password"
            className="mb-1 block text-xs font-medium text-on-surface"
          >
            Aktuelles Passwort
          </label>
          <div className="relative">
            <input
              id="settings-current-password"
              name="current-password"
              type={showCurrentPassword ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              required
              placeholder="Aktuelles Passwort eingeben"
              className="min-h-11 w-full rounded-lg bg-surface-container py-2 pl-4 pr-11 text-sm text-on-surface placeholder:text-on-surface-variant/70 transition-colors focus:bg-surface-high focus:outline-2 focus:outline-primary"
            />
            <button
              type="button"
              onClick={() => setShowCurrentPassword((prev) => !prev)}
              aria-label={showCurrentPassword ? 'Passwort verbergen' : 'Passwort anzeigen'}
              aria-pressed={showCurrentPassword}
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-on-surface-variant hover:bg-on-surface/10"
            >
              {showCurrentPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="settings-new-password"
            className="mb-1 block text-xs font-medium text-on-surface"
          >
            Neues Passwort
          </label>
          <div className="relative">
            <input
              id="settings-new-password"
              name="new-password"
              type={showNewPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
              placeholder="Mindestens 8 Zeichen"
              className="min-h-11 w-full rounded-lg bg-surface-container py-2 pl-4 pr-11 text-sm text-on-surface placeholder:text-on-surface-variant/70 transition-colors focus:bg-surface-high focus:outline-2 focus:outline-primary"
            />
            <button
              type="button"
              onClick={() => setShowNewPassword((prev) => !prev)}
              aria-label={showNewPassword ? 'Passwort verbergen' : 'Passwort anzeigen'}
              aria-pressed={showNewPassword}
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-on-surface-variant hover:bg-on-surface/10"
            >
              {showNewPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {renderStatus(passwordStatus)}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={passwordBusy || currentPassword.length === 0 || newPassword.length < 8}
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-on-primary shadow-m3-1 transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {passwordBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>Passwort ändern</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export function AccountSettingsModal({
  open,
  username,
  avatarUrl,
  onClose,
  onUpdateUsername,
  onUpdatePassword,
  onUploadAvatar,
  onRemoveAvatar,
}: AccountSettingsModalProps) {
  return (
    <Dialog open={open} onClose={onClose} labelledBy="account-settings-title" maxWidthClass="max-w-md">
      <div className="flex shrink-0 items-center justify-between px-6 pt-5 pb-3">
        <h1 id="account-settings-title" className="text-xl font-semibold text-on-surface">
          Kontoeinstellungen
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Schließen"
          className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-high"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {open && (
        <AccountSettingsContent
          username={username}
          avatarUrl={avatarUrl}
          onUpdateUsername={onUpdateUsername}
          onUpdatePassword={onUpdatePassword}
          onUploadAvatar={onUploadAvatar}
          onRemoveAvatar={onRemoveAvatar}
        />
      )}
    </Dialog>
  );
}
