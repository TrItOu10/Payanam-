import {
  CITY_MAP,
  DRIVER_NAMES,
  STATE_RTO_PREFIX,
  calculateTerrainDistanceKm,
  getCorridorHighway,
  getModeAvailabilityError,
} from '../data/cities';
import {
  LOAN_OFFERS,
  MILESTONES,
  ensureBalancedModeContracts,
  ensureGuaranteedLocalContracts,
  estimateTripCosts,
  generateBackhaulContractsForVehicle,
  generateContract,
  generateHubLocalContracts,
  generateInitialContracts,
  getTurnaroundMultiplier,
} from '../data/contracts';
import { generateGeographyTiedEvent } from '../data/events';
import { VEHICLE_MAP, isCategoryUnlocked } from '../data/vehicles';
import { getBusSeatMetrics, getRouteDemand } from './routeDemand';
import {
  ActiveLoan,
  ActiveTrip,
  BusSchedule,
  Contract,
  CurrencyCode,
  DriverSkillLevel,
  FinancialCategory,
  GameState,
  Hub,
  HubLevel,
  MonthlyRecap,
  OwnedVehicle,
  RegionName,
  ReturnPolicy,
  StagedCargoItem,
  StartingScenarioId,
  ToastNotice,
} from '../types/game';
import { formatMoney, formatSimClock } from '../utils/format';
import { getEffectiveFuelPrice, pushInboxMessage, runLateGameTick } from './lateGame';

export const STARTING_CAPITAL_INR = 850000;
export const MAX_PICKUP_RADIUS_KM = 160;
export const EMERGENCY_FUEL_CREDIT_INR = 150000;
export const CROSS_BORDER_RAIL_PERMIT_FEE_INR = 20000000; // ₹2 Cr
export const CROSS_BORDER_RAIL_APPROVAL_HOURS = 24;
export const INTL_HUB_MIN_DELIVERIES = 10;

// International Core Prerequisite Constants
export const INTL_MIN_RATING = 4.0;
export const INTL_MIN_NET_WORTH_INR = 250000000; // ₹25 Cr
export const INTL_MIN_DOMESTIC_HUBS = 5;
export const INTL_MIN_LIQUID_CASH_INR = 100000000; // ₹10 Cr

export interface StartingScenarioMeta {
  id: StartingScenarioId;
  title: string;
  subtitle: string;
  startingCashInr: number;
  starterVehicles: string[];
  loanPrincipalInr?: number;
  loanDays?: number;
  loanInterestPct?: number;
  recommendedTierLabel: string;
}

export const STARTING_SCENARIOS: StartingScenarioMeta[] = [
  {
    id: 'humble',
    title: 'Humble Beginnings',
    subtitle: 'Classic underdog climb from a local yard with 1 Mini Tempo.',
    startingCashInr: 850000,
    starterVehicles: ['piaggio-ape-xtra'],
    recommendedTierLabel: 'Best for Tier 3 Towns',
  },
  {
    id: 'regional',
    title: 'Regional Operator',
    subtitle: 'Established fleet with 2 LCVs ready for inter-district freight.',
    startingCashInr: 4500000,
    starterVehicles: ['tata-407-gold', 'ashok-leyland-dost-plus'],
    recommendedTierLabel: 'Best for Tier 2 Hubs',
  },
  {
    id: 'bank_backed',
    title: 'Bank-Backed Startup',
    subtitle: '₹1.5 Cr working capital loan for fast expansion under EMI pressure.',
    startingCashInr: 15000000,
    starterVehicles: [],
    loanPrincipalInr: 15000000,
    loanDays: 180,
    loanInterestPct: 10.5,
    recommendedTierLabel: 'High Growth / High Risk',
  },
];

export function getStartingScenarioMeta(id: StartingScenarioId): StartingScenarioMeta {
  return STARTING_SCENARIOS.find((s) => s.id === id) ?? STARTING_SCENARIOS[0];
}

export function getDriverSkillFuelDiscount(level: DriverSkillLevel): number {
  if (level === 'Master') return 0.10;
  if (level === 'Senior') return 0.06;
  if (level === 'Experienced') return 0.03;
  return 0;
}

export function getDriverLevelForStats(xpKm: number, cleanDeliveries: number): DriverSkillLevel {
  if (xpKm >= 25000 && cleanDeliveries >= 25) return 'Master';
  if (xpKm >= 10000 && cleanDeliveries >= 12) return 'Senior';
  if (xpKm >= 2500 && cleanDeliveries >= 4) return 'Experienced';
  return 'Rookie';
}

export function getHubWarehouseCapacityKg(level: HubLevel): number {
  if (level >= 3) return 180000; // 180t mega staging bay
  if (level === 2) return 40000; // 40t cross-dock staging bay
  return 0;
}

export function getDepotFuelDiscountPct(level: HubLevel): number {
  if (level >= 3) return 20;
  if (level === 2) return 12;
  return 0;
}

export function getVehicleResaleValueInr(vehicle: OwnedVehicle, simHours: number): number {
  const spec = VEHICLE_MAP[vehicle.catalogId];
  if (!spec) return 50000;
  const daysOwned = Math.max(0, (simHours - (vehicle.purchasedAtHours ?? 0)) / 24);
  const ageFactor = Math.max(0.58, 1 - daysOwned * 0.0022); // ~0.22%/day aging
  const kmFactor = Math.max(0.62, 1 - vehicle.odometerKm / (spec.mode === 'air' || spec.mode === 'sea' ? 4500000 : 450000));
  const condFactor = 0.62 + (vehicle.condition / 100) * 0.30;
  return Math.max(Math.round(spec.priceInr * 0.25), Math.round(spec.priceInr * ageFactor * kmFactor * condFactor));
}

export function getHubParkingSlots(level: HubLevel, isHQ: boolean): number {
  const base = isHQ ? 5 : 3;
  return base + (level - 1) * 3;
}

export function getHubSlotUsage(state: GameState, hubCityId: string): {
  used: number;
  capacity: number;
  free: number;
} {
  const hub = state.hubs.find((h) => h.cityId === hubCityId);
  if (!hub) return { used: 0, capacity: 0, free: 0 };
  const capacity = getHubParkingSlots(hub.level, hub.isHQ);
  const used = state.vehicles.filter((v) => (v.hubId || v.homeHubId) === hubCityId).length;
  return { used, capacity, free: Math.max(0, capacity - used) };
}

export function getTotalFleetCapacity(state: GameState): number {
  return state.hubs.reduce((sum, h) => sum + getHubParkingSlots(h.level, h.isHQ), 0);
}

export function getCityOutboundDemand(state: GameState, cityId: string): {
  level: 'high' | 'moderate' | 'low';
  score: number;
  activeLoads: number;
  hasSurge: boolean;
} {
  const city = CITY_MAP[cityId];
  const activeLoads = state.contracts.filter((c) => c.originCityId === cityId).length;
  const hasSurge = state.worldEvents.some(
    (ev) =>
      ev.type === 'festival' &&
      (!ev.region || ev.region === city?.region) &&
      (!ev.cityIds || ev.cityIds.includes(cityId))
  );
  const baseScore = city?.demandScore ?? 40;
  const adjustedScore = Math.min(100, Math.round(baseScore + (hasSurge ? 22 : 0) + activeLoads * 5));
  const level: 'high' | 'moderate' | 'low' =
    adjustedScore >= 76 || activeLoads >= 3 || hasSurge
      ? 'high'
      : adjustedScore >= 52 || activeLoads >= 1
      ? 'moderate'
      : 'low';
  return { level, score: adjustedScore, activeLoads, hasSurge };
}

export function estimateRelocationCost(
  state: GameState,
  vehicle: OwnedVehicle,
  destCityId: string
): {
  distanceKm: number;
  terrainFactor: number;
  fuelCostInr: number;
  tollCostInr: number;
  driverWageInr: number;
  totalCostInr: number;
  etaHours: number;
  error?: string;
} {
  const spec = VEHICLE_MAP[vehicle.catalogId];
  if (!spec) {
    return { distanceKm: 0, terrainFactor: 1, fuelCostInr: 0, tollCostInr: 0, driverWageInr: 0, totalCostInr: 0, etaHours: 0, error: 'Unknown vehicle.' };
  }
  const modeErr = getModeAvailabilityError(vehicle.currentCityId, destCityId, spec.mode);
  if (modeErr) {
    return { distanceKm: 0, terrainFactor: 1, fuelCostInr: 0, tollCostInr: 0, driverWageInr: 0, totalCostInr: 0, etaHours: 0, error: modeErr };
  }
  const { distanceKm, terrainFactor } = calculateTerrainDistanceKm(vehicle.currentCityId, destCityId, spec.mode);
  const est = estimateTripCosts({
    vehicle,
    distanceKm,
    fuelPricesInr: state.fuelPricesInr,
    originCityId: vehicle.currentCityId,
    destCityId,
    worldEvents: state.worldEvents,
  });
  const driverWageInr = Math.max(250, Math.round((est.etaHours / 24) * vehicle.driver.dailySalaryInr * 1.15));
  return {
    distanceKm,
    terrainFactor,
    fuelCostInr: est.fuelCostInr,
    tollCostInr: est.tollCostInr,
    driverWageInr,
    totalCostInr: est.fuelCostInr + est.tollCostInr + driverWageInr,
    etaHours: est.etaHours,
  };
}

export function getHubUpgradeCostInr(cityId: string, targetLevel: HubLevel): number {
  const city = CITY_MAP[cityId];
  const base = city?.hubCostInr ?? 600000;
  if (targetLevel === 2) return Math.round(base * 1.45);
  return Math.round(base * 2.5);
}

export function getHubLevelLabel(level: HubLevel): string {
  if (level === 1) return 'L1 Warehouse (-15% turn.)';
  if (level === 2) return 'L2 Distribution Hub (-30% turn., Cross-Dock, -12% Fuel)';
  return 'L3 Mega Logistics Park (-45% turn., 180t Bay, -20% Fuel)';
}

export function getBaseTurnaroundHours(mode: ActiveTrip['mode'], kind?: ActiveTrip['kind']): number {
  if (kind === 'passenger') return 0.35; // 21 min boarding/turnaround for buses
  if (mode === 'air') return 0.85; // fast express cargo turnaround
  if (mode === 'sea') return 4.5; // port berth handling & customs
  if (mode === 'rail') return 2.6; // station marshaling & rake loading
  return 0.65;
}

export function calculateNetWorthInr(state: GameState): number {
  const fleetValue = state.vehicles.reduce((sum, v) => sum + getVehicleResaleValueInr(v, state.simHours), 0);
  const hubValue = state.hubs.reduce((sum, h) => {
    const city = CITY_MAP[h.cityId];
    const base = city?.hubCostInr ?? 500000;
    const mult = h.level === 3 ? 3.2 : h.level === 2 ? 2.0 : 1.0;
    return sum + base * mult;
  }, 0);
  const creditValue = Math.round((state.esg?.carbonCredits ?? 0) * (state.esg?.carbonPriceInr ?? 1450));
  const debt = state.loans.reduce((sum, l) => sum + l.remainingInr, 0);
  return Math.round(state.cashInr + fleetValue + hubValue + creditValue - debt);
}

export function getVehicleProfitability(vehicle: OwnedVehicle, simHours: number): {
  netProfitInr: number;
  revenueInr: number;
  costPerKmInr: number;
  utilizationPct: number;
} {
  const revenueInr = vehicle.totalRevenueInr;
  const costInr = vehicle.totalCostInr;
  const netProfitInr = revenueInr - costInr;
  const costPerKmInr = vehicle.odometerKm > 5 ? Math.round(costInr / vehicle.odometerKm) : 0;
  const ageHours = Math.max(1, simHours - (vehicle.purchasedAtHours ?? 0));
  const utilizationPct = Math.min(100, Math.round(((vehicle.totalBusyHours ?? 0) / ageHours) * 100));
  return { netProfitInr, revenueInr, costPerKmInr, utilizationPct };
}

export interface InternationalReadinessCheck {
  label: string;
  met: boolean;
  currentText: string;
  targetText: string;
}

export interface InternationalReadiness {
  coreMet: boolean;
  coreChecks: InternationalReadinessCheck[];
  air: {
    unlocked: boolean;
    canUnlock: boolean;
    checks: InternationalReadinessCheck[];
  };
  sea: {
    unlocked: boolean;
    canUnlock: boolean;
    checks: InternationalReadinessCheck[];
  };
  rail: {
    unlocked: boolean;
    canRequestPermit: boolean;
    permitPending: boolean;
    permitApproved: boolean;
    hoursUntilApproval: number;
    checks: InternationalReadinessCheck[];
  };
}

export function evaluateInternationalReadiness(state: GameState): InternationalReadiness {
  const netWorth = calculateNetWorthInr(state);
  const domesticHubs = state.hubs.filter((h) => !CITY_MAP[h.cityId]?.isInternational);
  const hasTier1Gateway = domesticHubs.some((h) => CITY_MAP[h.cityId]?.isTier1Gateway);
  const hasOverdueLoan = state.loans.some((l) => Boolean(l.overdue));

  const coreChecks: InternationalReadinessCheck[] = [
    {
      label: 'Company Rating ≥ 4.0★',
      met: state.reputation >= INTL_MIN_RATING,
      currentText: `${state.reputation.toFixed(1)}★`,
      targetText: '4.0★',
    },
    {
      label: 'Net Worth ≥ ₹25 Cr',
      met: netWorth >= INTL_MIN_NET_WORTH_INR,
      currentText: formatMoney(netWorth, state.currency, { compact: true }),
      targetText: formatMoney(INTL_MIN_NET_WORTH_INR, state.currency, { compact: true }),
    },
    {
      label: '5+ Domestic Hubs (incl. 1 Tier-1 Gateway)',
      met: domesticHubs.length >= INTL_MIN_DOMESTIC_HUBS && hasTier1Gateway,
      currentText: `${domesticHubs.length} hubs${hasTier1Gateway ? ' (Gateway OK)' : ' (No Gateway)'}`,
      targetText: '5 + Gateway',
    },
    {
      label: 'Liquid Cash ≥ ₹10 Cr & No Defaults',
      met: state.cashInr >= INTL_MIN_LIQUID_CASH_INR && !hasOverdueLoan,
      currentText: formatMoney(state.cashInr, state.currency, { compact: true }),
      targetText: formatMoney(INTL_MIN_LIQUID_CASH_INR, state.currency, { compact: true }),
    },
  ];
  const coreMet = coreChecks.every((c) => c.met);

  // Air Cargo requirements
  const hasLongHaulJet = state.vehicles.some((v) => VEHICLE_MAP[v.catalogId]?.isLongHaulJet);
  const hasIntlAirportHub = domesticHubs.some((h) => CITY_MAP[h.cityId]?.isInternationalAirport);
  const airChecks: InternationalReadinessCheck[] = [
    {
      label: 'Own a Long-Haul Cargo Jet (767F / A330F / 777F)',
      met: hasLongHaulJet,
      currentText: hasLongHaulJet ? 'Owned' : 'Missing',
      targetText: '1+ Jet',
    },
    {
      label: 'Own a Major International Airport Hub (DEL/BOM/MAA/BLR/HYD/CCU)',
      met: hasIntlAirportHub,
      currentText: hasIntlAirportHub ? 'Owned' : 'Missing',
      targetText: '1+ Hub',
    },
  ];

  // Global Maritime requirements
  const hasDeepwaterHub = domesticHubs.some((h) => CITY_MAP[h.cityId]?.isDeepwaterPort);
  const hasOceanVessel = state.vehicles.some((v) => VEHICLE_MAP[v.catalogId]?.isOceanVessel);
  const seaChecks: InternationalReadinessCheck[] = [
    {
      label: 'Own a Deepwater Port Hub (JNPT/Mundra/Chennai/Kochi/Vizag/Kolkata)',
      met: hasDeepwaterHub,
      currentText: hasDeepwaterHub ? 'Owned' : 'Missing',
      targetText: '1+ Port Hub',
    },
    {
      label: 'Own an Ocean-Going Container Ship (Panamax/Post-Panamax)',
      met: hasOceanVessel,
      currentText: hasOceanVessel ? 'Owned' : 'Missing',
      targetText: '1+ Vessel',
    },
  ];

  // Cross-Border Rail requirements
  const hasBorderRailHub = domesticHubs.some((h) => CITY_MAP[h.cityId]?.isBorderRailHub);
  const railDone = state.totals.domesticRailContractsCompleted ?? 0;
  const permit = state.international.crossBorderPermit;
  const permitPending = Boolean(permit.requestedAtHours && !permit.approvedAtHours);
  const permitApproved = Boolean(permit.approvedAtHours);
  const hoursUntilApproval = permitPending && permit.requestedAtHours
    ? Math.max(0, permit.requestedAtHours + CROSS_BORDER_RAIL_APPROVAL_HOURS - state.simHours)
    : 0;

  const railChecks: InternationalReadinessCheck[] = [
    {
      label: 'Company Rating ≥ 4.5★',
      met: state.reputation >= 4.5,
      currentText: `${state.reputation.toFixed(1)}★`,
      targetText: '4.5★',
    },
    {
      label: 'Own Border/Gateway Rail Hub (NE / East / North)',
      met: hasBorderRailHub,
      currentText: hasBorderRailHub ? 'Owned' : 'Missing',
      targetText: '1+ Hub',
    },
    {
      label: 'Complete 50 Domestic Rail Freight Contracts',
      met: railDone >= 50,
      currentText: `${railDone}/50`,
      targetText: '50 runs',
    },
    {
      label: 'Bilateral Cross-Border Rail Permit (₹2 Cr + 24h)',
      met: permitApproved,
      currentText: permitApproved ? 'Approved' : permitPending ? `Pending (${hoursUntilApproval.toFixed(1)}h)` : 'Not Applied',
      targetText: 'Approved',
    },
  ];

  return {
    coreMet,
    coreChecks,
    air: {
      unlocked: state.international.unlockedModes.air,
      canUnlock: coreMet && !state.international.unlockedModes.air && airChecks.every((c) => c.met),
      checks: airChecks,
    },
    sea: {
      unlocked: state.international.unlockedModes.sea,
      canUnlock: coreMet && !state.international.unlockedModes.sea && seaChecks.every((c) => c.met),
      checks: seaChecks,
    },
    rail: {
      unlocked: state.international.unlockedModes.rail,
      canRequestPermit:
        coreMet &&
        !permit.requestedAtHours &&
        state.reputation >= 4.5 &&
        hasBorderRailHub &&
        railDone >= 50 &&
        state.cashInr >= CROSS_BORDER_RAIL_PERMIT_FEE_INR,
      permitPending,
      permitApproved,
      hoursUntilApproval,
      checks: railChecks,
    },
  };
}

