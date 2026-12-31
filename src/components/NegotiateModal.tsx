import React, { useState } from 'react';
import { Handshake, TrendingUp, Clock, X, ShieldCheck, AlertCircle } from 'lucide-react';
import { CITY_MAP } from '../data/cities';
import { calculateNegotiationProbability } from '../engine/lateGame';
import { Contract, GameState } from '../types/game';
import { formatMoney } from '../utils/format';

interface NegotiateModalProps {
  state: GameState;
  contract: Contract;
  onClose: () => void;
  onSubmit: (payoutBoostPct: number, deadlineBoostPct: number) => void;
}

export const NegotiateModal: React.FC<NegotiateModalProps> = ({
  state,
  contract,
  onClose,
  onSubmit,
}) => {
  const [payoutBoostPct, setPayoutBoostPct] = useState(10);
  const [deadlineBoostPct, setDeadlineBoostPct] = useState(0);

  const orig = CITY_MAP[contract.originCityId];
  const dest = CITY_MAP[contract.destinationCityId];
  const probability = calculateNegotiationProbability(
    state,
    contract,
    payoutBoostPct,
    deadlineBoostPct
  );
  const targetPayout = Math.round(contract.payoutInr * (1 + payoutBoostPct / 100));
  const targetDeadline = Number((contract.deadlineHours * (1 + deadlineBoostPct / 100)).toFixed(1));
  const hasOriginHub = state.hubs.some((h) => h.cityId === contract.originCityId);
  const oddsTone =
    probability >= 70
      ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
      : probability >= 45
      ? 'text-amber-400 border-amber-500/30 bg-amber-500/10'
      : 'text-rose-400 border-rose-500/30 bg-rose-500/10';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#111827] border border-slate-700/80 shadow-2xl p-5 pb-safe">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Handshake className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">Negotiate Terms</h3>
              <p className="text-xs text-slate-400">
                {orig?.name} → {dest?.name} · {contract.cargo}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 mb-4">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-slate-400">Acceptance Probability</span>
            <span className={`font-mono-num font-bold px-2 py-0.5 rounded-full border ${oddsTone}`}>
              {probability}%
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                probability >= 70
                  ? 'bg-emerald-400'
                  : probability >= 45
                  ? 'bg-amber-400'
                  : 'bg-rose-400'
              }`}
              style={{ width: `${probability}%` }}
            />
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2 text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-amber-400" />
              Rating {state.reputation.toFixed(1)}★
            </span>
            <span>·</span>
            <span>{hasOriginHub ? 'Origin Hub (+10%)' : 'No Origin Hub'}</span>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                Request Higher Payout
              </label>
              <span className="text-xs font-mono-num font-bold text-emerald-400">
                +{payoutBoostPct}% ({formatMoney(targetPayout, state.currency)})
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              step={5}
              value={payoutBoostPct}
              onChange={(e) => setPayoutBoostPct(Number(e.target.value))}
              className="w-full accent-amber-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono-num">
              <span>+0%</span>
              <span>+5%</span>
              <span>+10%</span>
              <span>+15%</span>
              <span>+20%</span>
              <span>+25%</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-sky-400" />
                Extend Deadline Buffer
              </label>
              <span className="text-xs font-mono-num font-bold text-sky-400">
                +{deadlineBoostPct}% ({targetDeadline.toFixed(1)}h)
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              step={5}
              value={deadlineBoostPct}
              onChange={(e) => setDeadlineBoostPct(Number(e.target.value))}
              className="w-full accent-sky-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono-num">
              <span>+0%</span>
              <span>+5%</span>
              <span>+10%</span>
              <span>+15%</span>
              <span>+20%</span>
              <span>+25%</span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl bg-rose-500/10 border border-rose-500/20 px-3 py-2 text-[11px] text-rose-200">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-rose-400" />
          If the client rejects your counter-offer, this contract is pulled from the board.
        </div>

        <div className="mt-5 flex gap-2.5">
          <button
            onClick={onClose}
            className="min-h-[44px] flex-1 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            disabled={payoutBoostPct === 0 && deadlineBoostPct === 0}
            onClick={() => onSubmit(payoutBoostPct, deadlineBoostPct)}
            className="min-h-[44px] flex-[1.6] rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 disabled:opacity-40"
          >
            Send Counter-Offer ({probability}%)
          </button>
        </div>
      </div>
    </div>
  );
};
