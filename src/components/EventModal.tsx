import { AlertTriangle, Wrench, Truck } from 'lucide-react';
import { CurrencyCode, PendingBreakdownEvent } from '../types/game';
import { formatMoney } from '../utils/format';

interface Props {
  event: PendingBreakdownEvent;
  currency: CurrencyCode;
  onResolve: (choice: 'mechanic' | 'tow') => void;
}

export function EventModal({ event, currency, onResolve }: Props) {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-[#111827] border border-amber-500/40 rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl pb-safe">
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-slate-700" />
        </div>
        <div className="px-5 py-4 border-b border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <div className="text-xs text-amber-400 font-medium">Roadside Alert · Trip Paused</div>
            <h2 className="font-display text-lg font-semibold text-white">{event.title}</h2>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-300 leading-relaxed">{event.description}</p>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onResolve('mechanic')}
              className="w-full p-4 rounded-xl bg-amber-500/12 border border-amber-500/60 hover:bg-amber-500/20 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                  <Wrench className="w-4 h-4" />
                  Highway Mechanic Fix
                </span>
                <span className="font-mono-num text-sm font-semibold text-white">
                  {formatMoney(event.mechanicCostInr, currency)}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Resume full speed immediately and restore +{event.mechanicConditionGain}% vehicle condition.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onResolve('tow')}
              className="w-full p-4 rounded-xl bg-[#0B111A] border border-slate-700 hover:border-slate-500 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                  <Truck className="w-4 h-4" />
                  Slower Recovery Tow
                </span>
                <span className="font-mono-num text-sm font-semibold text-slate-300">
                  {formatMoney(event.towCostInr, currency)}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Lower upfront cost, but vehicle limps at 55% speed until reaching {event.cityName}.
              </p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
