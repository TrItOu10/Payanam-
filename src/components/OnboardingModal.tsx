import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, MapPin, Search, Upload } from 'lucide-react';
import {
  INDIAN_CITIES as CITIES,
  CITY_MAP,
  DOMESTIC_REGION_ORDER as REGION_ORDER,
  getIndianCitiesGroupedByState as getCitiesGroupedByState,
} from '../data/cities';
import { CurrencyCode, GameState, RegionName, StartingScenarioId } from '../types/game';
import { CURRENCY_META, formatMoney } from '../utils/format';
import { STARTING_SCENARIOS, getStartingScenarioMeta } from '../engine/simulation';
import { parseImportedSave } from '../engine/storage';

interface Props {
  onStart: (config: { companyName: string; currency: CurrencyCode; hqCityId: string; scenarioId: StartingScenarioId }) => void;
  onImportSave: (state: GameState) => void;
}

const CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP'];
const SUGGESTED_NAMES = ['Kaveri Express Logistics', 'Bharat Freight Lines', 'Deccan Cargo Carriers', 'Payanam Roadlines'];
const POPULAR_HQ_IDS = ['chennai', 'bengaluru', 'mumbai', 'delhi', 'hyderabad', 'coimbatore', 'pune', 'kolkata'];

export function OnboardingModal({ onStart, onImportSave }: Props) {
  const [companyName, setCompanyName] = useState('Kaveri Express Logistics');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [scenarioId, setScenarioId] = useState<StartingScenarioId>('humble');
  const [hqCityId, setHqCityId] = useState('chennai');
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState<RegionName | 'All'>('All');
  const [showCityList, setShowCityList] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const grouped = useMemo(() => getCitiesGroupedByState(), []);
  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return grouped
      .map((g) => ({
        ...g,
        cities: g.cities.filter((c) => {
          if (regionFilter !== 'All' && c.region !== regionFilter) return false;
          if (!q) return true;
          return (
            c.name.toLowerCase().includes(q) ||
            c.state.toLowerCase().includes(q) ||
            c.region.toLowerCase().includes(q) ||
            c.industries.some((i) => i.toLowerCase().includes(q))
          );
        }),
      }))
      .filter((g) => g.cities.length > 0);
  }, [grouped, search, regionFilter]);

  const selectedCity = CITY_MAP[hqCityId] ?? CITY_MAP.chennai;
  const selectedScenario = getStartingScenarioMeta(scenarioId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart({
      companyName: companyName.trim() || 'Payanam Logistics',
      currency,
      hqCityId,
      scenarioId,
    });
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedSave(String(reader.result ?? ''));
      if (parsed) {
        setImportError(null);
        onImportSave(parsed);
      } else {
        setImportError('Invalid save file. Please select a valid Payanam JSON save.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-[#0B111A] text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        {/* Header band */}
        <div className="px-6 pt-7 pb-5 border-b border-slate-800/80 bg-gradient-to-b from-[#162032] to-[#111827]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Payanam
              </h1>
              <p className="text-xs text-amber-400 font-medium mt-0.5">
                Indian Logistics &amp; Transport Simulation · {CITIES.length} Cities &amp; Hubs
              </p>
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-amber-400 transition-colors px-3 py-2 rounded-lg border border-slate-700/80 hover:border-amber-500/50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Save
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileImport}
              className="hidden"
            />
          </div>
          <p className="mt-3 text-sm text-slate-400 max-w-xl leading-relaxed">
            Operate mini tempos, multi-axle haulers, and AC sleeper coaches across real highways, industrial belts, ports, and hill corridors.
          </p>
          {importError && <p className="mt-3 text-xs text-rose-400">{importError}</p>}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Company Name */}
          <div>
            <label htmlFor="company-name" className="block text-sm font-medium text-slate-200 mb-2">
              Company Name
            </label>
            <input
              id="company-name"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              maxLength={42}
              placeholder="Enter transport company name"
              className="w-full h-12 px-4 rounded-xl bg-[#0B111A] border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 text-sm"
            />
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
              <span>Presets:</span>
              {SUGGESTED_NAMES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCompanyName(preset)}
                  className="text-slate-400 hover:text-amber-400 transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Currency Selector */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
              <span className="text-sm font-medium text-slate-200">Display Currency</span>
              <span className="text-xs text-slate-500 font-mono-num">
                1 USD ≈ ₹84 · 1 EUR ≈ ₹91 · 1 GBP ≈ ₹106
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CURRENCIES.map((code) => {
                const meta = CURRENCY_META[code];
                const active = currency === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCurrency(code)}
                    className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/12 border-amber-500 text-amber-300'
                        : 'bg-[#0B111A] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display font-semibold text-sm">{code}</span>
                      <span className="font-mono-num text-sm">{meta.symbol}</span>
                    </div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">{meta.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Starting Scenario Selector */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
              <span className="text-sm font-medium text-slate-200">Starting Scenario</span>
              <span className="text-xs text-slate-500">Choose capital &amp; difficulty</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {STARTING_SCENARIOS.map((sc) => {
                const active = scenarioId === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setScenarioId(sc.id);
                      if (sc.id === 'humble' && hqCityId === 'chennai') setHqCityId('avadi');
                    }}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/12 border-amber-500 text-amber-200'
                        : 'bg-[#0B111A] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="font-display font-semibold text-xs text-white">{sc.title}</div>
                    <div className="font-mono-num text-xs text-emerald-400 font-semibold mt-0.5">
                      {formatMoney(sc.startingCashInr, currency, { compact: true })}
                      {sc.loanPrincipalInr ? ' Loan' : ''}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug mt-1">{sc.recommendedTierLabel}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Starting HQ City */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <label htmlFor="hq-search" className="block text-sm font-medium text-slate-200">
                Starting Headquarters (Level 1 Hub)
              </label>
              <span className="text-xs text-slate-500 font-mono-num">{CITIES.length} locations</span>
            </div>

            <button
              type="button"
              onClick={() => setShowCityList((v) => !v)}
              className="w-full min-h-[54px] px-4 py-2.5 rounded-xl bg-[#0B111A] border border-slate-700 hover:border-slate-500 flex items-center justify-between text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white truncate">
                    {selectedCity.name}
                    <span className="text-slate-400 font-normal"> · {selectedCity.state}</span>
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    Tier {selectedCity.tier} · {selectedCity.region} · {selectedCity.industries.join(', ')}
                  </div>
                </div>
              </div>
              <span className="text-xs font-medium text-amber-400 whitespace-nowrap ml-3">
                {showCityList ? 'Close' : 'Browse All'}
              </span>
            </button>

            {/* Quick popular HQ picks */}
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {POPULAR_HQ_IDS.map((id) => {
                const c = CITY_MAP[id];
                if (!c) return null;
                const active = hqCityId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setHqCityId(id);
                      setShowCityList(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-[#0B111A] text-slate-400 hover:text-slate-200 border border-slate-800'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>

            {showCityList && (
              <div className="mt-2 rounded-xl bg-[#0B111A] border border-slate-700 overflow-hidden">
                <div className="p-2.5 border-b border-slate-800 space-y-2">
                  <div className="flex items-center gap-2">
                    <Search className="w-4 h-4 text-slate-500 shrink-0" />
                    <input
                      id="hq-search"
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={`Search ${CITIES.length} cities, industrial hubs, ports, or states...`}
                      className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                      autoFocus
                    />
                  </div>
                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                    {(['All', ...REGION_ORDER] as const).map((reg) => (
                      <button
                        key={reg}
                        type="button"
                        onClick={() => setRegionFilter(reg)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                          regionFilter === reg
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'bg-[#111827] text-slate-400 hover:text-white'
                        }`}
                      >
                        {reg}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/60">
                  {filteredGroups.length === 0 ? (
                    <div className="p-4 text-xs text-slate-500 text-center">No matching cities found.</div>
                  ) : (
                    filteredGroups.map((group) => (
                      <div key={group.state}>
                        <div className="px-3 py-1.5 bg-[#111827] text-xs font-medium text-slate-400 flex items-center justify-between sticky top-0">
                          <span>{group.state}</span>
                          <span className="text-slate-500">
                            {group.region} · {group.cities.length}
                          </span>
                        </div>
                        <div className="divide-y divide-slate-800/40">
                          {group.cities.map((city) => {
                            const selected = city.id === hqCityId;
                            return (
                              <button
                                key={city.id}
                                type="button"
                                onClick={() => {
                                  setHqCityId(city.id);
                                  setShowCityList(false);
                                  setSearch('');
                                }}
                                className={`w-full px-3 py-2.5 text-left flex items-center justify-between transition-colors cursor-pointer ${
                                  selected ? 'bg-amber-500/15 text-amber-300' : 'hover:bg-slate-800/60 text-slate-200'
                                }`}
                              >
                                <div className="min-w-0">
                                  <span className="text-sm font-medium">{city.name}</span>
                                  <span className="text-xs text-slate-500 ml-2 font-mono-num">
                                    T{city.tier} · Demand {city.demandScore}
                                  </span>
                                </div>
                                <span className="text-xs text-slate-400 shrink-0 ml-2 truncate max-w-[150px]">
                                  {city.industries[0]}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Summary & CTA */}
          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-xs text-slate-400">{selectedScenario.title} Capital</div>
              <div className="font-mono-num text-xl font-semibold text-white">
                {formatMoney(selectedScenario.startingCashInr, currency)}
                <span className="text-xs font-sans font-normal text-slate-400 ml-2">
                  + {selectedScenario.id === 'regional' ? 'L2' : 'L1'} HQ in {selectedCity.name}
                  {selectedScenario.starterVehicles.length > 0 ? ` · ${selectedScenario.starterVehicles.length} Fleet` : ''}
                </span>
              </div>
            </div>
            <button
              type="submit"
              className="min-h-[48px] px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch Company
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
