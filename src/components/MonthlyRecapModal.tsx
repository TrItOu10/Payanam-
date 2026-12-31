import { Award, Leaf, TrendingDown, TrendingUp, X, Newspaper, Fuel } from 'lucide-react';
import { CurrencyCode, MonthlyRecap } from '../types/game';
import { formatMoney } from '../utils/format';

interface Props {
  recap: MonthlyRecap;
  currency: CurrencyCode;
  companyName: string;
  onClose: () => void;
}

export function MonthlyRecapModal({ recap, currency, companyName, onClose }: Props) {
  const profitable = recap.netProfitInr >= 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#111827] border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold">
                Month {recap.monthIndex} Recap
              </div>
              <h2 className="font-display font-bold text-white text-base leading-tight">
                {companyName}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Skip recap"
            className="w-8 h-8 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Net Profit Banner */}
          <div className="rounded-xl bg-slate-900/80 p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400">Net Monthly Profit</div>
              <div
                className={`font-mono-num text-2xl font-bold mt-0.5 ${
                  profitable ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {profitable ? '+' : ''}
                {formatMoney(recap.netProfitInr, currency)}
              </div>
            </div>
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center ${
                profitable ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
              }`}
            >
              {profitable ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="bg-slate-900/50 rounded-xl p-3">
              <div className="text-slate-400 mb-1">Top-Earning Route</div>
              <div className="text-white font-semibold truncate">{recap.topRouteLabel}</div>
              <div className="font-mono-num text-emerald-400 mt-0.5">
                {formatMoney(recap.topRouteProfitInr, currency)}
              </div>
            </div>

            <div className="bg-slate-900/50 rounded-xl p-3">
              <div className="text-slate-400 mb-1">Lowest Vehicle Net</div>
              <div className="text-white font-semibold truncate">{recap.worstVehicleLabel}</div>
              <div className="font-mono-num text-amber-300 mt-0.5">
                {formatMoney(recap.worstVehicleProfitInr, currency)}
              </div>
            </div>

            <div className="bg-slate-900/50 rounded-xl p-3">
              <div className="text-slate-400 flex items-center gap-1 mb-1">
                <Fuel className="w-3 h-3 text-sky-400" />
                Fuel & Depot Saved
              </div>
              <div className="font-mono-num text-sky-300 font-semibold text-sm">
                {formatMoney(recap.fuelSavingsInr, currency)}
              </div>
            </div>

            <div className="bg-slate-900/50 rounded-xl p-3">
              <div className="text-slate-400 flex items-center gap-1 mb-1">
                <Leaf className="w-3 h-3 text-emerald-400" />
                Carbon Credits Earned
              </div>
              <div className="font-mono-num text-emerald-400 font-semibold text-sm">
                +{recap.carbonCreditsEarned.toFixed(1)} cr
              </div>
            </div>

            {(recap.managerSalariesInr ?? 0) > 0 && (
              <div className="bg-slate-900/50 rounded-xl p-3">
                <div className="text-slate-400 mb-1">Manager Salaries</div>
                <div className="font-mono-num text-rose-300 font-semibold text-sm">
                  -{formatMoney(recap.managerSalariesInr ?? 0, currency)}
                </div>
              </div>
            )}

            {(recap.hedgeDeltaInr ?? 0) !== 0 && (
              <div className="bg-slate-900/50 rounded-xl p-3">
                <div className="text-slate-400 mb-1">Hedge Savings / Loss</div>
                <div
                  className={`font-mono-num font-semibold text-sm ${
                    (recap.hedgeDeltaInr ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {(recap.hedgeDeltaInr ?? 0) >= 0 ? '+' : ''}
                  {formatMoney(recap.hedgeDeltaInr ?? 0, currency)}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-start gap-2.5 bg-amber-500/10 rounded-xl p-3">
            <Newspaper className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                Market Headline
              </div>
              <p className="text-xs text-slate-200 leading-relaxed mt-0.5">{recap.headline}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer"
          >
            Continue Operations
          </button>
        </div>
      </div>
    </div>
  );
}
