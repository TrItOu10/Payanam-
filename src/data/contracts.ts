import {
  CITIES,
  CITY_MAP,
  CROSS_BORDER_RAIL_LINKS,
  INDIAN_CITIES,
  INTERNATIONAL_CITIES,
  calculateTerrainDistanceKm,
  getCorridorHighway,
  getModeAvailabilityError,
} from './cities';
import {
  CargoSpecialty,
  Contract,
  ContractKind,
  DynamicWorldEvent,
  Hub,
  InternationalState,
  LoanOffer,
  OwnedVehicle,
  TransportMode,
  VehicleCategory,
  VehicleSpecialty,
} from '../types/game';
import { CATEGORY_META_MAP, VEHICLE_MAP } from './vehicles';
import { getBusSeatMetrics, getRouteDemand, getShortTerminalLabel } from '../engine/routeDemand';

export interface MilestoneDef {
  id: string;
  title: string;
  description: string;
  perkCashInr?: number;
  perkRating?: number;
  perkLabel?: string;
  check: (params: {
    netWorthInr: number;
    fleetCount: number;
    hubsCount: number;
    intlHubsCount: number;
    totalKm: number;
    tripsCompleted: number;
    reputation: number;
    internationalTrips: number;
    consolidatedTrips: number;
    co2SavedKg: number;
    activeModesCount: number;
    day: number;
    breakdownsThisQuarter: number;
  }) => boolean;
}

export const MILESTONES: MilestoneDef[] = [
  { id: 'first-trip', title: 'First Delivery', description: 'Complete your first freight or passenger run.', perkCashInr: 25000, perkLabel: '+₹25K Bonus', check: (p) => p.tripsCompleted >= 1 },
  { id: 'lvl-2', title: 'Level 2: Regional Fleet', description: 'Reach ₹15 Lakh net worth to unlock LCV trucks.', check: (p) => p.netWorthInr >= 1500000 },
  { id: 'hub-2', title: 'Regional Operator', description: 'Establish a second hub city.', perkCashInr: 50000, perkLabel: '+₹50K Bonus', check: (p) => p.hubsCount >= 2 },
  { id: 'lvl-3', title: 'Level 3: National Carrier', description: 'Reach ₹45 Lakh net worth to unlock heavy haulers.', check: (p) => p.netWorthInr >= 4500000 },
  { id: 'first-crore', title: 'First ₹1 Crore', description: 'Build your company net worth to ₹1 Crore.', perkCashInr: 150000, perkRating: 0.05, perkLabel: '+₹1.5L & +0.05★', check: (p) => p.netWorthInr >= 10000000 },
  { id: 'km-5k', title: 'Highway Veteran', description: 'Log 5,000 total kilometres driven.', perkCashInr: 40000, perkLabel: '+₹40K Bonus', check: (p) => p.totalKm >= 5000 },
  { id: 'cross-dock-master', title: 'Cross-Dock Master', description: 'Dispatch 3 consolidated shipments from L2+ hubs.', perkCashInr: 120000, perkLabel: '+₹1.2L Bonus', check: (p) => p.consolidatedTrips >= 3 },
  { id: 'green-fleet', title: 'Green Fleet Pioneer', description: 'Save 500 kg CO₂ using EVs, electric rail, or coastal sea.', perkCashInr: 100000, perkRating: 0.06, perkLabel: '+₹1L & +0.06★', check: (p) => p.co2SavedKg >= 500 },
  { id: 'lvl-4', title: 'Level 4: Rail Logistics', description: 'Reach ₹1.5 Cr net worth to unlock Rail Freight.', check: (p) => p.netWorthInr >= 15000000 },
  { id: 'lvl-5', title: 'Level 5: Maritime Line', description: 'Reach ₹4 Cr net worth to unlock Coastal Shipping.', check: (p) => p.netWorthInr >= 40000000 },
  { id: 'lvl-6', title: 'Level 6: Air Cargo Titan', description: 'Reach ₹10 Cr net worth to unlock Air Freighters.', check: (p) => p.netWorthInr >= 100000000 },
  { id: 'all-4-modes', title: 'All 4 Modes Active', description: 'Simultaneously operate Road, Rail, Sea, and Air assets.', perkRating: 0.15, perkLabel: '+0.15★ Prestige', check: (p) => p.activeModesCount >= 4 },
  { id: 'intl-first', title: 'Global Carrier', description: 'Complete your first international shipment.', perkCashInr: 250000, perkLabel: '+₹2.5L Bonus', check: (p) => p.internationalTrips >= 1 },
  { id: 'intl-5-hubs', title: '5 International Hubs', description: 'Operate logistics hubs in 5 global gateway cities.', perkRating: 0.2, perkLabel: '+0.20★ Prestige', check: (p) => p.intlHubsCount >= 5 },
  { id: 'zero-bd-qtr', title: 'Zero-Breakdown Quarter', description: 'Complete 90 operating days with zero highway breakdowns.', perkCashInr: 200000, perkRating: 0.1, perkLabel: '+₹2L & +0.10★', check: (p) => p.day >= 90 && p.breakdownsThisQuarter === 0 },
  { id: 'hub-8', title: 'Pan-India Network', description: 'Own 8 logistics hubs across India.', perkCashInr: 180000, perkLabel: '+₹1.8L Bonus', check: (p) => p.hubsCount >= 8 },
  { id: 'rep-48', title: 'Trusted Carrier', description: 'Achieve a 4.8+ star company rating.', perkCashInr: 100000, perkLabel: '+₹1L Bonus', check: (p) => p.reputation >= 4.8 },
];

