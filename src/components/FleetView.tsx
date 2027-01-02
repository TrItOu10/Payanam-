import { useMemo, useState } from 'react';
import { ArrowLeftRight, BatteryCharging, CalendarClock, Clock, CornerUpLeft, Globe, Lock, MapPin, Navigation, Scale, Search, ShoppingBag, Trash2, Truck, UserCheck, Wrench, X } from 'lucide-react';
import {
  CATEGORY_META_MAP,
  VEHICLE_CATALOG,
  VEHICLE_CATEGORIES,
  VEHICLE_MAP,
  getCompanyLevel,
  isCategoryUnlocked,
} from '../data/vehicles';
import { CITY_MAP } from '../data/cities';
import { FuelType, GameState, ReturnPolicy, VehicleCategory, VehicleStatus } from '../types/game';
import {
  calculateNetWorthInr,
  getHubSlotUsage,
  getServiceCostInr,
  getTotalFleetCapacity,
  getVehicleProfitability,
  getVehicleResaleValueInr,
} from '../engine/simulation';
import { formatDurationHours, formatKm, formatMoney } from '../utils/format';
import { VehicleSilhouette } from './VehicleSilhouette';
import { RelocateVehicleModal } from './RelocateVehicleModal';
import { BusScheduleModal } from './BusScheduleModal';
import { CompareVehiclesModal } from './CompareVehiclesModal';

interface Props {
  state: GameState;
  onBuyVehicle: (catalogId: string, deployCityId: string) => void;
  onSellVehicle: (vehicleUid: string) => void;
  onServiceVehicle: (vehicleUid: string) => void;
  onServiceAllIdle: () => void;
  onReturnEmpty: (vehicleUid: string, homeHubId: string) => void;
  onRelocateVehicle: (vehicleUid: string, destCityId: string, reassignHomeHub: boolean) => void;
  onSaveBusSchedule: (params: {
    vehicleUid: string;
    originCityId: string;
    stopCityId?: string;
    destinationCityId: string;
    departureHour: number;
    enabled: boolean;
  }) => void;
  onDeleteBusSchedule: (vehicleUid: string) => void;
  onSetReturnPolicy: (vehicleUid: string, policy: ReturnPolicy) => void;
  onClearQueuedContract: (vehicleUid: string) => void;
  onSwapReliefDriver: (vehicleUid: string) => void;
  onQuickDispatchFromCity: (cityId: string) => void;
  onNavigateToMap: (cityId: string) => void;
}

type FleetFilter = 'all' | 'idle' | 'active' | 'low_cond';
type FleetSort = 'condition' | 'profit' | 'revenue' | 'name';

function fuelUnitLabel(fuelType: FuelType): string {
  if (fuelType === 'ev' || fuelType === 'electric_rail') return 'kWh';
  return 'L';
}

function formatFuelType(fuelType: FuelType): string {
  if (fuelType === 'electric_rail') return 'ELEC RAIL';
  if (fuelType === 'marine_fuel') return 'MARINE FUEL';
  if (fuelType === 'atf') return 'JET ATF';
  return fuelType.toUpperCase();
}

function getStatusMeta(status: VehicleStatus): { label: string; colorClass: string } {
  switch (status) {
    case 'idle':
      return { label: 'IDLE', colorClass: 'text-emerald-400' };
    case 'loading':
      return { label: 'LOADING', colorClass: 'text-amber-300' };
    case 'en_route_to_pickup':
      return { label: 'EN ROUTE TO PICKUP', colorClass: 'text-sky-400' };
    case 'en_route_with_cargo':
      return { label: 'EN ROUTE WITH CARGO', colorClass: 'text-amber-400' };
    case 'unloading':
      return { label: 'UNLOADING', colorClass: 'text-amber-300' };
    case 'returning_empty':
      return { label: 'RETURNING EMPTY', colorClass: 'text-slate-300' };
    case 'charging':
      return { label: 'CHARGING EV', colorClass: 'text-emerald-400' };
    case 'resting':
      return { label: 'DRIVER RESTING', colorClass: 'text-indigo-300' };
    case 'breakdown':
      return { label: 'BREAKDOWN', colorClass: 'text-rose-400' };
  }
}