export function pushToast(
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

function addLedger(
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
  if (amountInr > 0 && (category === 'revenue' || category === 'carbon_credit' || category === 'esg_bonus' || category === 'project_bonus')) {
    const amt = Math.round(amountInr);
    totals.revenueInr += amt;
    monthlyTracker.revenueInr += amt;
    if (category === 'esg_bonus') totals.esgBonusesInr += amt;
  }
  if (amountInr < 0) {
    const abs = Math.abs(Math.round(amountInr));
    if (category === 'fuel') totals.fuelInr += abs;
    if (category === 'tolls') totals.tollsInr += abs;
    if (category === 'wages') totals.wagesInr += abs;
    if (category === 'maintenance') totals.maintenanceInr += abs;
    if (category === 'events') totals.eventsInr += abs;
    if (category === 'interest') totals.interestInr += abs;
    if (category === 'customs' || category === 'permit') totals.customsInr += abs;
    if (category === 'eway_bill') totals.eWayBillInr += abs;
    if (category === 'manager_salary') {
      totals.managerSalariesInr = (totals.managerSalariesInr ?? 0) + abs;
      monthlyTracker.managerSalariesInr = (monthlyTracker.managerSalariesInr ?? 0) + abs;
    }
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

function generateRegistration(cityId: string, mode: string): string {
  const city = CITY_MAP[cityId];
  if (mode === 'rail') return `IR-DFC-${Math.floor(1000 + Math.random() * 8999)}`;
  if (mode === 'sea') return `IMO-${Math.floor(9100000 + Math.random() * 800000)}`;
  if (mode === 'air') return `VT-${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`;
  const prefix = (city && STATE_RTO_PREFIX[city.state]) || 'IN';
  const rtoNum = String(Math.floor(1 + Math.random() * 68)).padStart(2, '0');
  const series = String.fromCharCode(65 + Math.floor(Math.random() * 24)) + String.fromCharCode(65 + Math.floor(Math.random() * 24));
  const num = String(Math.floor(1000 + Math.random() * 8999));
  return `${prefix}-${rtoNum}-${series}-${num}`;
}

export function createNewGameState(params: {
  companyName: string;
  currency: CurrencyCode;
  hqCityId: string;
  scenarioId?: StartingScenarioId;
}): GameState {
  const scenarioId: StartingScenarioId = params.scenarioId ?? 'humble';
  const scenario = getStartingScenarioMeta(scenarioId);

  const hqHub: Hub = {
    cityId: params.hqCityId,
    level: scenarioId === 'regional' ? 2 : 1,
    isHQ: true,
    purchasedDay: 1,
    totalDispatches: 0,
  };

  const starterVehicles: OwnedVehicle[] = scenario.starterVehicles
    .map((catId) => {
      const spec = VEHICLE_MAP[catId];
      if (!spec) return null;
      const driverName = DRIVER_NAMES[Math.floor(Math.random() * DRIVER_NAMES.length)];
      const exp = scenarioId === 'regional' ? Math.floor(6 + Math.random() * 8) : Math.floor(2 + Math.random() * 6);
      const veh: OwnedVehicle = {
        uid: `veh-start-${catId}-${Math.random().toString(36).slice(2, 6)}`,
        catalogId: spec.id,
        nickname: spec.name,
        registrationNo: generateRegistration(params.hqCityId, spec.mode),
        currentCityId: params.hqCityId,
        homeHubId: params.hqCityId,
        hubId: params.hqCityId,
        condition: 100,
        odometerKm: 0,
        status: 'idle',
        returnPolicy: 'manual',
        queuedContractId: null,
        batteryPct: 100,
        driver: {
          name: driverName,
          experienceYears: exp,
          rating: Number((3.9 + Math.random() * 0.9).toFixed(1)),
          dailySalaryInr: spec.dailyDriverSalaryInr,
          skillLevel: scenarioId === 'regional' ? 'Experienced' : 'Rookie',
          xpKm: scenarioId === 'regional' ? 2800 : 0,
          cleanDeliveries: scenarioId === 'regional' ? 5 : 0,
          fatigue: 0,
        },
        totalRevenueInr: 0,
        totalCostInr: 0,
        totalBusyHours: 0,
        tripsCompleted: 0,
        purchasedDay: 1,
        purchasedAtHours: 8,
      };
      return veh;
    })
    .filter(Boolean) as OwnedVehicle[];

  const initialLoans: ActiveLoan[] = [];
  if (scenario.loanPrincipalInr && scenario.loanDays && scenario.loanInterestPct) {
    const totalPayable =
      scenario.loanPrincipalInr * (1 + (scenario.loanInterestPct / 100) * (scenario.loanDays / 365));
    initialLoans.push({
      id: `ln-startup-${Date.now()}`,
      label: 'Startup Working Capital Loan',
      principalInr: scenario.loanPrincipalInr,
      remainingInr: Math.round(totalPayable),
      annualInterestPct: scenario.loanInterestPct,
      dailyEmiInr: Math.round(totalPayable / scenario.loanDays),
      takenDay: 1,
      daysLeft: scenario.loanDays,
    });
  }

  const baseState: GameState = {
    version: 3,
    schemaVersion: 3,
    initialized: true,
    companyName: params.companyName.trim() || 'Payanam Logistics',
    currency: params.currency,
    hqCityId: params.hqCityId,
    scenarioId,
    cashInr: scenario.startingCashInr,
    reputation: scenarioId === 'regional' ? 3.8 : 3.6,
    simHours: 8,
    speed: 1,
    lastProcessedDay: 1,
    lastEventCheckHours: 8,
    fuelPricesInr: {
      diesel: 92.5,
      petrol: 104.2,
      ev: 9.2,
      electric_rail: 18.5,
      marine_fuel: 62.0,
      atf: 98.0,
    },
    hubs: [hqHub],
    vehicles: starterVehicles,
    contracts: [],
    activeTrips: [],
    loans: initialLoans,
    international: {
      unlockedModes: { air: false, sea: false, rail: false },
      crossBorderPermit: { requestedAtHours: null, approvedAtHours: null, feePaid: false },
      deliveriesByCity: {},
      deliveriesByCountry: {},
    },
    emergencyFuelCreditCooldownDay: 0,
    worldEvents: [],
    pendingBreakdown: null,
    pendingBackhaul: null,
    ledger: [],
    dailyHistory: [],
    totals: {
      revenueInr: 0,
      fuelInr: 0,
      tollsInr: 0,
      wagesInr: 0,
      maintenanceInr: 0,
      eventsInr: 0,
      interestInr: 0,
      customsInr: 0,
      tripsCompleted: 0,
      tripsOnTime: 0,
      tripsLate: 0,
      slaBonusesInr: 0,
      slaPenaltiesInr: 0,
      totalKmDriven: 0,
      totalPaxCarried: 0,
      totalTonnesCarried: 0,
      domesticRailContractsCompleted: 0,
      internationalTripsCompleted: 0,
      eWayBillInr: 0,
      esgBonusesInr: 0,
      consolidatedTripsCompleted: 0,
      crossDockCount: 0,
      breakdownsThisQuarter: 0,
    },
    milestonesUnlocked: [],
    toasts: [],
    stagedCargo: [],
    esg: {
      co2SavedKg: 0,
      carbonCredits: 0,
      carbonPriceInr: 1450,
      creditsSoldTotal: 0,
      fuelSavingsInr: 0,
    },
    lastRecapMonth: 0,
    pendingMonthlyRecap: null,
    depotSavingsInr: 0,
    regionFuelMultipliers: {},
    monthlyTracker: {
      monthIndex: 1,
      revenueInr: 0,
      expensesInr: 0,
      carbonCreditsEarned: 0,
      fuelSavingsInr: 0,
      routeProfits: {},
      vehicleProfits: {},
      managerSalariesInr: 0,
      hedgeDeltaInr: 0,
    },
    quarterStartDay: 1,
    managers: [],
    inboxMessages: [],
    activeProjects: [],
    activeHedges: { fuel: [], forex: [] },
    fxSpotMultiplier: 1.0,
    lastInboxCheckHours: 8,
    lastProjectCheckHours: 8,
    pinnedContractIds: [],
    busSchedules: [],
  };

  baseState.contracts = generateInitialContracts({
    simHours: baseState.simHours,
    hubs: baseState.hubs,
    vehicles: baseState.vehicles,
    worldEvents: baseState.worldEvents,
    reputation: baseState.reputation,
    international: baseState.international,
  });

  baseState.toasts = pushToast(
    baseState,
    'info',
    `${scenario.title} Started`,
    starterVehicles.length > 0
      ? `${CITY_MAP[params.hqCityId]?.name ?? 'Your HQ'} hub is live with ${starterVehicles.length} starter vehicle${starterVehicles.length > 1 ? 's' : ''} ready to dispatch.`
      : `${CITY_MAP[params.hqCityId]?.name ?? 'Your HQ'} hub is open. Invest your capital wisely to stay ahead of EMIs.`
  );

  return baseState;
}

export function buyVehicle(
  state: GameState,
  catalogId: string,
  deployCityId: string
): { state: GameState; error?: string } {
  const spec = VEHICLE_MAP[catalogId];
  if (!spec) return { state, error: 'Vehicle model not found.' };

  const netWorth = calculateNetWorthInr(state);
  if (!isCategoryUnlocked(spec.category, netWorth)) {
    return {
      state,
      error: `${spec.name} requires Level ${spec.unlockLevel} (${formatMoney(spec.unlockNetWorthInr, state.currency, { compact: true })} net worth).`,
    };
  }

  const hubCityId = state.hubs.some((h) => h.cityId === deployCityId) ? deployCityId : state.hqCityId;
  const deployCity = CITY_MAP[hubCityId];
  const slotUsage = getHubSlotUsage(state, hubCityId);
  if (slotUsage.free <= 0) {
    const anyFreeHub = state.hubs.find((h) => getHubSlotUsage(state, h.cityId).free > 0);
    return {
      state,
      error: anyFreeHub
        ? `${deployCity?.name} Hub is full (${slotUsage.used}/${slotUsage.capacity} slots). Choose another hub or upgrade ${deployCity?.name}.`
        : 'All owned hubs are full. Upgrade a hub or open a new city hub for more parking slots.',
    };
  }
  if (state.cashInr < spec.priceInr) {
    return { state, error: `Insufficient funds. Need ${formatMoney(spec.priceInr, state.currency)}.` };
  }

  if (spec.mode === 'rail' && !deployCity?.railHub) {
    return { state, error: `${deployCity?.name} lacks a Rail Freight hub.` };
  }
  if (spec.mode === 'sea' && !deployCity?.isPort) {
    return { state, error: `${deployCity?.name} is not a maritime port.` };
  }
  if (spec.mode === 'air' && !deployCity?.hasAirport) {
    return { state, error: `${deployCity?.name} lacks a cargo airport.` };
  }

  const clock = formatSimClock(state.simHours);
  const driverName = DRIVER_NAMES[Math.floor(Math.random() * DRIVER_NAMES.length)];

  const newVehicle: OwnedVehicle = {
    uid: `veh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    catalogId: spec.id,
    nickname: spec.name,
    registrationNo: generateRegistration(hubCityId, spec.mode),
    currentCityId: hubCityId,
    homeHubId: hubCityId,
    hubId: hubCityId,
    condition: 100,
    odometerKm: 0,
    status: 'idle',
    returnPolicy: 'manual',
    queuedContractId: null,
    batteryPct: 100,
    driver: {
      name: driverName,
      experienceYears: Math.floor(3 + Math.random() * 14),
      rating: Number((3.8 + Math.random() * 1.1).toFixed(1)),
      dailySalaryInr: spec.dailyDriverSalaryInr,
      skillLevel: 'Rookie',
      xpKm: 0,
      cleanDeliveries: 0,
      fatigue: 0,
    },
    totalRevenueInr: 0,
    totalCostInr: 0,
    totalBusyHours: 0,
    tripsCompleted: 0,
    purchasedDay: clock.day,
    purchasedAtHours: state.simHours,
  };

  let next: GameState = {
    ...state,
    cashInr: state.cashInr - spec.priceInr,
    vehicles: [...state.vehicles, newVehicle],
  };
  next = addLedger(next, 'vehicle_purchase', `Purchased ${spec.name} (${newVehicle.registrationNo})`, -spec.priceInr);
  next.toasts = pushToast(
    next,
    'success',
    'Asset Delivered',
    `${spec.name} stationed at ${deployCity?.name} home hub.`
  );
  return { state: next };
}

export function sellVehicle(state: GameState, vehicleUid: string): { state: GameState; error?: string } {
  const vehicle = state.vehicles.find((v) => v.uid === vehicleUid);
  if (!vehicle) return { state, error: 'Vehicle not found.' };
  if (vehicle.status !== 'idle') return { state, error: 'Cannot sell a vehicle currently on a job.' };
  const spec = VEHICLE_MAP[vehicle.catalogId];
  const resale = getVehicleResaleValueInr(vehicle, state.simHours);

  let next: GameState = {
    ...state,
    cashInr: state.cashInr + resale,
    vehicles: state.vehicles.filter((v) => v.uid !== vehicleUid),
  };
  next = addLedger(next, 'vehicle_sale', `Sold ${spec?.name ?? 'Vehicle'} (${vehicle.registrationNo})`, resale);
  next.toasts = pushToast(next, 'info', 'Asset Sold', `Received ${formatMoney(resale, state.currency)} (depreciated market value).`);
  return { state: next };
}

export function sellCarbonCredits(state: GameState, amount: number): { state: GameState; error?: string } {
  const qty = Math.floor(amount);
  if (qty <= 0) return { state, error: 'Enter a valid credit quantity.' };
  if (state.esg.carbonCredits < qty) return { state, error: 'Insufficient carbon credits.' };
  const payout = Math.round(qty * state.esg.carbonPriceInr);
  let next: GameState = {
    ...state,
    cashInr: state.cashInr + payout,
    esg: {
      ...state.esg,
      carbonCredits: Number((state.esg.carbonCredits - qty).toFixed(2)),
      creditsSoldTotal: state.esg.creditsSoldTotal + qty,
    },
  };
  next = addLedger(next, 'carbon_credit', `Sold ${qty} Carbon Credits @ ${formatMoney(state.esg.carbonPriceInr, state.currency)}`, payout);
  next.toasts = pushToast(next, 'success', 'Credits Traded', `Earned ${formatMoney(payout, state.currency)} from carbon credit sale.`);
  return { state: next };
}

export function dismissMonthlyRecap(state: GameState): GameState {
  return { ...state, pendingMonthlyRecap: null };
}

export function swapReliefDriver(state: GameState, vehicleUid: string): { state: GameState; error?: string } {
  const vehicle = state.vehicles.find((v) => v.uid === vehicleUid);
  if (!vehicle) return { state, error: 'Vehicle not found.' };
  const hub = state.hubs.find((h) => h.cityId === vehicle.currentCityId);
  if (!hub || hub.level < 2) return { state, error: 'Instant relief driver swap requires a Level 2+ Hub.' };
  const fee = Math.round(vehicle.driver.dailySalaryInr * 0.6);
  if (state.cashInr < fee) return { state, error: `Need ${formatMoney(fee, state.currency)} for relief driver.` };
  let next: GameState = {
    ...state,
    cashInr: state.cashInr - fee,
    vehicles: state.vehicles.map((v) =>
      v.uid === vehicleUid ? { ...v, driver: { ...v.driver, fatigue: 0 } } : v
    ),
  };
  next = addLedger(next, 'wages', `Relief driver swap — ${vehicle.driver.name}`, -fee);
  next.toasts = pushToast(next, 'success', 'Relief Driver Assigned', `${vehicle.driver.name} rested — fatigue reset to 0%.`);
  return { state: next };
}

export function dispatchConsolidatedLoad(
  state: GameState,
  hubCityId: string,
  stagedIds: string[],
  vehicleUid: string,
  destCityId: string
): { state: GameState; error?: string } {
  const hub = state.hubs.find((h) => h.cityId === hubCityId);
  if (!hub || hub.level < 2) return { state, error: 'Cross-dock consolidation requires a Level 2+ Hub.' };
  const vehicle = state.vehicles.find((v) => v.uid === vehicleUid);
  if (!vehicle || vehicle.status !== 'idle') return { state, error: 'Selected vehicle is busy.' };
  if (vehicle.currentCityId !== hubCityId) return { state, error: 'Vehicle must be parked at this hub.' };
  const spec = VEHICLE_MAP[vehicle.catalogId];
  if (!spec || spec.category === 'bus') return { state, error: 'Select a freight vehicle.' };
  if (stagedIds.length < 2) return { state, error: 'Select at least 2 staged shipments to consolidate.' };

  const items = state.stagedCargo.filter((s) => s.hubCityId === hubCityId && stagedIds.includes(s.id));
  if (items.length < 2) return { state, error: 'Selected staged items unavailable.' };
  const totalWeightKg = items.reduce((s, i) => s + i.weightKg, 0);
  if (spec.capacityKg < totalWeightKg) {
    return {
      state,
      error: `Needs ${(totalWeightKg / 1000).toFixed(1)}t capacity (selected: ${(spec.capacityKg / 1000).toFixed(1)}t).`,
    };
  }
  const modeErr = getModeAvailabilityError(hubCityId, destCityId, spec.mode);
  if (modeErr) return { state, error: modeErr };

  const destCity = CITY_MAP[destCityId];
  const origCity = CITY_MAP[hubCityId];
  if (!destCity || !origCity) return { state, error: 'Invalid route city.' };

  const { distanceKm, waypoints } = calculateTerrainDistanceKm(hubCityId, destCityId, spec.mode);
  const highway = getCorridorHighway(hubCityId, destCityId, spec.mode);
  const boostPct = items.length >= 4 ? 25 : items.length === 3 ? 20 : 15;
  const baseSum = items.reduce((s, i) => s + i.baseValueInr, 0);
  const distanceYield = distanceKm * (spec.mode === 'air' ? 580 : spec.mode === 'sea' ? 420 : spec.mode === 'rail' ? 280 : 110);
  const payoutInr = Math.round((baseSum * 0.6 + distanceYield) * (1 + boostPct / 100));

  const est = estimateTripCosts({
    vehicle,
    distanceKm,
    fuelPricesInr: state.fuelPricesInr,
    originCityId: hubCityId,
    destCityId,
    worldEvents: state.worldEvents,
    isInternational: destCity.isInternational,
  });
  const depotPct = getDepotFuelDiscountPct(hub.level);
  const skillDisc = getDriverSkillFuelDiscount(vehicle.driver.skillLevel);
  const finalFuel = Math.round(est.fuelCostInr * (1 - depotPct / 100) * (1 - skillDisc));
  const savedInr = Math.max(0, est.fuelCostInr - finalFuel);
  const eWayBillFee = !destCity.isInternational && origCity.state !== destCity.state ? Math.round(Math.min(4500, 220 + payoutInr * 0.012)) : 0;
  const totalUpfront = finalFuel + est.tollCostInr + est.customsFeeInr + eWayBillFee;

  if (state.cashInr < totalUpfront - 60000) {
    return { state, error: `Need ${formatMoney(totalUpfront, state.currency)} for fuel & fees.` };
  }

  const tripId = `tr-cons-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const loadingHours = getBaseTurnaroundHours(spec.mode) * getTurnaroundMultiplier(hub.level);
  const trip: ActiveTrip = {
    id: tripId,
    vehicleUid: vehicle.uid,
    contractId: null,
    kind: 'freight',
    mode: spec.mode,
    phase: 'loading',
    label: `Consolidated (${items.length} loads) → ${destCity.name}`,
    originCityId: hubCityId,
    destinationCityId: destCityId,
    cargoOriginCityId: hubCityId,
    cargoDestinationCityId: destCityId,
    cargoDistanceKm: distanceKm,
    cargoHighway: highway,
    phaseDurationHours: loadingHours,
    phaseElapsedHours: 0,
    distanceKm,
    progressKm: 0,
    highway,
    startedAtHours: state.simHours,
    deadlineAtHours: state.simHours + Math.max(6, est.etaHours * 1.6 + loadingHours),
    baseSpeedKmh: spec.speedKmh,
    currentSpeedKmh: spec.speedKmh,
    payoutInr,
    customsFeeInr: est.customsFeeInr,
    eWayBillFeeInr: eWayBillFee,
    fuelCostInr: finalFuel,
    tollCostInr: est.tollCostInr,
    weatherPenalty: 0,
    expresswayBoost: 0,
    breakdownPaused: false,
    breakdownSlowFactor: 1,
    isPendingEvent: false,
    isInternational: destCity.isInternational,
    isConsolidated: true,
    isEsgEligible: items.some((i) => i.isEsgEligible) || spec.mode === 'rail' || spec.mode === 'sea' || Boolean(spec.isEv),
    esgBonusPct: 12,
    depotDiscountPct: depotPct,
    waypoints,
  };

  let next: GameState = {
    ...state,
    cashInr: state.cashInr - totalUpfront,
    depotSavingsInr: state.depotSavingsInr + savedInr,
    esg: { ...state.esg, fuelSavingsInr: state.esg.fuelSavingsInr + savedInr },
    monthlyTracker: { ...state.monthlyTracker, fuelSavingsInr: state.monthlyTracker.fuelSavingsInr + savedInr },
    stagedCargo: state.stagedCargo.filter((s) => !stagedIds.includes(s.id)),
    activeTrips: [...state.activeTrips, trip],
    vehicles: state.vehicles.map((v) =>
      v.uid === vehicleUid ? { ...v, status: 'loading', activeTripId: tripId, totalCostInr: v.totalCostInr + totalUpfront } : v
    ),
    hubs: state.hubs.map((h) => (h.cityId === hubCityId ? { ...h, totalDispatches: h.totalDispatches + 1 } : h)),
  };
  next = addLedger(next, 'fuel', `Consolidated fuel (-${depotPct}% depot) → ${destCity.name}`, -finalFuel);
  if (est.tollCostInr > 0) next = addLedger(next, 'tolls', `Tolls / fees — ${highway}`, -est.tollCostInr);
  if (eWayBillFee > 0) next = addLedger(next, 'eway_bill', `E-Way Bill & GST — ${origCity.name} → ${destCity.name}`, -eWayBillFee);
  if (est.customsFeeInr > 0) next = addLedger(next, 'customs', `Customs clearance → ${destCity.name}`, -est.customsFeeInr);
  next.toasts = pushToast(
    next,
    'success',
    `Consolidated Dispatch (+${boostPct}%)`,
    `Combined ${items.length} loads (${(totalWeightKg / 1000).toFixed(1)}t) onto ${spec.name} → ${destCity.name}.`
  );
  return { state: next };
}

export function setVehicleReturnPolicy(state: GameState, vehicleUid: string, policy: ReturnPolicy): GameState {
  return {
    ...state,
    vehicles: state.vehicles.map((v) => (v.uid === vehicleUid ? { ...v, returnPolicy: policy } : v)),
  };
}

export function getServiceCostInr(vehicle: OwnedVehicle): number {
  const spec = VEHICLE_MAP[vehicle.catalogId];
  if (!spec) return 2000;
  const missing = Math.max(0, 100 - vehicle.condition);
  return Math.max(500, Math.round((spec.priceInr * 0.0085 * missing) / 25 + 600));
}

export function serviceVehicle(state: GameState, vehicleUid: string): { state: GameState; error?: string } {
  const vehicle = state.vehicles.find((v) => v.uid === vehicleUid);
  if (!vehicle) return { state, error: 'Vehicle not found.' };
  if (vehicle.status !== 'idle') return { state, error: 'Asset must be idle to service.' };
  const cost = getServiceCostInr(vehicle);
  if (state.cashInr < cost) return { state, error: `Need ${formatMoney(cost, state.currency)} for servicing.` };

  const spec = VEHICLE_MAP[vehicle.catalogId];
  let next: GameState = {
    ...state,
    cashInr: state.cashInr - cost,
    vehicles: state.vehicles.map((v) =>
      v.uid === vehicleUid ? { ...v, condition: 100, totalCostInr: v.totalCostInr + cost } : v
    ),
  };
  next = addLedger(next, 'maintenance', `Full service — ${spec?.name} (${vehicle.registrationNo})`, -cost);
  next.toasts = pushToast(next, 'success', 'Serviced', `${spec?.name} restored to 100% condition.`);
  return { state: next };
}

export function buyHub(state: GameState, cityId: string): { state: GameState; error?: string } {
  const city = CITY_MAP[cityId];
  if (!city) return { state, error: 'City not found.' };
  if (state.hubs.some((h) => h.cityId === cityId)) return { state, error: 'You already own a hub here.' };

  // International hub purchase check
  if (city.isInternational) {
    const cityDeliveries = state.international.deliveriesByCity[cityId] ?? 0;
    const countryDeliveries = state.international.deliveriesByCountry[city.country] ?? 0;
    if (Math.max(cityDeliveries, countryDeliveries) < INTL_HUB_MIN_DELIVERIES) {
      return {
        state,
        error: `Complete at least ${INTL_HUB_MIN_DELIVERIES} international deliveries to ${city.country} before opening a hub here (${countryDeliveries}/${INTL_HUB_MIN_DELIVERIES}).`,
      };
    }
    const licensingFee = Math.round(city.hubCostInr * 0.2);
    const totalCost = city.hubCostInr + licensingFee;
    if (state.cashInr < totalCost) {
      return {
        state,
        error: `Need ${formatMoney(totalCost, state.currency)} (incl. 20% FX/customs licensing fee).`,
      };
    }

    const clock = formatSimClock(state.simHours);
    const newHub: Hub = {
      cityId,
      level: 1,
      isHQ: false,
      purchasedDay: clock.day,
      totalDispatches: 0,
      isInternational: true,
    };
    let next: GameState = {
      ...state,
      cashInr: state.cashInr - totalCost,
      hubs: [...state.hubs, newHub],
    };
    next = addLedger(next, 'hub_upgrade', `Opened International Hub in ${city.name} (${city.country})`, -city.hubCostInr);
    next = addLedger(next, 'customs', `FX & customs license — ${city.name}`, -licensingFee);
    next.toasts = pushToast(next, 'success', 'Global Hub Opened', `${city.name} international hub is live!`);
    return { state: next };
  }

  if (state.cashInr < city.hubCostInr) {
    return { state, error: `Need ${formatMoney(city.hubCostInr, state.currency)} to open a hub in ${city.name}.` };
  }

  const clock = formatSimClock(state.simHours);
  const newHub: Hub = {
    cityId,
    level: 1,
    isHQ: false,
    purchasedDay: clock.day,
    totalDispatches: 0,
  };
  let next: GameState = {
    ...state,
    cashInr: state.cashInr - city.hubCostInr,
    hubs: [...state.hubs, newHub],
  };

  if (!city.isIsland) {
    const newContracts = generateHubLocalContracts({
      simHours: next.simHours,
      hubCityId: cityId,
      hubs: next.hubs,
      vehicles: next.vehicles,
      worldEvents: next.worldEvents,
      reputation: next.reputation,
      international: next.international,
      count: 3,
    });
    next.contracts = [...newContracts, ...next.contracts].slice(0, 38);
  }
  next = addLedger(next, 'hub_upgrade', `Opened L1 Warehouse in ${city.name}`, -city.hubCostInr);
  next.toasts = pushToast(next, 'success', 'New Hub Opened', `${city.name} hub added (+3 parking slots & 3 local hub contracts).`);
  return { state: next };
}

export function upgradeHub(state: GameState, cityId: string): { state: GameState; error?: string } {
  const hub = state.hubs.find((h) => h.cityId === cityId);
  const city = CITY_MAP[cityId];
  if (!hub || !city) return { state, error: 'Hub not found.' };
  if (hub.level >= 3) return { state, error: 'Hub is already at maximum Level 3.' };
  const targetLevel = (hub.level + 1) as HubLevel;
  const cost = getHubUpgradeCostInr(cityId, targetLevel);
  if (state.cashInr < cost) return { state, error: `Need ${formatMoney(cost, state.currency)} to upgrade.` };

  let next: GameState = {
    ...state,
    cashInr: state.cashInr - cost,
    hubs: state.hubs.map((h) => (h.cityId === cityId ? { ...h, level: targetLevel } : h)),
  };
  next = addLedger(next, 'hub_upgrade', `Upgraded ${city.name} to ${getHubLevelLabel(targetLevel)}`, -cost);
  next.toasts = pushToast(next, 'success', 'Hub Upgraded', `${city.name} is now ${getHubLevelLabel(targetLevel)}.`);
  return { state: next };
}

export function unlockInternationalMode(
  state: GameState,
  mode: 'air' | 'sea'
): { state: GameState; error?: string } {
  const readiness = evaluateInternationalReadiness(state);
  if (!readiness.coreMet) return { state, error: 'Complete all 4 Core International Prerequisites first.' };
  if (mode === 'air') {
    if (!readiness.air.canUnlock) return { state, error: 'Acquire a Long-Haul Jet and an International Airport Hub first.' };
    const next: GameState = {
      ...state,
      international: {
        ...state.international,
        unlockedModes: { ...state.international.unlockedModes, air: true },
      },
    };
    const intlLoads = [0, 1, 2].map(() =>
      generateContract({
        simHours: next.simHours,
        hubs: next.hubs,
        vehicles: next.vehicles,
        worldEvents: next.worldEvents,
        reputation: next.reputation,
        international: next.international,
        forcedCategory: 'air',
        forceInternational: true,
      })
    );
    next.contracts = [...intlLoads, ...next.contracts].slice(0, 36);
    next.toasts = pushToast(next, 'success', 'Global Air Cargo Unlocked', 'World Map unlocked! International airways to Dubai, Singapore, London & JFK are live.');
    return { state: next };
  }
  if (!readiness.sea.canUnlock) return { state, error: 'Acquire an Ocean-Going Ship and a Deepwater Port Hub first.' };
  const next: GameState = {
    ...state,
    international: {
      ...state.international,
      unlockedModes: { ...state.international.unlockedModes, sea: true },
    },
  };
  const intlLoads = [0, 1, 2].map(() =>
    generateContract({
      simHours: next.simHours,
      hubs: next.hubs,
      vehicles: next.vehicles,
      worldEvents: next.worldEvents,
      reputation: next.reputation,
      international: next.international,
      forcedCategory: 'sea',
      forceInternational: true,
    })
  );
  next.contracts = [...intlLoads, ...next.contracts].slice(0, 36);
  next.toasts = pushToast(next, 'success', 'Global Maritime Unlocked', 'Ocean shipping lanes to Jebel Ali, Singapore, Rotterdam & LA are now open!');
  return { state: next };
}

export function requestCrossBorderRailPermit(state: GameState): { state: GameState; error?: string } {
  const readiness = evaluateInternationalReadiness(state);
  if (!readiness.rail.canRequestPermit) {
    return { state, error: 'Meet 4.5★, Border Rail Hub, 50 domestic rail runs, and ₹2 Cr permit fee first.' };
  }
  let next: GameState = {
    ...state,
    cashInr: state.cashInr - CROSS_BORDER_RAIL_PERMIT_FEE_INR,
    international: {
      ...state.international,
      crossBorderPermit: {
        requestedAtHours: state.simHours,
        approvedAtHours: null,
        feePaid: true,
      },
    },
  };
  next = addLedger(next, 'permit', 'Bilateral Cross-Border Rail Permit Application', -CROSS_BORDER_RAIL_PERMIT_FEE_INR);
  next.toasts = pushToast(next, 'info', 'Permit Submitted', 'Cross-border rail approval takes 24 in-game hours.');
  return { state: next };
}

export function takeEmergencyFuelCredit(state: GameState): { state: GameState; error?: string } {
  const clock = formatSimClock(state.simHours);
  if (state.emergencyFuelCreditCooldownDay > clock.day) {
    return { state, error: `Emergency Fuel Credit available again on Day ${state.emergencyFuelCreditCooldownDay}.` };
  }
  if (state.cashInr > 120000) {
    return { state, error: 'Emergency Fuel Credit is only available when cash drops below ₹1.2 L.' };
  }
  const activeEmergency = state.loans.some((l) => l.isEmergencyCredit);
  if (activeEmergency) {
    return { state, error: 'Repay your existing Emergency Fuel Credit first.' };
  }
  const loan: ActiveLoan = {
    id: `emg-${Date.now()}`,
    label: 'Emergency Fuel Credit',
    principalInr: EMERGENCY_FUEL_CREDIT_INR,
    remainingInr: EMERGENCY_FUEL_CREDIT_INR,
    annualInterestPct: 0,
    dailyEmiInr: Math.round(EMERGENCY_FUEL_CREDIT_INR / 10),
    takenDay: clock.day,
    daysLeft: 10,
    isEmergencyCredit: true,
  };
  let next: GameState = {
    ...state,
    cashInr: state.cashInr + EMERGENCY_FUEL_CREDIT_INR,
    emergencyFuelCreditCooldownDay: clock.day + 10,
    loans: [...state.loans, loan],
  };
  next = addLedger(next, 'loan', 'Emergency Fuel Credit disbursed (0% short-term recovery)', EMERGENCY_FUEL_CREDIT_INR);
  next.toasts = pushToast(next, 'warning', 'Fuel Credit Approved', `${formatMoney(EMERGENCY_FUEL_CREDIT_INR, state.currency)} added to keep your fleet moving.`);
  return { state: next };
}

/**
 * STRICT REALISM CHECK (NO TELEPORTING)
 */
export function canVehicleTakeContract(
  vehicle: OwnedVehicle,
  contract: Contract,
  _hubs: Hub[] = [],
  allowBusyForQueue = false
): { ok: boolean; reason?: string; pickupDistanceKm: number } {
  if (!allowBusyForQueue && vehicle.status !== 'idle') {
    return { ok: false, reason: `Busy (${vehicle.status.replace(/_/g, ' ')})`, pickupDistanceKm: 0 };
  }
  const spec = VEHICLE_MAP[vehicle.catalogId];
  if (!spec) return { ok: false, reason: 'Unknown asset', pickupDistanceKm: 0 };

  if (spec.mode !== contract.mode) {
    return { ok: false, reason: `Requires ${contract.mode.toUpperCase()}`, pickupDistanceKm: 0 };
  }

  if (contract.kind === 'passenger') {
    if (spec.category !== 'bus') return { ok: false, reason: 'Requires bus', pickupDistanceKm: 0 };
    if (spec.capacityPax < contract.requiredCapacityPax) {
      return { ok: false, reason: `Needs ${contract.requiredCapacityPax} seats`, pickupDistanceKm: 0 };
    }
  } else {
    if (spec.category === 'bus') return { ok: false, reason: 'Passenger bus only', pickupDistanceKm: 0 };
    if (spec.capacityKg < contract.requiredCapacityKg) {
      return { ok: false, reason: `Needs ${(contract.requiredCapacityKg / 1000).toFixed(1)}t`, pickupDistanceKm: 0 };
    }
    if (contract.requiredSpecialty && spec.specialty !== contract.requiredSpecialty) {
      const label =
        contract.requiredSpecialty === 'reefer'
          ? 'Reefer / Cold-Chain truck'
          : contract.requiredSpecialty === 'tanker'
          ? 'Tanker truck'
          : contract.requiredSpecialty === 'flatbed'
          ? 'Flatbed carrier'
          : contract.requiredSpecialty;
      return { ok: false, reason: `Requires ${label}`, pickupDistanceKm: 0 };
    }
    if (spec.mode === 'air' && contract.volumetricWeightKg && spec.capacityKg < contract.volumetricWeightKg) {
      return { ok: false, reason: `Volumetric limit (${(contract.volumetricWeightKg / 1000).toFixed(1)}t)`, pickupDistanceKm: 0 };
    }
  }

  if (contract.isInternational) {
    if (spec.mode === 'air' && !spec.isLongHaulJet) return { ok: false, reason: 'Requires Long-Haul Jet', pickupDistanceKm: 0 };
    if (spec.mode === 'sea' && !spec.isOceanVessel) return { ok: false, reason: 'Requires Ocean-Going Vessel', pickupDistanceKm: 0 };
    if (spec.mode === 'rail' && !spec.isCrossBorderRake) return { ok: false, reason: 'Requires Cross-Border Rail Rake', pickupDistanceKm: 0 };
  }

  const modeErr = getModeAvailabilityError(contract.originCityId, contract.destinationCityId, spec.mode);
  if (modeErr) return { ok: false, reason: modeErr, pickupDistanceKm: 0 };

  if (allowBusyForQueue) {
    return { ok: true, pickupDistanceKm: 0 };
  }

  // STRICT ORIGIN-MATCHING: Vehicle must be idle directly at contract origin city
  if (vehicle.currentCityId === contract.originCityId) {
    return { ok: true, pickupDistanceKm: 0 };
  }

  const curName = CITY_MAP[vehicle.currentCityId]?.name ?? vehicle.currentCityId;
  const origName = CITY_MAP[contract.originCityId]?.name ?? contract.originCityId;
  return {
    ok: false,
    reason: `At ${curName} — relocate to ${origName}`,
    pickupDistanceKm: calculateTerrainDistanceKm(vehicle.currentCityId, contract.originCityId, spec.mode).distanceKm,
  };
}

export function queueContract(
  state: GameState,
  contractId: string,
  vehicleUid: string
): { state: GameState; error?: string } {
  const contract = state.contracts.find((c) => c.id === contractId);
  const vehicle = state.vehicles.find((v) => v.uid === vehicleUid);
  if (!contract || !vehicle) return { state, error: 'Contract or vehicle not found.' };
  if (vehicle.status === 'idle') return dispatchContract(state, contractId, vehicleUid);
  if (vehicle.queuedContractId) return { state, error: 'This vehicle already has 1 queued contract.' };

  const activeTrip = state.activeTrips.find((t) => t.id === vehicle.activeTripId);
  const destId = activeTrip?.cargoDestinationCityId ?? activeTrip?.destinationCityId;
  if (destId !== contract.originCityId) {
    return { state, error: `Queued contract must start at destination (${CITY_MAP[destId ?? '']?.name}).` };
  }

  const check = canVehicleTakeContract(vehicle, contract, state.hubs, true);
  if (!check.ok) return { state, error: check.reason };

  return {
    state: {
      ...state,
      vehicles: state.vehicles.map((v) =>
        v.uid === vehicleUid ? { ...v, queuedContractId: contractId } : v
      ),
      toasts: pushToast(
        state,
        'info',
        'Next Contract Queued',
        `${VEHICLE_MAP[vehicle.catalogId]?.name} will load ${contract.cargo} upon arrival.`
      ),
    },
  };
}

export function clearQueuedContract(state: GameState, vehicleUid: string): GameState {
  return {
    ...state,
    vehicles: state.vehicles.map((v) =>
      v.uid === vehicleUid ? { ...v, queuedContractId: null } : v
    ),
  };
}

export function dispatchContract(
  state: GameState,
  contractId: string,
  vehicleUid: string,
  opts?: { takeAdvance?: boolean; stageAtHubId?: string }
): { state: GameState; error?: string } {
  const contract = state.contracts.find((c) => c.id === contractId);
  const vehicle = state.vehicles.find((v) => v.uid === vehicleUid);
  if (!contract || !vehicle) return { state, error: 'Contract or vehicle unavailable.' };

  const check = canVehicleTakeContract(vehicle, contract, state.hubs);
  if (!check.ok) return { state, error: check.reason };

  const spec = VEHICLE_MAP[vehicle.catalogId]!;
  const pickupKm = check.pickupDistanceKm;
  const origCity = CITY_MAP[contract.originCityId];
  const destCity = CITY_MAP[contract.destinationCityId];

  // Validate optional cross-dock staging target
  let stagedForHubId: string | undefined;
  if (opts?.stageAtHubId) {
    const stageHub = state.hubs.find((h) => h.cityId === opts.stageAtHubId);
    if (!stageHub || stageHub.level < 2) {
      return { state, error: 'Cross-dock staging requires a Level 2+ Hub at the destination.' };
    }
    const maxCap = getHubWarehouseCapacityKg(stageHub.level);
    const usedCap = state.stagedCargo
      .filter((s) => s.hubCityId === opts.stageAtHubId)
      .reduce((s, i) => s + i.weightKg, 0);
    if (usedCap + Math.max(500, contract.requiredCapacityKg) > maxCap) {
      return { state, error: `Warehouse bay full (${(usedCap / 1000).toFixed(1)}/${(maxCap / 1000).toFixed(0)}t).` };
    }
    stagedForHubId = opts.stageAtHubId;
  }

  const pickupLeg =
    pickupKm > 0
      ? estimateTripCosts({
          vehicle,
          distanceKm: pickupKm,
          fuelPricesInr: state.fuelPricesInr,
          originCityId: vehicle.currentCityId,
          destCityId: contract.originCityId,
          worldEvents: state.worldEvents,
        })
      : null;

  const cargoCalc = calculateTerrainDistanceKm(contract.originCityId, contract.destinationCityId, spec.mode);
  const cargoEst = estimateTripCosts({
    vehicle,
    distanceKm: contract.distanceKm,
    fuelPricesInr: state.fuelPricesInr,
    originCityId: contract.originCityId,
    destCityId: contract.destinationCityId,
    worldEvents: state.worldEvents,
    isInternational: contract.isInternational,
  });

  // Regional retail multiplier + L2/L3 Hub Wholesale Depot Discount + Driver Skill Fuel Discount + Active Fuel Hedge
  const originHub = state.hubs.find((h) => h.cityId === contract.originCityId);
  const regionMult = origCity ? (state.regionFuelMultipliers?.[origCity.region] ?? 1.0) : 1.0;
  const depotPct = originHub ? getDepotFuelDiscountPct(originHub.level) : 0;
  const skillDisc = getDriverSkillFuelDiscount(vehicle.driver.skillLevel);
  const baseFuel = (pickupLeg?.fuelCostInr ?? 0) + cargoEst.fuelCostInr;
  const adjustedBaseFuel = spec.isEv ? baseFuel : Math.round(baseFuel * regionMult);
  let hedgeFuelDeltaInr = 0;
  let hedgedFuelBase = adjustedBaseFuel;
  let nextFuelHedges = state.activeHedges?.fuel ?? [];
  if (spec.fuelType === 'diesel' || spec.fuelType === 'atf' || spec.fuelType === 'marine_fuel') {
    const hInfo = getEffectiveFuelPrice(state, spec.fuelType);
    if (hInfo.activeHedge && hInfo.spotPrice > 0) {
      const ratio = hInfo.effectivePrice / hInfo.spotPrice;
      hedgedFuelBase = Math.round(adjustedBaseFuel * ratio);
      hedgeFuelDeltaInr = adjustedBaseFuel - hedgedFuelBase; // positive = saved vs spot
      nextFuelHedges = nextFuelHedges.map((h) =>
        h.id === hInfo.activeHedge!.id
          ? { ...h, realizedDeltaInr: h.realizedDeltaInr + hedgeFuelDeltaInr }
          : h
      );
    }
  }
  const finalFuel = Math.round(hedgedFuelBase * (1 - depotPct / 100) * (1 - skillDisc));
  const fuelSavings = Math.max(0, adjustedBaseFuel - finalFuel);

  const eWayBillFeeInr = contract.eWayBillFeeInr ?? 0;
  const totalTolls = (pickupLeg?.tollCostInr ?? 0) + cargoEst.tollCostInr;
  const advancePaidInr = opts?.takeAdvance ? Math.round(contract.payoutInr * 0.25) : 0;
  const totalUpfrontCost =
    finalFuel + totalTolls + (contract.customsFeeInr ?? 0) + eWayBillFeeInr;

  if (state.cashInr + advancePaidInr < totalUpfrontCost - 60000) {
    return {
      state,
      error: `Need ${formatMoney(totalUpfrontCost, state.currency)} for fuel & fees (try 25% Contract Advance or Emergency Fuel Credit).`,
    };
  }

  const needsPickup = pickupKm > 0;
  const loadingMult = originHub ? getTurnaroundMultiplier(originHub.level) : 1.0;
  const loadingHours = getBaseTurnaroundHours(spec.mode) * loadingMult;

  // Check EV battery & Driver fatigue before departure
  let nextDriverFatigue = vehicle.driver.fatigue ?? 0;
  let reliefSwapFee = 0;
  const currentBatt = vehicle.batteryPct ?? 100;
  const totalLegKm = pickupKm + contract.distanceKm;
  const requiredBattPct = spec.isEv && spec.batteryRangeKm ? Math.min(95, Math.round((totalLegKm / spec.batteryRangeKm) * 100)) : 0;
  const needsCharging = Boolean(spec.isEv && currentBatt < Math.min(80, requiredBattPct));
  let needsRest = false;

  if (nextDriverFatigue > 85) {
    if (originHub && originHub.level >= 2) {
      reliefSwapFee = Math.round(vehicle.driver.dailySalaryInr * 0.6);
      nextDriverFatigue = 0;
    } else {
      needsRest = true;
    }
  }

  let startPhase: ActiveTrip['phase'] = needsPickup ? 'pickup' : 'loading';
  let resumePhaseAfterStop: ActiveTrip['resumePhaseAfterStop'] = needsPickup ? 'pickup' : 'cargo';
  let initialPhaseDuration = loadingHours;
  let initialLabel = needsPickup
    ? `Pickup at ${origCity?.name} for ${destCity?.name}`
    : stagedForHubId
    ? `Loading ${contract.cargo} (Cross-Dock Staging)`
    : `Loading ${contract.cargo} at ${origCity?.name}`;

  if (needsCharging) {
    startPhase = 'charging';
    resumePhaseAfterStop = needsPickup ? 'pickup' : 'cargo';
    const chargeSpeed = originHub && originHub.level >= 3 ? 0.45 : originHub && originHub.level === 2 ? 0.6 : 1.0;
    initialPhaseDuration = Math.max(0.6, (spec.chargeHoursBase ?? 2.2) * chargeSpeed);
    initialLabel = `Fast-charging EV (${Math.round(currentBatt)}% → 100%) at ${origCity?.name}`;
  } else if (needsRest) {
    startPhase = 'resting';
    resumePhaseAfterStop = needsPickup ? 'pickup' : 'cargo';
    initialPhaseDuration = 1.6;
    initialLabel = `Driver mandatory rest stop at ${origCity?.name}`;
  }

  const tripId = `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const trip: ActiveTrip = {
    id: tripId,
    vehicleUid: vehicle.uid,
    contractId: contract.id,
    kind: contract.kind,
    mode: spec.mode,
    phase: startPhase,
    resumePhaseAfterStop,
    label: initialLabel,
    originCityId: needsPickup ? vehicle.currentCityId : contract.originCityId,
    destinationCityId: needsPickup ? contract.originCityId : contract.destinationCityId,
    cargoOriginCityId: contract.originCityId,
    cargoDestinationCityId: contract.destinationCityId,
    cargoDistanceKm: contract.distanceKm,
    cargoHighway: contract.highway,
    phaseDurationHours: initialPhaseDuration,
    phaseElapsedHours: 0,
    distanceKm: needsPickup ? pickupKm : contract.distanceKm,
    progressKm: 0,
    highway: needsPickup
      ? getCorridorHighway(vehicle.currentCityId, contract.originCityId, spec.mode)
      : contract.highway,
    startedAtHours: state.simHours,
    deadlineAtHours: state.simHours + contract.deadlineHours,
    baseSpeedKmh: spec.speedKmh,
    currentSpeedKmh: spec.speedKmh,
    payoutInr: contract.payoutInr,
    advancePaidInr,
    customsFeeInr: contract.customsFeeInr ?? 0,
    eWayBillFeeInr,
    fuelCostInr: finalFuel,
    tollCostInr: totalTolls,
    weatherPenalty: 0,
    expresswayBoost: 0,
    breakdownPaused: false,
    breakdownSlowFactor: 1,
    isPendingEvent: false,
    isExpressSla: contract.isExpressSla,
    slaEarlyBonusPct: contract.slaEarlyBonusPct,
    slaLatePenaltyPct: contract.slaLatePenaltyPct,
    isInternational: contract.isInternational,
    isEsgEligible: contract.isEsgEligible,
    esgBonusPct: contract.esgBonusPct,
    depotDiscountPct: depotPct,
    stagedForHubId,
    waypoints: needsPickup ? undefined : cargoCalc.waypoints,
  };

  const vehStatus: OwnedVehicle['status'] =
    startPhase === 'charging'
      ? 'charging'
      : startPhase === 'resting'
      ? 'resting'
      : needsPickup
      ? 'en_route_to_pickup'
      : 'loading';

  let next: GameState = {
    ...state,
    cashInr: state.cashInr + advancePaidInr - totalUpfrontCost - reliefSwapFee,
    depotSavingsInr: state.depotSavingsInr + fuelSavings,
    esg: { ...state.esg, fuelSavingsInr: state.esg.fuelSavingsInr + fuelSavings },
    activeHedges: {
      fuel: nextFuelHedges,
      forex: state.activeHedges?.forex ?? [],
    },
    totals: {
      ...state.totals,
      hedgeSavingsInr: (state.totals.hedgeSavingsInr ?? 0) + hedgeFuelDeltaInr,
    },
    monthlyTracker: {
      ...state.monthlyTracker,
      fuelSavingsInr: state.monthlyTracker.fuelSavingsInr + fuelSavings,
      hedgeDeltaInr: (state.monthlyTracker.hedgeDeltaInr ?? 0) + hedgeFuelDeltaInr,
    },
    contracts: state.contracts.filter((c) => c.id !== contractId),
    activeTrips: [...state.activeTrips, trip],
    pendingBackhaul: state.pendingBackhaul?.vehicleUid === vehicleUid ? null : state.pendingBackhaul,
    vehicles: state.vehicles.map((v) =>
      v.uid === vehicleUid
        ? {
            ...v,
            status: vehStatus,
            activeTripId: tripId,
            queuedContractId: v.queuedContractId === contractId ? null : v.queuedContractId,
            totalCostInr: v.totalCostInr + totalUpfrontCost + reliefSwapFee,
            driver: { ...v.driver, fatigue: nextDriverFatigue },
          }
        : v
    ),
    hubs: state.hubs.map((h) =>
      h.cityId === contract.originCityId ? { ...h, totalDispatches: h.totalDispatches + 1 } : h
    ),
  };

  if (advancePaidInr > 0) {
    next = addLedger(next, 'revenue', `25% advance — ${contract.cargo} (${origCity?.name})`, advancePaidInr);
  }
  next = addLedger(
    next,
    'fuel',
    `Fuel/energy${depotPct > 0 ? ` (-${depotPct}% depot)` : ''} — ${origCity?.name} → ${destCity?.name}`,
    -finalFuel
  );
  if (totalTolls > 0) {
    next = addLedger(next, 'tolls', `Tolls / terminal fees — ${contract.highway}`, -totalTolls);
  }
  if (eWayBillFeeInr > 0) {
    next = addLedger(next, 'eway_bill', `E-Way Bill & GST — ${origCity?.name} → ${destCity?.name}`, -eWayBillFeeInr);
  }
  if ((contract.customsFeeInr ?? 0) > 0) {
    next = addLedger(next, 'customs', `Customs clearance — ${origCity?.name} → ${destCity?.name}`, -(contract.customsFeeInr ?? 0));
  }
  if (reliefSwapFee > 0) {
    next = addLedger(next, 'wages', `Instant relief driver swap (${origCity?.name} Hub)`, -reliefSwapFee);
  }

  next.toasts = pushToast(
    next,
    needsCharging || needsRest ? 'warning' : 'success',
    needsCharging
      ? 'EV Charging Stop'
      : needsRest
      ? 'Driver Rest Stop'
      : needsPickup
      ? 'Dispatched to Pickup'
      : stagedForHubId
      ? 'Cross-Dock Run Started'
      : 'Loading Started',
    needsCharging
      ? `${spec.name} charging at ${origCity?.name} (${initialPhaseDuration.toFixed(1)}h) before dispatch.`
      : needsRest
      ? `${vehicle.driver.name} taking a mandatory rest stop before driving.`
      : needsPickup
      ? `${spec.name} driving ${pickupKm} km deadhead to ${origCity?.name}.`
      : `${spec.name} loading ${contract.cargo}${depotPct > 0 ? ` · Saved ${depotPct}% at hub depot` : ''}.`,
    'delivery'
  );
  return { state: next };
}

export function startReturnEmpty(
  state: GameState,
  vehicleUid: string,
  targetCityId?: string,
  reassignHomeHub = false
): { state: GameState; error?: string } {
  const vehicle = state.vehicles.find((v) => v.uid === vehicleUid);
  if (!vehicle || vehicle.status !== 'idle') return { state, error: 'Vehicle is busy.' };
  const destCityId = targetCityId ?? vehicle.homeHubId;
  if (vehicle.currentCityId === destCityId && (!reassignHomeHub || (vehicle.hubId || vehicle.homeHubId) === destCityId)) {
    return { state, error: 'Vehicle is already stationed there.' };
  }
  const dest = CITY_MAP[destCityId];
  if (!dest) return { state, error: 'Destination hub not found.' };

  if (reassignHomeHub) {
    const targetHub = state.hubs.find((h) => h.cityId === destCityId);
    if (!targetHub) return { state, error: 'Destination must be an owned hub to assign a parking slot.' };
    if ((vehicle.hubId || vehicle.homeHubId) !== destCityId) {
      const slots = getHubSlotUsage(state, destCityId);
      if (slots.free <= 0) {
        return { state, error: `${dest.name} Hub parking is full (${slots.used}/${slots.capacity}). Upgrade it first.` };
      }
    }
    if (vehicle.currentCityId === destCityId) {
      return {
        state: {
          ...state,
          vehicles: state.vehicles.map((v) =>
            v.uid === vehicleUid ? { ...v, homeHubId: destCityId, hubId: destCityId } : v
          ),
          toasts: pushToast(state, 'success', 'Parking Slot Moved', `${VEHICLE_MAP[vehicle.catalogId]?.name} reassigned to ${dest.name} Hub.`),
        },
      };
    }
  }

  const reloc = estimateRelocationCost(state, vehicle, destCityId);
  if (reloc.error) return { state, error: reloc.error };

  const spec = VEHICLE_MAP[vehicle.catalogId]!;
  const cost = reloc.totalCostInr;
  if (state.cashInr < cost - 50000) {
    return { state, error: `Need ${formatMoney(cost, state.currency)} for relocation fuel & driver wages.` };
  }

  const { waypoints } = calculateTerrainDistanceKm(vehicle.currentCityId, destCityId, spec.mode);
  const tripId = `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const trip: ActiveTrip = {
    id: tripId,
    vehicleUid: vehicle.uid,
    contractId: null,
    kind: 'reposition',
    mode: spec.mode,
    phase: 'returning_empty',
    label: `Relocating empty to ${dest.name}`,
    originCityId: vehicle.currentCityId,
    destinationCityId: destCityId,
    distanceKm: reloc.distanceKm,
    progressKm: 0,
    highway: getCorridorHighway(vehicle.currentCityId, destCityId, spec.mode),
    startedAtHours: state.simHours,
    deadlineAtHours: state.simHours + reloc.etaHours * 2,
    baseSpeedKmh: spec.speedKmh * 0.94,
    currentSpeedKmh: spec.speedKmh * 0.94,
    payoutInr: 0,
    fuelCostInr: reloc.fuelCostInr,
    tollCostInr: reloc.tollCostInr,
    weatherPenalty: 0,
    expresswayBoost: 0,
    breakdownPaused: false,
    breakdownSlowFactor: 1,
    isPendingEvent: false,
    waypoints,
    relocateToHomeHubId: reassignHomeHub ? destCityId : undefined,
  };

  let next: GameState = {
    ...state,
    cashInr: state.cashInr - cost,
    pendingBackhaul: state.pendingBackhaul?.vehicleUid === vehicleUid ? null : state.pendingBackhaul,
    activeTrips: [...state.activeTrips, trip],
    vehicles: state.vehicles.map((v) =>
      v.uid === vehicleUid
        ? {
            ...v,
            status: 'returning_empty',
            activeTripId: tripId,
            totalCostInr: v.totalCostInr + cost,
            ...(reassignHomeHub ? { homeHubId: destCityId, hubId: destCityId } : {}),
          }
        : v
    ),
  };
  next = addLedger(next, 'fuel', `Relocation fuel → ${dest.name}`, -reloc.fuelCostInr);
  if (reloc.driverWageInr > 0) {
    next = addLedger(next, 'wages', `Relocation driver wage → ${dest.name}`, -reloc.driverWageInr);
  }
  if (reloc.tollCostInr > 0) {
    next = addLedger(next, 'tolls', `Relocation fees — ${trip.highway}`, -reloc.tollCostInr);
  }
  next.toasts = pushToast(
    next,
    'info',
    reassignHomeHub ? 'Relocating to New Hub' : 'Returning Empty',
    `${spec.name} deadheading to ${dest.name} (${reloc.distanceKm} km · ${formatMoney(cost, state.currency, { compact: true })}).`
  );
  return { state: next };
}

export function relocateVehicle(
  state: GameState,
  vehicleUid: string,
  destCityId: string,
  reassignHomeHub = false
) {
  return startReturnEmpty(state, vehicleUid, destCityId, reassignHomeHub);
}

export function togglePinnedContract(state: GameState, contractId: string): GameState {
  const existing = state.pinnedContractIds ?? [];
  const nextPinned = existing.includes(contractId)
    ? existing.filter((id) => id !== contractId)
    : [contractId, ...existing];
  return { ...state, pinnedContractIds: nextPinned };
}

export function upsertBusSchedule(
  state: GameState,
  params: {
    vehicleUid: string;
    originCityId: string;
    stopCityId?: string;
    destinationCityId: string;
    departureHour: number;
    enabled: boolean;
  }
): { state: GameState; error?: string } {
  const vehicle = state.vehicles.find((v) => v.uid === params.vehicleUid);
  const spec = vehicle ? VEHICLE_MAP[vehicle.catalogId] : null;
  if (!vehicle || !spec || spec.category !== 'bus') {
    return { state, error: 'Only passenger buses can run scheduled timetables.' };
  }
  if (params.originCityId === params.destinationCityId) {
    return { state, error: 'Origin and destination must be different cities.' };
  }
  const err = getModeAvailabilityError(params.originCityId, params.destinationCityId, 'road');
  if (err) return { state, error: err };
  const stopId =
    params.stopCityId && params.stopCityId !== params.originCityId && params.stopCityId !== params.destinationCityId
      ? params.stopCityId
      : undefined;

  const existing = (state.busSchedules ?? []).find((s) => s.vehicleUid === params.vehicleUid);
  const schedule: BusSchedule = existing
    ? {
        ...existing,
        originCityId: params.originCityId,
        stopCityId: stopId,
        destinationCityId: params.destinationCityId,
        departureHour: Math.max(0, Math.min(23, Math.round(params.departureHour))),
        enabled: params.enabled,
      }
    : {
        id: `bs-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        vehicleUid: params.vehicleUid,
        originCityId: params.originCityId,
        stopCityId: stopId,
        destinationCityId: params.destinationCityId,
        departureHour: Math.max(0, Math.min(23, Math.round(params.departureHour))),
        enabled: params.enabled,
        lastRunDay: 0,
        runsCompleted: 0,
      };
  const nextList = [
    ...(state.busSchedules ?? []).filter((s) => s.vehicleUid !== params.vehicleUid),
    schedule,
  ];
  const oName = CITY_MAP[schedule.originCityId]?.name;
  const sName = schedule.stopCityId ? CITY_MAP[schedule.stopCityId]?.name : null;
  const dName = CITY_MAP[schedule.destinationCityId]?.name;
  return {
    state: {
      ...state,
      busSchedules: nextList,
      toasts: pushToast(
        state,
        'success',
        'Bus Timetable Saved',
        `${oName}${sName ? ` → ${sName}` : ''} → ${dName} daily at ${String(schedule.departureHour).padStart(2, '0')}:00.`
      ),
    },
  };
}

export function deleteBusSchedule(state: GameState, vehicleUid: string): GameState {
  return {
    ...state,
    busSchedules: (state.busSchedules ?? []).filter((s) => s.vehicleUid !== vehicleUid),
    toasts: pushToast(state, 'info', 'Timetable Removed', 'Daily recurring bus service paused and cleared.'),
  };
}

function dispatchScheduledBusRun(state: GameState, schedule: BusSchedule): GameState {
  const vehicle = state.vehicles.find((v) => v.uid === schedule.vehicleUid);
  const spec = vehicle ? VEHICLE_MAP[vehicle.catalogId] : null;
  if (!vehicle || !spec || spec.category !== 'bus' || vehicle.status !== 'idle') return state;

  const clock = formatSimClock(state.simHours);
  const isWeekend = clock.day % 7 === 5 || clock.day % 7 === 6;
  const hasFestival = state.worldEvents.some((e) => e.type === 'festival');
  const routeDemand = getRouteDemand({
    originCityId: schedule.originCityId,
    destCityId: schedule.destinationCityId,
    mode: 'road',
    kind: 'passenger',
    simHours: state.simHours,
    worldEvents: state.worldEvents,
    activeTrips: state.activeTrips,
    hubs: state.hubs,
  });
  const occupancyPct = Math.min(
    100,
    Math.max(
      42,
      Math.round(
        (isWeekend ? 84 : 64) +
          (hasFestival ? 12 : 0) +
          (routeDemand.level === 'Surge' ? 10 : routeDemand.level === 'High' ? 6 : routeDemand.level === 'Low' ? -10 : 0) +
          (state.reputation - 3) * 5 +
          Math.random() * 8
      )
    )
  );
  const legs: string[] = [schedule.originCityId];
  if (schedule.stopCityId) legs.push(schedule.stopCityId);
  legs.push(schedule.destinationCityId);

  const firstFrom = vehicle.currentCityId === schedule.originCityId ? schedule.originCityId : vehicle.currentCityId;
  const firstTo = vehicle.currentCityId === schedule.originCityId ? legs[1] : schedule.originCityId;
  const legDist = legs.slice(0, -1).reduce((sum, id, i) => sum + calculateTerrainDistanceKm(id, legs[i + 1], 'road').distanceKm, 0);
  const est = estimateTripCosts({
    vehicle,
    distanceKm: Math.max(20, legDist),
    fuelPricesInr: state.fuelPricesInr,
    originCityId: firstFrom,
    destCityId: firstTo,
    worldEvents: state.worldEvents,
  });
  const baseTicketYield = spec.capacityPax * (occupancyPct / 100) * (1.85 * legDist + 180);
  const surgeMult = Math.max(
    (isWeekend ? 1.18 : 1.0) * (hasFestival ? 1.2 : 1.0),
    routeDemand.multiplier
  );
  const payoutInr = Math.round((baseTicketYield * surgeMult) / 50) * 50;
  const busMetrics = getBusSeatMetrics({
    seatCapacity: spec.capacityPax,
    occupancyPct,
    payoutInr,
    distanceKm: legDist,
    demandMultiplier: routeDemand.multiplier,
  });
  const totalUpfront = est.fuelCostInr + est.tollCostInr;
  if (state.cashInr < totalUpfront - 30000) return state;

  const tripId = `tr-bus-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  const firstLegDist = calculateTerrainDistanceKm(firstFrom, firstTo, 'road').distanceKm;
  const trip: ActiveTrip = {
    id: tripId,
    vehicleUid: vehicle.uid,
    contractId: null,
    kind: 'passenger',
    mode: 'road',
    phase: vehicle.currentCityId === schedule.originCityId ? 'cargo' : 'pickup',
    label: `Scheduled Bus (${busMetrics.seatsFilled}/${busMetrics.seatCapacity} seats) → ${CITY_MAP[firstTo]?.name}`,
    originCityId: firstFrom,
    destinationCityId: firstTo,
    cargoOriginCityId: schedule.originCityId,
    cargoDestinationCityId: legs.length > 2 ? legs[1] : schedule.destinationCityId,
    cargoDistanceKm: legs.length > 2 ? calculateTerrainDistanceKm(legs[0], legs[1], 'road').distanceKm : legDist,
    cargoHighway: getCorridorHighway(schedule.originCityId, legs.length > 2 ? legs[1] : schedule.destinationCityId, 'road'),
    distanceKm: firstLegDist,
    progressKm: 0,
    highway: getCorridorHighway(firstFrom, firstTo, 'road'),
    startedAtHours: state.simHours,
    deadlineAtHours: state.simHours + est.etaHours * 1.45 + 2.5,
    baseSpeedKmh: spec.speedKmh,
    currentSpeedKmh: spec.speedKmh,
    payoutInr,
    fuelCostInr: est.fuelCostInr,
    tollCostInr: est.tollCostInr,
    weatherPenalty: 0,
    expresswayBoost: 0,
    breakdownPaused: false,
    breakdownSlowFactor: 1,
    isPendingEvent: false,
    routeStops: legs,
    currentStopIndex: 0,
    seatOccupancyPct: busMetrics.occupancyPct,
    seatCapacity: busMetrics.seatCapacity,
    seatsFilled: busMetrics.seatsFilled,
    ticketPricePerSeatInr: busMetrics.ticketPricePerSeatInr,
    intermediateFaresEarnedInr: 0,
    routeDemandLevel: routeDemand.level,
    routeDemandMultiplier: routeDemand.multiplier,
    isScheduledBus: true,
    scheduleId: schedule.id,
  };

  let next: GameState = {
    ...state,
    cashInr: state.cashInr - totalUpfront,
    activeTrips: [...state.activeTrips, trip],
    busSchedules: (state.busSchedules ?? []).map((s) =>
      s.id === schedule.id
        ? { ...s, lastRunDay: clock.day, lastOccupancyPct: busMetrics.occupancyPct, lastRevenueInr: payoutInr, runsCompleted: s.runsCompleted + 1 }
        : s
    ),
    vehicles: state.vehicles.map((v) =>
      v.uid === vehicle.uid
        ? { ...v, status: trip.phase === 'pickup' ? 'en_route_to_pickup' : 'en_route_with_cargo', activeTripId: tripId, totalCostInr: v.totalCostInr + totalUpfront }
        : v
    ),
  };
  next = addLedger(next, 'fuel', `Scheduled bus fuel (${busMetrics.seatsFilled}/${busMetrics.seatCapacity} seats)`, -est.fuelCostInr);
  if (est.tollCostInr > 0) next = addLedger(next, 'tolls', `Scheduled bus tolls`, -est.tollCostInr);
  next.toasts = pushToast(
    next,
    'info',
    `Scheduled Bus Departed`,
    `${CITY_MAP[schedule.originCityId]?.name} → ${CITY_MAP[schedule.destinationCityId]?.name} · ${busMetrics.seatsFilled}/${busMetrics.seatCapacity} seats (${routeDemand.level} ${routeDemand.multiplier.toFixed(1)}×).`,
    'delivery'
  );
  return next;
}

export function dismissBackhaulPrompt(state: GameState): GameState {
  return { ...state, pendingBackhaul: null };
}

export function takeLoan(state: GameState, offerId: string): { state: GameState; error?: string } {
  const offer = LOAN_OFFERS.find((o) => o.id === offerId);
  if (!offer) return { state, error: 'Loan offer not found.' };
  if (state.loans.length >= 3) return { state, error: 'Maximum 3 active loans allowed.' };
  const netWorth = calculateNetWorthInr(state);
  if (state.reputation < offer.minReputation) return { state, error: `Requires ${offer.minReputation.toFixed(1)}★ rating.` };
  if (netWorth < offer.minNetWorthInr) return { state, error: `Requires net worth of ${formatMoney(offer.minNetWorthInr, state.currency)}.` };

  const clock = formatSimClock(state.simHours);
  const totalPayable = offer.principalInr * (1 + (offer.annualInterestPct / 100) * (offer.termDays / 365));
  const dailyEmiInr = Math.round(totalPayable / offer.termDays);
  const loan: ActiveLoan = {
    id: `ln-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    label: offer.label,
    principalInr: offer.principalInr,
    remainingInr: Math.round(totalPayable),
    annualInterestPct: offer.annualInterestPct,
    dailyEmiInr,
    takenDay: clock.day,
    daysLeft: offer.termDays,
  };
  let next: GameState = { ...state, cashInr: state.cashInr + offer.principalInr, loans: [...state.loans, loan] };
  next = addLedger(next, 'loan', `Disbursed ${offer.label}`, offer.principalInr);
  next.toasts = pushToast(next, 'success', 'Loan Approved', `${formatMoney(offer.principalInr, state.currency)} added.`);
  return { state: next };
}

export function repayLoanEarly(state: GameState, loanId: string): { state: GameState; error?: string } {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { state, error: 'Loan not found.' };
  if (state.cashInr < loan.remainingInr) return { state, error: 'Insufficient cash.' };
  let next: GameState = {
    ...state,
    cashInr: state.cashInr - loan.remainingInr,
    loans: state.loans.filter((l) => l.id !== loanId),
  };
  next = addLedger(next, 'loan', `Closed ${loan.label} early`, -loan.remainingInr);
  next.toasts = pushToast(next, 'success', 'Loan Repaid', `${loan.label} settled in full.`);
  return { state: next };
}

export function resolveBreakdown(state: GameState, choice: 'mechanic' | 'tow'): GameState {
  const ev = state.pendingBreakdown;
  if (!ev) return state;
  const cost = choice === 'mechanic' ? ev.mechanicCostInr : ev.towCostInr;
  let next: GameState = {
    ...state,
    cashInr: state.cashInr - cost,
    pendingBreakdown: null,
    inboxMessages: (state.inboxMessages ?? []).map((m) =>
      !m.resolved && m.tripId === ev.tripId && m.actions?.some((a) => a.id === 'bd_mechanic')
        ? {
            ...m,
            read: true,
            resolved: true,
            resolvedLabel: choice === 'mechanic' ? 'Mechanic Dispatched' : 'Recovery Tow Ordered',
          }
        : m
    ),
    activeTrips: state.activeTrips.map((t) =>
      t.id === ev.tripId
        ? {
            ...t,
            breakdownPaused: false,
            isPendingEvent: false,
            breakdownSlowFactor: choice === 'mechanic' ? 1 : ev.towSlowFactor,
          }
        : t
    ),
    vehicles: state.vehicles.map((v) => {
      if (v.uid !== ev.vehicleUid) return v;
      const trip = state.activeTrips.find((t) => t.id === ev.tripId);
      const resumeStatus: OwnedVehicle['status'] =
        trip?.phase === 'pickup'
          ? 'en_route_to_pickup'
          : trip?.phase === 'returning_empty'
          ? 'returning_empty'
          : 'en_route_with_cargo';
      return {
        ...v,
        status: resumeStatus,
        totalCostInr: v.totalCostInr + cost,
        condition: Math.min(100, v.condition + (choice === 'mechanic' ? ev.mechanicConditionGain : 5)),
      };
    }),
  };
  next = addLedger(next, 'events', `${ev.title} (${choice === 'mechanic' ? 'On-site repair' : 'Tow'})`, -cost);
  next.toasts = pushToast(next, 'info', 'Journey Resumed', `${ev.vehicleName} is back on the move.`);
  return next;
}

function finalizeTripDelivery(
  state: GameState,
  trip: ActiveTrip,
  vehicle: OwnedVehicle,
  spec: NonNullable<(typeof VEHICLE_MAP)[string]>
): { nextState: GameState; arrivedForBackhaul: boolean; autoContractId?: string } {
  let next = state;
  const destCity = CITY_MAP[trip.destinationCityId];

  // Empty return completion
  if (trip.phase === 'returning_empty') {
    next = {
      ...next,
      vehicles: next.vehicles.map((v) =>
        v.uid === vehicle.uid
          ? { ...v, currentCityId: trip.destinationCityId, status: 'idle', activeTripId: undefined }
          : v
      ),
    };
    next.toasts = pushToast(next, 'info', 'Returned to Hub', `${spec.name} arrived empty at ${destCity?.name}.`, 'delivery');
    return { nextState: next, arrivedForBackhaul: false };
  }

  // Cross-dock staging delivery: store cargo in hub warehouse instead of immediate end-to-end settle
  if (trip.stagedForHubId && destCity) {
    const stagedItem: StagedCargoItem = {
      id: `stg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      hubCityId: trip.stagedForHubId,
      cargo: trip.label.replace(/^Hauling to |^Loading /, ''),
      title: `Feeder Load from ${CITY_MAP[trip.originCityId]?.name ?? 'Origin'}`,
      originCityId: trip.originCityId,
      weightKg: Math.max(500, spec.capacityKg),
      baseValueInr: trip.payoutInr,
      stagedAtHours: next.simHours,
      isEsgEligible: trip.isEsgEligible || Boolean(spec.isEv),
    };
    const feederCredit = Math.round(trip.payoutInr * 0.4); // cover spoke leg cost immediately
    next = {
      ...next,
      cashInr: next.cashInr + feederCredit,
      stagedCargo: [...next.stagedCargo, stagedItem],
      totals: { ...next.totals, crossDockCount: (next.totals.crossDockCount ?? 0) + 1 },
      vehicles: next.vehicles.map((v) =>
        v.uid === vehicle.uid
          ? {
              ...v,
              currentCityId: trip.destinationCityId,
              status: 'idle',
              activeTripId: undefined,
              tripsCompleted: v.tripsCompleted + 1,
              totalRevenueInr: v.totalRevenueInr + feederCredit,
            }
          : v
      ),
    };
    next = addLedger(next, 'revenue', `Spoke feeder staged at ${destCity.name} warehouse`, feederCredit);
    next.toasts = pushToast(
      next,
      'success',
      'Cargo Staged in Hub Bay',
      `${(stagedItem.weightKg / 1000).toFixed(1)}t added to ${destCity.name} cross-dock warehouse. Consolidate 2+ loads for +15–25% profit!`,
      'delivery'
    );
    return { nextState: next, arrivedForBackhaul: false };
  }

  // Cargo / passenger delivery completion with Express SLA & ESG checks
  const remainingPayout = Math.max(0, trip.payoutInr - (trip.advancePaidInr ?? 0));
  const onTime = next.simHours <= trip.deadlineAtHours;
  const earlyEnough = next.simHours <= trip.deadlineAtHours - Math.max(0.5, (trip.deadlineAtHours - trip.startedAtHours) * 0.15);

  let slaBonus = 0;
  let slaPenalty = 0;
  let repDelta = 0.04;

  if (trip.isExpressSla) {
    if (earlyEnough) {
      slaBonus = Math.round(trip.payoutInr * ((trip.slaEarlyBonusPct ?? 25) / 100));
      repDelta = 0.08;
    } else if (!onTime) {
      slaPenalty = Math.round(trip.payoutInr * ((trip.slaLatePenaltyPct ?? 20) / 100));
      repDelta = -0.14;
    }
  } else if (!onTime) {
    slaPenalty = Math.round(trip.payoutInr * 0.1);
    repDelta = -0.06;
  }

  // Green Logistics ESG bonus for EVs, electric rail, and coastal shipping
  const isGreenRun = Boolean(spec.isEv || spec.fuelType === 'electric_rail' || spec.mode === 'sea');
  const esgBonusInr =
    trip.isEsgEligible && isGreenRun
      ? Math.round(trip.payoutInr * ((trip.esgBonusPct ?? 12) / 100))
      : 0;

  // CO₂ savings & Carbon Credits
  const legKm = trip.cargoDistanceKm ?? trip.distanceKm;
  const co2SavedKg = spec.isEv
    ? Math.round(legKm * 0.42)
    : spec.fuelType === 'electric_rail'
    ? Math.round(legKm * 1.45)
    : spec.mode === 'sea'
    ? Math.round(legKm * 0.85)
    : 0;
  const creditsEarned = Number((co2SavedKg / 100).toFixed(2));

  // Driver XP & auto-promotion
  const newXpKm = (vehicle.driver.xpKm ?? 0) + legKm;
  const newClean = (vehicle.driver.cleanDeliveries ?? 0) + (onTime ? 1 : 0);
  const oldLevel = vehicle.driver.skillLevel ?? 'Rookie';
  const newLevel = getDriverLevelForStats(newXpKm, newClean);
  const promoted = newLevel !== oldLevel;

  const finalSettle = Math.max(0, remainingPayout + slaBonus - slaPenalty + esgBonusInr);
  const newRep = Math.min(5.0, Math.max(1.0, Number((next.reputation + repDelta).toFixed(2))));

  const totals = { ...next.totals };
  totals.tripsCompleted += 1;
  if (onTime) totals.tripsOnTime += 1;
  else totals.tripsLate += 1;
  totals.slaBonusesInr += slaBonus;
  totals.slaPenaltiesInr += slaPenalty;
  if (trip.isConsolidated) totals.consolidatedTripsCompleted += 1;
  if (trip.mode === 'rail' && !trip.isInternational) totals.domesticRailContractsCompleted += 1;
  if (trip.isInternational) totals.internationalTripsCompleted += 1;
  if (spec.capacityPax > 0) totals.totalPaxCarried += Math.round(spec.capacityPax * ((trip.seatOccupancyPct ?? 85) / 100));
  else totals.totalTonnesCarried += Number((spec.capacityKg / 1000).toFixed(2));

  const deliveriesByCity = { ...next.international.deliveriesByCity };
  const deliveriesByCountry = { ...next.international.deliveriesByCountry };
  if (trip.isInternational && destCity) {
    deliveriesByCity[destCity.id] = (deliveriesByCity[destCity.id] ?? 0) + 1;
    deliveriesByCountry[destCity.country] = (deliveriesByCountry[destCity.country] ?? 0) + 1;
  }

  // Monthly recap tracking
  const origName = CITY_MAP[trip.cargoOriginCityId ?? trip.originCityId]?.name ?? 'Origin';
  const routeKey = `${origName} → ${destCity?.name ?? 'Dest'}`;
  const tripNetProfit =
    trip.payoutInr + slaBonus - slaPenalty + esgBonusInr - (trip.fuelCostInr + trip.tollCostInr + (trip.customsFeeInr ?? 0) + (trip.eWayBillFeeInr ?? 0));
  const routeProfits = { ...next.monthlyTracker.routeProfits };
  routeProfits[routeKey] = (routeProfits[routeKey] ?? 0) + Math.round(tripNetProfit);
  const vehicleProfits = { ...next.monthlyTracker.vehicleProfits };
  vehicleProfits[spec.name] = (vehicleProfits[spec.name] ?? 0) + Math.round(tripNetProfit);

  next = {
    ...next,
    cashInr: next.cashInr + finalSettle,
    reputation: newRep,
    totals,
    esg: {
      ...next.esg,
      co2SavedKg: next.esg.co2SavedKg + co2SavedKg,
      carbonCredits: Number((next.esg.carbonCredits + creditsEarned).toFixed(2)),
    },
    monthlyTracker: {
      ...next.monthlyTracker,
      carbonCreditsEarned: Number((next.monthlyTracker.carbonCreditsEarned + creditsEarned).toFixed(2)),
      routeProfits,
      vehicleProfits,
    },
    international: { ...next.international, deliveriesByCity, deliveriesByCountry },
    vehicles: next.vehicles.map((v) =>
      v.uid === vehicle.uid
        ? {
            ...v,
            currentCityId: trip.destinationCityId,
            status: 'idle',
            activeTripId: undefined,
            tripsCompleted: v.tripsCompleted + 1,
            totalRevenueInr: v.totalRevenueInr + trip.payoutInr + slaBonus - slaPenalty + esgBonusInr,
            driver: {
              ...v.driver,
              xpKm: newXpKm,
              cleanDeliveries: newClean,
              skillLevel: newLevel,
            },
          }
        : v
    ),
  };

  const tag = trip.isExpressSla
    ? earlyEnough
      ? ` (Express SLA +${trip.slaEarlyBonusPct}%)`
      : !onTime
      ? ` (SLA Late -${trip.slaLatePenaltyPct}%)`
      : ''
    : '';

  next = addLedger(next, 'revenue', `Settled ${spec.name} → ${destCity?.name}${tag}`, Math.max(0, remainingPayout + slaBonus - slaPenalty));
  if (esgBonusInr > 0) {
    next = addLedger(next, 'esg_bonus', `Green Logistics ESG Bonus (+${trip.esgBonusPct ?? 12}%)`, esgBonusInr);
  }
  next.toasts = pushToast(
    next,
    !onTime ? 'warning' : 'success',
    !onTime ? 'Delivered Late' : earlyEnough && trip.isExpressSla ? 'Express SLA Bonus!' : trip.isConsolidated ? 'Consolidated Delivery!' : 'Delivery Complete',
    `${spec.name} arrived at ${destCity?.name} · Settled ${formatMoney(finalSettle, next.currency)}${creditsEarned > 0 ? ` · +${creditsEarned.toFixed(1)} CO₂ credits` : ''}.`,
    'delivery'
  );
  if (promoted) {
    next.toasts = pushToast(
      next,
      'success',
      'Driver Promoted!',
      `${vehicle.driver.name} is now ${newLevel} (burns ${Math.round(getDriverSkillFuelDiscount(newLevel) * 100)}% less fuel).`,
      'delivery'
    );
  }

  // Track FX hedge realized delta on international trips
  if (trip.isInternational) {
    const activeFx = (next.activeHedges?.forex ?? []).find((h) => h.expiresAtHours > next.simHours);
    if (activeFx) {
      const fxDelta = Math.round(trip.payoutInr * (activeFx.lockedMultiplier - (next.fxSpotMultiplier ?? 1.0)));
      if (fxDelta !== 0) {
        next = {
          ...next,
          cashInr: next.cashInr + fxDelta,
          activeHedges: {
            fuel: next.activeHedges?.fuel ?? [],
            forex: (next.activeHedges?.forex ?? []).map((h) =>
              h.id === activeFx.id ? { ...h, realizedDeltaInr: h.realizedDeltaInr + fxDelta } : h
            ),
          },
          totals: {
            ...next.totals,
            hedgeSavingsInr: (next.totals.hedgeSavingsInr ?? 0) + fxDelta,
          },
          monthlyTracker: {
            ...next.monthlyTracker,
            hedgeDeltaInr: (next.monthlyTracker.hedgeDeltaInr ?? 0) + fxDelta,
          },
        };
      }
    }
  }

  // Credit Mega Project tonnage & award completion bonus
  if (trip.projectId && trip.projectTonnes) {
    let completedProject: { title: string; client: string; bonus: number; ratingBoost: number } | null = null;
    next = {
      ...next,
      activeProjects: (next.activeProjects ?? []).map((p) => {
        if (p.id !== trip.projectId || p.status !== 'active') return p;
        const nextDelivered = Number(Math.min(p.totalTonnes, p.deliveredTonnes + (trip.projectTonnes ?? 0)).toFixed(2));
        const nextInTransit = Number(Math.max(0, p.inTransitTonnes - (trip.projectTonnes ?? 0)).toFixed(2));
        if (nextDelivered >= p.totalTonnes) {
          completedProject = {
            title: p.title,
            client: p.client,
            bonus: p.completionBonusInr,
            ratingBoost: p.ratingBoost,
          };
          return { ...p, deliveredTonnes: nextDelivered, inTransitTonnes: nextInTransit, status: 'completed' };
        }
        return { ...p, deliveredTonnes: nextDelivered, inTransitTonnes: nextInTransit };
      }),
    };
    if (completedProject) {
      const cp = completedProject as { title: string; client: string; bonus: number; ratingBoost: number };
      next = {
        ...next,
        cashInr: next.cashInr + cp.bonus,
        reputation: Math.min(5.0, Number((next.reputation + cp.ratingBoost).toFixed(2))),
        totals: {
          ...next.totals,
          projectsCompleted: (next.totals.projectsCompleted ?? 0) + 1,
        },
        inboxMessages: pushInboxMessage(next.inboxMessages ?? [], {
          type: 'regulatory',
          sender: cp.client,
          title: `Mega Project Completed: ${cp.title}`,
          body: `All contracted tonnage delivered ahead of deadline! Completion bonus ${formatMoney(cp.bonus, next.currency)} credited (+${cp.ratingBoost.toFixed(2)}★ rating).`,
          createdAtHours: next.simHours,
        }),
      };
      next = addLedger(next, 'project_bonus', `Mega Project completion bonus — ${cp.title}`, cp.bonus);
      next.toasts = pushToast(next, 'success', 'Mega Project Completed!', `${cp.title} bonus ${formatMoney(cp.bonus, next.currency)} awarded!`);
    }
  }

  // Check if vehicle has a 1-contract queue waiting right here
  const updatedVeh = next.vehicles.find((v) => v.uid === vehicle.uid)!;
  if (updatedVeh.queuedContractId) {
    const qContract = next.contracts.find((c) => c.id === updatedVeh.queuedContractId);
    if (qContract && qContract.originCityId === trip.destinationCityId) {
      return { nextState: next, arrivedForBackhaul: false, autoContractId: qContract.id };
    }
  }

  const awayFromHome = trip.destinationCityId !== vehicle.homeHubId;
  return { nextState: next, arrivedForBackhaul: awayFromHome };
}

export function advanceSimulation(state: GameState, deltaRealSeconds: number): GameState {
  if (!state.initialized || state.speed === 0) {
    return state;
  }

  const clampedDt = Math.min(0.25, Math.max(0, deltaRealSeconds));
  const simHoursPerRealSec = 0.085;
  const deltaHours = clampedDt * simHoursPerRealSec * state.speed;
  if (deltaHours <= 0) return state;

  let next: GameState = {
    ...state,
    simHours: state.simHours + deltaHours,
    worldEvents: state.worldEvents.filter((e) => e.expiresAtHours > state.simHours + deltaHours),
    contracts: state.contracts.filter((c) => c.expiresAtHours > state.simHours + deltaHours),
  };

  // Check cross-border rail permit timer approval
  const permit = next.international.crossBorderPermit;
  if (
    permit.requestedAtHours &&
    !permit.approvedAtHours &&
    next.simHours >= permit.requestedAtHours + CROSS_BORDER_RAIL_APPROVAL_HOURS
  ) {
    next = {
      ...next,
      international: {
        ...next.international,
        unlockedModes: { ...next.international.unlockedModes, rail: true },
        crossBorderPermit: { ...permit, approvedAtHours: next.simHours },
      },
    };
    const crossLoad = generateContract({
      simHours: next.simHours,
      hubs: next.hubs,
      vehicles: next.vehicles,
      worldEvents: next.worldEvents,
      reputation: next.reputation,
      international: next.international,
      forcedCategory: 'rail',
      forceInternational: true,
    });
    next.contracts = [crossLoad, ...next.contracts].slice(0, 36);
    next.toasts = pushToast(next, 'success', 'Cross-Border Rail Approved!', 'India–Bangladesh/Nepal/Bhutan rail corridors are now open.');
  }

  // Track busy hours per active vehicle
  const busyVehicleIds = new Set(next.activeTrips.map((t) => t.vehicleUid));
  if (busyVehicleIds.size > 0) {
    next.vehicles = next.vehicles.map((v) =>
      busyVehicleIds.has(v.uid) ? { ...v, totalBusyHours: (v.totalBusyHours ?? 0) + deltaHours } : v
    );
  }

  const remainingTrips: ActiveTrip[] = [];
  const autoDispatchQueue: { contractId: string; vehicleUid: string }[] = [];
  const backhaulTriggers: OwnedVehicle[] = [];
  let triggeredBreakdown = false;

  for (const trip of next.activeTrips) {
    if (trip.breakdownPaused) {
      remainingTrips.push(trip);
      continue;
    }
    const vehicle = next.vehicles.find((v) => v.uid === trip.vehicleUid);
    const spec = vehicle ? VEHICLE_MAP[vehicle.catalogId] : null;
    if (!vehicle || !spec) continue;

    // 0a. EV CHARGING stop timer
    if (trip.phase === 'charging') {
      const elapsed = (trip.phaseElapsedHours ?? 0) + deltaHours;
      const dur = trip.phaseDurationHours ?? 1.8;
      if (elapsed >= dur) {
        next.vehicles = next.vehicles.map((v) =>
          v.uid === vehicle.uid ? { ...v, batteryPct: 100, status: trip.resumePhaseAfterStop === 'pickup' ? 'en_route_to_pickup' : 'loading' } : v
        );
        if (trip.resumePhaseAfterStop === 'pickup') {
          remainingTrips.push({
            ...trip,
            phase: 'pickup',
            phaseElapsedHours: 0,
            label: `Pickup at ${CITY_MAP[trip.cargoOriginCityId ?? trip.destinationCityId]?.name}`,
          });
        } else {
          const originHub = next.hubs.find((h) => h.cityId === (trip.cargoOriginCityId ?? trip.originCityId));
          const loadH = getBaseTurnaroundHours(trip.mode) * (originHub ? getTurnaroundMultiplier(originHub.level) : 1.0);
          remainingTrips.push({
            ...trip,
            phase: 'loading',
            phaseElapsedHours: 0,
            phaseDurationHours: loadH,
            label: `Loading at ${CITY_MAP[trip.cargoOriginCityId ?? trip.originCityId]?.name}`,
          });
        }
      } else {
        const pct = Math.min(100, Math.round((vehicle.batteryPct ?? 50) + (deltaHours / dur) * 60));
        next.vehicles = next.vehicles.map((v) => (v.uid === vehicle.uid ? { ...v, batteryPct: pct } : v));
        remainingTrips.push({ ...trip, phaseElapsedHours: elapsed });
      }
      continue;
    }

    // 0b. DRIVER REST stop timer
    if (trip.phase === 'resting') {
      const elapsed = (trip.phaseElapsedHours ?? 0) + deltaHours;
      const dur = trip.phaseDurationHours ?? 1.5;
      if (elapsed >= dur) {
        next.vehicles = next.vehicles.map((v) =>
          v.uid === vehicle.uid
            ? {
                ...v,
                driver: { ...v.driver, fatigue: 0 },
                status: trip.resumePhaseAfterStop === 'pickup' ? 'en_route_to_pickup' : 'loading',
              }
            : v
        );
        if (trip.resumePhaseAfterStop === 'pickup') {
          remainingTrips.push({
            ...trip,
            phase: 'pickup',
            phaseElapsedHours: 0,
            label: `Pickup at ${CITY_MAP[trip.cargoOriginCityId ?? trip.destinationCityId]?.name}`,
          });
        } else {
          const originHub = next.hubs.find((h) => h.cityId === (trip.cargoOriginCityId ?? trip.originCityId));
          const loadH = getBaseTurnaroundHours(trip.mode) * (originHub ? getTurnaroundMultiplier(originHub.level) : 1.0);
          remainingTrips.push({
            ...trip,
            phase: 'loading',
            phaseElapsedHours: 0,
            phaseDurationHours: loadH,
            label: `Loading at ${CITY_MAP[trip.cargoOriginCityId ?? trip.originCityId]?.name}`,
          });
        }
      } else {
        remainingTrips.push({ ...trip, phaseElapsedHours: elapsed });
      }
      continue;
    }

    // 1. LOADING turnaround timer
    if (trip.phase === 'loading') {
      const elapsed = (trip.phaseElapsedHours ?? 0) + deltaHours;
      const dur = trip.phaseDurationHours ?? 0.6;
      if (elapsed >= dur) {
        const cargoOrig = trip.cargoOriginCityId ?? trip.originCityId;
        const cargoDest = trip.cargoDestinationCityId ?? trip.destinationCityId;
        const cargoCalc = calculateTerrainDistanceKm(cargoOrig, cargoDest, trip.mode);
        const transitioned: ActiveTrip = {
          ...trip,
          phase: 'cargo',
          originCityId: cargoOrig,
          destinationCityId: cargoDest,
          distanceKm: trip.cargoDistanceKm ?? cargoCalc.distanceKm,
          highway: trip.cargoHighway ?? getCorridorHighway(cargoOrig, cargoDest, trip.mode),
          waypoints: cargoCalc.waypoints,
          progressKm: 0,
          phaseElapsedHours: 0,
          label: `Hauling to ${CITY_MAP[cargoDest]?.name}`,
        };
        remainingTrips.push(transitioned);
        next.vehicles = next.vehicles.map((v) =>
          v.uid === vehicle.uid ? { ...v, status: 'en_route_with_cargo' } : v
        );
      } else {
        remainingTrips.push({ ...trip, phaseElapsedHours: elapsed });
      }
      continue;
    }

    // 2. UNLOADING turnaround timer
    if (trip.phase === 'unloading') {
      const elapsed = (trip.phaseElapsedHours ?? 0) + deltaHours;
      const dur = trip.phaseDurationHours ?? 0.6;
      if (elapsed >= dur) {
        const result = finalizeTripDelivery(next, trip, vehicle, spec);
        next = result.nextState;
        if (result.autoContractId) {
          autoDispatchQueue.push({ contractId: result.autoContractId, vehicleUid: vehicle.uid });
        } else if (result.arrivedForBackhaul) {
          const updated = next.vehicles.find((v) => v.uid === vehicle.uid);
          if (updated) backhaulTriggers.push(updated);
        }
      } else {
        remainingTrips.push({ ...trip, phaseElapsedHours: elapsed });
      }
      continue;
    }

    // 3. Moving legs (pickup, cargo, returning_empty)
    const orig = CITY_MAP[trip.originCityId];
    const dest = CITY_MAP[trip.destinationCityId];
    let weatherPenalty = 0;
    for (const ev of next.worldEvents) {
      if (!ev.speedMultiplier) continue;
      if (ev.type === 'monsoon' && (orig?.region === ev.region || dest?.region === ev.region)) {
        weatherPenalty = Math.max(weatherPenalty, 1 - ev.speedMultiplier);
      } else if (ev.type === 'port_congestion' && trip.mode === 'sea') {
        weatherPenalty = Math.max(weatherPenalty, 1 - ev.speedMultiplier);
      } else if (ev.type === 'airspace_hold' && trip.mode === 'air') {
        weatherPenalty = Math.max(weatherPenalty, 1 - ev.speedMultiplier);
      } else if (ev.type === 'customs_delay' && trip.isInternational) {
        weatherPenalty = Math.max(weatherPenalty, 1 - ev.speedMultiplier);
      }
    }
    const expresswayBoost = trip.mode === 'road' && /express|samruddhi|dnd/i.test(trip.highway) ? 0.14 : 0;
    const isGhatOrMonsoon = weatherPenalty > 0 || Boolean(orig?.ghat || dest?.ghat);
    const skillWeatherRelief =
      isGhatOrMonsoon && vehicle.driver.skillLevel === 'Master'
        ? 0.08
        : isGhatOrMonsoon && vehicle.driver.skillLevel === 'Senior'
        ? 0.05
        : isGhatOrMonsoon && vehicle.driver.skillLevel === 'Experienced'
        ? 0.025
        : 0;
    const speedKmh = Math.max(
      12,
      trip.baseSpeedKmh * (1 + expresswayBoost - Math.max(0, weatherPenalty - skillWeatherRelief)) * trip.breakdownSlowFactor
    );
    const stepKm = speedKmh * deltaHours;
    const newProgress = trip.progressKm + stepKm;

    next.totals = { ...next.totals, totalKmDriven: next.totals.totalKmDriven + stepKm };
    next.vehicles = next.vehicles.map((v) => {
      if (v.uid !== vehicle.uid) return v;
      const battDrain =
        spec.isEv && spec.batteryRangeKm ? (stepKm / spec.batteryRangeKm) * 100 : 0;
      const fatigueGain = trip.mode === 'road' ? deltaHours * 4.8 : deltaHours * 1.4;
      return {
        ...v,
        odometerKm: v.odometerKm + stepKm,
        condition: Math.max(8, v.condition - stepKm * (trip.mode === 'road' ? 0.011 : 0.004)),
        batteryPct: spec.isEv ? Math.max(5, Number(((v.batteryPct ?? 100) - battDrain).toFixed(1))) : v.batteryPct,
        driver: {
          ...v.driver,
          fatigue: Math.min(100, Number(((v.driver.fatigue ?? 0) + fatigueGain).toFixed(1))),
        },
      };
    });

    // Occasional roadside breakdown on road trips only (fatigue > 85% increases risk)
    const fatigueRiskBoost = (vehicle.driver.fatigue ?? 0) > 85 ? 0.0028 : 0;
    if (
      trip.mode === 'road' &&
      !triggeredBreakdown &&
      !next.pendingBreakdown &&
      trip.phase !== 'returning_empty' &&
      trip.distanceKm > 80 &&
      trip.progressKm > trip.distanceKm * 0.25 &&
      trip.progressKm < trip.distanceKm * 0.8 &&
      Math.random() < (vehicle.condition < 40 ? 0.0045 : 0.0005) + fatigueRiskBoost
    ) {
      triggeredBreakdown = true;
      next.totals = {
        ...next.totals,
        breakdownsThisQuarter: (next.totals.breakdownsThisQuarter ?? 0) + 1,
      };
      const mechCost = Math.round(spec.priceInr * 0.018);
      const towCost = Math.round(mechCost * 0.45);
      const cityName = CITY_MAP[trip.originCityId]?.name ?? 'Highway';
      const title = vehicle.condition < 40 ? 'Tyre & Engine Breakdown' : 'Minor Highway Fault';
      const desc = `${spec.name} halted along ${trip.highway}. Choose roadside mechanic or tow.`;
      next.pendingBreakdown = {
        id: `bd-${Date.now()}`,
        tripId: trip.id,
        vehicleUid: vehicle.uid,
        vehicleName: spec.name,
        cityName,
        title,
        description: desc,
        mechanicCostInr: mechCost,
        towCostInr: towCost,
        mechanicConditionGain: 18,
        towSlowFactor: 0.72,
        triggeredAtHours: next.simHours,
      };
      next.inboxMessages = pushInboxMessage(next.inboxMessages ?? [], {
        type: 'driver_alert',
        sender: vehicle.driver.name,
        title: `${title} · ${spec.name}`,
        body: `${desc} (Near ${cityName})`,
        createdAtHours: next.simHours,
        tripId: trip.id,
        actions: [
          {
            id: 'bd_mechanic',
            label: `Mechanic (${formatMoney(mechCost, next.currency, { compact: true })})`,
            style: 'primary',
            costInr: mechCost,
          },
          {
            id: 'bd_tow',
            label: `Tow (${formatMoney(towCost, next.currency, { compact: true })})`,
            style: 'secondary',
            costInr: towCost,
          },
        ],
      });
      next.toasts = pushToast(next, 'danger', 'Breakdown Alert', `${spec.name} halted near ${cityName}. Check banner or Inbox.`);
      remainingTrips.push({ ...trip, progressKm: newProgress, currentSpeedKmh: speedKmh, breakdownPaused: true, isPendingEvent: true });
      next.vehicles = next.vehicles.map((v) => (v.uid === vehicle.uid ? { ...v, status: 'breakdown' } : v));
      continue;
    }

    if (newProgress >= trip.distanceKm) {
      if (trip.phase === 'pickup') {
        // Arrived at pickup origin → start LOADING timer!
        const originHub = next.hubs.find((h) => h.cityId === trip.cargoOriginCityId);
        const loadingHours = getBaseTurnaroundHours(trip.mode) * (originHub ? getTurnaroundMultiplier(originHub.level) : 1.0);
        remainingTrips.push({
          ...trip,
          phase: 'loading',
          originCityId: trip.cargoOriginCityId ?? trip.destinationCityId,
          destinationCityId: trip.cargoDestinationCityId ?? trip.destinationCityId,
          progressKm: 0,
          phaseDurationHours: loadingHours,
          phaseElapsedHours: 0,
          label: `Loading at ${CITY_MAP[trip.cargoOriginCityId ?? trip.destinationCityId]?.name}`,
        });
        next.vehicles = next.vehicles.map((v) =>
          v.uid === vehicle.uid
            ? { ...v, currentCityId: trip.cargoOriginCityId ?? trip.destinationCityId, status: 'loading' }
            : v
        );
      } else if (trip.phase === 'cargo') {
        // Multi-stop passenger bus routing: credit intermediate stop fare & brief boarding stop before next leg
        if (trip.routeStops && trip.routeStops.length > 2) {
          const idx = (trip.currentStopIndex ?? 0) + 1;
          if (idx < trip.routeStops.length - 1) {
            const nextStop = trip.routeStops[idx + 1];
            const totalStopDist = trip.routeStops
              .slice(0, -1)
              .reduce((sum, id, i) => sum + calculateTerrainDistanceKm(id, trip.routeStops![i + 1], trip.mode).distanceKm, 0);
            const legShare = Math.min(0.75, Math.max(0.15, trip.distanceKm / Math.max(1, totalStopDist)));
            const remainingBudget = Math.max(0, trip.payoutInr - (trip.advancePaidInr ?? 0) - 50);
            const intermediateFare = Math.min(
              remainingBudget,
              Math.round((trip.payoutInr * legShare) / 50) * 50
            );
            const stopCityName = CITY_MAP[trip.destinationCityId]?.name ?? 'Hub Stop';
            if (intermediateFare > 0 && trip.kind === 'passenger') {
              next.cashInr += intermediateFare;
              next.totals = { ...next.totals, revenueInr: next.totals.revenueInr + intermediateFare };
              next.monthlyTracker = {
                ...next.monthlyTracker,
                revenueInr: next.monthlyTracker.revenueInr + intermediateFare,
              };
              next = addLedger(
                next,
                'revenue',
                `Bus stop fare — ${CITY_MAP[trip.originCityId]?.name ?? ''} → ${stopCityName}`,
                intermediateFare
              );
              next.toasts = pushToast(
                next,
                'success',
                `Intermediate Stop Fare`,
                `${stopCityName} · +₹${intermediateFare.toLocaleString('en-IN')} collected, boarding for ${CITY_MAP[nextStop]?.name}.`,
                'delivery'
              );
            }
            const legDist = calculateTerrainDistanceKm(trip.destinationCityId, nextStop, trip.mode).distanceKm;
            const nextHighway = getCorridorHighway(trip.destinationCityId, nextStop, trip.mode);
            const boardingHours = getBaseTurnaroundHours(trip.mode, trip.kind); // 21 min boarding stop
            remainingTrips.push({
              ...trip,
              phase: 'loading',
              originCityId: trip.destinationCityId,
              destinationCityId: trip.destinationCityId,
              cargoOriginCityId: trip.destinationCityId,
              cargoDestinationCityId: nextStop,
              cargoDistanceKm: legDist,
              cargoHighway: nextHighway,
              distanceKm: legDist,
              progressKm: 0,
              phaseDurationHours: boardingHours,
              phaseElapsedHours: 0,
              currentStopIndex: idx,
              highway: nextHighway,
              advancePaidInr: (trip.advancePaidInr ?? 0) + intermediateFare,
              intermediateFaresEarnedInr: (trip.intermediateFaresEarnedInr ?? 0) + intermediateFare,
              label: `Boarding at ${stopCityName} → ${CITY_MAP[nextStop]?.name}`,
            });
            next.vehicles = next.vehicles.map((v) =>
              v.uid === vehicle.uid ? { ...v, currentCityId: trip.destinationCityId, status: 'loading' } : v
            );
            continue;
          }
        }
        // Arrived at destination → start UNLOADING timer!
        const destHub = next.hubs.find((h) => h.cityId === trip.destinationCityId);
        const unloadHours = getBaseTurnaroundHours(trip.mode, trip.kind) * (destHub ? getTurnaroundMultiplier(destHub.level) : 1.0);
        remainingTrips.push({
          ...trip,
          phase: 'unloading',
          progressKm: trip.distanceKm,
          phaseDurationHours: unloadHours,
          phaseElapsedHours: 0,
          label: `${trip.kind === 'passenger' ? 'Deboarding' : 'Unloading'} at ${dest?.name}`,
        });
        next.vehicles = next.vehicles.map((v) =>
          v.uid === vehicle.uid ? { ...v, currentCityId: trip.destinationCityId, status: 'unloading' } : v
        );
      } else {
        // Empty return finished
        const result = finalizeTripDelivery(next, trip, vehicle, spec);
        next = result.nextState;
      }
    } else {
      remainingTrips.push({
        ...trip,
        progressKm: newProgress,
        currentSpeedKmh: speedKmh,
        weatherPenalty,
        expresswayBoost,
      });
    }
  }

  next.activeTrips = remainingTrips;

  // Execute auto-dispatches for queued contracts
  for (const q of autoDispatchQueue) {
    const res = dispatchContract(next, q.contractId, q.vehicleUid);
    if (!res.error) next = res.state;
  }

  // Handle Return Policies on arrival away from home hub
  const hasDispatchManager = (next.managers ?? []).some((m) => m.role === 'dispatch' && m.hired && m.enabled);
  const scoreBackhaulNet = (veh: OwnedVehicle, c: Contract): number => {
    const est = estimateTripCosts({
      vehicle: veh,
      distanceKm: c.distanceKm,
      fuelPricesInr: next.fuelPricesInr,
      originCityId: c.originCityId,
      destCityId: c.destinationCityId,
      worldEvents: next.worldEvents,
      isInternational: c.isInternational,
    });
    const toHubBonus = next.hubs.some((h) => h.cityId === c.destinationCityId) ? 1.18 : 1.0;
    const net = c.payoutInr - est.fuelCostInr - est.tollCostInr - (c.customsFeeInr ?? 0) - (c.eWayBillFeeInr ?? 0);
    return net * toHubBonus;
  };

  for (const veh of backhaulTriggers) {
    if (veh.status !== 'idle') continue;
    const spec = VEHICLE_MAP[veh.catalogId];
    if (!spec) continue;

    if (veh.returnPolicy === 'return_empty') {
      const res = startReturnEmpty(next, veh.uid, veh.homeHubId);
      if (!res.error) next = res.state;
      continue;
    }

    const backhauls = generateBackhaulContractsForVehicle({
      simHours: next.simHours,
      vehicle: veh,
      hubs: next.hubs,
      vehicles: next.vehicles,
      worldEvents: next.worldEvents,
      reputation: next.reputation,
      international: next.international,
    });
    next.contracts = [...backhauls, ...next.contracts].slice(0, 38);

    if (veh.returnPolicy === 'prefer_hub_backhaul') {
      const hubLoads = backhauls
        .filter((c) => next.hubs.some((h) => h.cityId === c.destinationCityId))
        .sort((a, b) => scoreBackhaulNet(veh, b) - scoreBackhaulNet(veh, a));
      if (hubLoads[0]) {
        const res = dispatchContract(next, hubLoads[0].id, veh.uid);
        if (!res.error) {
          next = res.state;
          continue;
        }
      }
      const res = startReturnEmpty(next, veh.uid, veh.homeHubId);
      if (!res.error) next = res.state;
      continue;
    }

    if (veh.returnPolicy === 'accept_nearby_load') {
      const best = [...backhauls]
        .filter((c) => scoreBackhaulNet(veh, c) > 0)
        .sort((a, b) => scoreBackhaulNet(veh, b) - scoreBackhaulNet(veh, a))[0];
      if (best) {
        const res = dispatchContract(next, best.id, veh.uid);
        if (!res.error) {
          next = res.state;
          continue;
        }
      }
      continue;
    }

    // When Dispatch Coordinator is active, auto-select a profitable return load (preferring owned hubs)
    if (hasDispatchManager && next.cashInr > 120000 && veh.condition >= 30) {
      const scored = [...backhauls]
        .map((c) => ({ c, score: scoreBackhaulNet(veh, c) }))
        .filter((x) => x.score > 0 && canVehicleTakeContract(veh, x.c, next.hubs).ok)
        .sort((a, b) => b.score - a.score);
      if (scored[0]) {
        const res = dispatchContract(next, scored[0].c.id, veh.uid);
        if (!res.error) {
          next = res.state;
          next.managers = (next.managers ?? []).map((m) =>
            m.role === 'dispatch' ? { ...m, actionsPerformed: m.actionsPerformed + 1 } : m
          );
          continue;
        }
      }
      // If no profitable backhaul exists, let the manager relocate empty home cleanly if cash buffer is healthy
      if (next.cashInr > 300000 && next.hubs.some((h) => h.cityId === veh.homeHubId)) {
        const res = startReturnEmpty(next, veh.uid, veh.homeHubId);
        if (!res.error) {
          next = res.state;
          next.managers = (next.managers ?? []).map((m) =>
            m.role === 'dispatch' ? { ...m, actionsPerformed: m.actionsPerformed + 1 } : m
          );
          continue;
        }
      }
    }

    // Manual policy (no active manager handling it): show the direct Return Load popup directly like before
    if (!next.pendingBackhaul) {
      const { distanceKm } = calculateTerrainDistanceKm(veh.currentCityId, veh.homeHubId, spec.mode);
      const est = estimateTripCosts({
        vehicle: veh,
        distanceKm,
        fuelPricesInr: next.fuelPricesInr,
        originCityId: veh.currentCityId,
        destCityId: veh.homeHubId,
        worldEvents: next.worldEvents,
      });
      next.pendingBackhaul = {
        id: `bh-${Date.now()}`,
        vehicleUid: veh.uid,
        currentCityId: veh.currentCityId,
        homeHubId: veh.homeHubId,
        returnDistanceKm: distanceKm,
        returnFuelCostInr: est.fuelCostInr,
        returnTollCostInr: est.tollCostInr,
        returnEtaHours: est.etaHours,
        candidateContractIds: backhauls.map((c) => c.id),
        createdAtHours: next.simHours,
      };
    }
  }

  // Daily salaries, upkeep, loan EMIs & P&L snapshot
  const clock = formatSimClock(next.simHours);
  if (clock.day > next.lastProcessedDay) {
    next.lastProcessedDay = clock.day;
    const wages = next.vehicles.reduce((s, v) => s + v.driver.dailySalaryInr, 0);
    const upkeep = next.vehicles.reduce((s, v) => s + (VEHICLE_MAP[v.catalogId]?.dailyMaintenanceInr ?? 0), 0);
    if (wages > 0) {
      next.cashInr -= wages;
      next = addLedger(next, 'wages', `Daily crew salaries (${next.vehicles.length} assets)`, -wages);
    }
    if (upkeep > 0) {
      next.cashInr -= upkeep;
      next = addLedger(next, 'maintenance', 'Daily yard & maintenance', -upkeep);
    }
    const nextLoans: ActiveLoan[] = [];
    for (const ln of next.loans) {
      const emi = Math.min(ln.dailyEmiInr, ln.remainingInr);
      const overdue = next.cashInr < emi;
      next.cashInr -= emi;
      next = addLedger(next, 'interest', `Daily EMI — ${ln.label}`, -emi);
      if (ln.remainingInr - emi > 0 && ln.daysLeft - 1 > 0) {
        nextLoans.push({ ...ln, remainingInr: ln.remainingInr - emi, daysLeft: ln.daysLeft - 1, overdue });
      }
    }
    next.loans = nextLoans;

    const prevDay = clock.day - 1;
    const entries = next.ledger.filter((e) => e.day === prevDay);
    const rev = entries
      .filter((e) => ['revenue', 'carbon_credit', 'esg_bonus'].includes(e.category))
      .reduce((s, e) => s + e.amountInr, 0);
    const exp = entries
      .filter((e) => ['fuel', 'tolls', 'wages', 'maintenance', 'events', 'interest', 'customs', 'permit', 'eway_bill'].includes(e.category))
      .reduce((s, e) => s + Math.abs(e.amountInr), 0);
    next.dailyHistory = [...next.dailyHistory, { day: prevDay, revenue: rev, expenses: exp, net: rev - exp }].slice(-21);

    // Daily regional retail diesel/fuel & carbon credit price fluctuations
    const regions: RegionName[] = ['South', 'West', 'North', 'Central', 'East', 'Northeast'];
    const nextRegMult: Partial<Record<RegionName, number>> = { ...next.regionFuelMultipliers };
    for (const r of regions) {
      const cur = nextRegMult[r] ?? 1.0;
      nextRegMult[r] = Number(Math.max(0.92, Math.min(1.16, cur + (Math.random() - 0.49) * 0.04)).toFixed(3));
    }
    next.regionFuelMultipliers = nextRegMult;
    next.esg = {
      ...next.esg,
      carbonPriceInr: Math.round(Math.max(950, Math.min(2600, next.esg.carbonPriceInr + (Math.random() - 0.48) * 110))),
    };

    // Idle vehicles recover driver fatigue gently at hubs
    next.vehicles = next.vehicles.map((v) =>
      v.status === 'idle'
        ? { ...v, driver: { ...v.driver, fatigue: Math.max(0, (v.driver.fatigue ?? 0) - 35) } }
        : v
    );

    // Every 30 days → Monthly Business Recap modal!
    const completedMonth = Math.floor((clock.day - 1) / 30);
    if (completedMonth > next.lastRecapMonth && !next.pendingMonthlyRecap) {
      const tr = next.monthlyTracker;
      const routeEntries = Object.entries(tr.routeProfits).sort((a, b) => b[1] - a[1]);
      const vehEntries = Object.entries(tr.vehicleProfits).sort((a, b) => a[1] - b[1]);
      const headlines = [
        'DFC rail volumes surged 14% across West–North industrial corridors.',
        'Corporate ESG mandates boosted green EV & rail freight premiums.',
        'Port congestion eased at JNPT & Mundra after customs digitization.',
        'State highway diesel margins tightened — hub depots buffered operators.',
        'E-commerce regional consolidation drove record L2 hub utilization.',
      ];
      const recap: MonthlyRecap = {
        monthIndex: completedMonth,
        netProfitInr: tr.revenueInr - tr.expensesInr,
        revenueInr: tr.revenueInr,
        expensesInr: tr.expensesInr,
        topRouteLabel: routeEntries[0]?.[0] ?? 'No completed routes yet',
        topRouteProfitInr: routeEntries[0]?.[1] ?? 0,
        worstVehicleLabel: vehEntries[0]?.[0] ?? '—',
        worstVehicleProfitInr: vehEntries[0]?.[1] ?? 0,
        fuelSavingsInr: tr.fuelSavingsInr,
        carbonCreditsEarned: tr.carbonCreditsEarned,
        managerSalariesInr: tr.managerSalariesInr ?? 0,
        hedgeDeltaInr: tr.hedgeDeltaInr ?? 0,
        headline: headlines[(completedMonth - 1) % headlines.length],
      };
      next.pendingMonthlyRecap = recap;
      next.lastRecapMonth = completedMonth;
      next.inboxMessages = pushInboxMessage(next.inboxMessages ?? [], {
        type: 'bank_notice',
        sender: 'Finance Desk',
        title: `Month ${completedMonth} Recap: ${recap.netProfitInr >= 0 ? '+' : ''}${formatMoney(recap.netProfitInr, next.currency, { compact: true })}`,
        body: `${recap.headline} Top route: ${recap.topRouteLabel}. Earned +${recap.carbonCreditsEarned.toFixed(1)} carbon credits.`,
        createdAtHours: next.simHours,
      });
      next.toasts = pushToast(
        next,
        recap.netProfitInr >= 0 ? 'success' : 'warning',
        `Month ${completedMonth} Recap`,
        `Net ${recap.netProfitInr >= 0 ? '+' : ''}${formatMoney(recap.netProfitInr, next.currency, { compact: true })} · Sent to Inbox`
      );
      next.monthlyTracker = {
        monthIndex: completedMonth + 1,
        revenueInr: 0,
        expensesInr: 0,
        carbonCreditsEarned: 0,
        fuelSavingsInr: 0,
        managerSalariesInr: 0,
        hedgeDeltaInr: 0,
        routeProfits: {},
        vehicleProfits: {},
      };
    }

    // Reset quarterly breakdown counter every 90 days after checking milestone
    if (clock.day - (next.quarterStartDay ?? 1) >= 90) {
      next.quarterStartDay = clock.day;
    }
  }

  // Periodic geography-tied random events
  if (next.simHours - next.lastEventCheckHours >= 18) {
    next.lastEventCheckHours = next.simHours;
    if (next.worldEvents.length < 3 && Math.random() < 0.65) {
      const ev = generateGeographyTiedEvent(next);
      if (ev) {
        if (ev.type === 'fuel' && ev.fuelDeltaPct) {
          const mult = 1 + ev.fuelDeltaPct / 100;
          next.fuelPricesInr = {
            diesel: Number((next.fuelPricesInr.diesel * mult).toFixed(1)),
            petrol: Number((next.fuelPricesInr.petrol * mult).toFixed(1)),
            ev: next.fuelPricesInr.ev,
            electric_rail: next.fuelPricesInr.electric_rail,
            marine_fuel: Number((next.fuelPricesInr.marine_fuel * mult).toFixed(1)),
            atf: Number((next.fuelPricesInr.atf * mult).toFixed(1)),
          };
        }
        next.worldEvents = [ev, ...next.worldEvents].slice(0, 3);
        next.toasts = pushToast(next, ev.type === 'festival' ? 'success' : 'warning', ev.title, ev.description);
      }
    }
  }

  // Keep market populated + guarantee 2 low-cost local runs around starting HQ
  if (next.contracts.length < 18) {
    next.contracts = [
      ...next.contracts,
      generateContract({
        simHours: next.simHours,
        hubs: next.hubs,
        vehicles: next.vehicles,
        worldEvents: next.worldEvents,
        reputation: next.reputation,
        international: next.international,
      }),
    ];
  }
  next.contracts = ensureGuaranteedLocalContracts({
    contracts: next.contracts,
    simHours: next.simHours,
    hqCityId: next.hqCityId,
    hubs: next.hubs,
    vehicles: next.vehicles,
    worldEvents: next.worldEvents,
    reputation: next.reputation,
    international: next.international,
  });

  // Unlock milestones & award perks
  const nw = calculateNetWorthInr(next);
  next.contracts = ensureBalancedModeContracts({
    contracts: next.contracts,
    simHours: next.simHours,
    hubs: next.hubs,
    vehicles: next.vehicles,
    worldEvents: next.worldEvents,
    reputation: next.reputation,
    international: next.international,
    railUnlocked: isCategoryUnlocked('rail', nw),
    seaUnlocked: isCategoryUnlocked('sea', nw),
    airUnlocked: isCategoryUnlocked('air', nw),
  });
  const activeModesCount = new Set(
    next.vehicles.map((v) => VEHICLE_MAP[v.catalogId]?.mode).filter(Boolean)
  ).size;
  const intlHubsCount = next.hubs.filter((h) => CITY_MAP[h.cityId]?.isInternational).length;
  const newlyUnlocked: string[] = [];
  for (const m of MILESTONES) {
    if (next.milestonesUnlocked.includes(m.id)) continue;
    if (
      m.check({
        netWorthInr: nw,
        fleetCount: next.vehicles.length,
        hubsCount: next.hubs.length,
        intlHubsCount,
        totalKm: next.totals.totalKmDriven,
        tripsCompleted: next.totals.tripsCompleted,
        reputation: next.reputation,
        internationalTrips: next.totals.internationalTripsCompleted,
        consolidatedTrips: next.totals.consolidatedTripsCompleted ?? 0,
        co2SavedKg: next.esg.co2SavedKg,
        activeModesCount,
        day: clock.day,
        breakdownsThisQuarter: next.totals.breakdownsThisQuarter ?? 0,
      })
    ) {
      newlyUnlocked.push(m.id);
      if (m.perkCashInr) {
        next.cashInr += m.perkCashInr;
        next = addLedger(next, 'revenue', `Milestone perk — ${m.title}`, m.perkCashInr);
      }
      if (m.perkRating) {
        next.reputation = Math.min(5.0, Number((next.reputation + m.perkRating).toFixed(2)));
      }
      next.toasts = pushToast(
        next,
        'success',
        'Achievement Unlocked!',
        `${m.title}${m.perkLabel ? ` (${m.perkLabel})` : ''}`
      );
    }
  }
  if (newlyUnlocked.length > 0) {
    next.milestonesUnlocked = [...next.milestonesUnlocked, ...newlyUnlocked];
  }

  // Scheduled Bus Timetables — auto-dispatch daily runs at configured departure hour
  const curClock = formatSimClock(next.simHours);
  for (const sched of next.busSchedules ?? []) {
    if (!sched.enabled) continue;
    if (sched.lastRunDay >= curClock.day) continue;
    if (curClock.hour < sched.departureHour) continue;
    next = dispatchScheduledBusRun(next, sched);
  }

  // Late-game automated managers, inbox alerts/offers, Mega Projects, FX shifts & hedge expiry
  const isNewDayForLateGame = clock.day > (state.lastProcessedDay ?? 1);
  next = runLateGameTick(next, isNewDayForLateGame, {
    serviceVehicle,
    dispatchContract,
    canVehicleTakeContract,
    relocateVehicle: (s, uid, destCityId) => relocateVehicle(s, uid, destCityId, false),
  });

  return next;
}
