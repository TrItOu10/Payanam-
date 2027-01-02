import {
  CITY_MAP,
  calculateTerrainDistanceKm,
  getCorridorHighway,
} from '../data/cities';
import { getRouteDemand, getTerminalLabel } from './routeDemand';
import { estimateTripCosts, generateContract } from '../data/contracts';
import { VEHICLE_CATALOG, VEHICLE_MAP } from '../data/vehicles';
import {
  ActiveTrip,
  Contract,
  CurrencyCode,
  FinancialCategory,
  ForexHedge,
  FuelHedge,
  GameState,
  InboxMessage,
  ManagerRole,
  ManagerState,
  MegaProject,
  OwnedVehicle,
  RoutePreviewData,
  ToastNotice,
  TransportMode,
} from '../types/game';
import { formatMoney, formatSimClock } from '../utils/format';

export const MAX_INBOX_MESSAGES = 25;
export const HEDGE_UNLOCK_NET_WORTH_INR = 20000000; // ₹2 Cr

export interface ManagerMeta {
  role: ManagerRole;
  title: string;
  subtitle: string;
  monthlySalaryInr: number;
  bullets: string[];
}

export const MANAGER_CATALOG: ManagerMeta[] = [
  {
    role: 'hr',
    title: 'HR & Driver Manager',
    subtitle: 'Proactive fatigue & relief rotation',
    monthlySalaryInr: 120000,
    bullets: [
      'Auto-swaps drivers (≥72% fatigue) for fresh relief crew at L2+ hubs.',
      'Triggers smart rest before departure so trips never stall at 85%.',
      'Reduces fatigue-linked highway breakdowns across the fleet.',
    ],
  },
  {
    role: 'maintenance',
    title: 'Fleet Maintenance Manager',
    subtitle: 'Preventive hub servicing',
    monthlySalaryInr: 150000,
    bullets: [
      'Auto-services idle vehicles below your chosen condition threshold.',
      'Deducts exact workshop repair cost from company cash.',
      'Prevents costly mid-highway breakdowns & late SLA penalties.',
    ],
  },
  {
    role: 'dispatch',
    title: 'Dispatch Coordinator',
    subtitle: 'Smart autonomous fleet routing',
    monthlySalaryInr: 210000,
    bullets: [
      'Ranks spot loads by net profit/hr, specialty bonus, ESG perks & hub demand.',
      'Skips negative-margin & late-risk SLA orders automatically.',
      'Prioritizes accepted Mega Projects by urgency, handles backhauls & repositions stranded idle trucks.',
    ],
  },
];

export function getManagerMeta(role: ManagerRole): ManagerMeta {
  return MANAGER_CATALOG.find((m) => m.role === role) ?? MANAGER_CATALOG[0];
}

export function getManagerState(state: GameState, role: ManagerRole): ManagerState {
  const existing = (state.managers ?? []).find((m) => m.role === role);
  if (existing) return existing;
  const meta = getManagerMeta(role);
  return {
    role,
    hired: false,
    enabled: false,
    monthlySalaryInr: meta.monthlySalaryInr,
    maintenanceThreshold: role === 'maintenance' ? 45 : undefined,
    actionsPerformed: 0,
  };
}

export function isManagerActive(state: GameState, role: ManagerRole): boolean {
  const m = (state.managers ?? []).find((x) => x.role === role);
  return Boolean(m && m.hired && m.enabled);
}

export function hireManager(state: GameState, role: ManagerRole): { state: GameState; error?: string } {
  const existing = (state.managers ?? []).find((m) => m.role === role);
  if (existing?.hired) return { state, error: 'Manager already hired.' };
  const meta = getManagerMeta(role);
  const onboardingFee = Math.round(meta.monthlySalaryInr * 0.5);
  if (state.cashInr < onboardingFee) {
    return { state, error: `Need ${formatMoney(onboardingFee, state.currency)} onboarding retainer.` };
  }
  const clock = formatSimClock(state.simHours);
  const nextManager: ManagerState = {
    role,
    hired: true,
    enabled: true,
    monthlySalaryInr: meta.monthlySalaryInr,
    hiredAtDay: clock.day,
    maintenanceThreshold: role === 'maintenance' ? 45 : undefined,
    actionsPerformed: 0,
  };
  const nextManagers = [
    ...(state.managers ?? []).filter((m) => m.role !== role),
    nextManager,
  ];
  const next = localAddLedger(
    {
      ...state,
      cashInr: state.cashInr - onboardingFee,
      managers: nextManagers,
      toasts: localPushToast(state, 'success', `${meta.title} Hired`, `Active immediately. Salary ${formatMoney(meta.monthlySalaryInr, state.currency, { compact: true })}/mo prorated daily.`),
    },
    'manager_salary',
    `Onboarding retainer — ${meta.title}`,
    -onboardingFee
  );
  return { state: next };
}

export function fireManager(state: GameState, role: ManagerRole): GameState {
  const meta = getManagerMeta(role);
  return {
    ...state,
    managers: (state.managers ?? []).filter((m) => m.role !== role),
    toasts: localPushToast(state, 'info', `${meta.title} Released`, 'Monthly salary stopped immediately.'),
  };
}

export function toggleManager(state: GameState, role: ManagerRole): GameState {
  return {
    ...state,
    managers: (state.managers ?? []).map((m) =>
      m.role === role ? { ...m, enabled: !m.enabled } : m
    ),
  };
}

export function setMaintenanceThreshold(state: GameState, threshold: 35 | 45 | 55): GameState {
  return {
    ...state,
    managers: (state.managers ?? []).map((m) =>
      m.role === 'maintenance' ? { ...m, maintenanceThreshold: threshold } : m
    ),
  };
}

// Local self-contained helpers so lateGame.ts has zero circular imports
function localPushToast(
  state: GameState,
  tone: ToastNotice['tone'],
  title: string,
  message: string,
  category?: ToastNotice['category']
): ToastNotice[] {
  const notice: ToastNotice = {
    id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tone,
    title,
    message,
    timestamp: Date.now(),
    category,
  };
  return [notice, ...state.toasts].slice(0, 4);
}

function localAddLedger(
  state: GameState,
  category: FinancialCategory,
  description: string,
  amountInr: number
): GameState {
  const clock = formatSimClock(state.simHours);
  const entry = {
    id: `lg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    day: clock.day,
    hour: clock.hour,
    category,
    description,
    amountInr: Math.round(amountInr),
  };
  const totals = { ...state.totals };
  const monthlyTracker = { ...state.monthlyTracker };
  if (amountInr > 0 && ['revenue', 'carbon_credit', 'esg_bonus', 'project_bonus'].includes(category)) {
    const amt = Math.round(amountInr);
    totals.revenueInr += amt;
    monthlyTracker.revenueInr += amt;
  }
  if (amountInr < 0) {
    const abs = Math.abs(Math.round(amountInr));
    if (category === 'manager_salary') {
      totals.managerSalariesInr = (totals.managerSalariesInr ?? 0) + abs;
      monthlyTracker.managerSalariesInr = (monthlyTracker.managerSalariesInr ?? 0) + abs;
    }
    if (category === 'maintenance') totals.maintenanceInr += abs;
    if (category === 'wages') totals.wagesInr += abs;
    if (category === 'events') totals.eventsInr += abs;
    if (
      ['fuel', 'tolls', 'wages', 'maintenance', 'events', 'interest', 'customs', 'permit', 'eway_bill', 'manager_salary', 'hedge_premium'].includes(
        category
      )
    ) {
      monthlyTracker.expensesInr += abs;
    }
  }
  return {
    ...state,
    totals,
    monthlyTracker,
    ledger: [entry, ...state.ledger].slice(0, 140),
  };
}

// =========================================================================
// INBOX ("FREIGHT OFFICE") — STRICTLY CAPPED AT 25 MESSAGES
// =========================================================================

export function pushInboxMessage(
  messages: InboxMessage[],
  msg: Omit<InboxMessage, 'id' | 'read'>
): InboxMessage[] {
  const full: InboxMessage = {
    ...msg,
    id: `inb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    read: false,
  };
  return [full, ...messages].slice(0, MAX_INBOX_MESSAGES);
}

