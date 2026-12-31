import { ArrowRight, CornerUpLeft, MapPin, PackageCheck, X } from 'lucide-react';
import { CITY_MAP } from '../data/cities';
import { VEHICLE_MAP } from '../data/vehicles';
import { GameState, PendingBackhaulPrompt } from '../types/game';
import { formatDurationHours, formatMoney } from '../utils/format';
import { VehicleSilhouette } from './VehicleSilhouette';

interface Props {
  state: GameState;
  prompt: PendingBackhaulPrompt;
  onAcceptBackhaul: (contractId: string, vehicleUid: string) => void;
  onReturnEmpty: (vehicleUid: string, homeHubId: string) => void;
  onKeepParked: () => void;
}

export function BackhaulModal({
  state,
  prompt,
  onAcceptBackhaul,
  onReturnEmpty,
  onKeepParked,
}: Props) {
  const vehicle = state.vehicles.find((v) => v.uid === prompt.vehicleUid);
  const spec = vehicle ? VEHICLE_MAP[vehicle.catalogId] : null;
  const currentCity = CITY_MAP[prompt.currentCityId];
  const homeHub = CITY_MAP[prompt.homeHubId];

  const offeredContracts = prompt.candidateContractIds
    .map((id) => state.contracts.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const emptyReturnCost = prompt.returnFuelCostInr + prompt.returnTollCostInr;
  const canAffordReturn = state.cashInr >= emptyReturnCost - 50000;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onKeepParked}
    >
      <div
        className="w-full sm:max-w-lg bg-[#111827] border border-slate-800 rounded-t-2xl sm:rounded-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {spec && (
              <div className="pt-0.5 shrink-0 hidden sm:block">
                <VehicleSilhouette category={spec.category} className="w-14 h-8" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                <PackageCheck className="w-3.5 h-3.5" />
                <span>Delivery Complete · Return Trip Decision</span>
              </div>
              <h2 className="font-display text-lg font-semibold text-white truncate mt-0.5">
                {spec?.name ?? 'Vehicle'} at {currentCity?.name}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Home hub: <span className="text-slate-200 font-medium">{homeHub?.name}</span> · Choose a return load, deadhead back empty, or stay parked.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onKeepParked}
            aria-label="Close return trip dialog"
            className="w-9 h-9 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Return contracts (backhaul) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300">
                Available Backhaul Loads from {currentCity?.name}
              </span>
              <span className="text-emerald-400 font-mono-num">0 km pickup</span>
            </div>

            {offeredContracts.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                No matching return loads available right now from {currentCity?.name}. You can send this unit back empty or keep it parked to wait for fresh tenders.
              </p>
            ) : (
              <div className="divide-y divide-slate-800/80 border-t border-b border-slate-800/80">
                {offeredContracts.map((c) => {
                  const dest = CITY_MAP[c.destinationCityId];
                  const headingHome = c.destinationCityId === prompt.homeHubId;
                  return (
                    <div key={c.id} className="py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-medium text-white">
                          <span className="truncate">{currentCity?.name}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="truncate">{dest?.name}</span>
                          {headingHome && (
                            <span className="text-[11px] font-medium text-amber-400 shrink-0">
                              · Home
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 truncate mt-0.5">
                          {c.cargo} · {c.highway}
                        </div>
                        <div className="text-xs font-mono-num text-slate-500 mt-0.5">
                          {c.distanceKm} km · Payout{' '}
                          <span className="text-emerald-400 font-semibold">
                            {formatMoney(c.payoutInr, state.currency)}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onAcceptBackhaul(c.id, prompt.vehicleUid)}
                        className="min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Load Return
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Return Empty Option */}
          <div className="p-4 rounded-xl bg-[#0B111A] border border-slate-800 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  <CornerUpLeft className="w-4 h-4 text-slate-400" />
                  <span>Return Empty to {homeHub?.name}</span>
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Zero revenue deadhead run. Burns fuel and takes real travel time back to your home hub.
                </p>
              </div>
              <div className="text-right font-mono-num shrink-0">
                <div className="text-sm font-semibold text-rose-400">
                  -{formatMoney(emptyReturnCost, state.currency, { compact: true })}
                </div>
                <div className="text-[11px] text-slate-500">
                  {prompt.returnDistanceKm} km · {formatDurationHours(prompt.returnEtaHours)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onReturnEmpty(prompt.vehicleUid, prompt.homeHubId)}
                disabled={!canAffordReturn}
                className="flex-1 min-h-[40px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 font-medium text-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                Send Empty ({formatDurationHours(prompt.returnEtaHours)})
              </button>
              <button
                type="button"
                onClick={onKeepParked}
                className="min-h-[40px] px-4 rounded-xl border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5" />
                Keep Parked
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
