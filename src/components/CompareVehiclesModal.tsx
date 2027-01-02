import { X } from 'lucide-react';
import { CurrencyCode, GameState, VehicleCatalogItem } from '../types/game';
import { VEHICLE_CATALOG } from '../data/vehicles';
import { formatMoney } from '../utils/format';
import { VehicleSilhouette } from './VehicleSilhouette';

interface Props {
  state: GameState;
  leftId: string;
  rightId: string;
  onChangeLeft: (id: string) => void;
  onChangeRight: (id: string) => void;
  onClose: () => void;
}

function getFuelCostPerKm(item: VehicleCatalogItem, fuelPrices: GameState['fuelPricesInr']): number {
  const unitPrice = fuelPrices[item.fuelType] ?? fuelPrices.diesel;
  return unitPrice / Math.max(0.1, item.mileage);
}

function estimatePaybackDays(item: VehicleCatalogItem): number {
  const estRevPerDay =
    item.mode === 'air'
      ? 2400000
      : item.mode === 'sea'
      ? 1100000
      : item.mode === 'rail'
      ? 360000
      : item.category === 'bus'
      ? 26000 + item.capacityPax * 520
      : item.category === 'heavy'
      ? 48000 + (item.specialty && item.specialty !== 'general' ? 11000 : 0)
      : item.category === 'lcv'
      ? 24000 + (item.specialty === 'reefer' ? 6000 : 0)
      : 10500 + (item.isEv ? 1600 : 0);
  const netPerDay = Math.max(2500, estRevPerDay * 0.42 - item.dailyMaintenanceInr - item.dailyDriverSalaryInr);
  return Math.max(12, Math.round(item.priceInr / netPerDay));
}

function getUnlockedContractLabels(item: VehicleCatalogItem): string {
  if (item.category === 'bus') return 'Passenger Express, Overnight Sleeper, Daily Timetables';
  if (item.specialty === 'reefer') return 'Cold Chain / Pharma Reefer (+22%), General Freight';
  if (item.specialty === 'tanker') return 'Fuel & Chemical Tanker (+22%), General Bulk';
  if (item.specialty === 'flatbed') return 'Steel Coils & Auto Flatbed (+18%), General Freight';
  if (item.mode === 'rail') return item.isCrossBorderRake ? 'Cross-Border & Domestic Rail Rakes' : 'DFC Rail Containers & Parcel Rakes';
  if (item.mode === 'sea') return item.isOceanVessel ? 'Global Ocean Liner & Coastal Cargo' : 'Coastal Shipping & Island Ports';
  if (item.mode === 'air') return item.isLongHaulJet ? 'Global Air Cargo & Urgent Pharma' : 'Domestic Air Express & Island Airlift';
  if (item.isEv) return 'Urban/Regional EV Freight + Carbon Credits & ESG Bonus';
  return 'General Freight, Express Parcel, Cross-Dock Feeder';
}

function CompareColumn({
  item,
  currency,
  fuelPrices,
}: {
  item: VehicleCatalogItem;
  currency: CurrencyCode;
  fuelPrices: GameState['fuelPricesInr'];
}) {
  const costKm = getFuelCostPerKm(item, fuelPrices);
  const paybackDays = estimatePaybackDays(item);
  return (
    <div className="p-4 rounded-xl bg-[#0B111A] border border-slate-800 space-y-3">
      <div className="flex flex-col items-center text-center gap-2">
        <VehicleSilhouette
          category={item.category}
          specialty={item.specialty}
          catalogId={item.id}
          fuelType={item.fuelType}
          className="w-28 h-14"
        />
        <div>
          <div className="text-[11px] text-slate-400">
            {item.brand} · {item.mode.toUpperCase()} {item.isEv ? '· EV' : ''}
          </div>
          <div className="font-display text-sm font-semibold text-white">{item.name}</div>
        </div>
      </div>

      <div className="divide-y divide-slate-800/80 text-xs font-mono-num">
        <div className="py-2 flex justify-between gap-2">
          <span className="text-slate-500 font-sans">Price</span>
          <span className="text-white font-semibold">{formatMoney(item.priceInr, currency, { compact: true })}</span>
        </div>
        <div className="py-2 flex justify-between gap-2">
          <span className="text-slate-500 font-sans">Payload / Seats</span>
          <span className="text-slate-200">
            {item.capacityPax > 0 ? `${item.capacityPax} seats` : `${(item.capacityKg / 1000).toFixed(item.capacityKg >= 10000 ? 0 : 2)}t`}
          </span>
        </div>
        <div className="py-2 flex justify-between gap-2">
          <span className="text-slate-500 font-sans">Fuel / EV Cost</span>
          <span className={item.isEv ? 'text-emerald-400' : 'text-amber-300'}>
            {formatMoney(costKm, currency)}/km
          </span>
        </div>
        <div className="py-2 flex justify-between gap-2">
          <span className="text-slate-500 font-sans">Cruise Speed</span>
          <span className="text-slate-200">{item.speedKmh} km/h</span>
        </div>
        <div className="py-2 flex justify-between gap-2">
          <span className="text-slate-500 font-sans">Est. ROI Payback</span>
          <span className="text-sky-400">~{paybackDays} days</span>
        </div>
        <div className="py-2 space-y-1">
          <div className="text-slate-500 font-sans">Unlocked Contracts</div>
          <div className="text-slate-300 font-sans leading-relaxed">{getUnlockedContractLabels(item)}</div>
        </div>
      </div>
    </div>
  );
}

export function CompareVehiclesModal({
  state,
  leftId,
  rightId,
  onChangeLeft,
  onChangeRight,
  onClose,
}: Props) {
  const left = VEHICLE_CATALOG.find((v) => v.id === leftId) ?? VEHICLE_CATALOG[0];
  const right = VEHICLE_CATALOG.find((v) => v.id === rightId) ?? VEHICLE_CATALOG[1] ?? VEHICLE_CATALOG[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-[#111827] border border-slate-800 rounded-t-2xl sm:rounded-2xl max-h-[88vh] flex flex-col overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Compare Models</h2>
            <p className="text-xs text-slate-400">Side-by-side price, energy cost, ROI &amp; contract eligibility</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close compare modal"
            className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={left.id}
              onChange={(e) => onChangeLeft(e.target.value)}
              aria-label="Select first vehicle"
              className="h-11 px-3 rounded-xl bg-[#0B111A] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
            >
              {VEHICLE_CATALOG.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
            <select
              value={right.id}
              onChange={(e) => onChangeRight(e.target.value)}
              aria-label="Select second vehicle"
              className="h-11 px-3 rounded-xl bg-[#0B111A] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
            >
              {VEHICLE_CATALOG.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CompareColumn item={left} currency={state.currency} fuelPrices={state.fuelPricesInr} />
            <CompareColumn item={right} currency={state.currency} fuelPrices={state.fuelPricesInr} />
          </div>
        </div>
      </div>
    </div>
  );
}