export const LOAN_OFFERS: LoanOffer[] = [
  { id: 'mudra-starter', label: 'MSME Working Capital', principalInr: 500000, annualInterestPct: 11.5, termDays: 45, minReputation: 1.0, minNetWorthInr: 0 },
  { id: 'fleet-term', label: 'Commercial Fleet Loan', principalInr: 1500000, annualInterestPct: 10.5, termDays: 75, minReputation: 2.5, minNetWorthInr: 1000000 },
  { id: 'hub-expansion', label: 'Logistics Park Credit', principalInr: 4500000, annualInterestPct: 9.8, termDays: 110, minReputation: 3.2, minNetWorthInr: 2500000 },
  { id: 'corp-line', label: 'Rail & Maritime Facility', principalInr: 15000000, annualInterestPct: 9.2, termDays: 150, minReputation: 3.8, minNetWorthInr: 8000000 },
  { id: 'aviation-line', label: 'Aviation Fleet Syndicate', principalInr: 40000000, annualInterestPct: 8.8, termDays: 180, minReputation: 4.2, minNetWorthInr: 25000000 },
  { id: 'global-expansion', label: 'Global Trade Line', principalInr: 120000000, annualInterestPct: 8.2, termDays: 210, minReputation: 4.0, minNetWorthInr: 150000000 },
];

interface CargoTemplate {
  cargo: string;
  title: string;
  cargoType: CargoSpecialty;
  requiredSpecialty?: VehicleSpecialty;
  specialtyBonusPct?: number;
}

const LOCAL_CARGO_BY_CATEGORY: Record<VehicleCategory, CargoTemplate[]> = {
  mini: [
    { cargo: 'FMCG', title: 'Kirana & Retail Parcels', cargoType: 'general' },
    { cargo: 'E-Commerce', title: 'Express Parcel Drop', cargoType: 'express' },
    { cargo: 'Produce', title: 'Mandi Fresh Vegetables', cargoType: 'general' },
    { cargo: 'Hardware', title: 'Electricals & Fittings', cargoType: 'general' },
    { cargo: 'Dairy', title: 'Morning Milk & Cold Crates', cargoType: 'cold_chain', specialtyBonusPct: 12 },
    { cargo: 'Textiles', title: 'Boutique Garment Cartons', cargoType: 'general' },
    { cargo: 'Pharma', title: 'Clinic Express Medicines', cargoType: 'express' },
  ],
  lcv: [
    { cargo: 'Textiles', title: 'Loom Cloth Bundles', cargoType: 'general' },
    { cargo: 'Auto Parts', title: 'Dealer Spare Parts', cargoType: 'general' },
    { cargo: 'E-Commerce', title: 'Express Parcel Sortation', cargoType: 'express' },
    { cargo: 'Frozen Pharma', title: 'Cold-Chain Vaccine Crates', cargoType: 'cold_chain', requiredSpecialty: 'reefer', specialtyBonusPct: 22 },
    { cargo: 'Dairy & Seafood', title: 'Chilled Reefer Consignment', cargoType: 'cold_chain', requiredSpecialty: 'reefer', specialtyBonusPct: 20 },
    { cargo: 'Electronics', title: 'Home Appliance Units', cargoType: 'general' },
    { cargo: 'Spices', title: 'Wholesale Spice Sacks', cargoType: 'general' },
    { cargo: 'Packaging', title: 'Corrugated Carton Load', cargoType: 'general' },
  ],
  heavy: [
    { cargo: 'Steel Coils', title: 'Flatbed Steel Coil Haul', cargoType: 'flatbed', requiredSpecialty: 'flatbed', specialtyBonusPct: 18 },
    { cargo: 'Automobiles', title: 'Flatbed Auto Chassis Load', cargoType: 'flatbed', requiredSpecialty: 'flatbed', specialtyBonusPct: 20 },
    { cargo: 'Diesel & ATF', title: 'Bulk Fuel Tanker Run', cargoType: 'tanker', requiredSpecialty: 'tanker', specialtyBonusPct: 22 },
    { cargo: 'Industrial Chemicals', title: 'Liquid Tanker Consignment', cargoType: 'tanker', requiredSpecialty: 'tanker', specialtyBonusPct: 20 },
    { cargo: 'Cold Pharma', title: 'Interstate Cold-Chain Freight', cargoType: 'cold_chain', requiredSpecialty: 'reefer', specialtyBonusPct: 22 },
    { cargo: 'Port Cargo', title: '40ft Export Container', cargoType: 'general' },
    { cargo: 'Cement', title: 'Highway Infra Cement Bags', cargoType: 'general' },
    { cargo: 'Grain', title: 'Wholesale Grain Bulk Load', cargoType: 'general' },
  ],
  bus: [
    { cargo: 'Passengers', title: 'Intercity AC Express', cargoType: 'passenger' },
    { cargo: 'Passengers', title: 'Overnight Sleeper Service', cargoType: 'passenger' },
    { cargo: 'Passengers', title: 'Weekend Pilgrim Charter', cargoType: 'passenger' },
    { cargo: 'Passengers', title: 'Corporate Route Shuttle', cargoType: 'passenger' },
  ],
  rail: [
    { cargo: 'Thermal Coal', title: 'Bulk Coal Freight Rake', cargoType: 'rail' },
    { cargo: 'Bulk Cement', title: 'Clinker & Cement Rake', cargoType: 'rail' },
    { cargo: 'Steel Coils', title: 'Broad-Gauge Steel Rake', cargoType: 'rail' },
    { cargo: 'Food Grains', title: 'FCI Food Grains Rake', cargoType: 'rail' },
    { cargo: 'Fertilizers', title: 'Urea & Fertilizer Rake', cargoType: 'rail' },
    { cargo: 'CONCOR Containers', title: 'DFC Container Rake', cargoType: 'rail' },
    { cargo: 'Automobiles', title: 'NMG Car-Carrier Rake', cargoType: 'rail' },
  ],
  sea: [
    { cargo: 'Coastal Containers', title: 'Feeder TEU Liner Load', cargoType: 'sea' },
    { cargo: 'Iron Ore & Coal', title: 'Bulk Marine Shipment', cargoType: 'sea' },
    { cargo: 'Bulk Cement', title: 'Coastal Bulk Carrier', cargoType: 'sea' },
    { cargo: 'Ro-Ro Trailers', title: 'Inter-Port Ro-Ro Ferry', cargoType: 'sea' },
    { cargo: 'Export Containers', title: 'Deepsea Container String', cargoType: 'sea' },
  ],
  air: [
    { cargo: 'Urgent Pharma', title: 'Cold-Chain Airlift', cargoType: 'air' },
    { cargo: 'Electronics', title: 'Semiconductor Air Cargo', cargoType: 'air' },
    { cargo: 'Express Documents', title: 'Priority Air Courier Docs', cargoType: 'air' },
    { cargo: 'E-Commerce Express', title: 'Overnight Express Air Parcel', cargoType: 'air' },
    { cargo: 'Perishables', title: 'Fresh Export Airfreight', cargoType: 'air' },
  ],
};

function randBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getHubBonusMultiplier(level: number): number {
  if (level >= 3) return 1.25;
  if (level === 2) return 1.15;
  return 1.07;
}

export function getTurnaroundMultiplier(hubLevel: number): number {
  if (hubLevel >= 3) return 0.55; // -45%
  if (hubLevel === 2) return 0.70; // -30%
  return 0.85; // -15%
}

export function getModeForCategory(category: VehicleCategory): TransportMode {
  return CATEGORY_META_MAP[category].mode;
}

export function computeContractEconomics(params: {
  originCityId: string;
  destinationCityId: string;
  category: VehicleCategory;
  cargo: string;
  distanceKm: number;
  hubs: Hub[];
  worldEvents: DynamicWorldEvent[];
  reputation: number;
  isUrgent?: boolean;
  isExpressSla?: boolean;
  isBackhaul?: boolean;
  isInternational?: boolean;
}): {
  basePayoutInr: number;
  payoutInr: number;
  customsFeeInr: number;
  surgeMultiplier: number;
  surgeLabel?: string;
  hubBonusApplied: boolean;
  deadlineHours: number;
  slaEarlyBonusPct?: number;
  slaLatePenaltyPct?: number;
} {
  const {
    originCityId,
    destinationCityId,
    category,
    cargo,
    distanceKm,
    hubs,
    worldEvents,
    reputation,
    isUrgent,
    isExpressSla,
    isBackhaul,
    isInternational,
  } = params;
  const origin = CITY_MAP[originCityId];
  const dest = CITY_MAP[destinationCityId];

  const perKmMap: Record<VehicleCategory, number> = {
    mini: 38,
    lcv: 70,
    heavy: 148,
    bus: 122,
    rail: 430,
    sea: 610,
    air: 920,
  };
  const baseFlagfall: Record<VehicleCategory, number> = {
    mini: 2800,
    lcv: 5800,
    heavy: 14500,
    bus: 8800,
    rail: 74000,
    sea: 145000,
    air: 225000,
  };

  let base = baseFlagfall[category] + distanceKm * perKmMap[category];
  if (isInternational) {
    base *= category === 'air' ? 1.55 : category === 'sea' ? 1.48 : 1.35;
  }
  if (isUrgent) base *= 1.18;
  if (isExpressSla) base *= 1.25;
  if (isBackhaul) base *= 0.94;
  base *= 0.96 + (reputation / 5) * 0.16;
  base *= randBetween(0.94, 1.12);

  const originHub = hubs.find((h) => h.cityId === originCityId);
  const destHub = hubs.find((h) => h.cityId === destinationCityId);
  const hubBonusApplied = Boolean(originHub || destHub);
  let hubMult = 1;
  if (originHub && destHub) {
    hubMult = Math.max(getHubBonusMultiplier(originHub.level), getHubBonusMultiplier(destHub.level)) + 0.08;
  } else if (originHub) {
    hubMult = getHubBonusMultiplier(originHub.level);
  } else if (destHub) {
    hubMult = 1.04 + (destHub.level - 1) * 0.04;
  }

  let surgeMultiplier = 1;
  let surgeLabel: string | undefined;
  for (const ev of worldEvents) {
    if (ev.type !== 'festival' || !ev.payoutMultiplier) continue;
    const regionMatch = !ev.region || origin?.region === ev.region || dest?.region === ev.region;
    const cargoMatch = !ev.cargoMatch || cargo.toLowerCase().includes(ev.cargoMatch.toLowerCase());
    if (regionMatch && cargoMatch && ev.payoutMultiplier > surgeMultiplier) {
      surgeMultiplier = ev.payoutMultiplier;
      surgeLabel = ev.title;
    }
  }

  const customsFeeInr = isInternational
    ? Math.round((category === 'air' ? 160000 : category === 'sea' ? 120000 : 65000) + base * 0.04)
    : 0;

  const basePayoutInr = Math.round(base / 50) * 50;
  const payoutInr = Math.round((base * hubMult * surgeMultiplier) / 50) * 50;

  const avgSpeed: Record<VehicleCategory, number> = {
    mini: 44,
    lcv: 58,
    heavy: 64,
    bus: 70,
    rail: 74,
    sea: 36,
    air: 740,
  };
  const travelH = distanceKm / avgSpeed[category];
  const loadingBuffer =
    category === 'air'
      ? 2.0
      : category === 'sea'
      ? 10.0
      : category === 'rail'
      ? 6.5
      : category === 'bus'
      ? 1.5
      : 3.0;
  const deadlineHours = Math.max(
    3,
    Math.round((travelH * (isExpressSla ? 1.18 : isUrgent ? 1.28 : 1.65) + loadingBuffer) * 10) / 10
  );

  const slaEarlyBonusPct = isExpressSla ? Math.round(randBetween(20, 35)) : undefined;
  const slaLatePenaltyPct = isExpressSla ? Math.round(randBetween(15, 30)) : undefined;

  return {
    basePayoutInr,
    payoutInr,
    customsFeeInr,
    surgeMultiplier,
    surgeLabel,
    hubBonusApplied,
    deadlineHours,
    slaEarlyBonusPct,
    slaLatePenaltyPct,
  };
}

