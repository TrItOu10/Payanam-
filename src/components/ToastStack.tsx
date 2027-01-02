import { X } from 'lucide-react';
import { ToastNotice } from '../types/game';

interface Props {
  toasts: ToastNotice[];
  onDismiss: (id: string) => void;
  onTapToast?: (toast: ToastNotice) => void;
}

export function ToastStack({ toasts, onDismiss, onTapToast }: Props) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] inset-x-3 mx-auto sm:bottom-auto sm:top-16 sm:left-auto sm:right-5 sm:mx-0 z-40 w-[calc(100vw-1.5rem)] max-w-xs space-y-1.5 pointer-events-none"
      aria-live="polite"
    >
      {toasts.slice(0, 2).map((t) => {
        const toneText =
          t.tone === 'success'
            ? 'text-emerald-400'
            : t.tone === 'danger'
            ? 'text-rose-400'
            : t.tone === 'warning'
            ? 'text-amber-400'
            : 'text-sky-400';

        const accentBorder =
          t.tone === 'success'
            ? 'border-emerald-500/35'
            : t.tone === 'danger'
            ? 'border-rose-500/40'
            : t.tone === 'warning'
            ? 'border-amber-500/40'
            : 'border-slate-700/80';

        return (
          <div
            key={t.id}
            role="status"
            onClick={() => {
              if (onTapToast) onTapToast(t);
              onDismiss(t.id);
            }}
            className={`pointer-events-auto px-3.5 py-2.5 rounded-xl bg-[#111827]/95 backdrop-blur-md border ${accentBorder} shadow-xl flex items-start justify-between gap-2 cursor-pointer active:scale-[0.99] transition-transform`}
          >
            <div className="min-w-0">
              <div className={`text-xs font-semibold leading-tight ${toneText}`}>{t.title}</div>
              <div className="text-[11px] text-slate-300 mt-0.5 leading-snug line-clamp-2">{t.message}</div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismiss(t.id);
              }}
              aria-label="Dismiss notification"
              className="text-slate-500 hover:text-white shrink-0 cursor-pointer p-1 -m-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
