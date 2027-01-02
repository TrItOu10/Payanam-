import { useState } from 'react';
import { AlertTriangle, ArrowRight, Clock, Globe, Leaf, Navigation, PackagePlus, X, Zap } from 'lucide-react';
import { CITY_MAP } from '../data/cities';
import { VEHICLE_MAP } from '../data/vehicles';
import { estimateTripCosts, getTurnaroundMultiplier } from '../data/contracts';
import { Contract, GameState } from '../types/game';
import {
  canVehicleTakeContract,
  estimateRelocationCost,
  getBaseTurnaroundHours,
  getCityOutboundDemand,
  getDepotFuelDiscountPct,
  getDriverSkillFuelDiscount,
} from '../engine/simulation';
import { canVehicleRunProject } from '../engine/lateGame';
import { formatDurationHours, formatMoney } from '../utils/format';

interface Props {
  state: GameState;
  contract: Contract;
  onClose: () => void;
  onConfirmDispatch: (contractId: string, vehicleUid: string, opts?: { takeAdvance?: boolean; stageAtHubId?: string }) => void;
  onQueueContract: (contractId: string, vehicleUid: string) => void;
  onRelocateToOrigin: (vehicleUid: string, originCityId: string) => void;
  onGoToDealer: () => void;
}

export function DispatchModal({
  state,
  contract,
  onClose,
  onConfirmDispatch,
  onQueueContract,
  onRelocateToOrigin,
  onGoToDealer,
}: Props) {
  const [takeAdvance, setTakeAdvance] = useState(false);
  const [stageAtHub, setStageAtHub] = useState(false);

  const orig = CITY_MAP[contract.originCityId];
  const dest = CITY_MAP[contract.destinationCityId];
  const origHub = state.hubs.find((h) => h.cityId === contract.originCityId);
  const destHub = state.hubs.find((h) => h.cityId === contract.destinationCityId);
  const destDemand = getCityOutboundDemand(state, contract.destinationCityId);
  const megaProject = contract.isMegaProject && contract.projectId
    ? (state.activeProjects ?? []).find((p) => p.id === contract.projectId && p.status === 'active') ?? null
    : null;
  const megaRemainingTonnes = megaProject
    ? Number(Math.max(0, megaProject.totalTonnes - megaProject.deliveredTonnes - megaProject.inTransitTonnes).toFixed(2))
    : 0;
  const canCrossDockStage = Boolean(!megaProject && destHub && destHub.level >= 2 && contract.kind === 'freight');
  const depotPct = origHub ? getDepotFuelDiscountPct(origHub.level) : 0;
  const eWayBillFeeInr = megaProject ? 0 : (contract.eWayBillFeeInr ?? 0);
  const loadingHours = getBaseTurnaroundHours(contract.mode) * getTurnaroundMultiplier(origHub?.level ?? 0);
  const advanceAmt = Math.round(contract.payoutInr * 0.25);

  const vehicleRows = state.vehicles
    .map((v) => {
      const spec = VEHICLE_MAP[v.catalogId];
      const check = megaProject
        ? (() => {
            const pCheck = canVehicleRunProject(v, megaProject);
            return {
              ok: pCheck.ok && megaRemainingTonnes > 0,
              reason: megaRemainingTonnes <= 0 ? 'All remaining tonnage already in transit.' : pCheck.reason,
              pickupDistanceKm: 0,
            };
          })()
        : canVehicleTakeContract(v, contract, state.hubs);
      const activeTrip = state.activeTrips.find((t) => t.id === v.activeTripId);
      const headingToOrigin =
        !megaProject &&
        v.status !== 'idle' &&
        v.status !== 'breakdown' &&
        !v.queuedContractId &&
        (activeTrip?.cargoDestinationCityId ?? activeTrip?.destinationCityId) === contract.originCityId;
      const queueCheck = headingToOrigin ? canVehicleTakeContract(v, contract, state.hubs, true) : null;
      const canQueue = Boolean(headingToOrigin && queueCheck?.ok);

      const pickupKm = check.pickupDistanceKm;
      const pickupEst =
        pickupKm > 0
          ? estimateTripCosts({
              vehicle: v,
              distanceKm: pickupKm,
              fuelPricesInr: state.fuelPricesInr,
              originCityId: v.currentCityId,
              destCityId: contract.originCityId,
              worldEvents: state.worldEvents,
              isInternational: contract.isInternational,
            })
          : null;
      const cargoEst = estimateTripCosts({
        vehicle: v,
        distanceKm: contract.distanceKm,
        fuelPricesInr: state.fuelPricesInr,
        originCityId: contract.originCityId,
        destCityId: contract.destinationCityId,
        worldEvents: state.worldEvents,
        isInternational: contract.isInternational,
      });
      const customsInr = megaProject ? cargoEst.customsFeeInr : (contract.customsFeeInr ?? cargoEst.customsFeeInr ?? 0);
      const skillDisc = getDriverSkillFuelDiscount(v.driver.skillLevel);
      const rawFuelInr = cargoEst.fuelCostInr + (pickupEst?.fuelCostInr ?? 0);
      const totalFuelInr = megaProject
        ? rawFuelInr
        : Math.round(rawFuelInr * (1 - depotPct / 100) * (1 - skillDisc));
      const totalTollInr = cargoEst.tollCostInr + (pickupEst?.tollCostInr ?? 0);
      const totalUpfrontInr = totalFuelInr + totalTollInr + customsInr + eWayBillFeeInr;
      const cashNeededAfterAdvance = Math.max(0, totalUpfrontInr - (!megaProject && takeAdvance ? advanceAmt : 0));
      const totalEtaHours = cargoEst.etaHours + (pickupEst?.etaHours ?? 0) + loadingHours;
      const vehPayoutInr = megaProject && spec
        ? Math.round(Math.min(megaRemainingTonnes, Math.max(0.5, spec.capacityKg / 1000)) * megaProject.perTripRateInrPerTonne)
        : contract.payoutInr;
      const esgPreviewBonus =
        !megaProject && contract.isEsgEligible && (spec?.isEv || spec?.fuelType === 'electric_rail' || spec?.mode === 'sea')
          ? Math.round(contract.payoutInr * ((contract.esgBonusPct ?? 12) / 100))
          : 0;
      const netInr = vehPayoutInr + esgPreviewBonus - totalUpfrontInr;

      const canRelocateHere =
        !check.ok &&
        v.status === 'idle' &&
        v.currentCityId !== contract.originCityId &&
        Boolean(check.reason?.toLowerCase().includes('relocate') || check.reason?.toLowerCase().includes('closer'));
      const relocateEst = canRelocateHere
        ? estimateRelocationCost(state, v, contract.originCityId)
        : null;

      return {
        vehicle: v,
        check,
        canQueue,
        queueCheck,
        canRelocateHere: Boolean(canRelocateHere && relocateEst && !relocateEst.error),
        relocateEst,
        pickupKm,
        pickupEst,
        cargoEst,
        customsInr,
        totalUpfrontInr,
        cashNeededAfterAdvance,
        totalEtaHours,
        netInr,
      };
    })
    .sort((a, b) => {
      if (a.check.ok !== b.check.ok) return a.check.ok ? -1 : 1;
      if (a.canQueue !== b.canQueue) return a.canQueue ? -1 : 1;
      if (a.canRelocateHere !== b.canRelocateHere) return a.canRelocateHere ? -1 : 1;
      return a.pickupKm - b.pickupKm;
    });

  const anyEligible = vehicleRows.some((r) => r.check.ok || r.canQueue);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#111827] border border-slate-800 rounded-t-2xl sm:rounded-2xl max-h-[85vh] flex flex-col overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-800 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-display text-lg font-semibold text-white">
              <span className="truncate">{orig?.name}</span>
              <ArrowRight className="w-4 h-4 text-slate-500 shrink-0" />
              <span className="truncate">{dest?.name}</span>
              {contract.isInternational && <Globe className="w-4 h-4 text-sky-400 shrink-0" />}
            </div>
            <p className="text-xs text-slate-400 mt-0.5 font-mono-num">
              {contract.mode.toUpperCase()} · {contract.title} · {contract.distanceKm} km · Payout{' '}
              {formatMoney(contract.payoutInr, state.currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dispatch dialog"
            className="w-9 h-9 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Empty-Return Warning */}
          {destDemand.level === 'low' && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/40 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong className="text-amber-300">Empty-Return Risk:</strong> Low outbound demand at {dest?.name} ({destDemand.activeLoads} loads). Plan a backhaul or return reserve.
              </span>
            </div>
          )}

          {/* Requirements & SLA metadata */}
          <div className="text-xs text-slate-400 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>
                Requires:{' '}
                <span className="text-slate-200 font-medium">
                  {contract.kind === 'passenger'
                    ? `${contract.requiredCapacityPax}+ seat bus`
                    : `${contract.mode.toUpperCase()} · ${(contract.requiredCapacityKg / 1000).toFixed(contract.requiredCapacityKg >= 10000 ? 0 : contract.requiredCapacityKg < 1000 ? 2 : 1)}t+ cargo`}
                </span>
              </span>
              {contract.cargoType && contract.cargoType !== 'general' && (
                <span className="text-cyan-400 font-medium">
                  · {contract.cargoType === 'cold_chain' ? 'Cold Chain' : contract.cargoType === 'tanker' ? 'Tanker' : contract.cargoType === 'flatbed' ? 'Flatbed' : contract.cargoType === 'express' ? 'Express Parcel' : contract.cargoType === 'passenger' ? 'Passenger' : contract.cargoType.toUpperCase()}
                  {contract.specialtyBonusPct ? ` (+${contract.specialtyBonusPct}%)` : ''}
                </span>
              )}
              {contract.kind === 'passenger' && contract.seatOccupancyPct != null && (
                <span className="text-emerald-400 font-mono-num">
                  · {contract.seatOccupancyPct}% seats booked
                </span>
              )}
              {contract.volumetricWeightKg && contract.mode === 'air' && (
                <span className="text-sky-400 font-mono-num">
                  · Vol. {(contract.volumetricWeightKg / 1000).toFixed(1)}t
                </span>
              )}
              <span>· Turnaround {formatDurationHours(loadingHours)}</span>
              <span>· SLA {formatDurationHours(contract.deadlineHours)}</span>
            </div>
            {contract.isExpressSla && (
              <div className="text-amber-300 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Express SLA: +{contract.slaEarlyBonusPct ?? 25}% early bonus / -{contract.slaLatePenaltyPct ?? 20}% late penalty &amp; rating impact
                </span>
              </div>
            )}
            <div className="text-[11px] text-slate-500">
              Strict origin dispatch: asset must be idle at {orig?.name}. Use &ldquo;Relocate&rdquo; below to deadhead an idle vehicle there first.
            </div>
            {contract.isEsgEligible && (
              <div className="text-emerald-400 flex items-center gap-1">
                <Leaf className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Green ESG Eligible: +{contract.esgBonusPct ?? 12}% bonus payout when hauled by EV, Electric Rail, or Sea
                </span>
              </div>
            )}
            {(depotPct > 0 || eWayBillFeeInr > 0) && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono-num">
                {depotPct > 0 && (
                  <span className="text-sky-400">
                    On-Site Depot: -{depotPct}% fuel/charging at {orig?.name} Hub
                  </span>
                )}
                {eWayBillFeeInr > 0 && (
                  <span className="text-slate-400">
                    E-Way Bill/GST: {formatMoney(eWayBillFeeInr, state.currency)}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 25% Contract Advance Option (spot contracts only) */}
          {!megaProject && (
            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0B111A] border border-slate-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={takeAdvance}
                onChange={(e) => setTakeAdvance(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
              <div className="text-xs min-w-0">
                <div className="font-medium text-white">
                  Request 25% Contract Advance ({formatMoney(advanceAmt, state.currency, { compact: true })})
                </div>
                <p className="text-slate-400 mt-0.5">
                  Credits working capital upfront to help cover fuel, tolls, and customs. Deducted from final payout on delivery.
                </p>
              </div>
            </label>
          )}
          {megaProject && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-0.5">
              <div className="font-semibold text-amber-300">
                Mega Project Load · {megaRemainingTonnes}t / {megaProject.totalTonnes}t remaining
              </div>
              <p className="text-[11px] text-amber-100/80">
                Bonus +{formatMoney(megaProject.completionBonusInr, state.currency, { compact: true })} on completion. Fine -{formatMoney(megaProject.penaltyInr, state.currency, { compact: true })} if missed.
              </p>
            </div>
          )}

          {/* Optional Cross-Dock Staging toggle */}
          {canCrossDockStage && (
            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-sky-500/8 border border-sky-500/30 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={stageAtHub}
                onChange={(e) => setStageAtHub(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-sky-400 rounded cursor-pointer"
              />
              <div className="text-xs min-w-0">
                <div className="font-medium text-sky-300 flex items-center gap-1.5">
                  <PackagePlus className="w-3.5 h-3.5" />
                  Stage at {dest?.name} Cross-Dock Bay (L{destHub?.level} Hub)
                </div>
                <p className="text-slate-400 mt-0.5">
                  Hold this load in warehouse staging to consolidate 2+ shipments for +15%–25% long-haul margin boost.
                </p>
              </div>
            </label>
          )}

          {state.vehicles.length === 0 ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm text-slate-300">You don’t own any vehicles yet.</p>
              <button
                type="button"
                onClick={onGoToDealer}
                className="min-h-[42px] px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                Open Dealership
              </button>
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-800/80 border-t border-b border-slate-800/80">
                {vehicleRows.map(
                  ({
                    vehicle,
                    check,
                    canQueue,
                    canRelocateHere,
                    relocateEst,
                    pickupKm,
                    pickupEst,
                    cargoEst,
                    customsInr,
                    totalUpfrontInr,
                    cashNeededAfterAdvance,
                    totalEtaHours,
                    netInr,
                  }) => {
                    const spec = VEHICLE_MAP[vehicle.catalogId];
                    const lateRisk = totalEtaHours > contract.deadlineHours;
                    return (
                      <div key={vehicle.uid} className="py-3.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-white truncate">{spec?.name}</div>
                          <div className="text-xs text-slate-400 font-mono-num mt-0.5">
                            At {CITY_MAP[vehicle.currentCityId]?.name}
                            {check.ok ? ' · At origin' : ''}
                            {' · '}
                            {Math.round(vehicle.condition)}% cond.
                          </div>
                          {check.ok ? (
                            <div className="space-y-0.5 mt-0.5 text-xs font-mono-num">
                              {pickupEst && (
                                <div className="text-[11px] text-sky-400">
                                  Pickup leg: {pickupKm} km · {formatDurationHours(pickupEst.etaHours)}
                                </div>
                              )}
                              <div>
                                <span className="text-slate-500">
                                  Upfront {formatMoney(totalUpfrontInr, state.currency, { compact: true })}
                                  {takeAdvance ? ` (need ${formatMoney(cashNeededAfterAdvance, state.currency, { compact: true })})` : ''}
                                  {customsInr > 0 ? ` incl. customs` : ''}
                                  {' · '}
                                </span>
                                <span className={netInr >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                                  Net {formatMoney(netInr, state.currency, { compact: true })}
                                </span>
                                <span className={`ml-2 ${lateRisk ? 'text-rose-400' : 'text-slate-400'}`}>
                                  ETA {formatDurationHours(totalEtaHours)}
                                </span>
                              </div>
                            </div>
                          ) : canQueue ? (
                            <div className="text-xs text-sky-400 mt-0.5 flex items-center gap-1">
                              <Clock className="w-3 h-3 shrink-0" />
                              <span>Arriving at {orig?.name} — ready to queue as next leg ({formatDurationHours(cargoEst.etaHours)})</span>
                            </div>
                          ) : canRelocateHere && relocateEst ? (
                            <div className="text-xs text-sky-300 mt-0.5 font-mono-num">
                              Deadhead {relocateEst.distanceKm} km · Est. {formatMoney(relocateEst.totalCostInr, state.currency, { compact: true })} · {formatDurationHours(relocateEst.etaHours)}
                            </div>
                          ) : (
                            <div className="text-xs text-rose-400 mt-0.5">{check.reason}</div>
                          )}
                        </div>
                        {canQueue ? (
                          <button
                            type="button"
                            onClick={() => onQueueContract(contract.id, vehicle.uid)}
                            className="min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl bg-sky-500/20 border border-sky-500/50 hover:bg-sky-500/30 text-sky-300 font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Queue Next
                          </button>
                        ) : canRelocateHere ? (
                          <button
                            type="button"
                            onClick={() => {
                              onRelocateToOrigin(vehicle.uid, contract.originCityId);
                              onClose();
                            }}
                            className="min-h-[44px] sm:min-h-[40px] px-3 rounded-xl bg-sky-500/15 border border-sky-500/50 hover:bg-sky-500/25 text-sky-300 font-semibold text-xs flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Navigation className="w-3 h-3" />
                            Relocate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onConfirmDispatch(contract.id, vehicle.uid, {
                                takeAdvance,
                                stageAtHubId: canCrossDockStage && stageAtHub ? contract.destinationCityId : undefined,
                              })
                            }
                            disabled={!check.ok}
                            className="min-h-[44px] sm:min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                          >
                            {canCrossDockStage && stageAtHub ? 'Stage' : 'Send'}
                          </button>
                        )}
                      </div>
                    );
                  }
                )}
              </div>

              {!anyEligible && (
                <div className="pt-2 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-400">
                    No idle vehicle is in range with matching capacity &amp; mode.
                  </span>
                  <button
                    type="button"
                    onClick={onGoToDealer}
                    className="text-xs font-medium text-amber-400 hover:text-amber-300 cursor-pointer whitespace-nowrap"
                  >
                    Buy Asset
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