export function getUnreadInboxCount(state: GameState): number {
  return (state.inboxMessages ?? []).filter((m) => !m.read).length;
}

export function markInboxRead(state: GameState, messageId: string): GameState {
  return {
    ...state,
    inboxMessages: (state.inboxMessages ?? []).map((m) =>
      m.id === messageId ? { ...m, read: true } : m
    ),
  };
}

export function markAllInboxRead(state: GameState): GameState {
  return {
    ...state,
    inboxMessages: (state.inboxMessages ?? []).map((m) => ({ ...m, read: true })),
  };
}

export function resolveInboxAction(
  state: GameState,
  messageId: string,
  actionId: string
): {
  state: GameState;
  error?: string;
  acceptedContractId?: string;
  breakdownChoice?: 'mechanic' | 'tow';
  openBackhaul?: boolean;
} {
  const msg = (state.inboxMessages ?? []).find((m) => m.id === messageId);
  if (!msg || msg.resolved) return { state };
  const action = msg.actions?.find((a) => a.id === actionId);
  if (!action) return { state };

  if (actionId === 'bd_mechanic' || actionId === 'bd_tow') {
    return {
      state: {
        ...state,
        inboxMessages: (state.inboxMessages ?? []).map((m) =>
          m.id === messageId ? { ...m, read: true } : m
        ),
      },
      breakdownChoice: actionId === 'bd_mechanic' ? 'mechanic' : 'tow',
    };
  }

  if (actionId === 'open_backhaul') {
    return {
      state: {
        ...state,
        inboxMessages: (state.inboxMessages ?? []).map((m) =>
          m.id === messageId ? { ...m, read: true, resolved: true, resolvedLabel: 'Opened Return Options' } : m
        ),
      },
      openBackhaul: true,
    };
  }

  if (actionId === 'dismiss_backhaul') {
    return {
      state: {
        ...state,
        pendingBackhaul: null,
        inboxMessages: (state.inboxMessages ?? []).map((m) =>
          m.id === messageId ? { ...m, read: true, resolved: true, resolvedLabel: 'Kept Parked' } : m
        ),
      },
    };
  }

  if (msg.type === 'direct_offer' && msg.contractData) {
    if (actionId === 'decline') {
      return {
        state: {
          ...state,
          inboxMessages: (state.inboxMessages ?? []).map((m) =>
            m.id === messageId
              ? { ...m, read: true, resolved: true, resolvedLabel: 'Declined' }
              : m
          ),
        },
      };
    }
    if (msg.expiresAtHours && state.simHours > msg.expiresAtHours) {
      return {
        state: {
          ...state,
          inboxMessages: (state.inboxMessages ?? []).map((m) =>
            m.id === messageId
              ? { ...m, read: true, resolved: true, resolvedLabel: 'Expired' }
              : m
          ),
        },
        error: 'This direct client offer has expired.',
      };
    }
    const existing = state.contracts.some((c) => c.id === msg.contractData!.id);
    const contractToAdd: Contract = {
      ...msg.contractData,
      isDirectOffer: true,
      expiresAtHours: Math.max(msg.contractData.expiresAtHours, state.simHours + 18),
    };
    const nextContracts = existing ? state.contracts : [contractToAdd, ...state.contracts];
    return {
      acceptedContractId: contractToAdd.id,
      state: {
        ...state,
        contracts: nextContracts,
        inboxMessages: (state.inboxMessages ?? []).map((m) =>
          m.id === messageId
            ? { ...m, read: true, resolved: true, resolvedLabel: 'Added to Dispatch Board' }
            : m
        ),
        toasts: localPushToast(
          state,
          'success',
          'Direct Spot Offer Accepted',
          `${contractToAdd.cargo} added to your Market board ready for dispatch.`
        ),
      },
    };
  }

  if (msg.type === 'driver_alert') {
    const cost = action.costInr ?? 0;
    const delay = action.delayHours ?? 0;
    if (cost > 0 && state.cashInr < cost) {
      return {
        state,
        error: `Need ${formatMoney(cost, state.currency)} to authorize this option.`,
      };
    }
    let next: GameState = {
      ...state,
      cashInr: state.cashInr - cost,
      activeTrips: delay > 0 && msg.tripId
        ? state.activeTrips.map((t) =>
            t.id === msg.tripId
              ? {
                  ...t,
                  deadlineAtHours: t.deadlineAtHours - delay * 0.15,
                  phaseElapsedHours: Math.max(0, (t.phaseElapsedHours ?? 0) - delay),
                  progressKm: Math.max(0, t.progressKm - t.baseSpeedKmh * delay * 0.35),
                }
              : t
          )
        : state.activeTrips,
      inboxMessages: (state.inboxMessages ?? []).map((m) =>
        m.id === messageId
          ? { ...m, read: true, resolved: true, resolvedLabel: action.label }
          : m
      ),
    };
    if (cost > 0) {
      next = localAddLedger(next, 'events', `Driver alert — ${action.label}`, -cost);
    }
    next.toasts = localPushToast(
      next,
      cost > 0 ? 'info' : 'warning',
      'Driver Updated',
      cost > 0
        ? `Authorized "${action.label}" (${formatMoney(cost, next.currency)}). Trip proceeding on schedule.`
        : `Driver instructed to "${action.label}". Slight ETA slip expected.`
    );
    return { state: next };
  }

  return {
    state: {
      ...state,
      inboxMessages: (state.inboxMessages ?? []).map((m) =>
        m.id === messageId ? { ...m, read: true, resolved: true, resolvedLabel: action.label } : m
      ),
    },
  };
}

// =========================================================================
// CONTRACT BIDDING & NEGOTIATION
// =========================================================================

export function isNegotiableContract(contract: Contract): boolean {
  if (contract.negotiated || contract.isNegotiationLocked) return false;
  const orig = CITY_MAP[contract.originCityId];
  const dest = CITY_MAP[contract.destinationCityId];
  return Boolean(
    contract.isExpressSla ||
      contract.isInternational ||
      contract.isDirectOffer ||
      orig?.tier === 1 ||
      dest?.tier === 1
  );
}

export function calculateNegotiationProbability(
  state: GameState,
  contract: Contract,
  payoutBoostPct: number,
  deadlineBoostPct: number
): number {
  const repFactor = (state.reputation - 2.5) * 14; // +21% at 4.0★, +35% at 5.0★
  const hasOriginHub = state.hubs.some((h) => h.cityId === contract.originCityId);
  const hasDestHub = state.hubs.some((h) => h.cityId === contract.destinationCityId);
  const hubBonus = (hasOriginHub ? 10 : 0) + (hasDestHub ? 6 : 0);
  const modeBonus = state.vehicles.some((v) => VEHICLE_MAP[v.catalogId]?.mode === contract.mode) ? 10 : -18;
  const askPenalty = payoutBoostPct * 2.5 + deadlineBoostPct * 1.1;
  const raw = 66 + repFactor + hubBonus + modeBonus - askPenalty;
  return Math.max(8, Math.min(96, Math.round(raw)));
}

