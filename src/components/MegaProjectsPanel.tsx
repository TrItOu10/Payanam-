import React, { useState } from 'react';
import { Award, Briefcase, Clock, MapPin, Truck } from 'lucide-react';
import { CITY_MAP } from '../data/cities';
import { VEHICLE_MAP } from '../data/vehicles';
import { canVehicleRunProject } from '../engine/lateGame';
import { GameState } from '../types/game';
import { formatMoney } from '../utils/format';

interface MegaProjectsPanelProps {
  state: GameState;
  onDispatchProjectVehicle: (projectId: string, vehicleUid: string) => void;
}

export const MegaProjectsPanel: React.FC<MegaProjectsPanelProps> = ({
  state,
  onDispatchProjectVehicle,
}) => {
  const [selectedVehByProj, setSelectedVehByProj] = useState<Record<string, string>>({});
  const projects = state.activeProjects ?? [];

  if (projects.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6 text-center">
        <Briefcase className="h-8 w-8 text-slate-600 mx-auto mb-2" />
        <p className="text-sm font-semibold text-slate-200">No active infrastructure tenders</p>
        <p className="text-xs text-slate-400 mt-1">
          Corporate Mega Projects refresh automatically every 12 in-game hours.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {projects.map((proj) => {
        const orig = CITY_MAP[proj.originCityId];
        const dest = CITY_MAP[proj.destinationCityId];
        const deliveredPct = Math.min(100, (proj.deliveredTonnes / proj.totalTonnes) * 100);
        const transitPct = Math.min(
          100 - deliveredPct,
          (proj.inTransitTonnes / proj.totalTonnes) * 100
        );
        const hoursLeft = Math.max(0, proj.deadlineAtHours - state.simHours);
        const daysLeft = (hoursLeft / 24).toFixed(1);
        const eligibleVehicles = state.vehicles.filter((v) => canVehicleRunProject(v, proj).ok);
        const selectedUid = selectedVehByProj[proj.id] ?? eligibleVehicles[0]?.uid ?? '';
        const isDone = proj.status === 'completed';
        const isFailed = proj.status === 'failed';

        return (
          <div
            key={proj.id}
            className={`rounded-2xl border p-4 ${
              isDone
                ? 'bg-emerald-950/20 border-emerald-500/30'
                : isFailed
                ? 'bg-rose-950/20 border-rose-500/30'
                : 'bg-[#111827] border-slate-800/90'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    Mega Project
                  </span>
                  {proj.isInternational && (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                      Global
                    </span>
                  )}
                  <span className="text-[10px] uppercase font-semibold text-slate-400">
                    {proj.allowedModes.join(' / ')}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-100 mt-1">{proj.title}</h3>
                <p className="text-[11px] text-slate-400">
                  {proj.client} · {proj.cargo}
                </p>
              </div>
              <div className="text-right">
                <div className="text-xs font-mono-num font-bold text-emerald-400 flex items-center justify-end gap-1">
                  <Award className="h-3.5 w-3.5" />
                  +{formatMoney(proj.completionBonusInr, state.currency, { compact: true })} bonus
                </div>
                <div className="text-[11px] text-slate-400 font-mono-num mt-0.5 flex items-center justify-end gap-1">
                  <Clock className="h-3 w-3" />
                  {isDone ? 'Completed' : isFailed ? 'Deadline Missed' : `${daysLeft}d left`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-300 mb-3">
              <MapPin className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span className="font-semibold">{orig?.name}</span>
              <span className="text-slate-500">→</span>
              <span className="font-semibold">{dest?.name}</span>
              <span className="ml-auto text-[11px] font-mono-num text-slate-400">
                {formatMoney(proj.perTripRateInrPerTonne, state.currency)}/t
              </span>
            </div>

            {/* Tonnage progress bar */}
            <div className="mb-3">
              <div className="flex items-center justify-between text-[11px] mb-1 font-mono-num">
                <span className="text-slate-300">
                  <strong className="text-emerald-400">{proj.deliveredTonnes}t</strong> delivered
                  {proj.inTransitTonnes > 0 && (
                    <span className="text-amber-400"> · {proj.inTransitTonnes}t en route</span>
                  )}
                </span>
                <span className="text-slate-400">{proj.totalTonnes}t total</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden flex">
                <div
                  className="h-full bg-emerald-400 transition-all duration-300"
                  style={{ width: `${deliveredPct}%` }}
                />
                <div
                  className="h-full bg-amber-400/80 transition-all duration-300"
                  style={{ width: `${transitPct}%` }}
                />
              </div>
            </div>

            {proj.status === 'active' && (
              <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-800/80">
                {eligibleVehicles.length > 0 ? (
                  <>
                    <select
                      value={selectedUid}
                      onChange={(e) =>
                        setSelectedVehByProj((prev) => ({ ...prev, [proj.id]: e.target.value }))
                      }
                      className="flex-1 min-h-[42px] rounded-xl bg-slate-900 border border-slate-700 px-3 text-xs text-slate-100"
                    >
                      {eligibleVehicles.map((v) => {
                        const spec = VEHICLE_MAP[v.catalogId];
                        return (
                          <option key={v.uid} value={v.uid}>
                            {v.nickname || spec?.name} ({((spec?.capacityKg ?? 0) / 1000).toFixed(1)}t · {CITY_MAP[v.currentCityId]?.name})
                          </option>
                        );
                      })}
                    </select>
                    <button
                      onClick={() => selectedUid && onDispatchProjectVehicle(proj.id, selectedUid)}
                      className="min-h-[42px] px-4 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 flex items-center justify-center gap-1.5 shrink-0"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      Dispatch Load
                    </button>
                  </>
                ) : (
                  <div className="text-[11px] text-slate-400 py-1.5">
                    Park an idle {proj.allowedModes.join('/').toUpperCase()} freight vehicle within 260 km of{' '}
                    <span className="text-slate-200 font-semibold">{orig?.name}</span> to haul loads.
                    <span className="text-rose-400 ml-1">
                      Penalty: -{formatMoney(proj.penaltyInr, state.currency, { compact: true })}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
