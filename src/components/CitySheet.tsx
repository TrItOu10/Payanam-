import { ArrowUpRight, Building2, CornerUpLeft, Globe, Navigation, Truck, X } from 'lucide-react';
import { CITY_MAP } from '../data/cities';
import { VEHICLE_MAP } from '../data/vehicles';
import { City, GameState, HubLevel } from '../types/game';
import {
  INTL_HUB_MIN_DELIVERIES,
  getDepotFuelDiscountPct,
  getHubLevelLabel,
  getHubSlotUsage,
  getHubUpgradeCostInr,
  getHubWarehouseCapacityKg,
} from '../engine/simulation';
import {
  getCityTerminalBadges,
  getRouteDemand,
  getRouteDemandBadgeClass,
  getShortTerminalLabel,
} from '../engine/routeDemand';
import { formatDurationHours, formatMoney } from '../utils/format';

interface Props {
  city: City;
  state: GameState;
  onClose: () => void;
  onBuyHub: (cityId: string) => void;
  onUpgradeHub: (cityId: string) => void;
  onOpenDispatchForContract: (contractId: string) => void;
  onRelocateVehicle: (vehicleUid: string, destCityId: string) => void;
}

export function CitySheet({
  city,
  state,
  onClose,
  onBuyHub,
  onUpgradeHub,
  onOpenDispatchForContract,
  onRelocateVehicle,
}: Props) {
  const hub = state.hubs.find((h) => h.cityId === city.id);
  const outboundContracts = state.contracts.filter((c) => c.originCityId === city.id);
  const inboundContracts = state.contracts.filter((c) => c.destinationCityId === city.id);
  const parkedVehicles = state.vehicles.filter((v) => v.currentCityId === city.id && v.status === 'idle');
  const otherIdleVehicles = state.vehicles.filter((v) => v.currentCityId !== city.id && v.status === 'idle');
  const activeHere = state.activeTrips.filter(
    (t) => t.originCityId === city.id || t.destinationCityId === city.id
  );
  const nextLevel = hub && hub.level < 3 ? ((hub.level + 1) as HubLevel) : null;
  const upgradeCost = nextLevel ? getHubUpgradeCostInr(city.id, nextLevel) : 0;

  const isIntl = Boolean(city.isInternational);
  const cityDeliveries = state.international.deliveriesByCity[city.id] ?? 0;
  const countryDeliveries = state.international.deliveriesByCountry[city.country] ?? 0;
  const intlProgress = Math.max(cityDeliveries, countryDeliveries);
  const intlUnlockedForBuy = !isIntl || intlProgress >= INTL_HUB_MIN_DELIVERIES;
  const hubTotalCost = isIntl ? Math.round(city.hubCostInr * 1.2) : city.hubCostInr;

  return (
    <div className="fixed inset-x-0 bottom-nav-safe z-40 max-h-[68vh] lg:static lg:max-h-none lg:w-88 xl:w-96 bg-[#111827] border-t lg:border-t-0 lg:border-l border-slate-800 rounded-t-2xl lg:rounded-none flex flex-col shadow-2xl lg:shadow-none">
      {/* Mobile grab handle */}
      <div className="lg:hidden flex justify-center pt-2.5 pb-1">
        <div className="w-10 h-1 rounded-full bg-slate-700" />
      </div>

      {/* Header */}
      <div className="px-5 py-3.5 border-b border-slate-800 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg font-semibold text-white truncate">{city.name}</h2>
            {hub?.isHQ && <span className="text-xs font-medium text-amber-400">HQ</span>}
            {isIntl && (
              <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            {isIntl ? city.country : city.state} · {isIntl ? 'International' : `Tier ${city.tier}`} · Demand {city.demandScore}/100
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close city panel"
          className="w-9 h-9 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <div className="space-y-2">
          <div className="text-xs text-slate-400">Terminals &amp; Key Freight</div>
          <div className="flex flex-wrap gap-1.5">
            {getCityTerminalBadges(city).map((b) => (
              <span
                key={b.label}
                className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${b.colorClass}`}
              >
                {b.label}
              </span>
            ))}
          </div>
          <div className="text-sm text-slate-200">{city.industries.join(' · ')}</div>
          {(city.coastal || city.ghat || city.mountainCorridor || city.isIsland) && (
            <div className="text-xs text-sky-400">
              {[
                city.coastal && 'Coastal monsoon zone',
                (city.ghat || city.mountainCorridor) && 'Mountain / ghat terrain (1.30x–1.44x)',
                city.isIsland && 'Island (Sea/Air only)',
              ]
                .filter(Boolean)
                .join(' · ')}
            </div>
          )}
        </div>

        {/* Hub Status / Action */}
        <div className="p-4 rounded-xl bg-[#0B111A] border border-slate-800 space-y-3">
          {hub ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{getHubLevelLabel(hub.level)}</span>
                </div>
                <span className={`text-xs font-mono-num shrink-0 ${getHubSlotUsage(state, city.id).free === 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {getHubSlotUsage(state, city.id).used} / {getHubSlotUsage(state, city.id).capacity} Slots Used
                </span>
              </div>
              <div className="text-xs text-slate-400 space-y-1">
                <div>Payout bonus &amp; faster loading turnaround · {hub.totalDispatches} dispatches</div>
                {hub.level >= 2 && (
                  <div className="text-[11px] font-mono-num text-sky-400">
                    Wholesale Depot: -{getDepotFuelDiscountPct(hub.level)}% fuel/EV fast-charge · Cross-Dock Bay:{' '}
                    {(
                      state.stagedCargo
                        .filter((s) => s.hubCityId === city.id)
                        .reduce((s, i) => s + i.weightKg, 0) / 1000
                    ).toFixed(1)}
                    /{(getHubWarehouseCapacityKg(hub.level) / 1000).toFixed(0)}t
                  </div>
                )}
              </div>
              {nextLevel ? (
                <button
                  type="button"
                  onClick={() => onUpgradeHub(city.id)}
                  disabled={state.cashInr < upgradeCost}
                  className="w-full min-h-[42px] px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  Upgrade to L{nextLevel} · {formatMoney(upgradeCost, state.currency, { compact: true })}
                </button>
              ) : (
                <div className="text-xs text-emerald-400 font-medium">Maximum Mega Logistics Park reached.</div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-white">
                  {isIntl ? 'Open International Hub' : 'Open Regional Hub'}
                </span>
                <span className="font-mono-num text-sm font-semibold text-amber-400">
                  {formatMoney(hubTotalCost, state.currency, { compact: true })}
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {isIntl
                  ? `Includes 20% FX/customs licensing fee. Progress: ${Math.min(intlProgress, INTL_HUB_MIN_DELIVERIES)}/${INTL_HUB_MIN_DELIVERIES} international deliveries into ${city.country}.`
                  : `Unlocks +3 fleet parking slots, -15% turnaround time, and steady ${city.name} contracts.`}
              </p>
              {isIntl && !intlUnlockedForBuy && (
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-500"
                    style={{ width: `${Math.min(100, Math.round((intlProgress / INTL_HUB_MIN_DELIVERIES) * 100))}%` }}
                  />
                </div>
              )}
              <button
                type="button"
                onClick={() => onBuyHub(city.id)}
                disabled={!intlUnlockedForBuy || state.cashInr < hubTotalCost}
                className="w-full min-h-[42px] px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {!intlUnlockedForBuy
                  ? `Need ${INTL_HUB_MIN_DELIVERIES - intlProgress} more deliveries`
                  : isIntl
                  ? 'Buy International Hub'
                  : 'Buy L1 Warehouse'}
              </button>
            </>
          )}
        </div>

        {/* Parked Vehicles */}
        {parkedVehicles.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-400">
              Idle Vehicles Here ({parkedVehicles.length})
            </div>
            <div className="divide-y divide-slate-800/80 border-t border-b border-slate-800/80">
              {parkedVehicles.map((v) => {
                const spec = VEHICLE_MAP[v.catalogId];
                const awayFromHome = v.homeHubId !== city.id;
                return (
                  <div key={v.uid} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="text-slate-200 font-medium truncate">{spec?.name}</div>
                      <div className="text-slate-500 font-mono-num">
                        {v.registrationNo} · {Math.round(v.condition)}% cond.
                        {awayFromHome ? ` · Home ${CITY_MAP[v.homeHubId]?.name}` : ''}
                      </div>
                    </div>
                    {awayFromHome ? (
                      <button
                        type="button"
                        onClick={() => onRelocateVehicle(v.uid, v.homeHubId)}
                        title={`Return empty to ${CITY_MAP[v.homeHubId]?.name}`}
                        className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <CornerUpLeft className="w-3 h-3" />
                        Return
                      </button>
                    ) : (
                      <Truck className="w-4 h-4 text-emerald-400 shrink-0 ml-2" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Routes */}
        {activeHere.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-400">
              Active Trips ({activeHere.length})
            </div>
            <div className="space-y-2.5">
              {activeHere.map((t) => {
                const isTurn = t.phase === 'loading' || t.phase === 'unloading';
                const pct = isTurn
                  ? Math.min(
                      100,
                      Math.round(((t.phaseElapsedHours ?? 0) / Math.max(0.05, t.phaseDurationHours ?? 1)) * 100)
                    )
                  : Math.round((t.progressKm / Math.max(1, t.distanceKm)) * 100);
                const phaseText =
                  t.phase === 'loading'
                    ? `Loading (${formatDurationHours(Math.max(0, (t.phaseDurationHours ?? 0) - (t.phaseElapsedHours ?? 0)))})`
                    : t.phase === 'unloading'
                    ? `Unloading (${formatDurationHours(Math.max(0, (t.phaseDurationHours ?? 0) - (t.phaseElapsedHours ?? 0)))})`
                    : t.phase === 'pickup'
                    ? 'Pickup'
                    : t.phase === 'returning_empty'
                    ? 'Empty return'
                    : t.mode.toUpperCase();
                const barTone = isTurn
                  ? 'bg-amber-400'
                  : t.phase === 'pickup'
                  ? 'bg-sky-500'
                  : t.phase === 'returning_empty'
                  ? 'bg-slate-400'
                  : t.mode === 'air'
                  ? 'bg-sky-400'
                  : t.mode === 'sea'
                  ? 'bg-cyan-400'
                  : t.mode === 'rail'
                  ? 'bg-violet-400'
                  : t.kind === 'passenger'
                  ? 'bg-emerald-500'
                  : 'bg-amber-500';
                return (
                  <div key={t.id} className="text-xs space-y-1">
                    <div className="flex items-center justify-between text-slate-200">
                      <span className="truncate">
                        {CITY_MAP[t.originCityId]?.name} → {CITY_MAP[t.destinationCityId]?.name}
                        <span className="text-slate-500"> · {phaseText}</span>
                      </span>
                      <span className="font-mono-num text-amber-400 ml-2">{pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div className={`h-full rounded-full ${barTone}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Outbound Contracts */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-400">
              Outbound Contracts ({outboundContracts.length})
            </span>
            {inboundContracts.length > 0 && (
              <span className="text-slate-500">{inboundContracts.length} inbound</span>
            )}
          </div>
          {outboundContracts.length === 0 ? (
            <p className="text-xs text-slate-500">
              No outbound loads posted here right now. Open a hub to generate steady local contracts.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/80 border-t border-b border-slate-800/80">
              {outboundContracts.slice(0, 6).map((c) => {
                const demand = getRouteDemand({
                  originCityId: c.originCityId,
                  destCityId: c.destinationCityId,
                  mode: c.mode,
                  kind: c.kind,
                  simHours: state.simHours,
                  worldEvents: state.worldEvents,
                  activeTrips: state.activeTrips,
                  hubs: state.hubs,
                });
                const dLevel = c.routeDemandLevel ?? demand.level;
                const dMult = c.routeDemandMultiplier ?? demand.multiplier;
                return (
                <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-medium text-slate-200 truncate">
                      → {CITY_MAP[c.destinationCityId]?.name} · {c.cargo}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 font-mono-num">
                      <span>
                        {c.distanceKm} km · {c.kind === 'passenger' ? 'BUS' : c.mode.toUpperCase()} ({c.terminalType ?? getShortTerminalLabel(c.mode, c.kind)})
                      </span>
                      <span className={`px-1.5 py-0.5 rounded border text-[9px] font-sans font-semibold ${getRouteDemandBadgeClass(dLevel)}`}>
                        {dLevel} {dMult.toFixed(1)}×
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDispatchForContract(c.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-xs font-mono-num font-medium text-amber-400 flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
                  >
                    {formatMoney(c.payoutInr, state.currency, { compact: true })}
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Relocate an idle vehicle here */}
        {otherIdleVehicles.length > 0 && !isIntl && (
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-400">Relocate Idle Vehicle Here</div>
            <button
              type="button"
              onClick={() => onRelocateVehicle(otherIdleVehicles[0].uid, city.id)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-slate-700 hover:border-slate-500 text-xs text-slate-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5 text-sky-400" />
              Send {VEHICLE_MAP[otherIdleVehicles[0].catalogId]?.name} from {CITY_MAP[otherIdleVehicles[0].currentCityId]?.name}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