export function attemptNegotiateContract(
  state: GameState,
  contractId: string,
  payoutBoostPct: number,
  deadlineBoostPct: number
): { state: GameState; accepted: boolean; probability: number; message: string } {
  const contract = state.contracts.find((c) => c.id === contractId);
  if (!contract) {
    return { state, accepted: false, probability: 0, message: 'Contract no longer available.' };
  }
  const clampedPayout = Math.max(0, Math.min(25, payoutBoostPct));
  const clampedDeadline = Math.max(0, Math.min(25, deadlineBoostPct));
  if (clampedPayout === 0 && clampedDeadline === 0) {
    return { state, accepted: false, probability: 100, message: 'Increase payout or deadline to negotiate.' };
  }

  const probability = calculateNegotiationProbability(state, contract, clampedPayout, clampedDeadline);
  const roll = Math.random() * 100;
  const accepted = roll <= probability;

  if (accepted) {
    const newPayout = Math.round(contract.payoutInr * (1 + clampedPayout / 100));
    const newDeadline = Number((contract.deadlineHours * (1 + clampedDeadline / 100)).toFixed(1));
    const msg = `Client accepted! Payout locked at ${formatMoney(newPayout, state.currency)}${clampedDeadline > 0 ? ` (+${clampedDeadline}% time)` : ''}.`;
    return {
      accepted: true,
      probability,
      message: msg,
      state: {
        ...state,
        contracts: state.contracts.map((c) =>
          c.id === contractId
            ? {
                ...c,
                payoutInr: newPayout,
                deadlineHours: newDeadline,
                negotiated: true,
                isNegotiationLocked: true,
              }
            : c
        ),
        toasts: localPushToast(state, 'success', 'Deal Negotiated!', msg),
      },
    };
  }

  const msg = `Client rejected your counter-offer (${probability}% odds) and pulled the load.`;
  return {
    accepted: false,
    probability,
    message: msg,
    state: {
      ...state,
      contracts: state.contracts.filter((c) => c.id !== contractId),
      toasts: localPushToast(state, 'warning', 'Offer Withdrawn', msg),
    },
  };
}

// =========================================================================
// ROUTE PREVIEW OVERLAY DATA
// =========================================================================

export function computeRoutePreview(state: GameState, contract: Contract): RoutePreviewData {
  const { distanceKm, terrainFactor } = calculateTerrainDistanceKm(
    contract.originCityId,
    contract.destinationCityId,
    contract.mode
  );
  const effectiveDist = contract.distanceKm || distanceKm;

  // Prefer matching idle vehicle at origin, then any matching mode vehicle, else catalog spec
  const idleMatch = state.vehicles.find(
    (v) =>
      v.status === 'idle' &&
      v.currentCityId === contract.originCityId &&
      VEHICLE_MAP[v.catalogId]?.mode === contract.mode
  );
  const anyMatch =
    idleMatch ??
    state.vehicles.find((v) => VEHICLE_MAP[v.catalogId]?.mode === contract.mode);

  const fallbackSpec =
    VEHICLE_CATALOG.find((s) => s.category === contract.requiredCategory) ??
    VEHICLE_CATALOG.find((s) => s.mode === contract.mode) ??
    VEHICLE_CATALOG[0];

  const dummyVehicle: OwnedVehicle = anyMatch ?? {
    uid: 'preview',
    catalogId: fallbackSpec.id,
    nickname: fallbackSpec.name,
    registrationNo: 'PREVIEW',
    currentCityId: contract.originCityId,
    homeHubId: contract.originCityId,
    condition: 100,
    odometerKm: 0,
    status: 'idle',
    returnPolicy: 'manual',
    driver: {
      name: 'Preview',
      experienceYears: 5,
      rating: 4.5,
      dailySalaryInr: fallbackSpec.dailyDriverSalaryInr,
      skillLevel: 'Experienced',
      xpKm: 0,
      cleanDeliveries: 0,
      fatigue: 0,
    },
    totalRevenueInr: 0,
    totalCostInr: 0,
    totalBusyHours: 0,
    tripsCompleted: 0,
    purchasedDay: 1,
    purchasedAtHours: 0,
  };

  const spec = VEHICLE_MAP[dummyVehicle.catalogId] ?? fallbackSpec;
  const effectiveFuelPrices = getEffectiveFuelPricesMap(state);
  const est = estimateTripCosts({
    vehicle: dummyVehicle,
    distanceKm: effectiveDist,
    fuelPricesInr: effectiveFuelPrices,
    originCityId: contract.originCityId,
    destCityId: contract.destinationCityId,
    worldEvents: state.worldEvents,
    isInternational: contract.isInternational,
  });

  const estFeesInr =
    est.tollCostInr + (contract.customsFeeInr ?? 0) + (contract.eWayBillFeeInr ?? 0);
  const estNetProfitInr = Math.round(contract.payoutInr - est.fuelCostInr - estFeesInr);
  const demand = getRouteDemand({
    originCityId: contract.originCityId,
    destCityId: contract.destinationCityId,
    mode: contract.mode,
    kind: contract.kind,
    simHours: state.simHours,
    worldEvents: state.worldEvents,
    activeTrips: state.activeTrips,
    hubs: state.hubs,
  });
  const baseTurnaround =
    contract.kind === 'passenger'
      ? 0.35
      : spec.mode === 'air'
      ? 0.85
      : spec.mode === 'sea'
      ? 4.5
      : spec.mode === 'rail'
      ? 2.6
      : 0.65;

  return {
    contractId: contract.id,
    originCityId: contract.originCityId,
    destinationCityId: contract.destinationCityId,
    mode: contract.mode,
    distanceKm: effectiveDist,
    terrainMultiplier: terrainFactor,
    highway: contract.highway || getCorridorHighway(contract.originCityId, contract.destinationCityId, contract.mode),
    estFuelInr: est.fuelCostInr,
    estFeesInr,
    estEtaHours: Number((est.etaHours + baseTurnaround).toFixed(1)),
    estNetProfitInr,
    routeDemandLevel: contract.routeDemandLevel ?? demand.level,
    routeDemandMultiplier: contract.routeDemandMultiplier ?? demand.multiplier,
    routeDemandReason: contract.routeDemandReason ?? demand.reason,
    terminalOriginLabel: getTerminalLabel(CITY_MAP[contract.originCityId], contract.mode, contract.kind),
    terminalDestLabel: getTerminalLabel(CITY_MAP[contract.destinationCityId], contract.mode, contract.kind),
    handlingFeeInr: contract.handlingFeeInr ?? spec.handlingFeeInr,
    volumetricWeightKg: contract.volumetricWeightKg,
  };
}

// =========================================================================
// TREASURY: FUEL & FOREX HEDGING (UNLOCKED AT ₹2 Cr NET WORTH)
// =========================================================================

export function getEffectiveFuelPrice(
  state: GameState,
  fuelType: 'diesel' | 'atf' | 'marine_fuel'
): { spotPrice: number; effectivePrice: number; activeHedge: FuelHedge | null } {
  const spotPrice = state.fuelPricesInr[fuelType];
  const activeHedge =
    (state.activeHedges?.fuel ?? []).find(
      (h) => h.fuelType === fuelType && h.expiresAtHours > state.simHours
    ) ?? null;
  return {
    spotPrice,
    effectivePrice: activeHedge ? activeHedge.lockedPriceInr : spotPrice,
    activeHedge,
  };
}

export function getEffectiveFuelPricesMap(state: GameState): GameState['fuelPricesInr'] {
  const d = getEffectiveFuelPrice(state, 'diesel').effectivePrice;
  const a = getEffectiveFuelPrice(state, 'atf').effectivePrice;
  const m = getEffectiveFuelPrice(state, 'marine_fuel').effectivePrice;
  return {
    ...state.fuelPricesInr,
    diesel: d,
    atf: a,
    marine_fuel: m,
  };
}

export function getFuelHedgePremiumInr(
  fuelType: 'diesel' | 'atf' | 'marine_fuel',
  durationDays: 30 | 60 | 90
): number {
  const basePerDay = fuelType === 'atf' ? 12000 : fuelType === 'marine_fuel' ? 10500 : 7500;
  const mult = durationDays === 90 ? 2.35 : durationDays === 60 ? 1.7 : 1.0;
  return Math.round(basePerDay * 30 * mult * 0.25);
}

export function getForexHedgePremiumInr(durationDays: 30 | 60 | 90): number {
  const mult = durationDays === 90 ? 2.2 : durationDays === 60 ? 1.65 : 1.0;
  return Math.round(180000 * mult);
}

