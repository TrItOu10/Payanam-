import { CheckCircle2, Circle, Globe, Lock, Plane, Ship, TrainFront } from 'lucide-react';
import { INTERNATIONAL_CITIES } from '../data/cities';
import {
  CROSS_BORDER_RAIL_PERMIT_FEE_INR,
  INTL_HUB_MIN_DELIVERIES,
  InternationalReadinessCheck,
  evaluateInternationalReadiness,
} from '../engine/simulation';
import { GameState } from '../types/game';
import { formatDurationHours, formatMoney } from '../utils/format';

interface Props {
  state: GameState;
  onUnlockMode: (mode: 'air' | 'sea') => void;
  onRequestRailPermit: () => void;
  onBuyHub: (cityId: string) => void;
  onLocateCity?: (cityId: string) => void;
}

function CheckRow({ item }: { item: InternationalReadinessCheck }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 text-xs">
      <div className="flex items-start gap-2 min-w-0">
        {item.met ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        ) : (
          <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
        )}
        <span className={item.met ? 'text-slate-200' : 'text-slate-400'}>{item.label}</span>
      </div>
      <div className="text-right font-mono-num shrink-0">
        <span className={item.met ? 'text-emerald-400 font-medium' : 'text-amber-300'}>
          {item.currentText}
        </span>
        <span className="text-slate-500"> / {item.targetText}</span>
      </div>
    </div>
  );
}

