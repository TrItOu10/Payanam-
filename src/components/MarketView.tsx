import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Briefcase, Globe, Handshake, Lock, MapPin, RefreshCw, Search, Star, Zap } from 'lucide-react';
import { ALL_REGION_ORDER, CITY_MAP } from '../data/cities';
import { CATEGORY_META_MAP, VEHICLE_MAP, isCategoryUnlocked } from '../data/vehicles';
import { Contract, GameState, RegionName, TransportMode } from '../types/game';
import { calculateNetWorthInr, canVehicleTakeContract } from '../engine/simulation';
import { buildProjectSpotContract, canVehicleRunProject, isNegotiableContract } from '../engine/lateGame';
import { MegaProjectsPanel } from './MegaProjectsPanel';
import {
  getBusSeatMetrics,
  getRouteDemand,
  getRouteDemandBadgeClass,
  getShortTerminalLabel,
} from '../engine/routeDemand';
import { formatDurationHours, formatMoney } from '../utils/format';

interface Props {
  state: GameState;
  initialCityFilter?: string | null;
  onOpenDispatch: (contractId: string) => void;
  onRefreshMarket: () => void;
  onPreviewOnMap: (cityId: string) => void;
  onPreviewRoute: (contract: Contract) => void;
  onOpenNegotiate: (contractId: string) => void;
  onTogglePinContract: (contractId: string) => void;
  onAcceptProject: (projectId: string) => void;
  onDeclineProject: (projectId: string) => void;
  onDispatchProjectVehicle: (projectId: string, vehicleUid: string) => void;
}

type FilterMode =
  | 'all'
  | 'ready'
  | 'freight'
  | 'passenger'
  | 'cold_chain'
  | 'tanker'
  | 'flatbed'
  | 'express'
  | 'international'
  | 'mega'
  | 'hub'
  | 'surge'
  | 'backhaul';
type SortMode = 'payout' | 'rate' | 'distance' | 'urgent';