let contractSeq = 1;

export function generateContract(params: {
  simHours: number;
  hubs: Hub[];
  vehicles: OwnedVehicle[];
  worldEvents: DynamicWorldEvent[];
  reputation: number;
  international?: InternationalState;
  forcedOriginCityId?: string;
  forcedDestCityId?: string;
  forcedCategory?: VehicleCategory;
  isBackhaul?: boolean;
  isGuaranteedLocal?: boolean;
  forceInternational?: boolean;
}): Contract {
  const {
    simHours,
    hubs,
    vehicles,
    worldEvents,
    reputation,
    international,
    forcedOriginCityId,
    forcedDestCityId,
    forcedCategory,
    isBackhaul,
    isGuaranteedLocal,
    forceInternational,
  } = params;

  const unlockedAir = Boolean(international?.unlockedModes.air);
  const unlockedSea = Boolean(international?.unlockedModes.sea);
  const unlockedRail = Boolean(international?.unlockedModes.rail);

  let category: VehicleCategory = forcedCategory ?? 'mini';
  if (!forcedCategory) {
    const ownedCats = Array.from(
      new Set(vehicles.map((v) => VEHICLE_MAP[v.catalogId]?.category).filter(Boolean))
    ) as VehicleCategory[];
    const roll = Math.random();
    if (forceInternational) {
      const intlChoices: VehicleCategory[] = [];
      if (unlockedAir) intlChoices.push('air');
      if (unlockedSea) intlChoices.push('sea');
      if (unlockedRail) intlChoices.push('rail');
      category = intlChoices.length > 0 ? pick(intlChoices) : 'air';
    } else if (ownedCats.length > 0 && roll < 0.62) {
      category = pick(ownedCats);
    } else if (roll < 0.72) category = 'mini';
    else if (roll < 0.80) category = 'lcv';
    else if (roll < 0.86) category = 'heavy';
    else if (roll < 0.90) category = 'bus';
    else if (roll < 0.94) category = 'rail';
    else if (roll < 0.97) category = 'sea';
    else category = 'air';
  }

  const mode = getModeForCategory(category);
  const wantIntl =
    Boolean(forceInternational) ||
    (!isGuaranteedLocal &&
      !forcedOriginCityId &&
      ((mode === 'air' && unlockedAir && Math.random() < 0.45) ||
        (mode === 'sea' && unlockedSea && Math.random() < 0.45) ||
        (mode === 'rail' && unlockedRail && Math.random() < 0.35)));

  let origId = forcedOriginCityId;
  let destId = forcedDestCityId;

  if (wantIntl && mode === 'rail' && (!origId || !destId)) {
    const pair = pick(CROSS_BORDER_RAIL_LINKS);
    if (Math.random() < 0.5) {
      origId = origId ?? pair[0];
      destId = destId ?? pair[1];
    } else {
      origId = origId ?? pair[1];
      destId = destId ?? pair[0];
    }
  } else if (wantIntl && (mode === 'air' || mode === 'sea') && (!origId || !destId)) {
    const indPool = INDIAN_CITIES.filter((c) =>
      mode === 'air' ? c.isInternationalAirport : c.isDeepwaterPort
    );
    const intlPool = INTERNATIONAL_CITIES.filter((c) =>
      mode === 'air' ? c.isInternationalAirport : c.isPort
    );
    const ownedIndPool = indPool.filter((c) => hubs.some((h) => h.cityId === c.id));
    const ownedIntlPool = intlPool.filter((c) => hubs.some((h) => h.cityId === c.id));

    const outbound = Math.random() < 0.65 || ownedIntlPool.length === 0;
    if (outbound) {
      origId = origId ?? (ownedIndPool.length > 0 ? pick(ownedIndPool).id : pick(indPool).id);
      destId = destId ?? pick(intlPool).id;
    } else {
      origId = origId ?? pick(ownedIntlPool).id;
      destId = destId ?? (ownedIndPool.length > 0 ? pick(ownedIndPool).id : pick(indPool).id);
    }
  } else {
    const eligibleOrigins =
      mode === 'rail'
        ? INDIAN_CITIES.filter((c) => Boolean(c.railHub || c.hasRailHub || c.crossBorderRailLink))
        : mode === 'sea'
        ? INDIAN_CITIES.filter((c) => Boolean(c.isPort || c.isDeepwaterPort))
        : mode === 'air'
        ? INDIAN_CITIES.filter((c) => Boolean(c.hasAirport || c.isInternationalAirport))
        : INDIAN_CITIES.filter((c) => !c.isIsland);

    if (!origId) {
      const idleMatch = vehicles.filter((v) => {
        const s = VEHICLE_MAP[v.catalogId];
        return s?.mode === mode && v.status === 'idle' && eligibleOrigins.some((c) => c.id === v.currentCityId);
      });
      const matchingHubs = hubs.filter((h) => eligibleOrigins.some((c) => c.id === h.cityId));
      if (idleMatch.length > 0 && Math.random() < 0.55) {
        origId = pick(idleMatch).currentCityId;
      } else if (matchingHubs.length > 0 && Math.random() < 0.65) {
        origId = pick(matchingHubs).cityId;
      } else {
        origId = pick(eligibleOrigins).id;
      }
    }

    const originCity = CITY_MAP[origId] ?? eligibleOrigins[0] ?? INDIAN_CITIES[0];
    if (!destId) {
      const maxKm = isGuaranteedLocal
        ? 140
        : category === 'mini'
        ? 220
        : category === 'lcv'
        ? 700
        : mode === 'rail'
        ? 2600
        : mode === 'sea'
        ? 3800
        : mode === 'air'
        ? 3200
        : 2400;
      const minKm = isGuaranteedLocal ? 18 : mode === 'air' ? 280 : mode === 'sea' ? 240 : category === 'mini' ? 20 : 100;

      let pool = eligibleOrigins.filter((c) => {
        if (c.id === originCity.id) return false;
        if (getModeAvailabilityError(originCity.id, c.id, mode)) return false;
        const d = calculateTerrainDistanceKm(originCity.id, c.id, mode).distanceKm;
        return d >= minKm && d <= maxKm;
      });
      if (pool.length === 0) {
        pool = eligibleOrigins.filter(
          (c) => c.id !== originCity.id && !getModeAvailabilityError(originCity.id, c.id, mode)
        );
      }
      if (pool.length === 0) {
        pool = eligibleOrigins.filter((c) => c.id !== originCity.id);
      }
      if (pool.length === 0) pool = INDIAN_CITIES.filter((c) => c.id !== originCity.id && !c.isIsland);
      destId = pick(pool).id;
    }
  }

  const finalOrig = origId!;
  const finalDest = destId!;
  const originObj = CITY_MAP[finalOrig];
  const destObj = CITY_MAP[finalDest];
  const isInternational = Boolean(originObj?.isInternational || destObj?.isInternational);

  const { distanceKm } = calculateTerrainDistanceKm(finalOrig, finalDest, mode);
  const highway = getCorridorHighway(finalOrig, finalDest, mode);
  const cargoChoice = pick(LOCAL_CARGO_BY_CATEGORY[category]);
  const kind: ContractKind = category === 'bus' ? 'passenger' : 'freight';
  const isUrgent = !isGuaranteedLocal && (cargoChoice.cargoType === 'express' || Math.random() < 0.24);
  const isExpressSla = !isGuaranteedLocal && (cargoChoice.cargoType === 'express' || isUrgent || isInternational) && Math.random() < 0.48;

  // Dynamic weekend/festival passenger surge metadata
  const dayIndex = Math.floor(simHours / 24);
  const isWeekend = dayIndex % 7 === 5 || dayIndex % 7 === 6;
  const seatOccupancyPct =
    kind === 'passenger'
      ? Math.min(100, Math.round((isWeekend ? 84 : 68) + Math.random() * 16))
      : undefined;

  const econ = computeContractEconomics({
    originCityId: finalOrig,
    destinationCityId: finalDest,
    category,
    cargo: cargoChoice.cargo,
    distanceKm,
    hubs,
    worldEvents,
    reputation,
    isUrgent,
    isExpressSla,
    isBackhaul,
    isInternational,
  });

  // Apply specialty payout premium for cold-chain/tanker/flatbed and dynamic route demand
  const specialtyMult = cargoChoice.specialtyBonusPct ? 1 + cargoChoice.specialtyBonusPct / 100 : 1;
  const weekendBusMult = kind === 'passenger' && isWeekend ? 1.16 : 1;
  const routeDemand = getRouteDemand({
    originCityId: finalOrig,
    destCityId: finalDest,
    mode,
    kind,
    simHours,
    worldEvents,
    hubs,
  });
  // Only apply route demand multiplier to non-truck-freight modes so existing Road/Truck contracts stay untouched
  const isTruckFreight = mode === 'road' && kind === 'freight';
  const demandPriceMult = isTruckFreight ? 1 : routeDemand.multiplier;

  const requiredCapacityKg =
    kind === 'passenger'
      ? 0
      : category === 'mini'
      ? isGuaranteedLocal
        ? 450
        : Math.round(randBetween(400, 1200) / 50) * 50
      : category === 'lcv'
      ? Math.round(randBetween(2000, 6200) / 250) * 250
      : category === 'heavy'
      ? Math.round(randBetween(14000, 32000) / 1000) * 1000
      : category === 'rail'
      ? isInternational
        ? 380000
        : Math.round(randBetween(140000, 420000) / 10000) * 10000
      : category === 'sea'
      ? isInternational
        ? 4500000
        : Math.round(randBetween(600000, 2200000) / 50000) * 50000
      : isInternational
      ? 42000
      : Math.round(randBetween(4000, 18000) / 1000) * 1000;

  // Air cargo volumetric/urgent weight pricing
  const volumetricWeightKg =
    mode === 'air' ? Math.round(requiredCapacityKg * randBetween(1.05, 1.38)) : undefined;
  const volumetricMult =
    mode === 'air' && volumetricWeightKg && requiredCapacityKg > 0
      ? Math.min(1.45, Math.max(1.0, volumetricWeightKg / requiredCapacityKg))
      : 1;

  const handlingFeeInr =
    mode === 'air'
      ? isInternational
        ? 95000
        : 48000
      : mode === 'sea'
      ? isInternational
        ? 85000
        : 36000
      : mode === 'rail'
      ? 18000
      : undefined;

  const adjustedPayoutInr =
    Math.round((econ.payoutInr * specialtyMult * weekendBusMult * demandPriceMult * volumetricMult) / 50) * 50;

  const requiredCapacityPax = kind === 'passenger' ? pick([17, 26, 36, 40, 44]) : 0;
  const busMetrics =
    kind === 'passenger'
      ? getBusSeatMetrics({
          seatCapacity: requiredCapacityPax,
          occupancyPct: seatOccupancyPct ?? 72,
          payoutInr: adjustedPayoutInr,
          distanceKm,
          demandMultiplier: routeDemand.multiplier,
        })
      : null;

  const isInterstate =
    Boolean(originObj && destObj && originObj.state !== destObj.state && !isInternational);
  const eWayBillFeeInr =
    isInterstate && econ.payoutInr >= 12000 && (mode === 'road' || mode === 'rail')
      ? Math.round(Math.min(4500, 180 + econ.payoutInr * 0.012))
      : 0;
  const isEsgEligible =
    !isGuaranteedLocal &&
    (mode === 'rail' ||
      mode === 'sea' ||
      (mode === 'road' && Math.random() < 0.32) ||
      (isInternational && Math.random() < 0.4));
  const esgBonusPct = isEsgEligible ? Math.round(randBetween(10, 15)) : undefined;

  contractSeq += 1;
  return {
    id: `ct-${Math.floor(simHours)}-${contractSeq}-${Math.random().toString(36).slice(2, 5)}`,
    kind,
    mode,
    title: isInternational ? `Intl ${cargoChoice.title}` : cargoChoice.title,
    cargo: cargoChoice.cargo,
    originCityId: finalOrig,
    destinationCityId: finalDest,
    distanceKm,
    highway,
    requiredCategory: category,
    requiredCapacityKg,
    requiredCapacityPax,
    volumetricWeightKg,
    basePayoutInr: econ.basePayoutInr,
    payoutInr: adjustedPayoutInr,
    customsFeeInr: econ.customsFeeInr,
    eWayBillFeeInr,
    handlingFeeInr,
    surgeMultiplier: econ.surgeMultiplier > 1 ? econ.surgeMultiplier : weekendBusMult > 1 ? 1.16 : 1,
    surgeLabel: econ.surgeLabel ?? (weekendBusMult > 1 ? 'Weekend Travel Surge' : undefined),
    hubBonusApplied: econ.hubBonusApplied,
    createdAtHours: simHours,
    expiresAtHours: simHours + 48,
    deadlineHours: econ.deadlineHours,
    isUrgent: isUrgent || mode === 'air',
    isExpressSla: mode === 'air' ? true : isExpressSla,
    slaEarlyBonusPct: econ.slaEarlyBonusPct ?? (mode === 'air' ? 28 : undefined),
    slaLatePenaltyPct: econ.slaLatePenaltyPct ?? (mode === 'air' ? 22 : undefined),
    isBackhaul,
    isInternational,
    isGuaranteedLocal,
    isEsgEligible,
    esgBonusPct,
    cargoType: cargoChoice.cargoType,
    requiredSpecialty: cargoChoice.requiredSpecialty,
    specialtyBonusPct: cargoChoice.specialtyBonusPct,
    seatOccupancyPct: busMetrics ? busMetrics.occupancyPct : seatOccupancyPct,
    seatCapacity: busMetrics?.seatCapacity,
    seatsFilled: busMetrics?.seatsFilled,
    ticketPricePerSeatInr: busMetrics?.ticketPricePerSeatInr,
    terminalType: getShortTerminalLabel(mode, kind),
    routeDemandLevel: routeDemand.level,
    routeDemandMultiplier: routeDemand.multiplier,
    routeDemandReason: routeDemand.reason,
  };
}