export function FleetView({
  state,
  onBuyVehicle,
  onSellVehicle,
  onServiceVehicle,
  onServiceAllIdle,
  onReturnEmpty,
  onRelocateVehicle,
  onSaveBusSchedule,
  onDeleteBusSchedule,
  onSetReturnPolicy,
  onClearQueuedContract,
  onSwapReliefDriver,
  onQuickDispatchFromCity,
  onNavigateToMap,
}: Props) {
  const [tab, setTab] = useState<'owned' | 'dealer'>(state.vehicles.length === 0 ? 'dealer' : 'owned');
  const [categoryFilter, setCategoryFilter] = useState<VehicleCategory | 'all'>('all');
  const [affordableOnly, setAffordableOnly] = useState(false);
  const [dealerSearch, setDealerSearch] = useState('');
  const [deployCityId, setDeployCityId] = useState<string>(state.hqCityId);
  const [confirmSellUid, setConfirmSellUid] = useState<string | null>(null);
  const [fleetFilter, setFleetFilter] = useState<FleetFilter>('all');
  const [fleetSort, setFleetSort] = useState<FleetSort>('profit');
  const [relocateUid, setRelocateUid] = useState<string | null>(null);
  const [scheduleBusUid, setScheduleBusUid] = useState<string | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareLeftId, setCompareLeftId] = useState<string>(VEHICLE_CATALOG[0]?.id ?? '');
  const [compareRightId, setCompareRightId] = useState<string>(VEHICLE_CATALOG[1]?.id ?? VEHICLE_CATALOG[0]?.id ?? '');

  const fleetCap = getTotalFleetCapacity(state);
  const netWorth = calculateNetWorthInr(state);
  const levelInfo = getCompanyLevel(netWorth);
  const activeHubId = state.hubs.some((h) => h.cityId === deployCityId) ? deployCityId : state.hqCityId;
  const activeHubSlots = getHubSlotUsage(state, activeHubId);
  const anyHubHasFreeSlot = state.hubs.some((h) => getHubSlotUsage(state, h.cityId).free > 0);

  const serviceAllCost = useMemo(() => {
    return state.vehicles
      .filter((v) => v.status === 'idle' && v.condition < 96)
      .reduce((s, v) => s + getServiceCostInr(v), 0);
  }, [state.vehicles]);

  const filteredOwned = useMemo(() => {
    const list = state.vehicles.filter((v) => {
      if (fleetFilter === 'idle') return v.status === 'idle';
      if (fleetFilter === 'active') return v.status !== 'idle' && v.status !== 'breakdown';
      if (fleetFilter === 'low_cond') return v.condition < 50;
      return true;
    });
    return [...list].sort((a, b) => {
      if (fleetSort === 'condition') return a.condition - b.condition;
      if (fleetSort === 'profit') {
        const pa = getVehicleProfitability(a, state.simHours).netProfitInr;
        const pb = getVehicleProfitability(b, state.simHours).netProfitInr;
        return pb - pa;
      }
      if (fleetSort === 'revenue') return b.totalRevenueInr - a.totalRevenueInr;
      const na = VEHICLE_MAP[a.catalogId]?.name ?? a.nickname;
      const nb = VEHICLE_MAP[b.catalogId]?.name ?? b.nickname;
      return na.localeCompare(nb);
    });
  }, [state.vehicles, state.simHours, fleetFilter, fleetSort]);

  const filteredCatalog = useMemo(() => {
    const q = dealerSearch.trim().toLowerCase();
    return VEHICLE_CATALOG.filter((v) => {
      if (categoryFilter !== 'all' && v.category !== categoryFilter) return false;
      if (affordableOnly && (state.cashInr < v.priceInr || !isCategoryUnlocked(v.category, netWorth))) {
        return false;
      }
      if (q) {
        const hay = `${v.name} ${v.brand} ${v.shortDesc} ${v.fuelType} ${v.mode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, affordableOnly, dealerSearch, state.cashInr, netWorth]);

  const selectedCatMeta = categoryFilter !== 'all' ? CATEGORY_META_MAP[categoryFilter] : null;
  const selectedCatLocked = selectedCatMeta && !isCategoryUnlocked(selectedCatMeta.id, netWorth);
  const progressToNextPct = levelInfo.nextThresholdInr
    ? Math.min(100, Math.max(2, Math.round((netWorth / levelInfo.nextThresholdInr) * 100)))
    : 100;

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5 pb-24 lg:pb-8">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">Fleet &amp; Dealership</h1>
          <p className="text-sm text-slate-400 mt-0.5 font-mono-num">
            {state.vehicles.length} / {fleetCap} slots · Lv.{levelInfo.level} {levelInfo.title} · Cash{' '}
            {formatMoney(state.cashInr, state.currency, { compact: true })}
          </p>
        </div>

        <div className="flex items-center p-1 rounded-xl bg-[#111827] border border-slate-800 w-fit">
          <button
            type="button"
            onClick={() => setTab('owned')}
            className={`min-h-[38px] px-4 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'owned' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Truck className="w-4 h-4" />
            My Fleet ({state.vehicles.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('dealer')}
            className={`min-h-[38px] px-4 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'dealer' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            Dealership ({VEHICLE_CATALOG.length})
          </button>
        </div>
      </div>

      {/* OWNED FLEET TAB */}
      {tab === 'owned' && (
        <>
          {state.vehicles.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[#111827] border border-slate-800/90 text-center space-y-3">
              <Truck className="w-9 h-9 text-slate-600 mx-auto" />
              <h2 className="font-display text-lg font-semibold text-white">Your yard is empty</h2>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Start with a Piaggio Ape Xtra, Mahindra Treo Zor EV, or Tata Ace Gold to begin hauling contracts.
              </p>
              <button
                type="button"
                onClick={() => setTab('dealer')}
                className="min-h-[44px] px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
              >
                Browse Vehicles
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Fleet toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {[
                    { id: 'all' as FleetFilter, label: 'All' },
                    { id: 'idle' as FleetFilter, label: 'Idle' },
                    { id: 'active' as FleetFilter, label: 'In Transit / Loading' },
                    { id: 'low_cond' as FleetFilter, label: 'Needs Service' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFleetFilter(f.id)}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                        fleetFilter === f.id
                          ? 'bg-slate-100 text-slate-950 font-semibold'
                          : 'bg-[#111827] text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={fleetSort}
                    onChange={(e) => setFleetSort(e.target.value as FleetSort)}
                    aria-label="Sort fleet"
                    className="h-9 px-3 rounded-lg bg-[#111827] border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  >
                    <option value="profit">Sort: Net Profit</option>
                    <option value="revenue">Sort: Top Revenue</option>
                    <option value="condition">Sort: Lowest Cond.</option>
                    <option value="name">Sort: Model Name</option>
                  </select>
                  {serviceAllCost > 0 && (
                    <button
                      type="button"
                      onClick={onServiceAllIdle}
                      disabled={state.cashInr < serviceAllCost}
                      className="min-h-[36px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium text-emerald-300 flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      Service All ({formatMoney(serviceAllCost, state.currency, { compact: true })})
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredOwned.map((v) => {
                  const spec = VEHICLE_MAP[v.catalogId];
                  if (!spec) return null;
                  const city = CITY_MAP[v.currentCityId];
                  const homeHub = CITY_MAP[v.homeHubId];
                  const awayFromHome = v.currentCityId !== v.homeHubId;
                  const serviceCost = getServiceCostInr(v);
                  const trip = state.activeTrips.find((t) => t.id === v.activeTripId);
                  const queuedContract = v.queuedContractId
                    ? state.contracts.find((c) => c.id === v.queuedContractId)
                    : null;
                  const statusMeta = getStatusMeta(v.status);
                  const profitStats = getVehicleProfitability(v, state.simHours);
                  const condColor =
                    v.condition < 35 ? 'text-rose-400' : v.condition < 65 ? 'text-amber-400' : 'text-emerald-400';
                  const barColor =
                    v.condition < 35 ? 'bg-rose-500' : v.condition < 65 ? 'bg-amber-500' : 'bg-emerald-500';
                  const resale = getVehicleResaleValueInr(v, state.simHours);
                  const fatigue = Math.round(v.driver.fatigue ?? 0);
                  const fatigueColor = fatigue > 85 ? 'text-rose-400' : fatigue > 60 ? 'text-amber-400' : 'text-sky-300';
                  const currentHubObj = state.hubs.find((h) => h.cityId === v.currentCityId);
                  const canSwapRelief = v.status === 'idle' && fatigue > 20 && currentHubObj && currentHubObj.level >= 2;
                  const intlTag = spec.isLongHaulJet
                    ? 'Long-Haul Jet'
                    : spec.isOceanVessel
                    ? 'Ocean Vessel'
                    : spec.isCrossBorderRake
                    ? 'Cross-Border Rake'
                    : null;
                  const specialtyTag =
                    spec.specialty === 'reefer'
                      ? 'Reefer'
                      : spec.specialty === 'tanker'
                      ? 'Tanker'
                      : spec.specialty === 'flatbed'
                      ? 'Flatbed'
                      : spec.specialty === 'ev_van'
                      ? 'EV Van'
                      : null;
                  const busSchedule =
                    spec.category === 'bus'
                      ? (state.busSchedules ?? []).find((s) => s.vehicleUid === v.uid)
                      : undefined;
                  const homeHubIdResolved = v.hubId || v.homeHubId;
                  const homeHubSlots = getHubSlotUsage(state, homeHubIdResolved);
                  const etaHours =
                    trip && trip.phase !== 'loading' && trip.phase !== 'unloading'
                      ? Math.max(0.1, (trip.distanceKm - trip.progressKm) / Math.max(15, trip.currentSpeedKmh || spec.speedKmh))
                      : 0;

                  return (
                    <div
                      key={v.uid}
                      className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="font-display text-base font-semibold text-white truncate">
                              {spec.name}
                            </h3>
                            <div className="text-xs text-slate-400 font-mono-num mt-0.5">
                              {v.registrationNo} · {spec.mode.toUpperCase()}
                              {intlTag ? ` · ${intlTag}` : ''}
                              {specialtyTag ? ` · ${specialtyTag}` : ''} ·{' '}
                              {spec.capacityPax > 0 ? `${spec.capacityPax} seats` : `${(spec.capacityKg / 1000).toFixed(spec.capacityKg >= 10000 ? 0 : 2)}t`}
                            </div>
                          </div>
                          <VehicleSilhouette
                            category={spec.category}
                            specialty={spec.specialty}
                            catalogId={spec.id}
                            fuelType={spec.fuelType}
                            className="w-20 h-11 shrink-0"
                          />
                        </div>

                        {/* Live Profitability Analytics Strip */}
                        <div className="grid grid-cols-4 gap-2 pt-2.5 pb-2.5 border-t border-b border-slate-800/70 text-[11px] font-mono-num">
                          <div>
                            <div className="text-slate-500 font-sans">Net Profit</div>
                            <div className={`font-semibold mt-0.5 ${profitStats.netProfitInr >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {formatMoney(profitStats.netProfitInr, state.currency, { compact: true, signed: true })}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 font-sans">Revenue</div>
                            <div className="text-slate-200 mt-0.5">
                              {formatMoney(profitStats.revenueInr, state.currency, { compact: true })}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 font-sans">Cost/km</div>
                            <div className="text-slate-200 mt-0.5">
                              {profitStats.costPerKmInr > 0
                                ? formatMoney(profitStats.costPerKmInr, state.currency)
                                : '—'}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 font-sans">Utilization</div>
                            <div className="text-amber-400 mt-0.5">{profitStats.utilizationPct}%</div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                          <div>
                            <span className="text-slate-500">Status</span>
                            <div className={`font-medium mt-0.5 ${statusMeta.colorClass}`}>
                              {statusMeta.label}
                              {trip && (trip.phase === 'loading' || trip.phase === 'unloading') && (
                                <span className="block text-[11px] text-slate-400 font-mono-num font-normal">
                                  {formatDurationHours(
                                    Math.max(0, (trip.phaseDurationHours ?? 0) - (trip.phaseElapsedHours ?? 0))
                                  )}{' '}
                                  left
                                </span>
                              )}
                              {trip &&
                                trip.phase !== 'loading' &&
                                trip.phase !== 'unloading' &&
                                v.status !== 'idle' &&
                                v.status !== 'breakdown' && (
                                  <span className="block text-[11px] text-slate-300 font-normal truncate font-mono-num">
                                    In Transit: {CITY_MAP[trip.originCityId]?.name} → {CITY_MAP[trip.destinationCityId]?.name} · ETA {formatDurationHours(etaHours)}
                                  </span>
                                )}
                            </div>
                          </div>
                          <div>
                            <span className="text-slate-500">Location / Home Hub</span>
                            <button
                              type="button"
                              onClick={() => onNavigateToMap(v.currentCityId)}
                              className="flex items-center gap-1 font-medium text-slate-200 hover:text-amber-400 mt-0.5 cursor-pointer"
                            >
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span className="truncate">
                                {trip && trip.phase !== 'loading' && trip.phase !== 'unloading' && v.status !== 'idle' && v.status !== 'breakdown'
                                  ? `${CITY_MAP[trip.originCityId]?.name} → ${CITY_MAP[trip.destinationCityId]?.name}`
                                  : city?.name}
                              </span>
                            </button>
                            <div className="text-[11px] text-slate-500 truncate font-mono-num">
                              {awayFromHome ? `Home: ${homeHub?.name}` : 'Parked at home'} · {homeHubSlots.used}/{homeHubSlots.capacity} slots
                            </div>
                          </div>
                        </div>

                        {/* Bus Daily Timetable Summary */}
                        {busSchedule && (
                          <div className="flex flex-col gap-0.5 text-[11px] text-emerald-300 pt-1.5 border-t border-slate-800/60">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">
                                  {busSchedule.enabled ? 'Daily' : 'Paused'} {String(busSchedule.departureHour).padStart(2, '0')}:00 ·{' '}
                                  {CITY_MAP[busSchedule.originCityId]?.name}
                                  {busSchedule.stopCityId ? ` → ${CITY_MAP[busSchedule.stopCityId]?.name}` : ''} →{' '}
                                  {CITY_MAP[busSchedule.destinationCityId]?.name}
                                </span>
                              </div>
                              {busSchedule.lastOccupancyPct != null && (
                                <span className="font-mono-num text-emerald-400 shrink-0">
                                  {Math.max(1, Math.round((spec.capacityPax * busSchedule.lastOccupancyPct) / 100))}/{spec.capacityPax} seats
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500 pl-5 font-mono-num">
                              ~21m boarding turnaround
                              {busSchedule.stopCityId ? ' · Intermediate hub fares paid en route' : ''}
                              {busSchedule.lastRevenueInr ? ` · Last run ${formatMoney(busSchedule.lastRevenueInr, state.currency, { compact: true })}` : ''}
                            </div>
                          </div>
                        )}

                        {/* Queued Contract Indicator */}
                        {queuedContract && (
                          <div className="flex items-center justify-between gap-2 text-xs text-sky-300 pt-1.5 border-t border-slate-800/60">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">
                                Queued: {queuedContract.cargo} → {CITY_MAP[queuedContract.destinationCityId]?.name}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onClearQueuedContract(v.uid)}
                              aria-label="Cancel queued contract"
                              className="text-slate-400 hover:text-rose-400 p-1 cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        {/* Return Policy Selector */}
                        <div className="flex items-center justify-between gap-3 text-xs pt-1">
                          <span className="text-slate-500 whitespace-nowrap">Return Policy</span>
                          <select
                            value={v.returnPolicy ?? 'manual'}
                            onChange={(e) => onSetReturnPolicy(v.uid, e.target.value as ReturnPolicy)}
                            aria-label={`Return policy for ${spec.name}`}
                            className="h-8 px-2.5 rounded-lg bg-[#0B111A] border border-slate-700 text-[11px] text-slate-200 focus:outline-none focus:border-amber-500"
                          >
                            <option value="manual">Manual Decision</option>
                            <option value="prefer_hub_backhaul">Prefer Hub Backhaul</option>
                            <option value="accept_nearby_load">Accept Nearby Load</option>
                            <option value="return_empty">Return Empty to Home</option>
                          </select>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs gap-2">
                            <span className="text-slate-400 truncate">
                              {v.driver.name} ·{' '}
                              <span className="text-amber-300 font-medium">{v.driver.skillLevel}</span>
                              {spec.isEv && (
                                <span className="ml-2 inline-flex items-center gap-0.5 text-emerald-400 font-mono-num">
                                  <BatteryCharging className="w-3 h-3" />
                                  {Math.round(v.batteryPct ?? 100)}%
                                </span>
                              )}
                            </span>
                            <span className={`font-mono-num font-medium shrink-0 ${fatigueColor}`}>
                              Fatigue {fatigue}%
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400">
                              Condition · {formatKm(v.odometerKm)} · {v.tripsCompleted} trips
                            </span>
                            <span className={`font-mono-num font-medium ${condColor}`}>
                              {Math.round(v.condition)}%
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div className={`h-full rounded-full ${barColor}`} style={{ width: `${v.condition}%` }} />
                          </div>
                          {canSwapRelief && (
                            <button
                              type="button"
                              onClick={() => onSwapReliefDriver(v.uid)}
                              className="text-[11px] font-medium text-sky-400 hover:text-sky-300 flex items-center gap-1 cursor-pointer"
                            >
                              <UserCheck className="w-3 h-3" />
                              Swap Relief Driver at L{currentHubObj.level} Hub (reset fatigue)
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-800/70">
                        {v.status === 'idle' && (
                          <button
                            type="button"
                            onClick={() => onQuickDispatchFromCity(v.currentCityId)}
                            className="flex-1 min-h-[44px] sm:min-h-[38px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            Dispatch
                          </button>
                        )}
                        {v.status === 'idle' && state.hubs.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setRelocateUid(v.uid)}
                            title="Relocate to another owned hub"
                            className="min-h-[44px] sm:min-h-[38px] px-3 rounded-lg border border-slate-700 hover:border-sky-500/60 text-sky-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                            Relocate
                          </button>
                        )}
                        {spec.category === 'bus' && (
                          <button
                            type="button"
                            onClick={() => setScheduleBusUid(v.uid)}
                            title="Schedule daily passenger timetable"
                            className={`min-h-[44px] sm:min-h-[38px] px-3 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                              busSchedule?.enabled
                                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                                : 'border-slate-700 hover:border-emerald-500/50 text-slate-200'
                            }`}
                          >
                            <CalendarClock className="w-3.5 h-3.5" />
                            {busSchedule ? 'Timetable' : 'Schedule'}
                          </button>
                        )}
                        {v.status === 'idle' && awayFromHome && (
                          <button
                            type="button"
                            onClick={() => onReturnEmpty(v.uid, v.homeHubId)}
                            title={`Return empty to ${homeHub?.name}`}
                            className="min-h-[44px] sm:min-h-[38px] px-3 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <CornerUpLeft className="w-3.5 h-3.5" />
                            Home
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onServiceVehicle(v.uid)}
                          disabled={v.status !== 'idle' || v.condition >= 98 || state.cashInr < serviceCost}
                          className="min-h-[38px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          {v.condition >= 98 ? 'Serviced' : `Service ${formatMoney(serviceCost, state.currency, { compact: true })}`}
                        </button>

                        {confirmSellUid === v.uid ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onSellVehicle(v.uid);
                                setConfirmSellUid(null);
                              }}
                              className="min-h-[38px] px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium cursor-pointer"
                            >
                              Confirm ({formatMoney(resale, state.currency, { compact: true })})
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmSellUid(null)}
                              className="min-h-[38px] px-2 rounded-lg text-slate-400 hover:text-white text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmSellUid(v.uid)}
                            disabled={v.status !== 'idle'}
                            title="Sell vehicle"
                            aria-label="Sell vehicle"
                            className="min-h-[38px] px-2.5 rounded-lg border border-slate-700 hover:border-rose-500/50 text-slate-400 hover:text-rose-400 disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* DEALERSHIP TAB */}
      {tab === 'dealer' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-medium text-white">
                  Company Level {levelInfo.level} · {levelInfo.title}
                </span>
                <span className="font-mono-num text-amber-400">
                  {levelInfo.nextThresholdInr
                    ? `${formatMoney(netWorth, state.currency, { compact: true })} / ${formatMoney(levelInfo.nextThresholdInr, state.currency, { compact: true })}`
                    : 'All transport divisions unlocked'}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${progressToNextPct}%` }}
                />
              </div>
            </div>
            <div className="text-[11px] text-slate-400 shrink-0 sm:text-right">
              Road (L1–L3) · Rail (L4) · Sea (L5) · Air (L6) · Global Flagships
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                  categoryFilter === 'all' ? 'bg-slate-100 text-slate-950 font-semibold' : 'bg-[#111827] text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                All ({VEHICLE_CATALOG.length})
              </button>
              {VEHICLE_CATEGORIES.map((cat) => {
                const unlocked = isCategoryUnlocked(cat.id, netWorth);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                      categoryFilter === cat.id
                        ? 'bg-slate-100 text-slate-950 font-semibold'
                        : 'bg-[#111827] text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    {!unlocked && <Lock className="w-3 h-3 opacity-70" />}
                    {cat.shortLabel}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setAffordableOnly((v) => !v)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                  affordableOnly ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50' : 'bg-[#111827] text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                Affordable Only
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[140px] sm:w-44">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={dealerSearch}
                  onChange={(e) => setDealerSearch(e.target.value)}
                  placeholder="Search model..."
                  className="w-full h-10 pl-8 pr-3 rounded-lg bg-[#111827] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
              <select
                value={activeHubId}
                onChange={(e) => setDeployCityId(e.target.value)}
                aria-label="Delivery hub"
                className="h-10 px-3 rounded-lg bg-[#111827] border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
              >
                {state.hubs.map((h) => {
                  const c = CITY_MAP[h.cityId];
                  const su = getHubSlotUsage(state, h.cityId);
                  const tags = [c?.railHub && 'Rail', c?.isPort && 'Port', c?.hasAirport && 'Air'].filter(Boolean).join('/');
                  return (
                    <option key={h.cityId} value={h.cityId}>
                      → {c?.name} (L{h.level}) — {su.used}/{su.capacity} Slots{tags ? ` · ${tags}` : ''}
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="h-10 px-3 rounded-lg bg-[#111827] border border-slate-700 hover:border-amber-500/60 text-amber-300 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Scale className="w-3.5 h-3.5" />
                Compare
              </button>
            </div>
          </div>

          {activeHubSlots.free <= 0 && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/35 text-xs text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                <strong className="text-rose-300">{CITY_MAP[activeHubId]?.name} Hub is full</strong> ({activeHubSlots.used}/{activeHubSlots.capacity} parking slots used).{' '}
                {anyHubHasFreeSlot
                  ? 'Select another hub with open parking above, or upgrade this hub.'
                  : 'Upgrade an owned hub or purchase a new hub to unlock more parking slots.'}
              </span>
            </div>
          )}

          {selectedCatMeta && selectedCatLocked && (
            <div className="p-4 rounded-2xl bg-[#0D1420] border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center gap-2 text-sm font-medium text-amber-300">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>{selectedCatMeta.label} Locked</span>
                </div>
                <p className="text-xs text-slate-400">
                  Requires {selectedCatMeta.unlockNote}.
                </p>
              </div>
            </div>
          )}

          {filteredCatalog.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#111827] border border-slate-800 text-center text-sm text-slate-400">
              No vehicles match your current filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredCatalog.map((item) => {
                const unlocked = isCategoryUnlocked(item.category, netWorth);
                const affordable = state.cashInr >= item.priceInr;
                const slotAvailable = activeHubSlots.free > 0;
                const deployCity = CITY_MAP[activeHubId];
                const infraOk =
                  item.mode === 'road' ||
                  (item.mode === 'rail' && Boolean(deployCity?.railHub || deployCity?.hasRailHub)) ||
                  (item.mode === 'sea' && Boolean(deployCity?.isPort)) ||
                  (item.mode === 'air' && Boolean(deployCity?.hasAirport));
                const canBuy = unlocked && affordable && slotAvailable && infraOk;
                const flagshipTag = item.isLongHaulJet
                  ? 'Long-Haul Jet'
                  : item.isOceanVessel
                  ? 'Ocean Vessel'
                  : item.isCrossBorderRake
                  ? 'Cross-Border Rake'
                  : null;
                const specTag =
                  item.specialty === 'reefer'
                    ? 'Cold Chain'
                    : item.specialty === 'tanker'
                    ? 'Tanker'
                    : item.specialty === 'flatbed'
                    ? 'Flatbed'
                    : item.specialty === 'ev_van'
                    ? 'EV Van'
                    : null;

                return (
                  <div
                    key={item.id}
                    className={`p-5 rounded-2xl bg-[#111827] border flex flex-col justify-between gap-4 ${
                      unlocked ? 'border-slate-800/90' : 'border-slate-800/60 opacity-80'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs text-slate-400 flex items-center gap-1.5 flex-wrap">
                            <span>{item.brand} · {item.mode.toUpperCase()} · {formatFuelType(item.fuelType)}</span>
                            {specTag && (
                              <span className="text-cyan-400 font-medium">{specTag}</span>
                            )}
                            {flagshipTag && (
                              <span className="text-sky-400 font-medium flex items-center gap-0.5">
                                <Globe className="w-3 h-3" /> {flagshipTag}
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-base font-semibold text-white mt-0.5 leading-snug">
                            {item.name}
                          </h3>
                        </div>
                        <VehicleSilhouette
                          category={item.category}
                          specialty={item.specialty}
                          catalogId={item.id}
                          fuelType={item.fuelType}
                          className="w-20 h-11 shrink-0"
                        />
                      </div>

                      <p className="text-xs text-slate-400 leading-relaxed">{item.shortDesc}</p>

                      {!unlocked && (
                        <div className="text-xs text-amber-400 flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Unlocks at Lv.{item.unlockLevel} ·{' '}
                            {formatMoney(item.unlockNetWorthInr, state.currency, { compact: true })} net worth
                          </span>
                        </div>
                      )}

                      {unlocked && !infraOk && (
                        <div className="text-xs text-sky-400">
                          Select a {item.mode === 'sea' ? 'Port' : item.mode === 'air' ? 'Airport' : 'Rail'} hub to deploy.
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs pt-2 border-t border-slate-800/70 font-mono-num">
                        <div>
                          <span className="text-slate-500 font-sans">Capacity</span>
                          <div className="text-slate-200 mt-0.5">
                            {item.capacityPax > 0
                              ? `${item.capacityPax} seats`
                              : `${(item.capacityKg / 1000).toFixed(item.capacityKg >= 10000 ? 0 : 2)} tonnes`}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-500 font-sans">Efficiency</span>
                          <div className="text-slate-200 mt-0.5">
                            {item.mileage} km/{fuelUnitLabel(item.fuelType)}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-500 font-sans">Cruise Speed</span>
                          <div className="text-slate-200 mt-0.5">{item.speedKmh} km/h</div>
                        </div>
                        <div>
                          <span className="text-slate-500 font-sans">Upkeep + Crew</span>
                          <div className="text-slate-200 mt-0.5">
                            {formatMoney(item.dailyMaintenanceInr + item.dailyDriverSalaryInr, state.currency)}/d
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800/70">
                      <div>
                        <div className="text-[11px] text-slate-500">Purchase Price</div>
                        <div className="font-mono-num text-base font-semibold text-white">
                          {formatMoney(item.priceInr, state.currency, { compact: true })}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setCompareRightId(item.id);
                            if (compareLeftId === item.id) {
                              const alt = VEHICLE_CATALOG.find((x) => x.id !== item.id);
                              if (alt) setCompareLeftId(alt.id);
                            }
                            setCompareOpen(true);
                          }}
                          title="Compare model"
                          aria-label={`Compare ${item.name}`}
                          className="min-h-[44px] sm:min-h-[40px] w-10 rounded-xl border border-slate-700 hover:border-amber-500/50 text-slate-400 hover:text-amber-300 flex items-center justify-center cursor-pointer"
                        >
                          <Scale className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onBuyVehicle(item.id, activeHubId)}
                          disabled={!canBuy}
                          className="min-h-[44px] sm:min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                        >
                          {!unlocked
                            ? `Lv.${item.unlockLevel} Req.`
                            : !slotAvailable
                            ? 'Hub Full'
                            : !infraOk
                            ? `Need ${item.mode === 'sea' ? 'Port' : item.mode === 'air' ? 'Airport' : 'Rail'}`
                            : affordable
                            ? 'Buy Asset'
                            : 'Low Cash'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {relocateUid && (() => {
        const v = state.vehicles.find((x) => x.uid === relocateUid);
        if (!v) return null;
        return (
          <RelocateVehicleModal
            state={state}
            vehicle={v}
            onClose={() => setRelocateUid(null)}
            onConfirm={onRelocateVehicle}
          />
        );
      })()}

      {scheduleBusUid && (() => {
        const v = state.vehicles.find((x) => x.uid === scheduleBusUid);
        if (!v) return null;
        const existing = (state.busSchedules ?? []).find((s) => s.vehicleUid === scheduleBusUid);
        return (
          <BusScheduleModal
            state={state}
            vehicle={v}
            existing={existing}
            onClose={() => setScheduleBusUid(null)}
            onSave={onSaveBusSchedule}
            onDelete={onDeleteBusSchedule}
          />
        );
      })()}

      {compareOpen && (
        <CompareVehiclesModal
          state={state}
          leftId={compareLeftId}
          rightId={compareRightId}
          onChangeLeft={setCompareLeftId}
          onChangeRight={setCompareRightId}
          onClose={() => setCompareOpen(false)}
        />
      )}
    </div>
  );
}