export function purchaseFuelHedge(
  state: GameState,
  fuelType: 'diesel' | 'atf' | 'marine_fuel',
  durationDays: 30 | 60 | 90,
  netWorthInr: number
): { state: GameState; error?: string } {
  if (netWorthInr < HEDGE_UNLOCK_NET_WORTH_INR) {
    return { state, error: `Requires ${formatMoney(HEDGE_UNLOCK_NET_WORTH_INR, state.currency, { compact: true })} Net Worth.` };
  }
  const existing = (state.activeHedges?.fuel ?? []).find(
    (h) => h.fuelType === fuelType && h.expiresAtHours > state.simHours
  );
  if (existing) {
    return { state, error: `An active ${fuelType.toUpperCase()} hedge is already locked.` };
  }
  const premium = getFuelHedgePremiumInr(fuelType, durationDays);
  if (state.cashInr < premium) {
    return { state, error: `Need ${formatMoney(premium, state.currency)} upfront hedge premium.` };
  }
  const lockedPrice = state.fuelPricesInr[fuelType];
  const hedge: FuelHedge = {
    id: `fh-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    fuelType,
    lockedPriceInr: lockedPrice,
    durationDays,
    startedAtHours: state.simHours,
    expiresAtHours: state.simHours + durationDays * 24,
    premiumPaidInr: premium,
    realizedDeltaInr: 0,
  };
  let next: GameState = {
    ...state,
    cashInr: state.cashInr - premium,
    activeHedges: {
      fuel: [...(state.activeHedges?.fuel ?? []), hedge],
      forex: [...(state.activeHedges?.forex ?? [])],
    },
  };
  const label = fuelType === 'atf' ? 'ATF Jet Fuel' : fuelType === 'marine_fuel' ? 'Marine Bunker' : 'Diesel';
  next = localAddLedger(next, 'hedge_premium', `${durationDays}d Fuel Hedge (${label} @ ₹${lockedPrice.toFixed(1)})`, -premium);
  next.toasts = localPushToast(next, 'success', 'Fuel Price Locked', `${label} hedged at ₹${lockedPrice.toFixed(1)} for ${durationDays} days.`);
  return { state: next };
}

export function purchaseForexHedge(
  state: GameState,
  currency: Exclude<CurrencyCode, 'INR'>,
  durationDays: 30 | 60 | 90,
  netWorthInr: number
): { state: GameState; error?: string } {
  if (netWorthInr < HEDGE_UNLOCK_NET_WORTH_INR) {
    return { state, error: `Requires ${formatMoney(HEDGE_UNLOCK_NET_WORTH_INR, state.currency, { compact: true })} Net Worth.` };
  }
  const intlUnlocked =
    state.international.unlockedModes.air ||
    state.international.unlockedModes.sea ||
    state.international.unlockedModes.rail;
  if (!intlUnlocked) {
    return { state, error: 'Unlock International Division to purchase Forex hedges.' };
  }
  const existing = (state.activeHedges?.forex ?? []).find(
    (h) => h.currency === currency && h.expiresAtHours > state.simHours
  );
  if (existing) {
    return { state, error: `An active ${currency} FX hedge is already locked.` };
  }
  const premium = getForexHedgePremiumInr(durationDays);
  if (state.cashInr < premium) {
    return { state, error: `Need ${formatMoney(premium, state.currency)} upfront FX hedge premium.` };
  }
  const lockedMultiplier = Number((state.fxSpotMultiplier ?? 1.0).toFixed(3));
  const hedge: ForexHedge = {
    id: `fx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    currency,
    lockedMultiplier,
    durationDays,
    startedAtHours: state.simHours,
    expiresAtHours: state.simHours + durationDays * 24,
    premiumPaidInr: premium,
    realizedDeltaInr: 0,
  };
  let next: GameState = {
    ...state,
    cashInr: state.cashInr - premium,
    activeHedges: {
      fuel: [...(state.activeHedges?.fuel ?? [])],
      forex: [...(state.activeHedges?.forex ?? []), hedge],
    },
  };
  next = localAddLedger(next, 'hedge_premium', `${durationDays}d FX Hedge (${currency} @ ${lockedMultiplier.toFixed(3)}x)`, -premium);
  next.toasts = localPushToast(next, 'success', 'Forex Rate Locked', `${currency}/INR hedged for ${durationDays} days.`);
  return { state: next };
}

// =========================================================================
// CORPORATE MEGA PROJECTS (MULTI-TRIP BULK DEALS)
// =========================================================================

const PROJECT_TEMPLATES: Array<{
  title: string;
  client: string;
  cargo: string;
  allowedModes: TransportMode[];
  totalTonnes: number;
  durationDays: number;
  ratePerTonne: number;
  bonusInr: number;
  penaltyInr: number;
  ratingBoost: number;
  isInternational?: boolean;
}> = [
  {
    title: 'Expressway Cement Supply',
    client: 'NHAI Infra Consortium',
    cargo: 'Bulk Portland Cement',
    allowedModes: ['road', 'rail'],
    totalTonnes: 120,
    durationDays: 10,
    ratePerTonne: 2800,
    bonusInr: 450000,
    penaltyInr: 150000,
    ratingBoost: 0.15,
  },
  {
    title: 'Metro Rail Steel Girder Contract',
    client: 'Bharat Metro Corp',
    cargo: 'Structural Steel Coils',
    allowedModes: ['road', 'rail'],
    totalTonnes: 180,
    durationDays: 12,
    ratePerTonne: 3400,
    bonusInr: 720000,
    penaltyInr: 220000,
    ratingBoost: 0.2,
  },
  {
    title: 'Coastal Solar Farm Equipment',
    client: 'Surya Renewables Ltd',
    cargo: 'PV Modules & Inverters',
    allowedModes: ['road', 'sea', 'rail'],
    totalTonnes: 150,
    durationDays: 11,
    ratePerTonne: 3900,
    bonusInr: 680000,
    penaltyInr: 190000,
    ratingBoost: 0.18,
  },
  {
    title: 'Industrial Port Container Blitz',
    client: 'GlobalTrade Maritime',
    cargo: 'Export Container Lots',
    allowedModes: ['sea', 'air', 'rail'],
    totalTonnes: 220,
    durationDays: 14,
    ratePerTonne: 5200,
    bonusInr: 1450000,
    penaltyInr: 350000,
    ratingBoost: 0.25,
    isInternational: true,
  },
  {
    title: 'Regional FMCG Festive Restock',
    client: 'Apex Retail Network',
    cargo: 'Palletized Consumer Goods',
    allowedModes: ['road', 'rail'],
    totalTonnes: 80,
    durationDays: 9,
    ratePerTonne: 3100,
    bonusInr: 320000,
    penaltyInr: 100000,
    ratingBoost: 0.12,
  },
];

export function generateMegaProject(state: GameState): MegaProject | null {
  const hubs = state.hubs;
  if (hubs.length === 0) return null;
  const intlOpen = state.international.unlockedModes.air || state.international.unlockedModes.sea;
  const eligible = PROJECT_TEMPLATES.filter((t) => (!t.isInternational || intlOpen));
  const tpl = eligible[Math.floor(Math.random() * eligible.length)];
  const originHub = hubs[Math.floor(Math.random() * hubs.length)];
  const originCity = CITY_MAP[originHub.cityId];
  if (!originCity) return null;

  const candidates = Object.values(CITY_MAP).filter((c) => {
    if (c.id === originCity.id) return false;
    if (tpl.isInternational) return Boolean(c.isInternational && (c.isPort || c.hasAirport));
    if (c.isInternational || c.isIsland) return false;
    const dist = calculateTerrainDistanceKm(originCity.id, c.id, 'road').distanceKm;
    return dist >= 160 && dist <= 1300 && c.tier <= 2;
  });
  if (candidates.length === 0) return null;
  const destCity = candidates[Math.floor(Math.random() * candidates.length)];

  // Scale tonnage modestly with early fleet so deals stay exciting and achievable
  const fleetTons = Math.max(
    4,
    state.vehicles.reduce((s, v) => s + (VEHICLE_MAP[v.catalogId]?.capacityKg ?? 0) / 1000, 0)
  );
  const scaleFactor = Math.max(0.3, Math.min(1.6, fleetTons / 45));
  const scaledTonnes = Math.max(12, Math.round((tpl.totalTonnes * scaleFactor) / 5) * 5);

  return {
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: tpl.title,
    client: tpl.client,
    cargo: tpl.cargo,
    originCityId: originCity.id,
    destinationCityId: destCity.id,
    allowedModes: tpl.allowedModes,
    totalTonnes: scaledTonnes,
    deliveredTonnes: 0,
    inTransitTonnes: 0,
    deadlineAtHours: state.simHours + Math.max(4, Math.min(7, tpl.durationDays)) * 24,
    createdAtHours: state.simHours,
    durationDays: tpl.durationDays,
    completionBonusInr: Math.round(tpl.bonusInr * Math.max(0.5, scaleFactor)),
    penaltyInr: Math.round(tpl.penaltyInr * Math.max(0.4, scaleFactor)),
    ratingBoost: tpl.ratingBoost,
    perTripRateInrPerTonne: tpl.ratePerTonne,
    status: 'available',
    isInternational: tpl.isInternational,
    assignedVehicleUids: [],
  };
}