export function ensureGuaranteedLocalContracts(params: {
  contracts: Contract[];
  simHours: number;
  hqCityId: string;
  hubs: Hub[];
  vehicles: OwnedVehicle[];
  worldEvents: DynamicWorldEvent[];
  reputation: number;
  international?: InternationalState;
}): Contract[] {
  const { contracts, hqCityId, simHours, hubs, vehicles, worldEvents, reputation, international } = params;
  const hqObj = CITY_MAP[hqCityId];
  if (!hqObj || hqObj.isIsland) return contracts;

  const existingLocal = contracts.filter(
    (c) => c.originCityId === hqCityId && c.requiredCategory === 'mini' && c.distanceKm <= 160
  );
  if (existingLocal.length >= 2) return contracts;

  const added: Contract[] = [];
  for (let i = existingLocal.length; i < 2; i++) {
    added.push(
      generateContract({
        simHours,
        hubs,
        vehicles,
        worldEvents,
        reputation,
        international,
        forcedOriginCityId: hqCityId,
        forcedCategory: 'mini',
        isGuaranteedLocal: true,
      })
    );
  }
  return [...added, ...contracts];
}

export function ensureBalancedModeContracts(params: {
  contracts: Contract[];
  simHours: number;
  hubs: Hub[];
  vehicles: OwnedVehicle[];
  worldEvents: DynamicWorldEvent[];
  reputation: number;
  international?: InternationalState;
  railUnlocked?: boolean;
  seaUnlocked?: boolean;
  airUnlocked?: boolean;
}): Contract[] {
  const {
    contracts,
    simHours,
    hubs,
    vehicles,
    worldEvents,
    reputation,
    international,
    railUnlocked,
    seaUnlocked,
    airUnlocked,
  } = params;

  const added: Contract[] = [];
  const hasOwnedRail = vehicles.some((v) => VEHICLE_MAP[v.catalogId]?.mode === 'rail');
  const hasOwnedSea = vehicles.some((v) => VEHICLE_MAP[v.catalogId]?.mode === 'sea');
  const hasOwnedAir = vehicles.some((v) => VEHICLE_MAP[v.catalogId]?.mode === 'air');

  // Always keep at least 2 passenger bus contracts visible
  const busCount = contracts.filter((c) => c.kind === 'passenger').length;
  for (let i = busCount; i < 2; i++) {
    added.push(
      generateContract({ simHours, hubs, vehicles, worldEvents, reputation, international, forcedCategory: 'bus' })
    );
  }

  // Guaranteed bulk Rail commodities when Rail is unlocked or owned (prioritize owned rail hubs when 2+)
  if (railUnlocked || hasOwnedRail || international?.unlockedModes.rail) {
    const railCount = contracts.filter((c) => c.mode === 'rail').length;
    const ownedRailHubs = hubs.filter((h) => {
      const c = CITY_MAP[h.cityId];
      return Boolean(c && (c.railHub || c.hasRailHub || c.crossBorderRailLink));
    });
    const targetRail = ownedRailHubs.length >= 2 ? 3 : 2;
    for (let i = railCount; i < targetRail; i++) {
      let forcedOriginCityId: string | undefined;
      let forcedDestCityId: string | undefined;
      if (ownedRailHubs.length >= 2) {
        const a = ownedRailHubs[i % ownedRailHubs.length].cityId;
        const b = ownedRailHubs[(i + 1) % ownedRailHubs.length].cityId;
        if (a !== b && !getModeAvailabilityError(a, b, 'rail')) {
          forcedOriginCityId = a;
          forcedDestCityId = b;
        }
      }
      added.push(
        generateContract({
          simHours,
          hubs,
          vehicles,
          worldEvents,
          reputation,
          international,
          forcedCategory: 'rail',
          forcedOriginCityId,
          forcedDestCityId,
        })
      );
    }
  }

  // Guaranteed Sea contracts between valid ports when Sea is unlocked or owned
  if (seaUnlocked || hasOwnedSea || international?.unlockedModes.sea) {
    const seaCount = contracts.filter((c) => c.mode === 'sea').length;
    for (let i = seaCount; i < 2; i++) {
      added.push(
        generateContract({ simHours, hubs, vehicles, worldEvents, reputation, international, forcedCategory: 'sea' })
      );
    }
  }

  // Guaranteed Air contracts between valid airports when Air is unlocked or owned
  if (airUnlocked || hasOwnedAir || international?.unlockedModes.air) {
    const airCount = contracts.filter((c) => c.mode === 'air').length;
    for (let i = airCount; i < 2; i++) {
      added.push(
        generateContract({ simHours, hubs, vehicles, worldEvents, reputation, international, forcedCategory: 'air' })
      );
    }
  }

  return added.length > 0 ? [...added, ...contracts] : contracts;
}