export function InternationalPanel({
  state,
  onUnlockMode,
  onRequestRailPermit,
  onBuyHub,
  onLocateCity,
}: Props) {
  const readiness = evaluateInternationalReadiness(state);
  const ownedIds = new Set(state.hubs.map((h) => h.cityId));
  const anyUnlocked =
    state.international.unlockedModes.air ||
    state.international.unlockedModes.sea ||
    state.international.unlockedModes.rail;

  return (
    <div className="space-y-6">
      {/* Header status */}
      <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Globe className={`w-5 h-5 ${anyUnlocked ? 'text-sky-400' : 'text-amber-400'}`} />
              <h2 className="font-display text-lg font-semibold text-white">
                International Expansion Readiness
              </h2>
            </div>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              {anyUnlocked
                ? 'Global trade division active. The World Map view is unlocked — expand into major ports, airports, and cross-border rail ICDs.'
                : 'Complete all 4 core prerequisites and qualify for at least one global mode (Air, Sea, or Cross-Border Rail) to unlock the World Map.'}
            </p>
          </div>
          <span
            className={`text-xs font-mono-num font-semibold shrink-0 ${
              anyUnlocked
                ? 'text-emerald-400'
                : readiness.coreMet
                ? 'text-sky-400'
                : 'text-amber-400'
            }`}
          >
            {anyUnlocked ? 'WORLD MAP ACTIVE' : readiness.coreMet ? 'READY FOR MODE UNLOCK' : 'DOMESTIC PHASE'}
          </span>
        </div>

        <div className="divide-y divide-slate-800/70 border-t border-b border-slate-800/70">
          {readiness.coreChecks.map((item) => (
            <CheckRow key={item.label} item={item} />
          ))}
        </div>
      </div>

      {/* 3 International Division Modes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Global Air Cargo */}
        <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-display font-semibold text-white">
                <Plane className="w-4 h-4 text-sky-400" />
                <span>International Air Cargo</span>
              </div>
              <span className={`text-[11px] font-mono-num ${readiness.air.unlocked ? 'text-emerald-400' : 'text-slate-500'}`}>
                {readiness.air.unlocked ? 'UNLOCKED' : 'LOCKED'}
              </span>
            </div>
            <div className="divide-y divide-slate-800/60 border-t border-slate-800/60">
              {readiness.air.checks.map((item) => (
                <CheckRow key={item.label} item={item} />
              ))}
            </div>
          </div>

          {readiness.air.unlocked ? (
            <div className="text-xs font-medium text-emerald-400 pt-2 border-t border-slate-800/70">
              Long-haul flights live to DXB, SIN, HKG, FRA, LHR, JFK &amp; NRT.
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onUnlockMode('air')}
              disabled={!readiness.air.canUnlock}
              className="w-full min-h-[42px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {!readiness.air.canUnlock && <Lock className="w-3.5 h-3.5" />}
              Unlock Global Air Cargo
            </button>
          )}
        </div>

        {/* Global Maritime */}
        <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-display font-semibold text-white">
                <Ship className="w-4 h-4 text-cyan-400" />
                <span>Global Maritime Lanes</span>
              </div>
              <span className={`text-[11px] font-mono-num ${readiness.sea.unlocked ? 'text-emerald-400' : 'text-slate-500'}`}>
                {readiness.sea.unlocked ? 'UNLOCKED' : 'LOCKED'}
              </span>
            </div>
            <div className="divide-y divide-slate-800/60 border-t border-slate-800/60">
              {readiness.sea.checks.map((item) => (
                <CheckRow key={item.label} item={item} />
              ))}
            </div>
          </div>

          {readiness.sea.unlocked ? (
            <div className="text-xs font-medium text-emerald-400 pt-2 border-t border-slate-800/70">
              Deep-sea lanes live via Hormuz, Suez, Malacca &amp; Cape routes.
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onUnlockMode('sea')}
              disabled={!readiness.sea.canUnlock}
              className="w-full min-h-[42px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {!readiness.sea.canUnlock && <Lock className="w-3.5 h-3.5" />}
              Unlock Global Maritime
            </button>
          )}
        </div>

        {/* Cross-Border Rail */}
        <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-display font-semibold text-white">
                <TrainFront className="w-4 h-4 text-violet-400" />
                <span>Cross-Border Rail</span>
              </div>
              <span className={`text-[11px] font-mono-num ${readiness.rail.unlocked ? 'text-emerald-400' : readiness.rail.permitPending ? 'text-sky-400' : 'text-slate-500'}`}>
                {readiness.rail.unlocked
                  ? 'UNLOCKED'
                  : readiness.rail.permitPending
                  ? `PENDING ${formatDurationHours(readiness.rail.hoursUntilApproval)}`
                  : 'LOCKED'}
              </span>
            </div>
            <div className="divide-y divide-slate-800/60 border-t border-slate-800/60">
              {readiness.rail.checks.map((item) => (
                <CheckRow key={item.label} item={item} />
              ))}
            </div>
          </div>

          {readiness.rail.unlocked ? (
            <div className="text-xs font-medium text-emerald-400 pt-2 border-t border-slate-800/70">
              Bilateral rail active to Dhaka, Birgunj (Nepal) &amp; Phuentsholing (Bhutan).
            </div>
          ) : readiness.rail.permitPending ? (
            <div className="text-xs text-sky-400 font-mono-num pt-2 border-t border-slate-800/70 text-center">
              Awaiting customs approval ({formatDurationHours(readiness.rail.hoursUntilApproval)} remaining)
            </div>
          ) : (
            <button
              type="button"
              onClick={onRequestRailPermit}
              disabled={!readiness.rail.canRequestPermit}
              className="w-full min-h-[42px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {!readiness.rail.canRequestPermit && <Lock className="w-3.5 h-3.5" />}
              Apply Permit · {formatMoney(CROSS_BORDER_RAIL_PERMIT_FEE_INR, state.currency, { compact: true })}
            </button>
          )}
        </div>
      </div>

      {/* Foreign Hubs Expansion */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-white">
            Foreign Trade Hubs ({INTERNATIONAL_CITIES.filter((c) => ownedIds.has(c.id)).length}/{INTERNATIONAL_CITIES.length})
          </h3>
          <span className="text-xs text-slate-400">
            Requires {INTL_HUB_MIN_DELIVERIES}+ international deliveries into that city/country + 20% FX/customs licensing fee.
          </span>
        </div>

        <div className="bg-[#111827] border border-slate-800/90 rounded-2xl overflow-hidden divide-y divide-slate-800/70 max-h-[440px] overflow-y-auto">
          {INTERNATIONAL_CITIES.map((city) => {
            const owned = ownedIds.has(city.id);
            const cityDone = state.international.deliveriesByCity[city.id] ?? 0;
            const countryDone = state.international.deliveriesByCountry[city.country] ?? 0;
            const progress = Math.max(cityDone, countryDone);
            const metDeliveries = progress >= INTL_HUB_MIN_DELIVERIES;
            const totalCost = Math.round(city.hubCostInr * 1.2);
            const canBuy = !owned && metDeliveries && state.cashInr >= totalCost;
            const infra = [
              city.crossBorderRailLink && 'Border Rail',
              city.isDeepwaterPort ? 'Deepwater Port' : city.isPort ? 'Port' : '',
              city.isInternationalAirport ? `Intl Air (${city.airportCode})` : city.hasAirport ? 'Air' : '',
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <div key={city.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    {onLocateCity ? (
                      <button
                        type="button"
                        onClick={() => onLocateCity(city.id)}
                        className="text-sm font-medium text-white hover:text-amber-400 cursor-pointer truncate"
                      >
                        {city.name}
                      </button>
                    ) : (
                      <span className="text-sm font-medium text-white truncate">{city.name}</span>
                    )}
                    <span className="text-xs text-slate-500">· {city.country}</span>
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {city.region} · Demand {city.demandScore}
                    {infra ? ` · ${infra}` : ''}
                  </div>
                  {!owned && (
                    <div className="flex items-center gap-2 pt-1 max-w-xs">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${metDeliveries ? 'bg-emerald-500' : 'bg-sky-500'}`}
                          style={{ width: `${Math.min(100, Math.round((progress / INTL_HUB_MIN_DELIVERIES) * 100))}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono-num text-slate-400 shrink-0">
                        {Math.min(progress, INTL_HUB_MIN_DELIVERIES)}/{INTL_HUB_MIN_DELIVERIES} runs
                      </span>
                    </div>
                  )}
                </div>

                {owned ? (
                  <span className="text-xs font-medium text-emerald-400 shrink-0">Hub Owned</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onBuyHub(city.id)}
                    disabled={!canBuy}
                    className="min-h-[38px] px-3.5 rounded-xl bg-slate-800 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-45 text-xs font-mono-num font-semibold text-amber-400 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {metDeliveries
                      ? `Buy · ${formatMoney(totalCost, state.currency, { compact: true })}`
                      : `Need ${INTL_HUB_MIN_DELIVERIES - progress} runs`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