export function MarketView({
  state,
  initialCityFilter,
  onOpenDispatch,
  onRefreshMarket,
  onPreviewOnMap,
  onPreviewRoute,
  onOpenNegotiate,
  onTogglePinContract,
  onAcceptProject,
  onDeclineProject,
  onDispatchProjectVehicle,
}: Props) {
  const [boardTab, setBoardTab] = useState<'contracts' | 'projects'>('contracts');
  const [filter, setFilter] = useState<FilterMode>(state.vehicles.some((v) => v.status === 'idle') ? 'ready' : 'all');
  const [modeFilter, setModeFilter] = useState<TransportMode | 'all'>('all');
  const [regionFilter, setRegionFilter] = useState<RegionName | 'All'>('All');
  const [sortMode, setSortMode] = useState<SortMode>('payout');
  const [search, setSearch] = useState(initialCityFilter ? CITY_MAP[initialCityFilter]?.name ?? '' : '');

  const netWorth = calculateNetWorthInr(state);
  const railUnlocked = isCategoryUnlocked('rail', netWorth);
  const seaUnlocked = isCategoryUnlocked('sea', netWorth);
  const airUnlocked = isCategoryUnlocked('air', netWorth);

  useEffect(() => {
    if (initialCityFilter) {
      setSearch(CITY_MAP[initialCityFilter]?.name ?? '');
    } else if (initialCityFilter === null) {
      setSearch('');
    }
  }, [initialCityFilter]);

  const projectSpotContracts = useMemo(() => {
    return (state.activeProjects ?? [])
      .map((p) => buildProjectSpotContract(p, state))
      .filter((c): c is Contract => c !== null);
  }, [state.activeProjects, state.vehicles, state.hubs, state.simHours]);

  const allSpotContracts = useMemo(
    () => [...projectSpotContracts, ...state.contracts],
    [projectSpotContracts, state.contracts]
  );

  const checkEligibility = (c: Contract) => {
    if (c.isMegaProject && c.projectId) {
      const proj = (state.activeProjects ?? []).find((p) => p.id === c.projectId && p.status === 'active');
      if (!proj) return [] as { ok: boolean; pickupDistanceKm: number }[];
      return state.vehicles
        .map((v) => {
          const r = canVehicleRunProject(v, proj);
          return { ok: r.ok, pickupDistanceKm: 0 };
        })
        .filter((r) => r.ok);
    }
    return state.vehicles.map((v) => canVehicleTakeContract(v, c, state.hubs)).filter((r) => r.ok);
  };

  const isEligible = (c: Contract) => checkEligibility(c).length > 0;
  const canQueueFor = (c: Contract) => {
    if (c.isMegaProject) return false;
    return state.vehicles.some((v) => {
      if (v.status === 'idle' || v.status === 'breakdown' || v.queuedContractId) return false;
      const trip = state.activeTrips.find((t) => t.id === v.activeTripId);
      const destId = trip?.cargoDestinationCityId ?? trip?.destinationCityId;
      return destId === c.originCityId && canVehicleTakeContract(v, c, state.hubs, true).ok;
    });
  };

  const pinnedSet = useMemo(() => new Set(state.pinnedContractIds ?? []), [state.pinnedContractIds]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allSpotContracts
      .filter((c) => {
        if (modeFilter !== 'all') {
          if (c.isMegaProject && c.projectAllowedModes) {
            if (!c.projectAllowedModes.includes(modeFilter)) return false;
          } else if (c.mode !== modeFilter) {
            return false;
          }
        }
        if (filter === 'ready' && !isEligible(c) && !canQueueFor(c)) return false;
        if (filter === 'mega' && !c.isMegaProject) return false;
        if (filter === 'international' && !c.isInternational) return false;
        if (filter === 'express' && !c.isExpressSla && c.cargoType !== 'express') return false;
        if (filter === 'freight' && c.kind !== 'freight') return false;
        if (filter === 'passenger' && c.kind !== 'passenger') return false;
        if (filter === 'cold_chain' && c.cargoType !== 'cold_chain' && c.requiredSpecialty !== 'reefer') return false;
        if (filter === 'tanker' && c.cargoType !== 'tanker' && c.requiredSpecialty !== 'tanker') return false;
        if (filter === 'flatbed' && c.cargoType !== 'flatbed' && c.requiredSpecialty !== 'flatbed') return false;
        if (filter === 'hub' && !c.hubBonusApplied) return false;
        if (filter === 'surge' && c.surgeMultiplier <= 1) return false;
        if (filter === 'backhaul' && !c.isBackhaul) return false;
        const o = CITY_MAP[c.originCityId];
        const d = CITY_MAP[c.destinationCityId];
        if (regionFilter !== 'All' && o?.region !== regionFilter && d?.region !== regionFilter) return false;
        if (q) {
          const hay = `${o?.name} ${d?.name} ${o?.state} ${d?.state} ${o?.country} ${d?.country} ${c.cargo} ${c.title} ${c.highway} ${c.mode} ${c.cargoType ?? ''} ${c.isMegaProject ? 'mega project' : ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ap = pinnedSet.has(a.id) ? 1 : 0;
        const bp = pinnedSet.has(b.id) ? 1 : 0;
        if (ap !== bp) return bp - ap;
        const ae = isEligible(a) ? 1 : 0;
        const be = isEligible(b) ? 1 : 0;
        if (filter === 'all' && ae !== be) return be - ae;
        if (sortMode === 'rate') return b.payoutInr / b.distanceKm - a.payoutInr / a.distanceKm;
        if (sortMode === 'distance') return a.distanceKm - b.distanceKm;
        if (sortMode === 'urgent') return (b.isExpressSla || b.isUrgent || b.isMegaProject ? 1 : 0) - (a.isExpressSla || a.isUrgent || a.isMegaProject ? 1 : 0) || b.payoutInr - a.payoutInr;
        return (b.isMegaProject ? 1 : 0) - (a.isMegaProject ? 1 : 0) || b.surgeMultiplier - a.surgeMultiplier || b.payoutInr - a.payoutInr;
      });
  }, [allSpotContracts, state.vehicles, state.hubs, state.activeTrips, state.activeProjects, modeFilter, filter, regionFilter, sortMode, search, pinnedSet]);

  const activeMegaCount = (state.activeProjects ?? []).filter((p) => p.status === 'active').length;
  const openMegaCount = (state.activeProjects ?? []).filter((p) => p.status === 'available').length;

  const filters: { id: FilterMode; label: string }[] = [
    { id: 'all', label: `All (${allSpotContracts.length})` },
    { id: 'ready', label: 'Ready Here' },
    ...(projectSpotContracts.length > 0 ? [{ id: 'mega' as FilterMode, label: `Accepted Projects (${projectSpotContracts.length})` }] : []),
    { id: 'freight', label: 'Freight' },
    { id: 'passenger', label: 'Passenger' },
    { id: 'cold_chain', label: 'Cold Chain' },
    { id: 'tanker', label: 'Tanker' },
    { id: 'flatbed', label: 'Flatbed' },
    { id: 'express', label: 'Express' },
    { id: 'international', label: 'International' },
    { id: 'backhaul', label: 'Backhauls' },
    { id: 'hub', label: 'Hub Bonus' },
    { id: 'surge', label: 'Surge' },
  ];

  const modeTabs: { id: TransportMode | 'all'; label: string; locked?: boolean; unlockNote?: string }[] = [
    { id: 'all', label: 'All Modes' },
    { id: 'road', label: 'Road' },
    { id: 'rail', label: 'Rail', locked: !railUnlocked, unlockNote: CATEGORY_META_MAP.rail.unlockNote },
    { id: 'sea', label: 'Sea', locked: !seaUnlocked, unlockNote: CATEGORY_META_MAP.sea.unlockNote },
    { id: 'air', label: 'Air', locked: !airUnlocked, unlockNote: CATEGORY_META_MAP.air.unlockNote },
  ];

  const getEstMargin = (c: Contract) => {
    const avgRatePerKm: Record<string, number> = {
      mini: 5.5,
      lcv: 10.5,
      heavy: 24,
      bus: 19,
      rail: 130,
      sea: 240,
      air: 420,
    };
    const fuelAndToll = c.distanceKm * (avgRatePerKm[c.requiredCategory] ?? 10) * (state.fuelPricesInr.diesel / 92.5);
    return Math.round(c.payoutInr - fuelAndToll - (c.customsFeeInr ?? 0));
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5 pb-24 lg:pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">Contracts &amp; Loads</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Hub-only &amp; nearby-radius dispatch. In-transit vehicles arriving at an origin can queue 1 next contract.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center p-1 rounded-xl bg-[#111827] border border-slate-800">
            <button
              type="button"
              onClick={() => setBoardTab('contracts')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                boardTab === 'contracts' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Spot Loads ({allSpotContracts.length})
            </button>
            <button
              type="button"
              onClick={() => setBoardTab('projects')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                boardTab === 'projects' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              Mega Projects ({activeMegaCount}{openMegaCount > 0 ? `+${openMegaCount}` : ''})
            </button>
          </div>
          {boardTab === 'contracts' && (
            <button
              type="button"
              onClick={onRefreshMarket}
              className="min-h-[40px] px-4 rounded-xl bg-[#111827] border border-slate-700 hover:border-amber-500/50 text-xs font-medium text-slate-200 flex items-center justify-center gap-2 transition-colors whitespace-nowrap w-fit cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Board
            </button>
          )}
        </div>
      </div>

      {boardTab === 'projects' ? (
        <MegaProjectsPanel
          state={state}
          onAcceptProject={onAcceptProject}
          onDeclineProject={onDeclineProject}
          onDispatchProjectVehicle={onDispatchProjectVehicle}
        />
      ) : (
        <>

      {/* Mode Switcher */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {modeTabs.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setModeFilter(m.id)}
            className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              modeFilter === m.id
                ? 'bg-slate-100 text-slate-950 font-semibold'
                : 'bg-[#111827] border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {m.locked && <Lock className="w-3 h-3 opacity-70" />}
            {m.label}
          </button>
        ))}
      </div>

      {modeFilter !== 'all' && modeTabs.find((m) => m.id === modeFilter)?.locked && (
        <div className="p-4 rounded-2xl bg-[#0D1420] border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            {modeFilter.toUpperCase()} division is locked. Unlocks at{' '}
            {modeTabs.find((m) => m.id === modeFilter)?.unlockNote}.
          </span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by city, country, cargo, or corridor..."
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#111827] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value as RegionName | 'All')}
              aria-label="Filter by region"
              className="h-11 px-3 rounded-xl bg-[#111827] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
            >
              <option value="All">All Regions</option>
              {ALL_REGION_ORDER.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="Sort contracts"
              className="h-11 px-3 rounded-xl bg-[#111827] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
            >
              <option value="payout">Sort: Highest Payout</option>
              <option value="rate">Sort: Best Yield/km</option>
              <option value="distance">Sort: Shortest</option>
              <option value="urgent">Sort: Express / Urgent</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                filter === f.id
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'bg-[#111827] border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setBoardTab('projects')}
            className="min-h-[38px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer bg-[#111827] border border-amber-500/40 text-amber-300 hover:bg-amber-500/10 flex items-center gap-1.5"
          >
            <Briefcase className="w-3.5 h-3.5" />
            Mega Projects
          </button>
        </div>
      </div>

      {/* Contract List */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#111827] border border-slate-800/90 text-center space-y-2">
          <div className="text-sm font-medium text-slate-200">No contracts match this filter</div>
          <p className="text-xs text-slate-500">
            Vehicles strictly dispatch from their current parked city. Try switching to “All” or relocating an idle vehicle.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setModeFilter('all');
              setRegionFilter('All');
              setSearch('');
            }}
            className="mt-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="bg-[#111827] border border-slate-800/90 rounded-2xl overflow-hidden divide-y divide-slate-800/70">
          {filtered.map((c) => {
            const orig = CITY_MAP[c.originCityId];
            const dest = CITY_MAP[c.destinationCityId];
            const eligibleChecks = checkEligibility(c);
            const hasMatch = eligibleChecks.length > 0;
            const queueReady = !hasMatch && canQueueFor(c);
            const minPickupKm = hasMatch ? Math.min(...eligibleChecks.map((r) => r.pickupDistanceKm)) : 0;
            const estNet = getEstMargin(c);
            const ratePerKm = c.payoutInr / Math.max(1, c.distanceKm);
            const reqText = c.isMegaProject
              ? `${(c.projectAllowedModes ?? [c.mode]).join('/').toUpperCase()} freight · ${c.projectRemainingTonnes ?? 0}t/${c.projectTotalTonnes ?? 0}t left`
              : c.kind === 'passenger'
              ? `${c.requiredCapacityPax} pax bus`
              : `${c.requiredCategory.toUpperCase()} · ${(c.requiredCapacityKg / 1000).toFixed(c.requiredCapacityKg >= 10000 ? 0 : c.requiredCapacityKg < 1000 ? 2 : 1)}t`;

            const modeColor =
              c.mode === 'air'
                ? 'text-sky-400'
                : c.mode === 'sea'
                ? 'text-cyan-400'
                : c.mode === 'rail'
                ? 'text-violet-400'
                : 'text-slate-400';

            const isPinned = pinnedSet.has(c.id);
            const liveDemand = getRouteDemand({
              originCityId: c.originCityId,
              destCityId: c.destinationCityId,
              mode: c.mode,
              kind: c.kind,
              simHours: state.simHours,
              worldEvents: state.worldEvents,
              activeTrips: state.activeTrips,
              hubs: state.hubs,
            });
            const demandLevel = c.routeDemandLevel ?? liveDemand.level;
            const demandMult = c.routeDemandMultiplier ?? liveDemand.multiplier;
            const terminalLabel = c.terminalType ?? getShortTerminalLabel(c.mode, c.kind);
            const busInfo =
              c.kind === 'passenger'
                ? getBusSeatMetrics({
                    seatCapacity: c.seatCapacity ?? c.requiredCapacityPax ?? 40,
                    occupancyPct: c.seatOccupancyPct ?? 72,
                    payoutInr: c.payoutInr,
                    distanceKm: c.distanceKm,
                    demandMultiplier: demandMult,
                  })
                : null;
            const specialtyBadge =
              c.cargoType === 'cold_chain'
                ? 'Cold Chain'
                : c.cargoType === 'tanker'
                ? 'Tanker'
                : c.cargoType === 'flatbed'
                ? 'Flatbed'
                : c.cargoType === 'express'
                ? 'Express Parcel'
                : null;
            const modeBadgeClass =
              c.mode === 'air'
                ? 'bg-sky-500/15 text-sky-300 border-sky-500/35'
                : c.mode === 'sea'
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'
                : c.mode === 'rail'
                ? 'bg-violet-500/15 text-violet-300 border-violet-500/35'
                : c.kind === 'passenger'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                : 'bg-amber-500/12 text-amber-300 border-amber-500/30';

            return (
              <div
                key={c.id}
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-800/25 transition-colors ${
                  isPinned ? 'bg-amber-500/[0.04]' : ''
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm sm:text-base font-medium text-white">
                    <button
                      type="button"
                      onClick={() => onTogglePinContract(c.id)}
                      aria-label={isPinned ? 'Unpin contract' : 'Pin contract'}
                      title={isPinned ? 'Unpin favorite' : 'Pin to top'}
                      className={`-ml-1.5 w-9 h-9 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                        isPinned
                          ? 'text-amber-400 hover:text-amber-300'
                          : 'text-slate-600 hover:text-amber-300'
                      }`}
                    >
                      <Star className={`w-4 h-4 ${isPinned ? 'fill-amber-400' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onPreviewOnMap(c.originCityId)}
                      className="hover:text-amber-400 transition-colors cursor-pointer"
                    >
                      {orig?.name}
                    </button>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <button
                      type="button"
                      onClick={() => onPreviewOnMap(c.destinationCityId)}
                      className="hover:text-amber-400 transition-colors cursor-pointer"
                    >
                      {dest?.name}
                    </button>
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${modeBadgeClass}`}>
                      {c.kind === 'passenger' ? 'BUS' : c.mode.toUpperCase()} · {terminalLabel}
                    </span>
                    <span
                      title={c.routeDemandReason ?? liveDemand.reason}
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border font-mono-num ${getRouteDemandBadgeClass(demandLevel)}`}
                    >
                      {demandLevel} Demand · {demandMult.toFixed(1)}×
                    </span>
                    {c.isInternational && (
                      <span className="text-xs text-sky-400 flex items-center gap-0.5">
                        <Globe className="w-3 h-3" /> INTL
                      </span>
                    )}
                    {specialtyBadge && (
                      <span className="text-xs text-cyan-400 font-medium">
                        · {specialtyBadge}
                        {c.specialtyBonusPct ? ` (+${c.specialtyBonusPct}%)` : ''}
                      </span>
                    )}
                    {busInfo && (
                      <span className="text-xs font-mono-num text-emerald-400">
                        · {busInfo.seatsFilled}/{busInfo.seatCapacity} seats ({formatMoney(c.ticketPricePerSeatInr ?? busInfo.ticketPricePerSeatInr, state.currency)}/seat)
                      </span>
                    )}
                    {c.isExpressSla && (
                      <span className="text-xs text-amber-300 flex items-center gap-0.5">
                        <Zap className="w-3 h-3" /> Express SLA (+{c.slaEarlyBonusPct ?? 25}%/-{c.slaLatePenaltyPct ?? 20}%)
                      </span>
                    )}
                    {c.isBackhaul && <span className="text-xs text-cyan-400">· Backhaul</span>}
                    {c.surgeMultiplier > 1 && (
                      <span className="text-xs font-mono-num text-emerald-400">
                        · {c.surgeMultiplier.toFixed(2)}× Surge
                      </span>
                    )}
                    {c.isMegaProject && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        Mega Project
                      </span>
                    )}
                    {c.negotiated && <span className="text-xs text-emerald-400 font-semibold">· Negotiated</span>}
                    {c.isDirectOffer && <span className="text-xs text-amber-300 font-semibold">· Direct Offer</span>}
                    {c.hubBonusApplied && <span className="text-xs text-amber-400">· Hub Bonus</span>}
                  </div>
                  <div className="text-xs text-slate-400">
                    <span className={`font-medium ${modeColor}`}>{c.cargo}</span>
                    {' · '}
                    {c.title} · {c.highway}
                  </div>
                  <div className="text-xs font-mono-num text-slate-500">
                    {c.distanceKm} km · {reqText}
                    {c.mode === 'air' && c.volumetricWeightKg
                      ? ` (Vol. ${(c.volumetricWeightKg / 1000).toFixed(1)}t)`
                      : ''}{' '}
                    · {formatMoney(ratePerKm, state.currency)}/km · SLA {formatDurationHours(c.deadlineHours)}
                    {c.handlingFeeInr ? ` · Handling ${formatMoney(c.handlingFeeInr, state.currency, { compact: true })}` : ''}
                    {hasMatch && minPickupKm > 0 ? ` · Pickup +${minPickupKm} km` : ''}
                    {c.customsFeeInr ? ` · Customs ${formatMoney(c.customsFeeInr, state.currency, { compact: true })}` : ''}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/60">
                  <div className="text-left sm:text-right mr-1">
                    <div className="font-mono-num text-base font-semibold text-white">
                      {formatMoney(c.payoutInr, state.currency)}
                    </div>
                    <div className="text-xs font-mono-num text-emerald-400">
                      {c.isMegaProject && c.projectCompletionBonusInr
                        ? `+${formatMoney(c.projectCompletionBonusInr, state.currency, { compact: true })} bonus`
                        : `Est. net ${formatMoney(estNet, state.currency, { compact: true })}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPreviewRoute(c)}
                    title="Preview route on map"
                    aria-label="Preview route on map"
                    className="min-h-[44px] sm:min-h-[40px] px-2.5 rounded-xl border border-slate-700 hover:border-amber-500/60 text-slate-300 hover:text-amber-300 flex items-center gap-1.5 text-xs font-medium shrink-0 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">Preview</span>
                  </button>
                  {isNegotiableContract(c) && (
                    <button
                      type="button"
                      onClick={() => onOpenNegotiate(c.id)}
                      title="Negotiate payout or deadline"
                      aria-label="Negotiate contract"
                      className="h-10 px-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 flex items-center gap-1.5 text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      <Handshake className="w-3.5 h-3.5" />
                      Negotiate
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenDispatch(c.id)}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      hasMatch
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : queueReady
                        ? 'bg-sky-500/20 border border-sky-500/50 text-sky-300 hover:bg-sky-500/30'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                    }`}
                  >
                    {hasMatch
                      ? `Dispatch (${eligibleChecks.length})`
                      : queueReady
                      ? 'Queue Next'
                      : 'Details'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}

      {state.vehicles.length > 0 && (
        <div className="text-xs text-slate-500 px-1">
          Tip: Heavy haul, buses, rail rakes, ocean ships, and air cargo jets unlock as your company grows ({VEHICLE_MAP['tata-407-gold']?.name}, {VEHICLE_MAP['concor-freight-rake']?.name}, {VEHICLE_MAP['atr-72f-freighter']?.name}).
        </div>
      )}
    </div>
  );
}