export function generateBackhaulContractsForVehicle(params: {
  simHours: number;
  vehicle: OwnedVehicle;
  hubs: Hub[];
  vehicles: OwnedVehicle[];
  worldEvents: DynamicWorldEvent[];
  reputation: number;
  international?: InternationalState;
}): Contract[] {
  const { simHours, vehicle, hubs, vehicles, worldEvents, reputation, international } = params;
  const spec = VEHICLE_MAP[vehicle.catalogId];
  if (!spec) return [];

  const mode = spec.mode;
  const curCity = CITY_MAP[vehicle.currentCityId];
  const homeCity = CITY_MAP[vehicle.homeHubId];
  if (!curCity || curCity.id === homeCity?.id) return [];

  const out: Contract[] = [];
  if (homeCity && !getModeAvailabilityError(curCity.id, homeCity.id, mode)) {
    out.push(
      generateContract({
        simHours,
        hubs,
        vehicles,
        worldEvents,
        reputation,
        international,
        forcedOriginCityId: curCity.id,
        forcedDestCityId: homeCity.id,
        forcedCategory: spec.category,
        isBackhaul: true,
      })
    );
  }

  // Secondary nearby or alternate hub return option
  const altHubs = hubs.filter(
    (h) => h.cityId !== curCity.id && h.cityId !== homeCity?.id && !getModeAvailabilityError(curCity.id, h.cityId, mode)
  );
  if (altHubs.length > 0) {
    out.push(
      generateContract({
        simHours,
        hubs,
        vehicles,
        worldEvents,
        reputation,
        international,
        forcedOriginCityId: curCity.id,
        forcedDestCityId: pick(altHubs).cityId,
        forcedCategory: spec.category,
        isBackhaul: true,
      })
    );
  } else {
    out.push(
      generateContract({
        simHours,
        hubs,
        vehicles,
        worldEvents,
        reputation,
        international,
        forcedOriginCityId: curCity.id,
        forcedCategory: spec.category,
        isBackhaul: true,
      })
    );
  }

  return out;
}

