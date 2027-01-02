import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Globe,
  Landmark,
  Layers,
  Leaf,
  RotateCcw,
  Search,
  Settings,
  Share2,
  Upload,
} from 'lucide-react';
import { CITY_MAP, DOMESTIC_REGION_ORDER, INDIAN_CITIES } from '../data/cities';
import { LOAN_OFFERS, MILESTONES } from '../data/contracts';
import { VEHICLE_MAP } from '../data/vehicles';
import { CurrencyCode, GameState, HubLevel, RegionName } from '../types/game';
import {
  calculateNetWorthInr,
  getDepotFuelDiscountPct,
  getHubLevelLabel,
  getHubSlotUsage,
  getHubUpgradeCostInr,
  getHubWarehouseCapacityKg,
} from '../engine/simulation';
import { CURRENCY_META, formatMoney } from '../utils/format';
import { exportGameAsJson, exportLedgerAsCsv, parseImportedSave } from '../engine/storage';
import { InternationalPanel } from './InternationalPanel';
import { PWAInstallButton } from './PWAInstallButton';
import { TreasuryHedgingPanel } from './StaffAndTreasuryPanels';
import type { NotificationPrefs } from '../utils/notificationPrefs';

export type HubsSubTab = 'hubs' | 'international' | 'esg' | 'finance' | 'settings';

const SECTION_META: Record<HubsSubTab, { title: string; subtitle: (cityCount: number) => string }> = {
  hubs: {
    title: 'Hubs & Cross-Dock',
    subtitle: (count) => `Expand across ${count} Indian hubs, upgrade depots, and consolidate spoke cargo.`,
  },
  international: {
    title: 'International Division',
    subtitle: () => 'Track readiness criteria, unlock cross-border modes, and open global trade hubs.',
  },
  esg: {
    title: 'ESG & Trophies',
    subtitle: () => 'Trade carbon credits from EV/rail/coastal runs and track your milestone perks.',
  },
  finance: {
    title: 'Finance & Treasury',
    subtitle: () => 'Analyze P&L, manage loans, and lock fuel or forex hedges.',
  },
  settings: {
    title: 'Settings & Saves',
    subtitle: () => 'Customize your company, display currency, offline install, and JSON/CSV exports.',
  },
};

interface Props {
  state: GameState;
  activeSection: HubsSubTab;
  onBuyHub: (cityId: string) => void;
  onUpgradeHub: (cityId: string) => void;
  onUnlockInternationalMode: (mode: 'air' | 'sea') => void;
  onRequestRailPermit: () => void;
  onTakeLoan: (offerId: string) => void;
  onRepayLoan: (loanId: string) => void;
  onSellCarbonCredits: (amount: number) => void;
  onConsolidateDispatch: (hubCityId: string, stagedIds: string[], vehicleUid: string, destCityId: string) => void;
  onBuyFuelHedge: (fuelType: 'diesel' | 'atf' | 'marine_fuel', durationDays: 30 | 60 | 90) => void;
  onBuyForexHedge: (currency: Exclude<CurrencyCode, 'INR'>, durationDays: 30 | 60 | 90) => void;
  onOpenSnapshot: () => void;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onRenameCompany: (newName: string) => void;
  onImportSave: (newState: GameState) => void;
  onResetGame: () => void;
  onLocateCity: (cityId: string) => void;
  notificationPrefs: NotificationPrefs;
  onUpdateNotificationPrefs: (next: NotificationPrefs) => void;
}

