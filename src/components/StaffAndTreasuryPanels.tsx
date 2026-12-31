import React, { useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Fuel,
  Globe2,
  Lock,
  Power,
  ShieldCheck,
  UserPlus,
  Wrench,
  Send,
} from 'lucide-react';
import {
  HEDGE_UNLOCK_NET_WORTH_INR,
  MANAGER_CATALOG,
  getForexHedgePremiumInr,
  getFuelHedgePremiumInr,
  getManagerState,
} from '../engine/lateGame';
import { calculateNetWorthInr } from '../engine/simulation';
import { CurrencyCode, GameState, ManagerRole } from '../types/game';
import { formatMoney } from '../utils/format';

interface StaffPanelProps {
  state: GameState;
  onHire: (role: ManagerRole) => void;
  onFire: (role: ManagerRole) => void;
  onToggle: (role: ManagerRole) => void;
  onSetMaintenanceThreshold: (threshold: 35 | 45 | 55) => void;
}

export const StaffPanel: React.FC<StaffPanelProps> = ({
  state,
  onHire,
  onFire,
  onToggle,
  onSetMaintenanceThreshold,
}) => {
  const icons: Record<ManagerRole, React.ComponentType<{ className?: string }>> = {
    hr: Briefcase,
    maintenance: Wrench,
    dispatch: Send,
  };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4">
        <h3 className="text-sm font-bold text-slate-100">Automated Department Managers</h3>
        <p className="text-xs text-slate-400 mt-1">
          Optional salaried leadership to automate fatigue swaps, preventive servicing, and hub dispatching. Salaries are prorated daily on your P&amp;L.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {MANAGER_CATALOG.map((meta) => {
          const m = getManagerState(state, meta.role);
          const Icon = icons[meta.role];
          const onboarding = Math.round(meta.monthlySalaryInr * 0.5);

          return (
            <div
              key={meta.role}
              className={`rounded-2xl border p-4 flex flex-col ${
                m.hired && m.enabled
                  ? 'bg-emerald-950/15 border-emerald-500/35'
                  : 'bg-[#111827] border-slate-800/90'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="h-9 w-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                {m.hired && (
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                      m.enabled
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {m.enabled ? 'Active' : 'Paused'}
                  </span>
                )}
              </div>

              <h4 className="text-sm font-bold text-slate-100">{meta.title}</h4>
              <p className="text-[11px] text-slate-400 mb-3">{meta.subtitle}</p>

              <ul className="space-y-1.5 text-[11px] text-slate-300 mb-4 flex-1">
                {meta.bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              {m.hired && meta.role === 'maintenance' && (
                <div className="mb-3 rounded-xl bg-slate-900/80 border border-slate-800 p-2.5">
                  <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">
                    Auto-Service Threshold
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {([35, 45, 55] as const).map((th) => (
                      <button
                        key={th}
                        onClick={() => onSetMaintenanceThreshold(th)}
                        className={`min-h-[34px] rounded-lg text-[11px] font-mono-num font-bold border ${
                          (m.maintenanceThreshold ?? 45) === th
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-slate-950 text-slate-300 border-slate-700'
                        }`}
                      >
                        &lt;{th}%
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-xs font-mono-num text-slate-400 mb-3 flex items-center justify-between">
                <span>{formatMoney(meta.monthlySalaryInr, state.currency, { compact: true })}/mo</span>
                {m.hired && (
                  <span className="text-emerald-400 font-semibold">{m.actionsPerformed} actions</span>
                )}
              </div>

              {!m.hired ? (
                <button
                  onClick={() => onHire(meta.role)}
                  className="min-h-[42px] w-full rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 flex items-center justify-center gap-1.5"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Hire ({formatMoney(onboarding, state.currency, { compact: true })} retainer)
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={() => onToggle(meta.role)}
                    className={`min-h-[42px] flex-1 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 ${
                      m.enabled
                        ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                        : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {m.enabled ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    onClick={() => onFire(meta.role)}
                    className="min-h-[42px] px-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold hover:bg-rose-500/25"
                  >
                    Release
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface TreasuryHedgingPanelProps {
  state: GameState;
  onBuyFuelHedge: (fuelType: 'diesel' | 'atf' | 'marine_fuel', durationDays: 30 | 60 | 90) => void;
  onBuyForexHedge: (currency: Exclude<CurrencyCode, 'INR'>, durationDays: 30 | 60 | 90) => void;
}

export const TreasuryHedgingPanel: React.FC<TreasuryHedgingPanelProps> = ({
  state,
  onBuyFuelHedge,
  onBuyForexHedge,
}) => {
  const [duration, setDuration] = useState<30 | 60 | 90>(30);
  const netWorth = calculateNetWorthInr(state);
  const unlocked = netWorth >= HEDGE_UNLOCK_NET_WORTH_INR;
  const intlUnlocked =
    state.international.unlockedModes.air ||
    state.international.unlockedModes.sea ||
    state.international.unlockedModes.rail;
  const fuelHedges = state.activeHedges?.fuel ?? [];
  const forexHedges = state.activeHedges?.forex ?? [];

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#111827] p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-amber-400" />
            Treasury &amp; Hedging
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Lock fuel prices and foreign exchange rates to protect operating margins against spikes.
          </p>
        </div>
        {!unlocked ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
            <Lock className="h-3 w-3 text-amber-400" />
            Unlocks at {formatMoney(HEDGE_UNLOCK_NET_WORTH_INR, state.currency, { compact: true })} Net Worth
          </span>
        ) : (
          <div className="flex gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {([30, 60, 90] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDuration(d)}
                className={`px-3 py-1 rounded-lg text-[11px] font-mono-num font-bold ${
                  duration === d ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Fuel Price Locks */}
      <div>
        <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-2 flex items-center gap-1.5">
          <Fuel className="h-3.5 w-3.5 text-amber-400" />
          Fuel Price Locks
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {(
            [
              { id: 'diesel', label: 'Diesel' },
              { id: 'marine_fuel', label: 'Marine Bunker' },
              { id: 'atf', label: 'ATF Jet Fuel' },
            ] as const
          ).map((item) => {
            const active = fuelHedges.find((h) => h.fuelType === item.id && h.expiresAtHours > state.simHours);
            const premium = getFuelHedgePremiumInr(item.id, duration);
            const spot = state.fuelPricesInr[item.id];
            return (
              <div key={item.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200">{item.label}</span>
                  <span className="text-[11px] font-mono-num text-amber-400">₹{spot.toFixed(1)}</span>
                </div>
                {active ? (
                  <div className="mt-2 space-y-1">
                    <div className="text-[11px] text-emerald-400 font-semibold">
                      Locked @ ₹{active.lockedPriceInr.toFixed(1)}
                    </div>
                    <div className="text-[10px] font-mono-num text-slate-400">
                      {Math.max(0.1, (active.expiresAtHours - state.simHours) / 24).toFixed(1)}d left · Net{' '}
                      <span className={active.realizedDeltaInr >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {active.realizedDeltaInr >= 0 ? '+' : ''}
                        {formatMoney(active.realizedDeltaInr, state.currency, { compact: true })}
                      </span>
                    </div>
                  </div>
                ) : (
                  <button
                    disabled={!unlocked}
                    onClick={() => onBuyFuelHedge(item.id, duration)}
                    className="mt-2.5 min-h-[38px] w-full rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-xs font-bold text-slate-200 disabled:opacity-40 transition"
                  >
                    Lock {duration}d ({formatMoney(premium, state.currency, { compact: true })})
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Forex Hedges */}
      <div>
        <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Globe2 className="h-3.5 w-3.5 text-sky-400" />
            Forex Hedges (International)
          </span>
          <span className="font-mono-num text-sky-400">
            Spot FX Index: {(state.fxSpotMultiplier ?? 1).toFixed(3)}x
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {(['USD', 'EUR', 'GBP'] as const).map((ccy) => {
            const active = forexHedges.find((h) => h.currency === ccy && h.expiresAtHours > state.simHours);
            const premium = getForexHedgePremiumInr(duration);
            return (
              <div key={ccy} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200">{ccy}/INR</span>
                  <span className="text-[10px] text-slate-400 font-mono-num">{duration}d Lock</span>
                </div>
                {active ? (
                  <div className="mt-2 space-y-1">
                    <div className="text-[11px] text-sky-400 font-semibold">
                      Locked @ {active.lockedMultiplier.toFixed(3)}x
                    </div>
                    <div className="text-[10px] font-mono-num text-slate-400">
                      {Math.max(0.1, (active.expiresAtHours - state.simHours) / 24).toFixed(1)}d left · Net{' '}
                      <span className={active.realizedDeltaInr >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {active.realizedDeltaInr >= 0 ? '+' : ''}
                        {formatMoney(active.realizedDeltaInr, state.currency, { compact: true })}
                      </span>
                    </div>
                  </div>
                ) : (
                  <button
                    disabled={!unlocked || !intlUnlocked}
                    onClick={() => onBuyForexHedge(ccy, duration)}
                    className="mt-2.5 min-h-[38px] w-full rounded-lg bg-slate-800 hover:bg-sky-500 hover:text-slate-950 text-xs font-bold text-slate-200 disabled:opacity-40 transition"
                  >
                    {!intlUnlocked
                      ? 'Needs Global Div.'
                      : `Hedge (${formatMoney(premium, state.currency, { compact: true })})`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