export function generateInitialContracts(params: {
  simHours: number;
  hubs: Hub[];
  vehicles: OwnedVehicle[];
  worldEvents: DynamicWorldEvent[];
  reputation: number;
  international?: InternationalState;
}): Contract[] {
  const { hubs } = params;
  const hqCityId = hubs[0]?.cityId ?? 'chennai';
  const list: Contract[] = [];

  for (let i = 0; i < 3; i++) {
    list.push(
      generateContract({
        ...params,
        forcedOriginCityId: hqCityId,
        forcedCategory: 'mini',
        isGuaranteedLocal: i < 2,
      })
    );
  }
  const seedCategories: VehicleCategory[] = ['mini', 'lcv', 'heavy', 'bus', 'rail', 'sea', 'air'];
  for (const cat of seedCategories) {
    list.push(
      generateContract({
        ...params,
        forcedCategory: cat,
      })
    );
  }
  for (let i = 0; i < 12; i++) {
    list.push(generateContract(params));
  }
  return list;
}

export function generateHubLocalContracts(params: {
  simHours: number;
  hubCityId: string;
  hubs: Hub[];
  vehicles: OwnedVehicle[];
  worldEvents: DynamicWorldEvent[];
  reputation: number;
  international?: InternationalState;
  count?: number;
}): Contract[] {
  const { hubCityId, count = 3 } = params;
  const city = CITY_MAP[hubCityId];
  if (!city || city.isIsland) return [];
  const cats: VehicleCategory[] = ['mini', 'lcv', city.tier <= 2 ? 'heavy' : 'mini', 'bus'];
  const out: Contract[] = [];
  for (let i = 0; i < count; i++) {
    out.push(
      generateContract({
        ...params,
        forcedOriginCityId: hubCityId,
        forcedCategory: cats[i % cats.length],
        isGuaranteedLocal: i === 0,
      })
    );
  }
  return out;
}