export function HubsFinanceView({
  state,
  activeSection,
  onBuyHub,
  onUpgradeHub,
  onUnlockInternationalMode,
  onRequestRailPermit,
  onTakeLoan,
  onRepayLoan,
  onSellCarbonCredits,
  onConsolidateDispatch,
  onBuyFuelHedge,
  onBuyForexHedge,
  onOpenSnapshot,
  onChangeCurrency,
  onRenameCompany,
  onImportSave,
  onResetGame,
  onLocateCity,
  notificationPrefs,
  onUpdateNotificationPrefs,
}: Props) {
  const subTab = activeSection;
  const [citySearch, setCitySearch] = useState('');
  const [regionFilter, setRegionFilter] = useState<RegionName | 'All'>('All');
  const [hubSort, setHubSort] = useState<'demand' | 'cost'>('demand');
  const [infraFilter, setInfraFilter] = useState<'all' | 'rail' | 'port' | 'airport'>('all');
  const [confirmReset, setConfirmReset] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState(state.companyName);
  const [selectedStagedByHub, setSelectedStagedByHub] = useState<Record<string, string[]>>({});
  const [consVehicleByHub, setConsVehicleByHub] = useState<Record<string, string>>({});
  const [consDestByHub, setConsDestByHub] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const meta = SECTION_META[subTab];

  const netWorth = calculateNetWorthInr(state);
  const ownedIds = useMemo(() => new Set(state.hubs.map((h) => h.cityId)), [state.hubs]);

  const unownedCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    return INDIAN_CITIES.filter((c) => !ownedIds.has(c.id))
      .filter((c) => (regionFilter === 'All' ? true : c.region === regionFilter))
      .filter((c) => {
        if (infraFilter === 'rail') return Boolean(c.railHub || c.hasRailHub);
        if (infraFilter === 'port') return Boolean(c.isPort);
        if (infraFilter === 'airport') return Boolean(c.hasAirport);
        return true;
      })
      .filter((c) =>
        q
          ? c.name.toLowerCase().includes(q) ||
            c.state.toLowerCase().includes(q) ||
            c.region.toLowerCase().includes(q) ||
            c.industries.some((i) => i.toLowerCase().includes(q))
          : true
      )
      .sort((a, b) => (hubSort === 'demand' ? b.demandScore - a.demandScore : a.hubCostInr - b.hubCostInr));
  }, [ownedIds, citySearch, regionFilter, infraFilter, hubSort]);

  const customsTotal = state.totals.customsInr ?? 0;
  const eWayBillTotal = state.totals.eWayBillInr ?? 0;
  const esgBonusTotal = state.totals.esgBonusesInr ?? 0;
  const managerSalariesTotal = state.totals.managerSalariesInr ?? 0;
  const hedgeSavingsTotal = state.totals.hedgeSavingsInr ?? 0;
  const totalExpenses =
    state.totals.fuelInr +
    state.totals.tollsInr +
    state.totals.wagesInr +
    state.totals.maintenanceInr +
    state.totals.eventsInr +
    state.totals.interestInr +
    customsTotal +
    eWayBillTotal +
    managerSalariesTotal;
  const netProfit = state.totals.revenueInr + esgBonusTotal - totalExpenses;
  const marginPct =
    state.totals.revenueInr > 0 ? Math.round((netProfit / state.totals.revenueInr) * 100) : 0;
  const avgRevPerTrip =
    state.totals.tripsCompleted > 0 ? Math.round(state.totals.revenueInr / state.totals.tripsCompleted) : 0;
  const onTimePct =
    state.totals.tripsCompleted > 0
      ? Math.round((state.totals.tripsOnTime / state.totals.tripsCompleted) * 100)
      : 100;
  const totalDebt = state.loans.reduce((s, l) => s + l.remainingInr, 0);

  const breakdownRows = [
    { label: 'Trip Revenue', amount: state.totals.revenueInr, color: 'bg-emerald-500', positive: true },
    { label: 'ESG & Carbon Credits', amount: esgBonusTotal, color: 'bg-teal-400', positive: true },
    ...(hedgeSavingsTotal !== 0
      ? [{ label: 'Fuel & FX Hedge Impact', amount: Math.abs(hedgeSavingsTotal), color: hedgeSavingsTotal >= 0 ? 'bg-emerald-400' : 'bg-rose-400', positive: hedgeSavingsTotal >= 0 }]
      : []),
    { label: 'Fuel & Charging', amount: state.totals.fuelInr, color: 'bg-amber-500', positive: false },
    { label: 'FASTag, Handling & Landing Fees', amount: state.totals.tollsInr, color: 'bg-sky-500', positive: false },
    { label: 'E-Way Bill & GST', amount: eWayBillTotal, color: 'bg-violet-400', positive: false },
    { label: 'Customs, FX & Permits', amount: customsTotal, color: 'bg-cyan-400', positive: false },
    { label: 'Driver & Crew Salaries', amount: state.totals.wagesInr, color: 'bg-indigo-400', positive: false },
    ...(managerSalariesTotal > 0
      ? [{ label: 'Department Manager Salaries', amount: managerSalariesTotal, color: 'bg-fuchsia-400', positive: false }]
      : []),
    { label: 'Maintenance & Yard', amount: state.totals.maintenanceInr, color: 'bg-slate-400', positive: false },
    { label: 'Roadside Events', amount: state.totals.eventsInr, color: 'bg-rose-400', positive: false },
    { label: 'Loan Interest / EMIs', amount: state.totals.interestInr, color: 'bg-rose-500', positive: false },
  ];
  const maxBar = Math.max(1, ...breakdownRows.map((r) => r.amount));

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedSave(String(reader.result ?? ''));
      if (parsed) {
        setImportMsg('Save imported successfully (migrated to v4 schema if needed).');
        onImportSave(parsed);
      } else {
        setImportMsg('Invalid JSON save file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5 pb-24 lg:pb-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white">{meta.title}</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          {meta.subtitle(INDIAN_CITIES.length)}
        </p>
      </div>

      {/* HUBS TAB */}
      {subTab === 'hubs' && (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="font-display text-base font-semibold text-white">
              Owned Hubs ({state.hubs.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {state.hubs.map((hub) => {
                const city = CITY_MAP[hub.cityId];
                if (!city) return null;
                const nextLevel = hub.level < 3 ? ((hub.level + 1) as HubLevel) : null;
                const upgradeCost = nextLevel ? getHubUpgradeCostInr(hub.cityId, nextLevel) : 0;
                const turnaroundText = hub.level === 3 ? '-45%' : hub.level === 2 ? '-30%' : '-15%';
                return (
                  <div key={hub.cityId} className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={() => onLocateCity(hub.cityId)}
                          className="font-display text-base font-semibold text-white hover:text-amber-400 cursor-pointer flex items-center gap-1.5"
                        >
                          <span>{city.name} {hub.isHQ ? '· HQ' : ''}</span>
                          {hub.isInternational && <Globe className="w-3.5 h-3.5 text-sky-400" />}
                        </button>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {city.isInternational ? city.country : city.state} · {getHubLevelLabel(hub.level)}
                        </div>
                      </div>
                      {(() => {
                        const su = getHubSlotUsage(state, hub.cityId);
                        return (
                          <span className={`text-xs font-mono-num shrink-0 ${su.free === 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                            {su.used} / {su.capacity} Slots Used
                          </span>
                        );
                      })()}
                    </div>
                    <div className="text-xs text-slate-500 space-y-0.5">
                      {(city.railHub || city.isPort || city.hasAirport) && (
                        <div className="text-cyan-400 font-medium">
                          {[
                            city.crossBorderRailLink ? 'Border Rail' : city.railHub && 'Rail Hub',
                            city.isDeepwaterPort ? 'Deepwater Port' : city.isPort && 'Sea Port',
                            city.isInternationalAirport ? `Intl Air (${city.airportCode})` : city.hasAirport && 'Airport',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      )}
                      <div>
                        Turnaround {turnaroundText} · Since Day {hub.purchasedDay} · {hub.totalDispatches} dispatches
                      </div>
                      {hub.level >= 2 && (
                        <div className="text-emerald-400/90 font-medium">
                          Wholesale Depot -{getDepotFuelDiscountPct(hub.level)}% · Bay {(getHubWarehouseCapacityKg(hub.level) / 1000).toFixed(0)}t
                        </div>
                      )}
                    </div>
                    {nextLevel ? (
                      <button
                        type="button"
                        onClick={() => onUpgradeHub(hub.cityId)}
                        disabled={state.cashInr < upgradeCost}
                        className="w-full min-h-[40px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        Upgrade to L{nextLevel} · {formatMoney(upgradeCost, state.currency, { compact: true })}
                      </button>
                    ) : (
                      <div className="text-xs font-medium text-emerald-400 pt-1">Max Level Mega Logistics Park</div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Cross-Dock Staging & Consolidation */}
          {(() => {
            const crossDockHubs = state.hubs.filter(
              (h) => h.level >= 2 && state.stagedCargo.some((s) => s.hubCityId === h.cityId)
            );
            if (crossDockHubs.length === 0) return null;
            return (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-400" />
                  <h2 className="font-display text-base font-semibold text-white">
                    Cross-Dock Staging &amp; Consolidation
                  </h2>
                </div>
                <div className="space-y-4">
                  {crossDockHubs.map((hub) => {
                    const hubCity = CITY_MAP[hub.cityId];
                    const items = state.stagedCargo.filter((s) => s.hubCityId === hub.cityId);
                    const capKg = getHubWarehouseCapacityKg(hub.level);
                    const usedKg = items.reduce((sum, i) => sum + i.weightKg, 0);
                    const selectedIds = (selectedStagedByHub[hub.cityId] ?? []).filter((id) =>
                      items.some((i) => i.id === id)
                    );
                    const selWeightKg = items
                      .filter((i) => selectedIds.includes(i.id))
                      .reduce((sum, i) => sum + i.weightKg, 0);
                    const idleFreight = state.vehicles.filter((v) => {
                      if (v.status !== 'idle' || v.currentCityId !== hub.cityId) return false;
                      const sp = VEHICLE_MAP[v.catalogId];
                      return sp && sp.category !== 'bus';
                    });
                    const chosenUid =
                      consVehicleByHub[hub.cityId] && idleFreight.some((v) => v.uid === consVehicleByHub[hub.cityId])
                        ? consVehicleByHub[hub.cityId]
                        : idleFreight[0]?.uid ?? '';
                    const chosenVehicle = idleFreight.find((v) => v.uid === chosenUid);
                    const chosenSpec = chosenVehicle ? VEHICLE_MAP[chosenVehicle.catalogId] : null;
                    const destOptions = state.hubs
                      .map((h) => h.cityId)
                      .filter((id) => id !== hub.cityId);
                    const fallbackDests =
                      destOptions.length > 0
                        ? destOptions
                        : INDIAN_CITIES.filter((c) => c.id !== hub.cityId && c.tier === 1)
                            .slice(0, 8)
                            .map((c) => c.id);
                    const chosenDest =
                      consDestByHub[hub.cityId] && fallbackDests.includes(consDestByHub[hub.cityId])
                        ? consDestByHub[hub.cityId]
                        : fallbackDests[0] ?? '';
                    const boostPct =
                      selectedIds.length >= 4 ? 25 : selectedIds.length === 3 ? 20 : selectedIds.length === 2 ? 15 : 0;
                    const canDispatch =
                      selectedIds.length >= 2 &&
                      Boolean(chosenUid) &&
                      Boolean(chosenDest) &&
                      Boolean(chosenSpec && chosenSpec.capacityKg >= selWeightKg);

                    return (
                      <div
                        key={hub.cityId}
                        className="p-5 rounded-2xl bg-[#111827] border border-amber-500/30 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="font-display text-sm font-semibold text-white">
                              {hubCity?.name ?? hub.cityId} Staging Bay
                            </div>
                            <div className="text-xs text-slate-400">
                              {(usedKg / 1000).toFixed(1)}t / {(capKg / 1000).toFixed(0)}t used · Select 2+ loads for +15% to +25% bonus
                            </div>
                          </div>
                          {boostPct > 0 && (
                            <span className="text-xs font-mono-num font-semibold text-emerald-400">
                              +{boostPct}% Consolidation Boost
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {items.map((item) => {
                            const checked = selectedIds.includes(item.id);
                            return (
                              <label
                                key={item.id}
                                className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 cursor-pointer transition-colors ${
                                  checked
                                    ? 'bg-amber-500/10 border-amber-500/60 text-slate-100'
                                    : 'bg-[#0B111A] border-slate-800 text-slate-300 hover:border-slate-700'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    setSelectedStagedByHub((prev) => {
                                      const cur = prev[hub.cityId] ?? [];
                                      const next = cur.includes(item.id)
                                        ? cur.filter((x) => x !== item.id)
                                        : [...cur, item.id];
                                      return { ...prev, [hub.cityId]: next };
                                    });
                                  }}
                                  className="mt-0.5 accent-amber-500"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="font-medium text-white truncate">
                                    {item.title || item.cargo}
                                  </div>
                                  <div className="text-slate-400 font-mono-num">
                                    {item.cargo} · {(item.weightKg / 1000).toFixed(2)}t · Base {formatMoney(item.baseValueInr, state.currency, { compact: true })}
                                  </div>
                                </div>
                              </label>
                            );
                          })}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                          <label className="space-y-1 text-xs text-slate-400">
                            <span>Long-Haul Vehicle</span>
                            <select
                              value={chosenUid}
                              onChange={(e) =>
                                setConsVehicleByHub((prev) => ({ ...prev, [hub.cityId]: e.target.value }))
                              }
                              className="w-full h-9 px-2.5 rounded-lg bg-[#0B111A] border border-slate-700 text-xs text-slate-100"
                            >
                              {idleFreight.length === 0 ? (
                                <option value="">No idle freight vehicle here</option>
                              ) : (
                                idleFreight.map((v) => {
                                  const sp = VEHICLE_MAP[v.catalogId];
                                  return (
                                    <option key={v.uid} value={v.uid}>
                                      {sp?.name ?? v.catalogId} ({((sp?.capacityKg ?? 0) / 1000).toFixed(1)}t)
                                    </option>
                                  );
                                })
                              )}
                            </select>
                          </label>
                          <label className="space-y-1 text-xs text-slate-400">
                            <span>Destination</span>
                            <select
                              value={chosenDest}
                              onChange={(e) =>
                                setConsDestByHub((prev) => ({ ...prev, [hub.cityId]: e.target.value }))
                              }
                              className="w-full h-9 px-2.5 rounded-lg bg-[#0B111A] border border-slate-700 text-xs text-slate-100"
                            >
                              {fallbackDests.map((id) => (
                                <option key={id} value={id}>
                                  {CITY_MAP[id]?.name ?? id}
                                </option>
                              ))}
                            </select>
                          </label>
                          <button
                            type="button"
                            disabled={!canDispatch}
                            onClick={() => {
                              onConsolidateDispatch(hub.cityId, selectedIds, chosenUid, chosenDest);
                              setSelectedStagedByHub((prev) => ({ ...prev, [hub.cityId]: [] }));
                            }}
                            className="h-9 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                          >
                            Dispatch {(selWeightKg / 1000).toFixed(1)}t
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })()}

          <section className="space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
              <h2 className="font-display text-base font-semibold text-white">
                Expand in India ({unownedCities.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={citySearch}
                    onChange={(e) => setCitySearch(e.target.value)}
                    placeholder="City, state, or industry..."
                    className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#111827] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <select
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value as RegionName | 'All')}
                  aria-label="Filter cities by region"
                  className="h-9 px-2.5 rounded-lg bg-[#111827] border border-slate-800 text-xs text-slate-200"
                >
                  <option value="All">All Regions</option>
                  {DOMESTIC_REGION_ORDER.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <select
                  value={infraFilter}
                  onChange={(e) => setInfraFilter(e.target.value as 'all' | 'rail' | 'port' | 'airport')}
                  aria-label="Filter cities by infrastructure"
                  className="h-9 px-2.5 rounded-lg bg-[#111827] border border-slate-800 text-xs text-slate-200"
                >
                  <option value="all">All Infra</option>
                  <option value="rail">Rail Hubs</option>
                  <option value="port">Sea Ports</option>
                  <option value="airport">Airports</option>
                </select>
                <select
                  value={hubSort}
                  onChange={(e) => setHubSort(e.target.value as 'demand' | 'cost')}
                  aria-label="Sort cities"
                  className="h-9 px-2.5 rounded-lg bg-[#111827] border border-slate-800 text-xs text-slate-200"
                >
                  <option value="demand">Sort: Demand</option>
                  <option value="cost">Sort: Lowest Cost</option>
                </select>
              </div>
            </div>

            <div className="bg-[#111827] border border-slate-800/90 rounded-2xl overflow-hidden divide-y divide-slate-800/70 max-h-[460px] overflow-y-auto">
              {unownedCities.slice(0, 40).map((c) => {
                const canAfford = state.cashInr >= c.hubCostInr;
                const infra = [
                  c.railHub && 'Rail',
                  c.isDeepwaterPort ? 'Deep Port' : c.isPort && 'Port',
                  c.isInternationalAirport ? `Intl Air (${c.airportCode})` : c.hasAirport && 'Air',
                ]
                  .filter(Boolean)
                  .join('/');
                return (
                  <div key={c.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onLocateCity(c.id)}
                        className="text-sm font-medium text-white hover:text-amber-400 cursor-pointer"
                      >
                        {c.name}
                      </button>
                      <div className="text-xs text-slate-400 truncate">
                        {c.state} · T{c.tier} · Demand {c.demandScore}
                        {infra ? ` · ${infra}` : ''} · {c.industries.slice(0, 2).join(', ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onBuyHub(c.id)}
                      disabled={!canAfford}
                      className="min-h-[38px] px-3.5 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-40 text-xs font-mono-num font-semibold text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Buy · {formatMoney(c.hubCostInr, state.currency, { compact: true })}
                    </button>
                  </div>
                );
              })}
              {unownedCities.length > 40 && (
                <div className="px-5 py-3 text-center text-xs text-slate-500">
                  Showing top 40 of {unownedCities.length} matching cities. Use search or region filter to narrow results.
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* INTERNATIONAL TAB */}
      {subTab === 'international' && (
        <InternationalPanel
          state={state}
          onUnlockMode={onUnlockInternationalMode}
          onRequestRailPermit={onRequestRailPermit}
          onBuyHub={onBuyHub}
          onLocateCity={onLocateCity}
        />
      )}

      {/* ESG & TROPHIES TAB */}
      {subTab === 'esg' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
              <div className="text-xs text-slate-400">CO₂ Saved</div>
              <div className="font-mono-num text-xl font-semibold text-emerald-400 mt-1">
                {Math.round(state.esg.co2SavedKg).toLocaleString()} kg
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
              <div className="text-xs text-slate-400">Carbon Credits</div>
              <div className="font-mono-num text-xl font-semibold text-teal-300 mt-1">
                {Math.floor(state.esg.carbonCredits)}
              </div>
              <div className="text-[11px] font-mono-num text-slate-500 mt-0.5">
                {formatMoney(state.esg.carbonPriceInr, state.currency)} / credit
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
              <div className="text-xs text-slate-400">ESG Bonuses Earned</div>
              <div className="font-mono-num text-xl font-semibold text-white mt-1">
                {formatMoney(esgBonusTotal, state.currency, { compact: true })}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
              <div className="text-xs text-slate-400">Depot Fuel Savings</div>
              <div className="font-mono-num text-xl font-semibold text-amber-400 mt-1">
                {formatMoney(state.depotSavingsInr ?? 0, state.currency, { compact: true })}
              </div>
            </div>
          </div>

          <section className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Leaf className="w-4 h-4 text-emerald-400" />
                <h2 className="font-display text-base font-semibold text-white">Carbon Credit Exchange</h2>
              </div>
              <p className="text-xs text-slate-400">
                Earn credits by dispatching EVs, electric rail, and coastal vessels. Total traded: {state.esg.creditsSoldTotal} credits.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[1, 10].map((qty) => (
                <button
                  key={qty}
                  type="button"
                  disabled={Math.floor(state.esg.carbonCredits) < qty}
                  onClick={() => onSellCarbonCredits(qty)}
                  className="min-h-[38px] px-3.5 rounded-lg bg-slate-800 hover:bg-emerald-600 hover:text-white disabled:opacity-40 text-xs font-mono-num font-semibold text-emerald-300 cursor-pointer disabled:cursor-not-allowed"
                >
                  Sell {qty}
                </button>
              ))}
              <button
                type="button"
                disabled={Math.floor(state.esg.carbonCredits) < 1}
                onClick={() => onSellCarbonCredits(Math.floor(state.esg.carbonCredits))}
                className="min-h-[38px] px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
              >
                Sell All ({Math.floor(state.esg.carbonCredits)})
              </button>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                <h2 className="font-display text-base font-semibold text-white">
                  Trophy Cabinet ({state.milestonesUnlocked.length} / {MILESTONES.length})
                </h2>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {MILESTONES.map((m) => {
                const unlocked = state.milestonesUnlocked.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className={`p-4 rounded-2xl border space-y-1.5 ${
                      unlocked
                        ? 'bg-emerald-500/5 border-emerald-500/40'
                        : 'bg-[#111827] border-slate-800/90 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm font-semibold text-white">{m.title}</div>
                      {unlocked && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{m.description}</p>
                    {m.perkLabel && (
                      <div className={`text-[11px] font-mono-num font-medium ${unlocked ? 'text-emerald-400' : 'text-amber-400/80'}`}>
                        Perk: {m.perkLabel}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* FINANCE & LOANS TAB */}
      {subTab === 'finance' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
              <div className="text-xs text-slate-400">Operating Margin</div>
              <div className={`font-mono-num text-xl font-semibold mt-1 ${marginPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {marginPct}%
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
              <div className="text-xs text-slate-400">Avg. Revenue / Trip</div>
              <div className="font-mono-num text-xl font-semibold text-white mt-1">
                {formatMoney(avgRevPerTrip, state.currency, { compact: true })}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
              <div className="text-xs text-slate-400">On-Time Rate</div>
              <div className="font-mono-num text-xl font-semibold text-amber-400 mt-1">
                {onTimePct}%
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
              <div className="text-xs text-slate-400">Active Debt</div>
              <div className={`font-mono-num text-xl font-semibold mt-1 ${totalDebt > 0 ? 'text-rose-400' : 'text-slate-200'}`}>
                {formatMoney(totalDebt, state.currency, { compact: true })}
              </div>
            </div>
          </div>

          <TreasuryHedgingPanel
            state={state}
            onBuyFuelHedge={onBuyFuelHedge}
            onBuyForexHedge={onBuyForexHedge}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <section className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 space-y-4">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display text-base font-semibold text-white">Profit &amp; Loss Breakdown</h2>
                  <span className={`font-mono-num text-sm font-semibold ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    Net {formatMoney(netProfit, state.currency, { compact: true, signed: true })}
                  </span>
                </div>
                <div className="space-y-3">
                  {breakdownRows.map((row) => {
                    const pct = (row.amount / maxBar) * 100;
                    return (
                      <div key={row.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-300">{row.label}</span>
                          <span className={`font-mono-num ${row.positive ? 'text-emerald-400' : 'text-slate-300'}`}>
                            {row.positive ? '+' : '-'}{formatMoney(row.amount, state.currency)}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div className={`h-full rounded-full ${row.color}`} style={{ width: `${Math.max(row.amount > 0 ? 2 : 0, pct)}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="bg-[#111827] border border-slate-800/90 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-white">Recent Ledger</h2>
                  {state.ledger.length > 0 && (
                    <button
                      type="button"
                      onClick={() => exportLedgerAsCsv(state)}
                      className="text-xs font-medium text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      Export CSV
                    </button>
                  )}
                </div>
                {state.ledger.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    Financial entries will appear here as you purchase vehicles and complete trips.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/70 max-h-80 overflow-y-auto">
                    {state.ledger.slice(0, 30).map((entry) => (
                      <div key={entry.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="text-slate-200 truncate">{entry.description}</div>
                          <div className="text-slate-500 font-mono-num">
                            Day {entry.day} · {String(entry.hour).padStart(2, '0')}:00 · {entry.category.replace('_', ' ')}
                          </div>
                        </div>
                        <span
                          className={`font-mono-num font-medium shrink-0 ${
                            entry.amountInr >= 0 ? 'text-emerald-400' : 'text-slate-300'
                          }`}
                        >
                          {formatMoney(entry.amountInr, state.currency, { signed: true })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <div className="lg:col-span-5 space-y-5">
              {state.loans.length > 0 && (
                <section className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 space-y-3">
                  <h2 className="font-display text-base font-semibold text-white">Active Loans</h2>
                  <div className="divide-y divide-slate-800/70">
                    {state.loans.map((ln) => (
                      <div key={ln.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-white">
                            {ln.label}
                            {ln.overdue ? ' (Overdue)' : ''}
                          </span>
                          <span className="font-mono-num text-rose-400">
                            {formatMoney(ln.remainingInr, state.currency, { compact: true })}
                          </span>
                        </div>
                        <div className="text-xs font-mono-num text-slate-400">
                          EMI {formatMoney(ln.dailyEmiInr, state.currency)}/day · {ln.daysLeft} days left · {ln.annualInterestPct}% p.a.
                        </div>
                        <button
                          type="button"
                          onClick={() => onRepayLoan(ln.id)}
                          disabled={state.cashInr < ln.remainingInr}
                          className="w-full min-h-[36px] rounded-lg bg-slate-800 hover:bg-emerald-600 hover:text-white disabled:opacity-40 text-xs font-medium text-slate-200 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          Close Loan Early
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 space-y-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-white">Business Loan Desk</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Net worth {formatMoney(netWorth, state.currency, { compact: true })} · Rating {state.reputation.toFixed(1)}★
                  </p>
                </div>
                <div className="divide-y divide-slate-800/70">
                  {LOAN_OFFERS.map((offer) => {
                    const eligible =
                      state.loans.length < 3 &&
                      state.reputation >= offer.minReputation &&
                      netWorth >= offer.minNetWorthInr;
                    return (
                      <div key={offer.id} className="py-3.5 first:pt-1 last:pb-0 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-100">{offer.label}</div>
                          <div className="text-xs font-mono-num text-slate-400">
                            {offer.annualInterestPct}% p.a. · {offer.termDays}d · Min {offer.minReputation.toFixed(1)}★
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onTakeLoan(offer.id)}
                          disabled={!eligible}
                          className="min-h-[38px] px-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-mono-num font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                        >
                          +{formatMoney(offer.principalInr, state.currency, { compact: true })}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS TAB */}
      {subTab === 'settings' && (
        <div className="max-w-2xl space-y-5">
          <section className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 space-y-3">
            <h2 className="font-display text-base font-semibold text-white">Company Profile</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                maxLength={42}
                className="flex-1 h-10 px-3 rounded-xl bg-[#0B111A] border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={() => onRenameCompany(nameDraft.trim() || state.companyName)}
                className="h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Save Name
              </button>
            </div>
          </section>

          <section className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 space-y-3">
            <h2 className="font-display text-base font-semibold text-white">Display Currency</h2>
            <p className="text-xs text-slate-400">
              All vehicle prices, fuel costs, payouts, and ledgers convert dynamically.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['INR', 'USD', 'EUR', 'GBP'] as CurrencyCode[]).map((code) => {
                const meta = CURRENCY_META[code];
                const active = state.currency === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeCurrency(code)}
                    className={`min-h-[44px] px-3 rounded-xl border text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 border-amber-500 text-amber-300'
                        : 'bg-[#0B111A] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span className="font-mono-num">{meta.symbol}</span>
                    <span>{code}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 space-y-3">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Notification Settings</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Keep fast-forwarding smooth — route routine choices to the Freight Office Inbox instead of interrupting pop-ups.
              </p>
            </div>
            <div className="divide-y divide-slate-800/80 border-t border-b border-slate-800/80">
              {[
                {
                  key: 'showToasts' as const,
                  title: 'Show Toast Notifications',
                  desc: 'Small auto-dismissing alerts (3s, max 2 stacked) for unlocks, market surges & actions.',
                },
                {
                  key: 'showDeliveryToasts' as const,
                  title: 'Delivery Completed Toasts',
                  desc: 'Off by default: mutes routine delivery, payout, return & dispatch pop-ups. All payouts still log in Finance.',
                },
                {
                  key: 'autoPauseCriticalOnly' as const,
                  title: 'Auto-Pause on Critical Events Only',
                  desc: 'Pause only for highway breakdowns or negative cash — never for routine deliveries or recaps.',
                },
                {
                  key: 'monthlyRecapModal' as const,
                  title: 'Monthly Recap Modal',
                  desc: 'Off by default: shows a small clickable badge and sends the summary to your Inbox instead.',
                },
              ].map((item) => {
                const enabled = notificationPrefs[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() =>
                      onUpdateNotificationPrefs({
                        ...notificationPrefs,
                        [item.key]: !enabled,
                      })
                    }
                    className="w-full py-3.5 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white">{item.title}</div>
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{item.desc}</p>
                    </div>
                    <span
                      className={`shrink-0 w-12 h-7 rounded-full p-0.5 transition-colors flex items-center ${
                        enabled ? 'bg-amber-500 justify-end' : 'bg-slate-700 justify-start'
                      }`}
                    >
                      <span className="w-6 h-6 rounded-full bg-white shadow" />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 space-y-3">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Mobile App &amp; Offline Mode</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Install Payanam to your home screen for full-screen launch, instant offline caching, and automatic battery pause when backgrounded.
              </p>
            </div>
            <PWAInstallButton />
          </section>

          <section className="p-5 rounded-2xl bg-[#111827] border border-slate-800/90 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Local Save (Schema v4) &amp; Reports</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Progress auto-saves in your browser with automatic migration from legacy v1–v3 saves.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onOpenSnapshot}
                className="min-h-[42px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                Company Snapshot Card
              </button>
              <button
                type="button"
                onClick={() => exportGameAsJson(state)}
                className="min-h-[42px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export Save (JSON)
              </button>
              <button
                type="button"
                onClick={() => exportLedgerAsCsv(state)}
                className="min-h-[42px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center gap-2 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Export Ledger (CSV)
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="min-h-[42px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Import Save
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImport}
                className="hidden"
              />
            </div>
            {importMsg && <p className="text-xs text-emerald-400">{importMsg}</p>}

            <div className="pt-4 border-t border-slate-800/80">
              {confirmReset ? (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs text-rose-300">Erase all progress and start a new company?</span>
                  <button
                    type="button"
                    onClick={onResetGame}
                    className="min-h-[38px] px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Yes, Reset Game
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[38px] px-3 rounded-lg text-slate-400 hover:text-white text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="min-h-[40px] px-4 rounded-xl border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 text-xs font-medium flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Game
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