export function acceptMegaProject(
  state: GameState,
  projectId: string
): { state: GameState; error?: string } {
  const project = (state.activeProjects ?? []).find((p) => p.id === projectId);
  if (!project) return { state, error: 'Mega Project tender not found.' };
  if (project.status !== 'available') return { state, error: 'This tender is no longer open.' };
  const durationDays = project.durationDays ?? 10;
  const next: GameState = {
    ...state,
    activeProjects: (state.activeProjects ?? []).map((p) =>
      p.id === projectId
        ? {
            ...p,
            status: 'active',
            acceptedAtHours: state.simHours,
            deadlineAtHours: state.simHours + durationDays * 24,
          }
        : p
    ),
    toasts: localPushToast(
      state,
      'success',
      'Mega Project Accepted',
      `${project.title} is now active (${durationDays}d deadline). Assign loads from Spot Loads or Mega Projects, or let Dispatch Coordinator handle it.`,
      'action'
    ),
  };
  return { state: next };
}

export function declineMegaProject(state: GameState, projectId: string): GameState {
  const project = (state.activeProjects ?? []).find((p) => p.id === projectId);
  if (!project || project.status !== 'available') return state;
  return {
    ...state,
    activeProjects: (state.activeProjects ?? []).filter((p) => p.id !== projectId),
    toasts: localPushToast(
      state,
      'info',
      'Tender Declined',
      `${project.title} declined with no penalty.`,
      'action'
    ),
  };
}

export function buildProjectSpotContract(
  project: MegaProject,
  state: GameState
): Contract | null {
  if (project.status !== 'active') return null;
  const remainingTonnes = Number(
    Math.max(0, project.totalTonnes - project.deliveredTonnes - project.inTransitTonnes).toFixed(2)
  );
  if (remainingTonnes <= 0) return null;

  const preferredMode: TransportMode =
    project.allowedModes.find((m) =>
      state.vehicles.some((v) => v.status === 'idle' && canVehicleRunProject(v, project).ok && VEHICLE_MAP[v.catalogId]?.mode === m)
    ) ??
    project.allowedModes[0] ??
    'road';

  const { distanceKm } = calculateTerrainDistanceKm(
    project.originCityId,
    project.destinationCityId,
    preferredMode
  );
  const sampleVeh = state.vehicles.find((v) => canVehicleRunProject(v, project).ok);
  const sampleCapTonnes = sampleVeh
    ? Math.max(0.5, (VEHICLE_MAP[sampleVeh.catalogId]?.capacityKg ?? 10000) / 1000)
    : 10;
  const estHaulTonnes = Number(Math.min(remainingTonnes, sampleCapTonnes).toFixed(2));
  const estPayout = Math.round(estHaulTonnes * project.perTripRateInrPerTonne);
  const hoursLeft = Math.max(0.5, Number((project.deadlineAtHours - state.simHours).toFixed(1)));

  return {
    id: `mega:${project.id}`,
    kind: 'freight',
    mode: preferredMode,
    title: project.title,
    cargo: `${project.cargo} (${remainingTonnes}t left)`,
    originCityId: project.originCityId,
    destinationCityId: project.destinationCityId,
    distanceKm,
    highway: getCorridorHighway(project.originCityId, project.destinationCityId, preferredMode),
    requiredCategory:
      preferredMode === 'air'
        ? 'air'
        : preferredMode === 'sea'
        ? 'sea'
        : preferredMode === 'rail'
        ? 'rail'
        : 'heavy',
    requiredCapacityKg: 500,
    requiredCapacityPax: 0,
    basePayoutInr: estPayout,
    payoutInr: estPayout,
    surgeMultiplier: 1,
    hubBonusApplied: state.hubs.some((h) => h.cityId === project.originCityId),
    expiresAtHours: project.deadlineAtHours,
    createdAtHours: project.createdAtHours,
    deadlineHours: hoursLeft,
    isInternational: project.isInternational,
    isNegotiationLocked: true,
    isMegaProject: true,
    projectId: project.id,
    projectRemainingTonnes: remainingTonnes,
    projectTotalTonnes: project.totalTonnes,
    projectCompletionBonusInr: project.completionBonusInr,
    projectPenaltyInr: project.penaltyInr,
    projectAllowedModes: project.allowedModes,
  };
}

export function canVehicleRunProject(vehicle: OwnedVehicle, project: MegaProject): { ok: boolean; reason?: string } {
  const spec = VEHICLE_MAP[vehicle.catalogId];
  if (!spec) return { ok: false, reason: 'Unknown vehicle.' };
  if (vehicle.status !== 'idle') return { ok: false, reason: 'Vehicle is busy.' };
  if (spec.capacityKg <= 0) return { ok: false, reason: 'Freight vehicles only.' };
  if (!project.allowedModes.includes(spec.mode)) {
    return { ok: false, reason: `Requires ${project.allowedModes.join('/').toUpperCase()} mode.` };
  }
  const distToOrigin = calculateTerrainDistanceKm(vehicle.currentCityId, project.originCityId, spec.mode).distanceKm;
  if (distToOrigin > 260) {
    return { ok: false, reason: `Move vehicle closer to ${CITY_MAP[project.originCityId]?.name} (${distToOrigin} km away).` };
  }
  return { ok: true };
}

