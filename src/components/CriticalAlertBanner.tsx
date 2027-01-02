import { AlertTriangle, Award, Mail, Truck, Wrench, X } from 'lucide-react';
import { CurrencyCode, MonthlyRecap, PendingBreakdownEvent } from '../types/game';
import { formatMoney } from '../utils/format';

interface Props {
  breakdown: PendingBreakdownEvent | null;
  isBankruptWarning: boolean;
  cashInr: number;
  minimizedRecap: MonthlyRecap | null;
  currency: CurrencyCode;
  onResolveBreakdown: (choice: 'mechanic' | 'tow') => void;
  onOpenInbox: () => void;
  onOpenFinance: () => void;
  onOpenRecap: () => void;
  onDismissRecap: () => void;
}

export function CriticalAlertBanner({
  breakdown,
  isBankruptWarning,
  cashInr,
  minimizedRecap,
  currency,
  onResolveBreakdown,
  onOpenInbox,
  onOpenFinance,
  onOpenRecap,
  onDismissRecap,
}: Props) {
  if (!breakdown && !isBankruptWarning && !minimizedRecap) return null;

  return (
    <div className="fixed top-[calc(3.75rem+env(safe-area-inset-top))] inset-x-3 sm:left-auto sm:right-5 sm:max-w-md z-30 flex flex-col gap-2 pointer-events-none">
      {breakdown && (
        <div className="pointer-events-auto p-3 rounded-2xl bg-[#111827]/95 backdrop-blur-md border border-rose-500/55 shadow-2xl space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-rose-300 truncate">
                  Critical Breakdown · {breakdown.vehicleName}
                </div>
                <div className="text-[11px] text-slate-300 leading-snug">
                  {breakdown.title} near {breakdown.cityName}. Action also sent to Freight Office.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenInbox}
              title="Open in Freight Office"
              aria-label="Open breakdown in inbox"
              className="min-h-[34px] px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Mail className="w-3 h-3" />
              Inbox
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onResolveBreakdown('mechanic')}
              className="flex-1 min-h-[38px] px-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Wrench className="w-3 h-3" />
              Fix ({formatMoney(breakdown.mechanicCostInr, currency, { compact: true })})
            </button>
            <button
              type="button"
              onClick={() => onResolveBreakdown('tow')}
              className="flex-1 min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Truck className="w-3 h-3" />
              Tow ({formatMoney(breakdown.towCostInr, currency, { compact: true })})
            </button>
          </div>
        </div>
      )}

      {isBankruptWarning && !breakdown && (
        <div className="pointer-events-auto px-3.5 py-2.5 rounded-2xl bg-[#111827]/95 backdrop-blur-md border border-rose-500/60 shadow-2xl flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-rose-300 truncate">Low Cash / Insolvency Risk</div>
              <div className="text-[11px] font-mono-num text-slate-300">
                Balance {formatMoney(cashInr, currency, { compact: true })}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenFinance}
            className="min-h-[36px] px-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Finance
          </button>
        </div>
      )}

      {minimizedRecap && (
        <div className="pointer-events-auto self-end sm:self-end flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full bg-[#111827]/95 backdrop-blur-md border border-amber-500/45 shadow-xl">
          <button
            type="button"
            onClick={onOpenRecap}
            className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer whitespace-nowrap"
          >
            <Award className="w-3.5 h-3.5 shrink-0" />
            Month {minimizedRecap.monthIndex} Recap ·{' '}
            <span className={minimizedRecap.netProfitInr >= 0 ? 'text-emerald-400 font-mono-num' : 'text-rose-400 font-mono-num'}>
              {minimizedRecap.netProfitInr >= 0 ? '+' : ''}
              {formatMoney(minimizedRecap.netProfitInr, currency, { compact: true })}
            </span>
          </button>
          <button
            type="button"
            onClick={onDismissRecap}
            aria-label="Dismiss monthly recap badge"
            className="w-7 h-7 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
