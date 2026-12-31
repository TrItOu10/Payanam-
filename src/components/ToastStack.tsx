import { X } from 'lucide-react';
import { ToastNotice } from '../types/game';

interface Props {
  toasts: ToastNotice[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: Props) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-16 right-3 sm:right-5 z-40 w-[calc(100vw-1.5rem)] max-w-xs space-y-2 pointer-events-none">
      {toasts.slice(0, 3).map((t) => {
        const toneText =
          t.tone === 'success'
            ? 'text-emerald-400'
            : t.tone === 'danger'
            ? 'text-rose-400'
            : t.tone === 'warning'
            ? 'text-amber-400'
            : 'text-sky-400';

        return (
          <div
            key={t.id}
            className="pointer-events-auto p-3.5 rounded-xl bg-[#111827]/95 backdrop-blur-md border border-slate-700/80 shadow-xl flex items-start justify-between gap-2"
          >
            <div className="min-w-0">
              <div className={`text-xs font-semibold ${toneText}`}>{t.title}</div>
              <div className="text-xs text-slate-300 mt-0.5 leading-snug">{t.message}</div>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-slate-500 hover:text-white shrink-0 cursor-pointer p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
