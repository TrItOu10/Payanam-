import { useState } from 'react';
import { AlertTriangle, ArrowRight, Navigation, X } from 'lucide-react';
import { CITY_MAP } from '../data/cities';
import { VEHICLE_MAP } from '../data/vehicles';
import { GameState, OwnedVehicle } from '../types/game';
import { estimateRelocationCost, getCityOutboundDemand, getHubSlotUsage } from '../engine/simulation';
import { formatDurationHours, formatMoney } from '../utils/format';

interface Props {
  state: GameState;
  vehicle: OwnedVehicle;
  onClose: () => void;
  onConfirm: (vehicleUid: string, destCityId: string, reassignHomeHub: boolean) => void;
}

export function RelocateVehicleModal({ state, vehicle, onClose, onConfirm }: Props) {
  const spec = VEHICLE_MAP[vehicle.catalogId];
  const candidateHubs = state.hubs.filter(
    (h) => h.cityId !== vehicle.currentCityId || (vehicle.hubId || vehicle.homeHubId) !== h.cityId
  );
  const [destCityId, setDestCityId] = useState<string>(candidateHubs[0]?.cityId ?? '');
  const [reassignHomeHub, setReassignHomeHub] = useState(true);

  const curCity = CITY_MAP[vehicle.currentCityId];
  const destCity = CITY_MAP[destCityId];
  const est = destCityId ? estimateRelocationCost(state, vehicle, destCityId) : null;
  const slots = destCityId ? getHubSlotUsage(state, destCityId) : null;
  const demand = destCityId ? getCityOutboundDemand(state, destCityId) : null;
  const needsSlotCheck = reassignHomeHub && (vehicle.hubId || vehicle.homeHubId) !== destCityId;
  const slotFull = Boolean(needsSlotCheck && slots && slots.free <= 0);
  const canSubmit = Boolean(destCityId && est && !est.error && !slotFull && state.cashInr >= est.totalCostInr - 50000);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[#111827] border border-slate-800 rounded-t-2xl sm:rounded-2xl overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-white truncate">Relocate Vehicle</h2>
            <p className="text-xs text-slate-400 truncate mt-0.5">
              {spec?.name} · Currently at {curCity?.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close relocate dialog"
            className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {candidateHubs.length === 0 ? (
            <p className="text-sm text-slate-400">
              Open another city hub first to relocate vehicles between hubs.
            </p>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-400">Destination Hub</label>
                <select
                  value={destCityId}
                  onChange={(e) => setDestCityId(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#0B111A] border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                >
                  {candidateHubs.map((h) => {
                    const c = CITY_MAP[h.cityId];
                    const su = getHubSlotUsage(state, h.cityId);
                    return (
                      <option key={h.cityId} value={h.cityId}>
                        {c?.name} (L{h.level}) — {su.used}/{su.capacity} Slots Used
                      </option>
                    );
                  })}
                </select>
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0B111A] border border-slate-800 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={reassignHomeHub}
                  onChange={(e) => setReassignHomeHub(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
                <div className="text-xs">
                  <div className="font-medium text-white">Transfer Home Hub Parking Slot</div>
                  <p className="text-slate-400 mt-0.5">
                    Frees up a slot at {CITY_MAP[vehicle.hubId || vehicle.homeHubId]?.name} and parks permanently at {destCity?.name}.
                  </p>
                </div>
              </label>

              {demand?.level === 'low' && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/35 text-xs text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Low outbound demand at {destCity?.name} ({demand.activeLoads} loads) — risk of empty return.</span>
                </div>
              )}

              {slotFull && slots && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/35 text-xs text-rose-300">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{destCity?.name} Hub is full ({slots.used}/{slots.capacity} slots). Upgrade it or uncheck slot transfer.</span>
                </div>
              )}

              {est && !est.error ? (
                <div className="p-3.5 rounded-xl bg-[#0B111A] border border-slate-800 space-y-2 text-xs font-mono-num">
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="flex items-center gap-1.5 font-sans">
                      {curCity?.name} <ArrowRight className="w-3 h-3 text-slate-500" /> {destCity?.name}
                    </span>
                    <span>{est.distanceKm} km · {est.terrainFactor.toFixed(2)}× terrain</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span className="font-sans">Fuel / Energy</span>
                    <span>{formatMoney(est.fuelCostInr, state.currency)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span className="font-sans">Driver Wage (deadhead)</span>
                    <span>{formatMoney(est.driverWageInr, state.currency)}</span>
                  </div>
                  {est.tollCostInr > 0 && (
                    <div className="flex justify-between text-slate-400">
                      <span className="font-sans">Tolls / Handling</span>
                      <span>{formatMoney(est.tollCostInr, state.currency)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-800 flex justify-between font-semibold text-white">
                    <span className="font-sans">Total Cost · ETA {formatDurationHours(est.etaHours)}</span>
                    <span className="text-amber-400">{formatMoney(est.totalCostInr, state.currency)}</span>
                  </div>
                </div>
              ) : est?.error ? (
                <div className="text-xs text-rose-400">{est.error}</div>
              ) : null}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-700 text-slate-300 hover:text-white text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!canSubmit}
                  onClick={() => {
                    onConfirm(vehicle.uid, destCityId, reassignHomeHub);
                    onClose();
                  }}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Confirm Relocation
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
