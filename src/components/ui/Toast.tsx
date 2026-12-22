import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'error' | 'info';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 4500);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isError = toast.tone === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className={`fixed left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium shadow-m3-3 transition-all bottom-safe-fab md:bottom-6 ${
        isError
          ? 'bg-error-container text-on-error-container'
          : 'bg-inverse-surface text-inverse-on-surface'
      }`}
    >
      {isError ? (
        <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
      )}
      <span className="flex-1 leading-snug">{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Hinweis schließen"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-on-surface/10"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
