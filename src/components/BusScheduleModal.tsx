import { useState } from 'react';
import { CalendarClock, Trash2, X } from 'lucide-react';
import { CITY_MAP, INDIAN_CITIES } from '../data/cities';
import { VEHICLE_MAP } from '../data/vehicles';
import { BusSchedule, GameState, OwnedVehicle } from '../types/game';
import { formatMoney } from '../utils/format';

interface Props {
  state: GameState;
  vehicle: OwnedVehicle;
  existing?: BusSchedule;
  onClose: () => void;
  onSave: (params: {
    vehicleUid: string;
    originCityId: string;
    stopCityId?: string;
    destinationCityId: string;
    departureHour: number;
    enabled: boolean;
  }) => void;
  onDelete: (vehicleUid: string) => void;
}

export function BusScheduleModal({ state, vehicle, existing, onClose, onSave, onDelete }: Props) {
  const spec = VEHICLE_MAP[vehicle.catalogId];
  const roadCities = INDIAN_CITIES.filter((c) => !c.isIsland);
  const defaultDest =
    existing?.destinationCityId ??
    roadCities.find((c) => c.id !== vehicle.currentCityId && c.tier <= 2)?.id ??
    roadCities[0]?.id ??
    '';

  const [originCityId, setOriginCityId] = useState(existing?.originCityId ?? vehicle.currentCityId);
  const [stopCityId, setStopCityId] = useState(existing?.stopCityId ?? '');
  const [destinationCityId, setDestinationCityId] = useState(defaultDest);
  const [departureHour, setDepartureHour] = useState(existing?.departureHour ?? 21);
  const [enabled, setEnabled] = useState(existing?.enabled ?? true);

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
            <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-emerald-400" />
              Schedule Daily Route
            </h2>
            <p className="text-xs text-slate-400 truncate mt-0.5">
              {spec?.name} · {spec?.capacityPax} seats
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close timetable modal"
            className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400 font-medium">Origin City</label>
            <select
              value={originCityId}
              onChange={(e) => setOriginCityId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#0B111A] border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              {roadCities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.state}){state.hubs.some((h) => h.cityId === c.id) ? ' ★ Hub' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-400 font-medium">Optional Mid-Route Stop</label>
            <select
              value={stopCityId}
              onChange={(e) => setStopCityId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#0B111A] border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              <option value="">Direct (Non-stop)</option>
              {roadCities
                .filter((c) => c.id !== originCityId && c.id !== destinationCityId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    Via {c.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-400 font-medium">Destination City</label>
            <select
              value={destinationCityId}
              onChange={(e) => setDestinationCityId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#0B111A] border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              {roadCities
                .filter((c) => c.id !== originCityId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.state}){state.hubs.some((h) => h.cityId === c.id) ? ' ★ Hub' : ''}
                  </option>
                ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-medium">Daily Departure</label>
              <select
                value={departureHour}
                onChange={(e) => setDepartureHour(Number(e.target.value))}
                className="w-full h-11 px-3 rounded-xl bg-[#0B111A] border border-slate-700 text-sm text-slate-100 font-mono-num focus:outline-none focus:border-emerald-500"
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2.5 px-3 rounded-xl bg-[#0B111A] border border-slate-700 cursor-pointer mt-5 h-11 select-none">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="w-4 h-4 accent-emerald-500"
              />
              <span className="text-xs font-medium text-white">Auto-Run Daily</span>
            </label>
          </div>

          <div className="p-3 rounded-xl bg-[#0B111A] border border-slate-800 text-xs text-slate-400 space-y-1">
            <div>
              Route:{' '}
              <span className="text-slate-200 font-medium">
                {CITY_MAP[originCityId]?.name}
                {stopCityId ? ` → ${CITY_MAP[stopCityId]?.name}` : ''} → {CITY_MAP[destinationCityId]?.name}
              </span>
            </div>
            <div>Ticket prices &amp; seat occupancy scale dynamically for weekends (+18%) and festival surges (+20%).</div>
            {existing && existing.runsCompleted > 0 && (
              <div className="text-emerald-400 font-mono-num pt-1">
                {existing.runsCompleted} runs · Last occ. {existing.lastOccupancyPct ?? 0}% ·{' '}
                {formatMoney(existing.lastRevenueInr ?? 0, state.currency, { compact: true })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {existing && (
              <button
                type="button"
                onClick={() => {
                  onDelete(vehicle.uid);
                  onClose();
                }}
                aria-label="Delete timetable"
                className="min-h-[44px] px-3.5 rounded-xl border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onSave({
                  vehicleUid: vehicle.uid,
                  originCityId,
                  stopCityId: stopCityId || undefined,
                  destinationCityId,
                  departureHour,
                  enabled,
                });
                onClose();
              }}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
            >
              Save Daily Timetable
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
