import { ArrowRight, Camera, CloudRain, Flame, Fuel, Globe, Leaf, Route, ShieldAlert, Star, TrendingUp, Zap } from 'lucide-react';
import { CITY_MAP, INDIAN_CITIES } from '../data/cities';
import { VEHICLE_CATEGORIES, VEHICLE_MAP, getCompanyLevel } from '../data/vehicles';
import { MILESTONES } from '../data/contracts';
import { GameState, NavTab } from '../types/game';
import {
  EMERGENCY_FUEL_CREDIT_INR,
  calculateNetWorthInr,
  canVehicleTakeContract,
  getTotalFleetCapacity,
} from '../engine/simulation';
import { formatDurationHours, formatFuelRate, formatKm, formatMoney, formatSimClock, formatStars } from '../utils/format';

interface Props {
  state: GameState;
  onNavigate: (tab: NavTab) => void;
  onOpenInternational: () => void;
  onOpenSnapshot: () => void;
  onTakeEmergencyCredit: () => void;
  onInspectCity: (cityId: string) => void;
  onOpenDispatch: (contractId: string) => void;
}

export function DashboardView({
  state,
  onNavigate,
  onOpenInternational,
  onOpenSnapshot,
  onTakeEmergencyCredit,
  onInspectCity,
  onOpenDispatch,
}: Props) {
  const netWorth = calculateNetWorthInr(state);
  const fleetCap = getTotalFleetCapacity(state);
  const clock = formatSimClock(state.simHours);
  const evCount = state.vehicles.filter((v) => VEHICLE_MAP[v.catalogId]?.isEv).length;
  const evPct = state.vehicles.length > 0 ? Math.round((evCount / state.vehicles.length) * 100) : 0;
  const totalExpenses =
    state.totals.fuelInr +
    state.totals.tollsInr +
    state.totals.wagesInr +
    state.totals.maintenanceInr +
    state.totals.eventsInr +
    state.totals.interestInr +
    (state.totals.customsInr ?? 0) +
    (state.totals.eWayBillInr ?? 0);
  const netProfit = state.totals.revenueInr - totalExpenses;
  const operatingMarginPct =
    state.totals.revenueInr > 0 ? Math.round((netProfit / state.totals.revenueInr) * 100) : 0;
  const onTimePct =
    state.totals.tripsCompleted > 0
      ? Math.round((state.totals.tripsOnTime / state.totals.tripsCompleted) * 100)
      : 100;

  const totalDebt = state.loans.reduce((s, l) => s + l.remainingInr, 0);
  const lowConditionVehicles = state.vehicles.filter((v) => v.condition < 35);
  const idleVehicles = state.vehicles.filter((v) => v.status === 'idle');
  const activeCount = state.vehicles.filter((v) => v.status !== 'idle' && v.status !== 'breakdown').length;
  const utilizationPct = state.vehicles.length > 0 ? Math.round((activeCount / state.vehicles.length) * 100) : 0;
  const hqCity = CITY_MAP[state.hqCityId];
  const levelInfo = getCompanyLevel(netWorth);
  const nextUnlockCat = VEHICLE_CATEGORIES.find((c) => c.unlockNetWorthInr > netWorth) ?? null;
  const levelProgressPct = levelInfo.nextThresholdInr
    ? Math.min(100, Math.max(2, Math.round((netWorth / levelInfo.nextThresholdInr) * 100)))
    : 100;

  const canTakeEmergencyCredit =
    state.cashInr < 120000 && state.emergencyFuelCreditCooldownDay <= clock.day;
  const intlUnlocked =
    state.international.unlockedModes.air ||
    state.international.unlockedModes.sea ||
    state.international.unlockedModes.rail;

  const todayEntries = state.ledger.filter((e) => e.day === clock.day);
  const todayRev = todayEntries.filter((e) => e.category === 'revenue').reduce((s, e) => s + e.amountInr, 0);
  const todayExp = todayEntries
    .filter((e) =>
      ['fuel', 'tolls', 'wages', 'maintenance', 'events', 'interest', 'customs', 'permit'].includes(e.category)
    )
    .reduce((s, e) => s + Math.abs(e.amountInr), 0);

  const chartSeries = [
    ...state.dailyHistory.filter((d) => d.day !== clock.day),
    { day: clock.day, revenue: todayRev, expenses: todayExp, net: todayRev - todayExp },
  ].slice(-10);
  const maxChartVal = Math.max(10000, ...chartSeries.map((d) => Math.max(d.revenue, d.expenses)));

  const quickContracts = [...state.contracts]
    .sort((a, b) => {
      const aEligible = idleVehicles.some((v) => canVehicleTakeContract(v, a, state.hubs).ok);
      const bEligible = idleVehicles.some((v) => canVehicleTakeContract(v, b, state.hubs).ok);
      if (aEligible !== bEligible) return aEligible ? -1 : 1;
      return b.surgeMultiplier - a.surgeMultiplier || b.payoutInr - a.payoutInr;
    })
    .slice(0, 4);

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6 pb-24 lg:pb-8">
      {/* Top Headline Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">
            Operations Overview
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            HQ {hqCity?.name} · {state.hubs.filter((h) => !h.isInternational).length}/{INDIAN_CITIES.length} India hubs · {clock.season} · Diesel {formatFuelRate(state.fuelPricesInr.diesel, state.currency, 'L')} · EV {formatFuelRate(state.fuelPricesInr.ev, state.currency, 'kWh')}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSnapshot}
            className="min-h-[42px] px-3 rounded-xl bg-[#111827] border border-slate-700 hover:border-amber-500/60 text-slate-200 hover:text-amber-300 text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            Snapshot
          </button>
          {state.vehicles.length === 0 ? (
            <button
              type="button"
              onClick={() => onNavigate('fleet')}
              className="min-h-[42px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              Buy First Vehicle
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('market')}
              className="min-h-[42px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              Dispatch Contracts
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Emergency Fuel Credit Recovery Banner */}
      {canTakeEmergencyCredit && (
        <div className="p-4 rounded-2xl bg-amber-500/12 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <Fuel className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-amber-100">
              <div className="font-semibold text-amber-300">Low Working Capital Safety Net</div>
              <p className="text-xs text-slate-300 mt-0.5">
                Claim a capped Emergency Fuel Credit of {formatMoney(EMERGENCY_FUEL_CREDIT_INR, state.currency)} to keep your fleet moving and recover cash flow.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onTakeEmergencyCredit}
            className="min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            Claim Fuel Credit
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
          <div className="text-xs text-slate-400">Cash Balance</div>
          <div className={`font-mono-num text-xl sm:text-2xl font-semibold mt-1 ${state.cashInr < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {formatMoney(state.cashInr, state.currency, { compact: true })}
          </div>
          <div className="text-xs text-slate-500 mt-1 font-mono-num">
            {totalDebt > 0 ? `Debt ${formatMoney(totalDebt, state.currency, { compact: true })}` : 'Zero bank debt'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
          <div className="text-xs text-slate-400">Net Worth</div>
          <div className="font-mono-num text-xl sm:text-2xl font-semibold text-white mt-1">
            {formatMoney(netWorth, state.currency, { compact: true })}
          </div>
          <div className={`text-xs mt-1 font-mono-num ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            Margin {operatingMarginPct}% · {formatMoney(netProfit, state.currency, { compact: true, signed: true })}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
          <div className="text-xs text-slate-400">Fleet Utilization</div>
          <div className="font-mono-num text-xl sm:text-2xl font-semibold text-white mt-1">
            {utilizationPct}%
            <span className="text-sm font-normal text-slate-500 ml-1.5">
              {state.vehicles.length}/{fleetCap}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {activeCount} active · {idleVehicles.length} idle
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
          <div className="text-xs text-slate-400">Service Rating</div>
          <div className="font-mono-num text-xl sm:text-2xl font-semibold text-amber-400 mt-1 flex items-center gap-1.5">
            <span>{formatStars(state.reputation)}</span>
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
          </div>
          <div className="text-xs text-slate-500 mt-1 font-mono-num">
            {onTimePct}% on-time · {formatKm(state.totals.totalKmDriven)}
          </div>
        </div>
      </div>

      {/* Company Level & International Readiness Link */}
      <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1.5 flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-white">
              Level {levelInfo.level} · {levelInfo.title}
            </span>
            <span className="font-mono-num text-amber-400">
              {nextUnlockCat
                ? `Next: ${nextUnlockCat.shortLabel} at ${formatMoney(nextUnlockCat.unlockNetWorthInr, state.currency, { compact: true })}`
                : intlUnlocked
                ? 'Global trade division active'
                : 'Ready for International Checklist'}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-500 transition-all duration-300"
              style={{ width: `${levelProgressPct}%` }}
            />
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1 text-xs font-mono-num text-emerald-400">
            <Leaf className="w-3.5 h-3.5" />
            {evPct}% EV · {state.esg.carbonCredits.toFixed(1)} cr
          </span>
          <button
            type="button"
            onClick={onOpenInternational}
            className="text-xs font-medium text-sky-400 hover:text-sky-300 flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            {intlUnlocked ? 'Global Hub' : 'Intl Checklist'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('fleet')}
            className="text-xs font-medium text-amber-400 hover:text-amber-300 whitespace-nowrap cursor-pointer"
          >
            Dealership
          </button>
        </div>
      </div>

      {/* Onboarding banner on Day 1 */}
      {state.vehicles.length === 0 && (
        <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-amber-300">
              Start your fleet in {hqCity?.name}
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl">
              You have {formatMoney(state.cashInr, state.currency)} in working capital. Purchase a Piaggio Ape, Mahindra Treo EV, or Tata Ace Gold to start running guaranteed local contracts around {hqCity?.name}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('fleet')}
            className="min-h-[44px] px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Dealership
          </button>
        </div>
      )}

      {/* Maintenance warning */}
      {lowConditionVehicles.length > 0 && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
            <div className="text-sm text-rose-100 truncate">
              {lowConditionVehicles.length} {lowConditionVehicles.length === 1 ? 'vehicle needs' : 'vehicles need'} servicing (under 35% condition — elevated breakdown risk).
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('fleet')}
            className="text-xs font-medium text-rose-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Service Fleet
          </button>
        </div>
      )}

      {/* Active Dynamic World Events */}
      {state.worldEvents.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="font-display text-base font-semibold text-white">Active Market &amp; Weather Conditions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {state.worldEvents.map((ev) => {
              const hrsLeft = Math.max(0.5, ev.expiresAtHours - state.simHours);
              const Icon =
                ev.type === 'festival'
                  ? Flame
                  : ev.type === 'monsoon' || ev.type === 'airspace_hold'
                  ? CloudRain
                  : ev.type === 'fuel'
                  ? Fuel
                  : TrendingUp;
              const tone =
                ev.type === 'festival'
                  ? 'text-emerald-400'
                  : ev.type === 'monsoon' || ev.type === 'airspace_hold' || ev.type === 'port_congestion'
                  ? 'text-sky-400'
                  : 'text-amber-400';
              return (
                <div key={ev.id} className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`flex items-center gap-2 text-sm font-medium ${tone}`}>
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{ev.title}</span>
                    </span>
                    <span className="text-xs font-mono-num text-slate-500 shrink-0">
                      {formatDurationHours(hrsLeft)} left
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{ev.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Main 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Live Active Trips */}
          <section className="bg-[#111827] border border-slate-800/90 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">
                Active Trips ({state.activeTrips.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="text-xs font-medium text-amber-400 hover:text-amber-300 cursor-pointer"
              >
                Open Live Map
              </button>
            </div>
            {state.activeTrips.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Route className="w-7 h-7 text-slate-600 mx-auto" />
                <div className="text-sm text-slate-300">No vehicles on route</div>
                <p className="text-xs text-slate-500">
                  Assign an idle vehicle to a freight or passenger contract to start generating cash flow.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/70">
                {state.activeTrips.map((trip) => {
                  const orig = CITY_MAP[trip.originCityId];
                  const dest = CITY_MAP[trip.destinationCityId];
                  const vehicle = state.vehicles.find((v) => v.uid === trip.vehicleUid);
                  const spec = vehicle ? VEHICLE_MAP[vehicle.catalogId] : null;
                  const isTurn =
                    trip.phase === 'loading' ||
                    trip.phase === 'unloading' ||
                    trip.phase === 'charging' ||
                    trip.phase === 'resting';
                  const pct = isTurn
                    ? Math.min(
                        100,
                        Math.round(((trip.phaseElapsedHours ?? 0) / Math.max(0.05, trip.phaseDurationHours ?? 1)) * 100)
                      )
                    : Math.min(100, Math.round((trip.progressKm / Math.max(1, trip.distanceKm)) * 100));
                  const remKm = Math.max(0, trip.distanceKm - trip.progressKm);
                  const etaH = isTurn
                    ? Math.max(0, (trip.phaseDurationHours ?? 0) - (trip.phaseElapsedHours ?? 0))
                    : trip.currentSpeedKmh > 0
                    ? remKm / trip.currentSpeedKmh
                    : 0;
                  const isLateRisk = !isTurn && state.simHours + etaH > trip.deadlineAtHours;

                  const phaseLabel =
                    trip.phase === 'charging'
                      ? 'EV Charging'
                      : trip.phase === 'resting'
                      ? 'Rest Stop'
                      : trip.phase === 'loading'
                      ? 'Loading'
                      : trip.phase === 'unloading'
                      ? 'Unloading'
                      : trip.phase === 'pickup'
                      ? 'Pickup Leg'
                      : trip.phase === 'returning_empty'
                      ? 'Returning Empty'
                      : 'Cargo Leg';
                  const barTone = trip.breakdownPaused
                    ? 'bg-rose-500'
                    : trip.phase === 'charging'
                    ? 'bg-emerald-400'
                    : trip.phase === 'resting'
                    ? 'bg-indigo-400'
                    : isTurn
                    ? 'bg-amber-300'
                    : trip.phase === 'pickup'
                    ? 'bg-sky-500'
                    : trip.phase === 'returning_empty'
                    ? 'bg-slate-400'
                    : trip.mode === 'air'
                    ? 'bg-sky-400'
                    : trip.mode === 'sea'
                    ? 'bg-cyan-400'
                    : trip.mode === 'rail'
                    ? 'bg-violet-400'
                    : trip.kind === 'passenger'
                    ? 'bg-emerald-500'
                    : 'bg-amber-500';

                  return (
                    <div key={trip.id} className="px-5 py-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onInspectCity(trip.destinationCityId)}
                            className="text-sm font-medium text-white hover:text-amber-400 transition-colors text-left cursor-pointer flex items-center gap-1.5 flex-wrap"
                          >
                            <span>
                              {orig?.name} → {dest?.name}
                            </span>
                            {trip.isExpressSla && <Zap className="w-3.5 h-3.5 text-amber-300" />}
                          </button>
                          <div className="text-xs text-slate-400 mt-0.5 truncate">
                            {spec?.name ?? 'Vehicle'} · {trip.mode.toUpperCase()} · {phaseLabel} · {trip.highway}
                            {trip.weatherPenalty > 0 ? ' · Delay' : ''}
                            {trip.breakdownPaused ? ' · Breakdown' : ''}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono-num text-sm font-medium text-emerald-400">
                            {trip.phase === 'returning_empty'
                              ? 'Empty'
                              : trip.payoutInr > 0
                              ? formatMoney(trip.payoutInr, state.currency, { compact: true })
                              : 'Relocate'}
                          </div>
                          <div className={`text-xs font-mono-num ${trip.breakdownPaused || isLateRisk ? 'text-rose-400' : 'text-slate-400'}`}>
                            {trip.breakdownPaused ? 'Paused' : `${isTurn ? phaseLabel : 'ETA'} ${formatDurationHours(etaH)}`}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-150 ${barTone}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-xs text-slate-400 w-24 text-right shrink-0">
                          {isTurn ? `${pct}% done` : `${Math.round(trip.progressKm)}/${trip.distanceKm} km`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Daily Cash Flow Bar Chart */}
          <section className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-white">Daily Revenue vs. Expenses</h2>
              <div className="flex items-center gap-3 text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-emerald-500 inline-block" />
                  Revenue
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-amber-500/80 inline-block" />
                  Expenses
                </span>
              </div>
            </div>

            <div className="h-36 flex items-end gap-2 sm:gap-3 pt-2">
              {chartSeries.map((d) => {
                const revH = Math.max(d.revenue > 0 ? 6 : 2, Math.round((d.revenue / maxChartVal) * 100));
                const expH = Math.max(d.expenses > 0 ? 6 : 2, Math.round((d.expenses / maxChartVal) * 100));
                return (
                  <div key={d.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 flex-1">
                      <div
                        title={`Day ${d.day} Revenue: ${formatMoney(d.revenue, state.currency)}`}
                        className="flex-1 max-w-[14px] rounded-t bg-emerald-500/90 transition-all duration-300"
                        style={{ height: `${revH}%` }}
                      />
                      <div
                        title={`Day ${d.day} Expenses: ${formatMoney(d.expenses, state.currency)}`}
                        className="flex-1 max-w-[14px] rounded-t bg-amber-500/75 transition-all duration-300"
                        style={{ height: `${expH}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono-num text-slate-500">D{d.day}</span>
                  </div>
                );
              })}
            </div>
            <div className="hidden lg:flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-800/70">
              <span>Shortcuts: Space (pause/resume) · 1–4 (speed 1x/2x/5x/10x)</span>
              <span className="font-mono-num">
                {state.totals.tripsCompleted} deliveries · {state.totals.totalPaxCarried} pax · {state.totals.totalTonnesCarried.toFixed(1)}t hauled
              </span>
            </div>
          </section>
        </div>

        {/* Right column */}
        <div className="lg:col-span-5 space-y-5">
          <section className="bg-[#111827] border border-slate-800/90 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">Top Contracts</h2>
              <button
                type="button"
                onClick={() => onNavigate('market')}
                className="text-xs font-medium text-amber-400 hover:text-amber-300 cursor-pointer"
              >
                View all ({state.contracts.length})
              </button>
            </div>
            <div className="divide-y divide-slate-800/70">
              {quickContracts.map((c) => (
                <div key={c.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-100 truncate flex items-center gap-1">
                      <span>{CITY_MAP[c.originCityId]?.name} → {CITY_MAP[c.destinationCityId]?.name}</span>
                      {c.isExpressSla && <Zap className="w-3 h-3 text-amber-300 shrink-0" />}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5 truncate">
                      {c.mode.toUpperCase()} · {c.cargo} · {c.distanceKm} km
                      {c.isInternational ? ' · INTL' : ''}
                      {c.surgeMultiplier > 1 ? ` · ${c.surgeMultiplier}×` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDispatch(c.id)}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-xs font-mono-num font-semibold text-amber-400 transition-colors shrink-0 cursor-pointer"
                  >
                    {formatMoney(c.payoutInr, state.currency, { compact: true })}
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-[#111827] border border-slate-800/90 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">Company Milestones</h2>
              <span className="text-xs font-mono-num text-slate-400">
                {state.milestonesUnlocked.length}/{MILESTONES.length}
              </span>
            </div>
            <div className="divide-y divide-slate-800/70 max-h-64 overflow-y-auto">
              {MILESTONES.slice(0, 8).map((m) => {
                const done = state.milestonesUnlocked.includes(m.id);
                return (
                  <div key={m.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className={`text-sm font-medium ${done ? 'text-emerald-400' : 'text-slate-300'}`}>
                        {m.title}
                      </div>
                      <div className="text-xs text-slate-500 truncate">{m.description}</div>
                    </div>
                    <span className={`text-xs font-medium shrink-0 ${done ? 'text-emerald-400' : 'text-slate-500'}`}>
                      {done ? 'Done' : 'Locked'}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