export function assignVehicleToProject(
  state: GameState,
  projectId: string,
  vehicleUid: string
): { state: GameState; error?: string } {
  const project = (state.activeProjects ?? []).find((p) => p.id === projectId && p.status === 'active');
  const vehicle = state.vehicles.find((v) => v.uid === vehicleUid);
  if (!project || !vehicle) return { state, error: 'Project or vehicle not found.' };
  const check = canVehicleRunProject(vehicle, project);
  if (!check.ok) return { state, error: check.reason };
  const spec = VEHICLE_MAP[vehicle.catalogId]!;
  const remainingTonnes = Math.max(0, project.totalTonnes - project.deliveredTonnes - project.inTransitTonnes);
  if (remainingTonnes <= 0) {
    return { state, error: 'All remaining tonnage is already in transit!' };
  }
  const haulTonnes = Number(Math.min(remainingTonnes, Math.max(0.5, spec.capacityKg / 1000)).toFixed(2));
  const origCity = CITY_MAP[project.originCityId];
  const destCity = CITY_MAP[project.destinationCityId];
  const { distanceKm, waypoints } = calculateTerrainDistanceKm(project.originCityId, project.destinationCityId, spec.mode);
  const pickupKm =
    vehicle.currentCityId === project.originCityId
      ? 0
      : calculateTerrainDistanceKm(vehicle.currentCityId, project.originCityId, spec.mode).distanceKm;

  const estFuelPrices = getEffectiveFuelPricesMap(state);
  const est = estimateTripCosts({
    vehicle,
    distanceKm,
    fuelPricesInr: estFuelPrices,
    originCityId: project.originCityId,
    destCityId: project.destinationCityId,
    worldEvents: state.worldEvents,
    isInternational: project.isInternational,
  });
  const pickupEst =
    pickupKm > 0
      ? estimateTripCosts({
          vehicle,
          distanceKm: pickupKm,
          fuelPricesInr: estFuelPrices,
          originCityId: vehicle.currentCityId,
          destCityId: project.originCityId,
          worldEvents: state.worldEvents,
        })
      : null;

  const totalCost = est.fuelCostInr + est.tollCostInr + (pickupEst?.fuelCostInr ?? 0) + (pickupEst?.tollCostInr ?? 0) + est.customsFeeInr;
  if (state.cashInr < totalCost - 50000) {
    return { state, error: `Need ${formatMoney(totalCost, state.currency)} for fuel & fees.` };
  }

  const tripPayout = Math.round(haulTonnes * project.perTripRateInrPerTonne);
  const tripId = `tr-proj-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  const trip: ActiveTrip = {
    id: tripId,
    vehicleUid: vehicle.uid,
    contractId: null,
    kind: 'freight',
    mode: spec.mode,
    phase: pickupKm > 0 ? 'pickup' : 'loading',
    resumePhaseAfterStop: pickupKm > 0 ? 'pickup' : 'cargo',
    label: `${project.title} (${haulTonnes}t)`,
    originCityId: pickupKm > 0 ? vehicle.currentCityId : project.originCityId,
    destinationCityId: pickupKm > 0 ? project.originCityId : project.destinationCityId,
    cargoOriginCityId: project.originCityId,
    cargoDestinationCityId: project.destinationCityId,
    cargoDistanceKm: distanceKm,
    cargoHighway: getCorridorHighway(project.originCityId, project.destinationCityId, spec.mode),
    phaseDurationHours: 0.7,
    phaseElapsedHours: 0,
    distanceKm: pickupKm > 0 ? pickupKm : distanceKm,
    progressKm: 0,
    highway: getCorridorHighway(
      pickupKm > 0 ? vehicle.currentCityId : project.originCityId,
      pickupKm > 0 ? project.originCityId : project.destinationCityId,
      spec.mode
    ),
    startedAtHours: state.simHours,
    deadlineAtHours: project.deadlineAtHours,
    baseSpeedKmh: spec.speedKmh,
    currentSpeedKmh: spec.speedKmh,
    payoutInr: tripPayout,
    customsFeeInr: est.customsFeeInr,
    fuelCostInr: est.fuelCostInr + (pickupEst?.fuelCostInr ?? 0),
    tollCostInr: est.tollCostInr + (pickupEst?.tollCostInr ?? 0),
    weatherPenalty: 0,
    expresswayBoost: 0,
    breakdownPaused: false,
    breakdownSlowFactor: 1,
    isPendingEvent: false,
    isInternational: project.isInternational,
    waypoints: pickupKm > 0 ? undefined : waypoints,
    projectId: project.id,
    projectTonnes: haulTonnes,
  };

  let next: GameState = {
    ...state,
    cashInr: state.cashInr - totalCost,
    activeTrips: [...state.activeTrips, trip],
    activeProjects: (state.activeProjects ?? []).map((p) =>
      p.id === project.id
        ? {
            ...p,
            inTransitTonnes: Number((p.inTransitTonnes + haulTonnes).toFixed(2)),
            assignedVehicleUids: Array.from(new Set([...p.assignedVehicleUids, vehicle.uid])),
          }
        : p
    ),
    vehicles: state.vehicles.map((v) =>
      v.uid === vehicle.uid
        ? {
            ...v,
            status: pickupKm > 0 ? 'en_route_to_pickup' : 'loading',
            activeTripId: tripId,
            totalCostInr: v.totalCostInr + totalCost,
          }
        : v
    ),
  };
  next = localAddLedger(next, 'fuel', `Mega Project haul (${project.title}) — ${origCity?.name} → ${destCity?.name}`, -totalCost);
  next.toasts = localPushToast(
    next,
    'success',
    'Project Vehicle Dispatched',
    `${spec.name} carrying ${haulTonnes}t for ${project.title}.`,
    'delivery'
  );
  return { state: next };
}

// =========================================================================
// PERIODIC LATE-GAME TICK (CALLED FROM advanceSimulation)
// =========================================================================

export function runLateGameTick(
  state: GameState,
  isNewDay: boolean,
  callbacks: {
    serviceVehicle: (s: GameState, uid: string) => { state: GameState; error?: string };
    dispatchContract: (s: GameState, contractId: string, uid: string) => { state: GameState; error?: string };
    canVehicleTakeContract: (v: OwnedVehicle, c: Contract, hubs: GameState['hubs']) => { ok: boolean };
    relocateVehicle?: (s: GameState, uid: string, destCityId: string) => { state: GameState; error?: string };
  }
): GameState {
  let next: GameState = state;
  let managers = [...(next.managers ?? [])];
  let inbox = [...(next.inboxMessages ?? [])];

  // Ensure 1–2 optional Mega Project tenders exist on the board
  const openProjList = (next.activeProjects ?? []).filter(
    (p) => p.status === 'available' || p.status === 'active'
  );
  if (
    openProjList.length < 2 &&
    next.simHours - (next.lastProjectCheckHours ?? 0) >= 12
  ) {
    const newProj = generateMegaProject(next);
    if (newProj) {
      const kept = (next.activeProjects ?? []).filter((p) => p.status !== 'expired');
      next = {
        ...next,
        activeProjects: [newProj, ...kept].slice(0, 6),
        lastProjectCheckHours: next.simHours,
      };
    } else {
      next = { ...next, lastProjectCheckHours: next.simHours };
    }
  } else if ((next.activeProjects ?? []).length === 0) {
    const newProj = generateMegaProject(next);
    if (newProj) {
      next = { ...next, activeProjects: [newProj], lastProjectCheckHours: next.simHours };
    }
  }

  // Daily processing: manager salaries, hedge expiry, FX shift, project expiry, bank notice
  if (isNewDay) {
    // Shift spot FX multiplier gently (0.94 to 1.06)
    const curFx = next.fxSpotMultiplier ?? 1.0;
    const nextFx = Number(Math.max(0.94, Math.min(1.06, curFx + (Math.random() - 0.5) * 0.025)).toFixed(3));
    next = { ...next, fxSpotMultiplier: nextFx };

    // Prorated daily salaries for enabled managers
    for (const m of managers) {
      if (!m.hired || !m.enabled) continue;
      const daily = Math.round(m.monthlySalaryInr / 30);
      next = { ...next, cashInr: next.cashInr - daily };
      next = localAddLedger(next, 'manager_salary', `Daily salary — ${getManagerMeta(m.role).title}`, -daily);
    }

    // Expire finished fuel & forex hedges
    const remainingFuel = (next.activeHedges?.fuel ?? []).filter((h) => {
      if (h.expiresAtHours <= next.simHours) {
        inbox = pushInboxMessage(inbox, {
          type: 'bank_notice',
          sender: 'Payanam Treasury Desk',
          title: `${h.durationDays}d Fuel Hedge Matured`,
          body: `Your ${h.fuelType.toUpperCase()} price lock @ ₹${h.lockedPriceInr.toFixed(1)} expired. Realized net hedge impact: ${h.realizedDeltaInr >= 0 ? '+' : ''}${formatMoney(h.realizedDeltaInr, next.currency)}.`,
          createdAtHours: next.simHours,
        });
        return false;
      }
      return true;
    });
    const remainingForex = (next.activeHedges?.forex ?? []).filter((h) => {
      if (h.expiresAtHours <= next.simHours) {
        inbox = pushInboxMessage(inbox, {
          type: 'bank_notice',
          sender: 'Payanam Treasury Desk',
          title: `${h.durationDays}d ${h.currency} FX Hedge Matured`,
          body: `Your ${h.currency}/INR lock expired. Realized FX delta: ${h.realizedDeltaInr >= 0 ? '+' : ''}${formatMoney(h.realizedDeltaInr, next.currency)}.`,
          createdAtHours: next.simHours,
        });
        return false;
      }
      return true;
    });
    next = { ...next, activeHedges: { fuel: remainingFuel, forex: remainingForex } };

    // Check deadlines: unaccepted offers expire harmlessly; ONLY accepted ('active') projects incur a penalty
    next = {
      ...next,
      activeProjects: (next.activeProjects ?? []).map((p) => {
        if (p.status === 'available' && next.simHours > p.deadlineAtHours) {
          return { ...p, status: 'expired' as const };
        }
        if (p.status === 'active' && next.simHours > p.deadlineAtHours) {
          next = localAddLedger(next, 'events', `Mega Project penalty — ${p.title}`, -p.penaltyInr);
          next = {
            ...next,
            cashInr: next.cashInr - p.penaltyInr,
            reputation: Math.max(1.0, Number((next.reputation - 0.1).toFixed(2))),
          };
          inbox = pushInboxMessage(inbox, {
            type: 'regulatory',
            sender: p.client,
            title: `Contract Missed: ${p.title}`,
            body: `Delivered ${p.deliveredTonnes}/${p.totalTonnes}t before deadline. Penalty charged: ${formatMoney(p.penaltyInr, next.currency)}.`,
            createdAtHours: next.simHours,
          });
          next.toasts = localPushToast(
            next,
            'danger',
            'Mega Project Fine Charged',
            `${p.title} missed deadline — ${formatMoney(p.penaltyInr, next.currency)} penalty applied.`,
            'alert'
          );
          return { ...p, status: 'failed' as const };
        }
        return p;
      }),
    };

    // Loan EMI reminder notice if low cash
    const totalEmi = next.loans.reduce((s, l) => s + l.dailyEmiInr, 0);
    if (totalEmi > 0 && next.cashInr < totalEmi * 4) {
      inbox = pushInboxMessage(inbox, {
        type: 'bank_notice',
        sender: 'Bharat Commercial Bank',
        title: 'Upcoming Loan EMI Notice',
        body: `Daily EMI outflow is ${formatMoney(totalEmi, next.currency)}. Keep liquidity above 4 days of obligations to protect your credit rating.`,
        createdAtHours: next.simHours,
      });
    }
  }

  // Manager 1: HR Manager — proactively swap fatigued drivers at L2+ hubs & enforce smart rest
  const hrIdx = managers.findIndex((m) => m.role === 'hr' && m.hired && m.enabled);
  if (hrIdx >= 0) {
    let swaps = 0;
    const updatedVehicles = next.vehicles.map((v) => {
      const fatigue = v.driver.fatigue ?? 0;
      if (fatigue < 72) return v;
      const hub = next.hubs.find((h) => h.cityId === v.currentCityId);
      if (v.status === 'idle' && hub && hub.level >= 2) {
        swaps += 1;
        return { ...v, driver: { ...v.driver, fatigue: 0 } };
      }
      if (v.status === 'idle' && fatigue >= 78) {
        swaps += 1;
        return { ...v, driver: { ...v.driver, fatigue: Math.max(15, fatigue - 50) } };
      }
      return v;
    });
    if (swaps > 0) {
      next = { ...next, vehicles: updatedVehicles };
      managers = managers.map((m, idx) =>
        idx === hrIdx ? { ...m, actionsPerformed: m.actionsPerformed + swaps } : m
      );
    }
  }

  // Manager 2: Maintenance Manager — auto-service idle vehicles below threshold
  const maintIdx = managers.findIndex((m) => m.role === 'maintenance' && m.hired && m.enabled);
  if (maintIdx >= 0) {
    const threshold = managers[maintIdx].maintenanceThreshold ?? 45;
    let servicedCount = 0;
    for (const v of next.vehicles) {
      if (v.status === 'idle' && v.condition < threshold) {
        const res = callbacks.serviceVehicle(next, v.uid);
        if (!res.error) {
          next = res.state;
          servicedCount += 1;
        }
      }
    }
    if (servicedCount > 0) {
      managers = managers.map((m, idx) =>
        idx === maintIdx ? { ...m, actionsPerformed: m.actionsPerformed + servicedCount } : m
      );
    }
  }

  // Manager 3: Dispatch Coordinator — smart autonomous fleet routing (profit/hr, specialty, urgency, hub repositioning)
  const dispIdx = managers.findIndex((m) => m.role === 'dispatch' && m.hired && m.enabled);
  if (dispIdx >= 0 && next.cashInr > 90000) {
    const effectiveFuelPrices = getEffectiveFuelPricesMap(next);
    const idleCount = next.vehicles.filter((v) => v.status === 'idle' && !v.activeTripId).length;
    const maxDispatchPerTick = Math.max(3, Math.min(8, Math.ceil(idleCount * 0.5)));

    const scoreSpotContract = (v: OwnedVehicle, c: Contract): number => {
      const spec = VEHICLE_MAP[v.catalogId];
      if (!spec) return -Infinity;
      const origHub = next.hubs.find((h) => h.cityId === c.originCityId);
      const depotDisc = origHub ? (origHub.level >= 3 ? 0.14 : origHub.level === 2 ? 0.09 : 0.05) : 0;
      const est = estimateTripCosts({
        vehicle: v,
        distanceKm: c.distanceKm,
        fuelPricesInr: effectiveFuelPrices,
        originCityId: c.originCityId,
        destCityId: c.destinationCityId,
        worldEvents: next.worldEvents,
        isInternational: c.isInternational,
      });
      const pickupKm =
        v.currentCityId === c.originCityId
          ? 0
          : calculateTerrainDistanceKm(v.currentCityId, c.originCityId, spec.mode).distanceKm;
      const pickupEst =
        pickupKm > 0
          ? estimateTripCosts({
              vehicle: v,
              distanceKm: pickupKm,
              fuelPricesInr: effectiveFuelPrices,
              originCityId: v.currentCityId,
              destCityId: c.originCityId,
              worldEvents: next.worldEvents,
            })
          : null;

      const totalFuel = Math.round((est.fuelCostInr + (pickupEst?.fuelCostInr ?? 0)) * (1 - depotDisc));
      const totalTolls = est.tollCostInr + (pickupEst?.tollCostInr ?? 0);
      const totalFees = (c.customsFeeInr ?? 0) + (c.eWayBillFeeInr ?? 0);
      const totalEtaHours = est.etaHours + (pickupEst?.etaHours ?? 0) + (spec.mode === 'air' ? 0.9 : spec.mode === 'sea' ? 2.8 : spec.mode === 'rail' ? 1.6 : 0.65);

      // Avoid Express SLA late penalties automatically
      if (c.isExpressSla && totalEtaHours > c.deadlineHours * 0.98) {
        return -Infinity;
      }

      const esgBonus =
        c.isEsgEligible && (spec.isEv || spec.fuelType === 'electric_rail' || spec.mode === 'sea')
          ? Math.round(c.payoutInr * ((c.esgBonusPct ?? 12) / 100))
          : 0;
      const specialtyMatch = Boolean(c.requiredSpecialty && spec.specialty === c.requiredSpecialty);
      const specialtyBonus = specialtyMatch ? 1.25 : 1.0;

      const netProfit = c.payoutInr + esgBonus - totalFuel - totalTolls - totalFees;
      if (netProfit <= 0) return -Infinity; // never dispatch money-losing orders

      // Capacity utilization bonus (avoid wasting a 40t trailer on a 2t job if better jobs exist)
      const utilRatio =
        c.kind === 'passenger'
          ? Math.min(1, c.requiredCapacityPax / Math.max(1, spec.capacityPax))
          : Math.min(1, c.requiredCapacityKg / Math.max(1, spec.capacityKg));
      const utilFactor = 0.72 + utilRatio * 0.35;

      // Network / demand positioning factor
      const destCity = CITY_MAP[c.destinationCityId];
      const toOwnedHub = next.hubs.some((h) => h.cityId === c.destinationCityId);
      const destDemand = destCity?.demandScore ?? 60;
      const positionFactor = toOwnedHub
        ? 1.22
        : destDemand >= 78
        ? 1.1
        : destDemand < 58
        ? 0.8
        : 1.0;

      const profitPerHour = netProfit / Math.max(1.5, totalEtaHours);
      const returnHubBonus =
        v.returnPolicy === 'prefer_hub_backhaul' && v.currentCityId !== v.homeHubId && toOwnedHub
          ? 1.35
          : 1.0;
      const directOfferBonus = c.isDirectOffer ? 1.12 : 1.0;

      return profitPerHour * specialtyBonus * utilFactor * positionFactor * returnHubBonus * directOfferBonus;
    };

    let dispatchedCount = 0;
    for (const v of [...next.vehicles]) {
      if (v.status !== 'idle' || v.condition < 30 || v.activeTripId) continue;
      const spec = VEHICLE_MAP[v.catalogId];
      if (!spec) continue;
      if (spec.isEv && (v.batteryPct ?? 100) < 25) continue;

      // Priority 1: Accepted Mega Projects with remaining tonnage, ranked by deadline urgency
      const matchingProjects = (next.activeProjects ?? [])
        .filter((p) => {
          if (p.status !== 'active') return false;
          const remaining = p.totalTonnes - p.deliveredTonnes - p.inTransitTonnes;
          return remaining > 0 && canVehicleRunProject(v, p).ok;
        })
        .sort((a, b) => {
          const cap = Math.max(0.5, spec.capacityKg / 1000);
          const aTripsLeft = Math.max(1, Math.ceil((a.totalTonnes - a.deliveredTonnes - a.inTransitTonnes) / cap));
          const bTripsLeft = Math.max(1, Math.ceil((b.totalTonnes - b.deliveredTonnes - b.inTransitTonnes) / cap));
          const aSlack = (a.deadlineAtHours - next.simHours) / aTripsLeft;
          const bSlack = (b.deadlineAtHours - next.simHours) / bTripsLeft;
          return aSlack - bSlack;
        });

      if (matchingProjects.length > 0) {
        const res = assignVehicleToProject(next, matchingProjects[0].id, v.uid);
        if (!res.error) {
          next = res.state;
          dispatchedCount += 1;
          if (dispatchedCount >= maxDispatchPerTick) break;
          continue;
        }
      }

      // Priority 2: Best net-profit/hr spot contract respecting return policy & specialty
      const scored = next.contracts
        .filter((c) => c.expiresAtHours > next.simHours && callbacks.canVehicleTakeContract(v, c, next.hubs).ok)
        .map((c) => ({ contract: c, score: scoreSpotContract(v, c) }))
        .filter((x) => Number.isFinite(x.score) && x.score > 0)
        .sort((a, b) => b.score - a.score);

      if (scored.length > 0) {
        const res = callbacks.dispatchContract(next, scored[0].contract.id, v.uid);
        if (!res.error) {
          next = res.state;
          dispatchedCount += 1;
          if (dispatchedCount >= maxDispatchPerTick) break;
          continue;
        }
      }

      // Priority 3: Smart autonomous hub repositioning if stuck idle away from all hubs with no profitable load
      const isAtAnyHub = next.hubs.some((h) => h.cityId === v.currentCityId);
      if (!isAtAnyHub && callbacks.relocateVehicle && next.cashInr > 350000 && next.hubs.length > 0) {
        // Prefer an owned hub that hosts an active accepted Mega Project matching this vehicle, else nearest owned hub
        const targetProjectHub = (next.activeProjects ?? []).find(
          (p) =>
            p.status === 'active' &&
            p.totalTonnes - p.deliveredTonnes - p.inTransitTonnes > 0 &&
            p.allowedModes.includes(spec.mode) &&
            spec.capacityKg > 0 &&
            next.hubs.some((h) => h.cityId === p.originCityId)
        );
        const destHubId = targetProjectHub
          ? targetProjectHub.originCityId
          : [...next.hubs].sort(
              (a, b) =>
                calculateTerrainDistanceKm(v.currentCityId, a.cityId, spec.mode).distanceKm -
                calculateTerrainDistanceKm(v.currentCityId, b.cityId, spec.mode).distanceKm
            )[0]?.cityId;

        if (destHubId && destHubId !== v.currentCityId) {
          const dist = calculateTerrainDistanceKm(v.currentCityId, destHubId, spec.mode).distanceKm;
          if (dist > 0 && dist <= 900) {
            const res = callbacks.relocateVehicle(next, v.uid, destHubId);
            if (!res.error) {
              next = res.state;
              dispatchedCount += 1;
              if (dispatchedCount >= maxDispatchPerTick) break;
            }
          }
        }
      }
    }
    if (dispatchedCount > 0) {
      managers = managers.map((m, idx) =>
        idx === dispIdx ? { ...m, actionsPerformed: m.actionsPerformed + dispatchedCount } : m
      );
    }
  }

  // Periodic Inbox messages: Direct Client Spot Offers & Interactive Driver Alerts
  if (next.simHours - (next.lastInboxCheckHours ?? 0) >= 14) {
    next = { ...next, lastInboxCheckHours: next.simHours };
    const roll = Math.random();
    if (roll < 0.48 && next.hubs.length > 0) {
      // Spawn an exclusive time-limited Direct Client Offer
      const originHub = next.hubs[Math.floor(Math.random() * next.hubs.length)];
      const baseOffer = generateContract({
        simHours: next.simHours,
        hubs: next.hubs,
        vehicles: next.vehicles,
        worldEvents: next.worldEvents,
        reputation: next.reputation,
        international: next.international,
        forcedOriginCityId: originHub.cityId,
      });
      const boostedPayout = Math.round(baseOffer.payoutInr * 1.18);
      const directOffer: Contract = {
        ...baseOffer,
        id: `dir-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title: `Direct Client: ${baseOffer.cargo}`,
        payoutInr: boostedPayout,
        isDirectOffer: true,
        expiresAtHours: next.simHours + 20,
      };
      const origName = CITY_MAP[directOffer.originCityId]?.name ?? 'Origin';
      const destName = CITY_MAP[directOffer.destinationCityId]?.name ?? 'Dest';
      inbox = pushInboxMessage(inbox, {
        type: 'direct_offer',
        sender: 'Corporate Key Accounts',
        title: `Exclusive Spot Offer (+18%): ${origName} → ${destName}`,
        body: `Priority shipper offering ${formatMoney(boostedPayout, next.currency)} for ${directOffer.cargo} (${directOffer.distanceKm} km). Expires in 20h.`,
        createdAtHours: next.simHours,
        expiresAtHours: next.simHours + 20,
        contractData: directOffer,
        actions: [
          { id: 'accept', label: 'Add to Dispatch Board', style: 'primary', contractId: directOffer.id },
          { id: 'decline', label: 'Decline', style: 'secondary' },
        ],
      });
    } else if (roll < 0.82 && next.activeTrips.length > 0) {
      // Interactive Driver Alert with 2 choices on an active road trip
      const roadTrip = next.activeTrips.find((t) => t.mode === 'road' && t.phase === 'cargo');
      if (roadTrip) {
        const veh = next.vehicles.find((v) => v.uid === roadTrip.vehicleUid);
        const bypassCost = Math.round(1200 + Math.random() * 2400);
        inbox = pushInboxMessage(inbox, {
          type: 'driver_alert',
          sender: veh?.driver.name ?? 'En-route Driver',
          title: `Delay on ${roadTrip.highway}`,
          body: `Traffic congestion reported ahead of ${CITY_MAP[roadTrip.destinationCityId]?.name ?? 'destination'}. Take the paid toll bypass for ${formatMoney(bypassCost, next.currency)} or wait 2 hours?`,
          createdAtHours: next.simHours,
          tripId: roadTrip.id,
          actions: [
            { id: 'bypass', label: `Paid Bypass (${formatMoney(bypassCost, next.currency)})`, style: 'primary', costInr: bypassCost },
            { id: 'wait', label: 'Wait 2 Hours', style: 'secondary', delayHours: 2 },
          ],
        });
      }
    }
  }

  return {
    ...next,
    managers,
    inboxMessages: inbox.slice(0, MAX_INBOX_MESSAGES),
  };
}
