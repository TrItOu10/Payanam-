import { Building2, Leaf, Star, Truck, X, Share2, Check } from 'lucide-react';
import { useState } from 'react';
import { CITY_MAP } from '../data/cities';
import { VEHICLE_MAP } from '../data/vehicles';
import { calculateNetWorthInr } from '../engine/simulation';
import { GameState } from '../types/game';
import { formatMoney, formatSimClock } from '../utils/format';

interface Props {
  state: GameState;
  onClose: () => void;
}

export function CompanySnapshotModal({ state, onClose }: Props) {
  const [copied, setCopied] = useState(false);
  const netWorth = calculateNetWorthInr(state);
  const clock = formatSimClock(state.simHours);
  const evCount = state.vehicles.filter((v) => VEHICLE_MAP[v.catalogId]?.isEv).length;
  const evPct = state.vehicles.length > 0 ? Math.round((evCount / state.vehicles.length) * 100) : 0;

  // Map hub lat/lon into compact mini SVG box (India bounds ~ 6..36 N, 68..98 E)
  const hubDots = state.hubs
    .map((h) => {
      const c = CITY_MAP[h.cityId];
      if (!c) return null;
      const x = Math.max(8, Math.min(112, ((c.lon - 67) / 31) * 104 + 8));
      const y = Math.max(8, Math.min(112, ((36.5 - c.lat) / 30) * 104 + 8));
      return { id: h.cityId, x, y, isHQ: h.isHQ, intl: Boolean(c.isInternational) };
    })
    .filter(Boolean) as { id: string; x: number; y: number; isHQ: boolean; intl: boolean }[];

  const handleCopySummary = () => {
    const text = `${state.companyName} | Day ${clock.day} | Net Worth: ${formatMoney(netWorth, state.currency, { compact: true })} | ${state.reputation.toFixed(1)}★ | ${state.hubs.length} Hubs | ${state.vehicles.length} Fleet (${evPct}% EV) | ${Math.round(state.esg.co2SavedKg)} kg CO₂ Saved`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-gradient-to-br from-[#0F172A] via-[#111827] to-[#0B111A] border border-amber-500/30 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-amber-400 font-semibold">
              Payanam Executive Snapshot
            </div>
            <h2 className="font-display font-bold text-white text-xl leading-tight mt-0.5">
              {state.companyName}
            </h2>
            <div className="text-xs text-slate-400 font-mono-num">
              Day {clock.day} · {clock.dateLabel}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close snapshot"
            className="w-8 h-8 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex-1 space-y-2.5">
              <div>
                <div className="text-[11px] text-slate-400">Net Worth</div>
                <div className="font-mono-num text-2xl font-bold text-emerald-400">
                  {formatMoney(netWorth, state.currency, { compact: true })}
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  {state.reputation.toFixed(1)}
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-200 font-mono-num">
                  {state.totals.tripsCompleted} trips
                </span>
              </div>
            </div>

            {/* Mini India Network Overview SVG */}
            <div className="w-28 h-28 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 120 120" className="w-24 h-24">
                <path
                  d="M45 12 L58 10 L65 24 L82 32 L100 34 L106 44 L92 54 L80 60 L72 78 L58 98 L49 112 L40 94 L32 72 L20 56 L18 42 L34 34 L40 22 Z"
                  fill="#1E293B"
                  stroke="#334155"
                  strokeWidth="1.5"
                />
                {hubDots.map((d) => (
                  <g key={d.id}>
                    <circle
                      cx={d.x}
                      cy={d.y}
                      r={d.isHQ ? 4.5 : 3}
                      fill={d.isHQ ? '#F59E0B' : d.intl ? '#38BDF8' : '#10B981'}
                    />
                  </g>
                ))}
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-slate-900/70 rounded-xl p-2.5">
              <Building2 className="w-4 h-4 text-amber-400 mx-auto mb-1" />
              <div className="font-mono-num text-sm font-bold text-white">{state.hubs.length}</div>
              <div className="text-[10px] text-slate-400">Hubs</div>
            </div>
            <div className="bg-slate-900/70 rounded-xl p-2.5">
              <Truck className="w-4 h-4 text-sky-400 mx-auto mb-1" />
              <div className="font-mono-num text-sm font-bold text-white">{state.vehicles.length}</div>
              <div className="text-[10px] text-slate-400">Fleet</div>
            </div>
            <div className="bg-slate-900/70 rounded-xl p-2.5">
              <Leaf className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
              <div className="font-mono-num text-sm font-bold text-emerald-400">{evPct}%</div>
              <div className="text-[10px] text-slate-400">EV Share</div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs bg-emerald-500/10 rounded-xl px-3.5 py-2.5">
            <span className="text-emerald-200">Total CO₂ Saved</span>
            <span className="font-mono-num font-semibold text-emerald-400">
              {Math.round(state.esg.co2SavedKg).toLocaleString()} kg
            </span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="flex-1 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              {copied ? 'Copied Stats!' : 'Copy Summary'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