export function estimateTripCosts(params: {
  vehicle: OwnedVehicle;
  distanceKm: number;
  fuelPricesInr: {
    diesel: number;
    petrol: number;
    ev: number;
    electric_rail: number;
    marine_fuel: number;
    atf: number;
  };
  originCityId: string;
  destCityId: string;
  worldEvents: DynamicWorldEvent[];
  isInternational?: boolean;
}): {
  fuelCostInr: number;
  tollCostInr: number;
  customsFeeInr: number;
  etaHours: number;
  effectiveSpeedKmh: number;
} {
  const { vehicle, distanceKm, fuelPricesInr, originCityId, destCityId, worldEvents, isInternational } = params;
  const spec = VEHICLE_MAP[vehicle.catalogId];
  if (!spec) return { fuelCostInr: 0, tollCostInr: 0, customsFeeInr: 0, etaHours: 0, effectiveSpeedKmh: 50 };

  const fuelPrice = fuelPricesInr[spec.fuelType] ?? fuelPricesInr.diesel;
  const fuelUnits = distanceKm / Math.max(0.1, spec.mileage);
  const fuelCostInr = Math.round(fuelUnits * fuelPrice);

  let tollRate = 0;
  if (spec.mode === 'road') {
    tollRate = spec.category === 'heavy' ? 4.4 : spec.category === 'bus' ? 3.1 : spec.category === 'lcv' ? 2.1 : 0.7;
  } else if (spec.mode === 'rail') {
    tollRate = 5.2;
  } else if (spec.mode === 'sea') {
    tollRate = 8.5;
  } else {
    tollRate = 22.0;
  }
  const handling = spec.handlingFeeInr ?? 0;
  const tollCostInr = Math.round(distanceKm * tollRate + handling);

  const orig = CITY_MAP[originCityId];
  const dest = CITY_MAP[destCityId];
  let weatherFactor = 1;
  for (const ev of worldEvents) {
    if (!ev.speedMultiplier) continue;
    if (ev.type === 'monsoon' && (orig?.region === ev.region || dest?.region === ev.region)) {
      weatherFactor = Math.min(weatherFactor, ev.speedMultiplier);
    } else if (ev.type === 'port_congestion' && spec.mode === 'sea') {
      weatherFactor = Math.min(weatherFactor, ev.speedMultiplier);
    } else if (ev.type === 'airspace_hold' && spec.mode === 'air') {
      weatherFactor = Math.min(weatherFactor, ev.speedMultiplier);
    } else if (ev.type === 'customs_delay' && (isInternational || orig?.isInternational || dest?.isInternational)) {
      weatherFactor = Math.min(weatherFactor, ev.speedMultiplier);
    }
  }

  const customsFeeInr =
    isInternational || orig?.isInternational || dest?.isInternational
      ? spec.mode === 'air'
        ? 145000
        : spec.mode === 'sea'
        ? 110000
        : 55000
      : 0;

  const effectiveSpeedKmh = Math.max(12, spec.speedKmh * weatherFactor);
  const etaHours = distanceKm / effectiveSpeedKmh;

  return { fuelCostInr, tollCostInr, customsFeeInr, etaHours, effectiveSpeedKmh };
}

export { CITIES };
