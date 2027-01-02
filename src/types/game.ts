export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export type RegionName =
  | 'South'
  | 'West'
  | 'North'
  | 'Central'
  | 'East'
  | 'Northeast'
  | 'Islands'
  | 'Middle East'
  | 'Asia-Pacific'
  | 'Europe'
  | 'Americas'
  | 'Africa';

export type CityTier = 1 | 2 | 3;

export type HubLevel = 1 | 2 | 3;

export type VehicleCategory =
  | 'mini'
  | 'lcv'
  | 'heavy'
  | 'bus'
  | 'rail'
  | 'sea'
  | 'air';

export type TransportMode = 'road' | 'rail' | 'sea' | 'air';

export type FuelType = 'diesel' | 'petrol' | 'ev' | 'electric_rail' | 'marine_fuel' | 'atf';

export type ContractKind = 'freight' | 'passenger';

export type VehicleSpecialty = 'general' | 'reefer' | 'tanker' | 'flatbed' | 'ev_van' | 'passenger' | 'rail' | 'sea' | 'air';

export type CargoSpecialty =
  | 'general'
  | 'cold_chain'
  | 'tanker'
  | 'flatbed'
  | 'express'
  | 'passenger'
  | 'rail'
  | 'sea'
  | 'air';

export type GameSpeed = 0 | 1 | 2 | 5 | 10;

export type NavTab =
  | 'dashboard'
  | 'map'
  | 'fleet'
  | 'market'
  | 'hubs'
  | 'staff'
  | 'international'
  | 'esg'
  | 'finance'
  | 'settings';

export type MapMode = 'india' | 'world';

export type StartingScenarioId = 'humble' | 'regional' | 'bank_backed';

export type DriverSkillLevel = 'Rookie' | 'Experienced' | 'Senior' | 'Master';

export type ReturnPolicy =
  | 'manual'
  | 'return_empty'
  | 'prefer_hub_backhaul'
  | 'accept_nearby_load';

export interface City {
  id: string;
  name: string;
  country: string;
  state: string; // State (India) or Country/Region label (Global)
  stateOrRegion: string;
  region: RegionName;
  tier: CityTier;
  lat: number;
  lon: number;
  industries: string[];
  demandScore: number; // 1–100
  hubCostInr: number;
  coastal?: boolean;
  ghat?: boolean;
  mountainCorridor?: boolean;
  isIsland?: boolean;
  isInternational?: boolean;
  isTier1Gateway?: boolean;
  hasRailHub?: boolean;
  railHub?: boolean; // alias for schema clarity
  crossBorderRailLink?: boolean;
  isBorderRailHub?: boolean;
  isPort?: boolean;
  isDeepwaterPort?: boolean;
  hasAirport?: boolean;
  isInternationalAirport?: boolean;
  airportCode?: string;
}

export interface VehicleCatalogItem {
  id: string;
  name: string;
  brand: string;
  category: VehicleCategory;
  mode: TransportMode;
  priceInr: number;
  capacityKg: number; // 0 for passenger buses
  capacityPax: number; // 0 for freight
  volumetricCapacityCbm?: number; // mainly air cargo
  rangeKm?: number;
  handlingFeeInr?: number; // airport/port/rail terminal handling fee per leg
  fuelType: FuelType;
  mileage: number; // km per L / kWh / fuel unit
  speedKmh: number;
  dailyMaintenanceInr: number;
  dailyDriverSalaryInr: number;
  shortDesc: string;
  unlockLevel: number;
  unlockNetWorthInr: number;
  isInternational?: boolean;
  isLongHaulJet?: boolean;
  isOceanVessel?: boolean;
  isCrossBorderRake?: boolean;
  isEv?: boolean;
  batteryRangeKm?: number;
  chargeHoursBase?: number;
  specialty?: VehicleSpecialty;
}

export interface Driver {
  name: string;
  experienceYears: number;
  rating: number; // 3.5–5.0
  dailySalaryInr: number;
  skillLevel: DriverSkillLevel;
  xpKm: number;
  cleanDeliveries: number;
  fatigue: number; // 0–100
}

export type VehicleStatus =
  | 'idle'
  | 'loading'
  | 'en_route_to_pickup'
  | 'en_route_with_cargo'
  | 'unloading'
  | 'returning_empty'
  | 'charging'
  | 'resting'
  | 'breakdown';

export interface OwnedVehicle {
  uid: string;
  catalogId: string;
  nickname: string;
  registrationNo: string;
  currentCityId: string;
  homeHubId: string;
  condition: number; // 0–100
  odometerKm: number;
  status: VehicleStatus;
  returnPolicy: ReturnPolicy;
  queuedContractId?: string | null;
  driver: Driver;
  totalRevenueInr: number;
  totalCostInr: number;
  totalBusyHours: number;
  tripsCompleted: number;
  purchasedDay: number;
  purchasedAtHours: number;
  activeTripId?: string;
  batteryPct?: number; // 0–100 for EVs
  hubId?: string; // schema v4 explicit home/assigned hub slot ID (synced with homeHubId)
}

export interface Contract {
  id: string;
  kind: ContractKind;
  mode: TransportMode;
  title: string;
  cargo: string;
  originCityId: string;
  destinationCityId: string;
  distanceKm: number;
  highway: string;
  requiredCategory: VehicleCategory;
  requiredCapacityKg: number;
  requiredCapacityPax: number;
  volumetricWeightKg?: number;
  basePayoutInr: number;
  payoutInr: number;
  customsFeeInr?: number;
  surgeMultiplier: number;
  surgeLabel?: string;
  hubBonusApplied: boolean;
  expiresAtHours: number;
  createdAtHours: number;
  deadlineHours: number;
  isUrgent?: boolean;
  isExpressSla?: boolean;
  slaEarlyBonusPct?: number; // e.g., 25 (+25%)
  slaLatePenaltyPct?: number; // e.g., 20 (-20%)
  isBackhaul?: boolean;
  isInternational?: boolean;
  isGuaranteedLocal?: boolean;
  isEsgEligible?: boolean;
  esgBonusPct?: number;
  eWayBillFeeInr?: number;
  requiresDriverLevel?: DriverSkillLevel;
  negotiated?: boolean;
  isDirectOffer?: boolean;
  isNegotiationLocked?: boolean;
  cargoType?: CargoSpecialty;
  requiredSpecialty?: VehicleSpecialty;
  specialtyBonusPct?: number;
  routeStops?: string[];
  seatOccupancyPct?: number;
  seatCapacity?: number;
  seatsFilled?: number;
  ticketPricePerSeatInr?: number;
  terminalType?: string;
  handlingFeeInr?: number;
  routeDemandLevel?: 'Low' | 'Medium' | 'High' | 'Surge';
  routeDemandMultiplier?: number;
  routeDemandReason?: string;
  isMegaProject?: boolean;
  projectId?: string;
  projectRemainingTonnes?: number;
  projectTotalTonnes?: number;
  projectCompletionBonusInr?: number;
  projectPenaltyInr?: number;
  projectAllowedModes?: TransportMode[];
}

export interface ActiveTrip {
  id: string;
  vehicleUid: string;
  contractId: string | null;
  kind: ContractKind | 'reposition';
  mode: TransportMode;
  phase: 'loading' | 'pickup' | 'cargo' | 'unloading' | 'returning_empty' | 'charging' | 'resting';
  resumePhaseAfterStop?: 'pickup' | 'cargo' | 'returning_empty';
  label: string;
  // Current active leg origin & destination
  originCityId: string;
  destinationCityId: string;
  // Full cargo leg saved when vehicle is still in loading/pickup phase
  cargoOriginCityId?: string;
  cargoDestinationCityId?: string;
  cargoDistanceKm?: number;
  cargoHighway?: string;
  // Turnaround timer (hours) for loading / unloading phases
  phaseDurationHours?: number;
  phaseElapsedHours?: number;
  distanceKm: number;
  progressKm: number;
  highway: string;
  startedAtHours: number;
  deadlineAtHours: number;
  baseSpeedKmh: number;
  currentSpeedKmh: number;
  payoutInr: number;
  advancePaidInr?: number;
  customsFeeInr?: number;
  fuelCostInr: number;
  tollCostInr: number;
  weatherPenalty: number; // 0–0.40
  expresswayBoost: number; // 0–0.20
  breakdownPaused: boolean;
  breakdownSlowFactor: number;
  isPendingEvent: boolean;
  isExpressSla?: boolean;
  slaEarlyBonusPct?: number;
  slaLatePenaltyPct?: number;
  isInternational?: boolean;
  isConsolidated?: boolean;
  isEsgEligible?: boolean;
  esgBonusPct?: number;
  eWayBillFeeInr?: number;
  depotDiscountPct?: number;
  stagedForHubId?: string; // if set, delivered cargo enters hub warehouse staging bay
  waypoints?: [number, number][]; // [lat, lon][] for sea lanes or curved routes
  projectId?: string;
  projectTonnes?: number;
  fxLockedRateDeltaPct?: number;
  routeStops?: string[];
  currentStopIndex?: number;
  seatOccupancyPct?: number;
  seatCapacity?: number;
  seatsFilled?: number;
  ticketPricePerSeatInr?: number;
  intermediateFaresEarnedInr?: number;
  routeDemandLevel?: 'Low' | 'Medium' | 'High' | 'Surge';
  routeDemandMultiplier?: number;
  isScheduledBus?: boolean;
  scheduleId?: string;
  relocateToHomeHubId?: string;
}

export interface StagedCargoItem {
  id: string;
  hubCityId: string;
  cargo: string;
  title: string;
  originCityId: string;
  weightKg: number;
  baseValueInr: number;
  stagedAtHours: number;
  isEsgEligible?: boolean;
}

export interface EsgState {
  co2SavedKg: number;
  carbonCredits: number;
  carbonPriceInr: number;
  creditsSoldTotal: number;
  fuelSavingsInr: number;
}

export interface MonthlyTracker {
  monthIndex: number;
  revenueInr: number;
  expensesInr: number;
  carbonCreditsEarned: number;
  fuelSavingsInr: number;
  managerSalariesInr?: number;
  hedgeDeltaInr?: number;
  routeProfits: Record<string, number>;
  vehicleProfits: Record<string, number>;
}

export interface MonthlyRecap {
  monthIndex: number;
  netProfitInr: number;
  revenueInr: number;
  expensesInr: number;
  topRouteLabel: string;
  topRouteProfitInr: number;
  worstVehicleLabel: string;
  worstVehicleProfitInr: number;
  fuelSavingsInr: number;
  carbonCreditsEarned: number;
  managerSalariesInr?: number;
  hedgeDeltaInr?: number;
  headline: string;
}

export interface PendingBackhaulPrompt {
  id: string;
  vehicleUid: string;
  currentCityId: string;
  homeHubId: string;
  returnDistanceKm: number;
  returnFuelCostInr: number;
  returnTollCostInr: number;
  returnEtaHours: number;
  candidateContractIds: string[];
  createdAtHours: number;
}

export interface Hub {
  cityId: string;
  level: HubLevel;
  isHQ: boolean;
  purchasedDay: number;
  totalDispatches: number;
  isInternational?: boolean;
}

export interface LoanOffer {
  id: string;
  label: string;
  principalInr: number;
  annualInterestPct: number;
  termDays: number;
  minReputation: number;
  minNetWorthInr: number;
}

export interface ActiveLoan {
  id: string;
  label: string;
  principalInr: number;
  remainingInr: number;
  annualInterestPct: number;
  dailyEmiInr: number;
  takenDay: number;
  daysLeft: number;
  isEmergencyCredit?: boolean;
  overdue?: boolean;
}

export type FinancialCategory =
  | 'revenue'
  | 'fuel'
  | 'tolls'
  | 'wages'
  | 'maintenance'
  | 'events'
  | 'interest'
  | 'hub_upgrade'
  | 'vehicle_purchase'
  | 'vehicle_sale'
  | 'loan'
  | 'customs'
  | 'permit'
  | 'eway_bill'
  | 'carbon_credit'
  | 'esg_bonus'
  | 'manager_salary'
  | 'hedge_premium'
  | 'project_bonus';

export interface FinancialEntry {
  id: string;
  day: number;
  hour: number;
  category: FinancialCategory;
  description: string;
  amountInr: number;
}

export type WorldEventType =
  | 'monsoon'
  | 'festival'
  | 'fuel'
  | 'fastag'
  | 'port_congestion'
  | 'airspace_hold'
  | 'customs_delay';

export interface DynamicWorldEvent {
  id: string;
  type: WorldEventType;
  title: string;
  description: string;
  region?: RegionName;
  cityIds?: string[];
  cargoMatch?: string;
  modeFilter?: TransportMode;
  payoutMultiplier?: number;
  speedMultiplier?: number;
  tollMultiplier?: number;
  fuelDeltaPct?: number;
  expiresAtHours: number;
  createdAtHours: number;
}

export interface PendingBreakdownEvent {
  id: string;
  tripId: string;
  vehicleUid: string;
  vehicleName: string;
  cityName: string;
  title: string;
  description: string;
  mechanicCostInr: number;
  towCostInr: number;
  mechanicConditionGain: number;
  towSlowFactor: number;
  triggeredAtHours: number;
}

export interface ToastNotice {
  id: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
  title: string;
  message: string;
  timestamp: number;
  category?: 'delivery' | 'alert' | 'action' | 'milestone';
}

export interface DailyPnLSummary {
  day: number;
  revenue: number;
  expenses: number;
  net: number;
}

export interface GameTotals {
  revenueInr: number;
  fuelInr: number;
  tollsInr: number;
  wagesInr: number;
  maintenanceInr: number;
  eventsInr: number;
  interestInr: number;
  customsInr: number;
  tripsCompleted: number;
  tripsOnTime: number;
  tripsLate: number;
  slaBonusesInr: number;
  slaPenaltiesInr: number;
  totalKmDriven: number;
  totalPaxCarried: number;
  totalTonnesCarried: number;
  domesticRailContractsCompleted: number;
  internationalTripsCompleted: number;
  eWayBillInr: number;
  esgBonusesInr: number;
  consolidatedTripsCompleted: number;
  crossDockCount: number;
  breakdownsThisQuarter: number;
  managerSalariesInr?: number;
  hedgeSavingsInr?: number;
  projectsCompleted?: number;
}

export interface InternationalState {
  unlockedModes: {
    air: boolean;
    sea: boolean;
    rail: boolean;
  };
  crossBorderPermit: {
    requestedAtHours: number | null;
    approvedAtHours: number | null;
    feePaid: boolean;
  };
  deliveriesByCity: Record<string, number>;
  deliveriesByCountry: Record<string, number>;
}

export type ManagerRole = 'hr' | 'maintenance' | 'dispatch';

export interface ManagerState {
  role: ManagerRole;
  hired: boolean;
  enabled: boolean;
  monthlySalaryInr: number;
  hiredAtDay?: number;
  maintenanceThreshold?: number; // 35 | 45 | 55 for maintenance manager
  actionsPerformed: number;
}

export type InboxMessageType = 'direct_offer' | 'driver_alert' | 'bank_notice' | 'regulatory';

export interface InboxAction {
  id: string;
  label: string;
  style?: 'primary' | 'secondary' | 'danger';
  costInr?: number;
  delayHours?: number;
  contractId?: string;
}

export interface InboxMessage {
  id: string;
  type: InboxMessageType;
  sender: string;
  title: string;
  body: string;
  createdAtHours: number;
  expiresAtHours?: number;
  read: boolean;
  resolved?: boolean;
  resolvedLabel?: string;
  tripId?: string;
  contractData?: Contract;
  actions?: InboxAction[];
}

export interface MegaProject {
  id: string;
  title: string;
  client: string;
  cargo: string;
  originCityId: string;
  destinationCityId: string;
  allowedModes: TransportMode[];
  totalTonnes: number;
  deliveredTonnes: number;
  inTransitTonnes: number;
  deadlineAtHours: number;
  createdAtHours: number;
  completionBonusInr: number;
  penaltyInr: number;
  ratingBoost: number;
  perTripRateInrPerTonne: number;
  status: 'available' | 'active' | 'completed' | 'failed' | 'expired';
  durationDays?: number;
  acceptedAtHours?: number;
  isInternational?: boolean;
  assignedVehicleUids: string[];
}

export interface FuelHedge {
  id: string;
  fuelType: 'diesel' | 'atf' | 'marine_fuel';
  lockedPriceInr: number;
  durationDays: 30 | 60 | 90;
  startedAtHours: number;
  expiresAtHours: number;
  premiumPaidInr: number;
  realizedDeltaInr: number; // positive = saved vs spot, negative = paid above spot
}

export interface ForexHedge {
  id: string;
  currency: Exclude<CurrencyCode, 'INR'>;
  lockedMultiplier: number; // e.g. 1.00 relative to baseline rate
  durationDays: 30 | 60 | 90;
  startedAtHours: number;
  expiresAtHours: number;
  premiumPaidInr: number;
  realizedDeltaInr: number;
}

export interface ActiveHedges {
  fuel: FuelHedge[];
  forex: ForexHedge[];
}

export interface RoutePreviewData {
  contractId: string;
  originCityId: string;
  destinationCityId: string;
  mode: TransportMode;
  distanceKm: number;
  terrainMultiplier: number;
  highway: string;
  estFuelInr: number;
  estFeesInr: number;
  estEtaHours: number;
  estNetProfitInr: number;
  routeDemandLevel?: 'Low' | 'Medium' | 'High' | 'Surge';
  routeDemandMultiplier?: number;
  routeDemandReason?: string;
  terminalOriginLabel?: string;
  terminalDestLabel?: string;
  handlingFeeInr?: number;
  volumetricWeightKg?: number;
}

export interface BusSchedule {
  id: string;
  vehicleUid: string;
  originCityId: string;
  stopCityId?: string;
  destinationCityId: string;
  departureHour: number; // 0–23
  enabled: boolean;
  lastRunDay: number;
  lastOccupancyPct?: number;
  lastRevenueInr?: number;
  runsCompleted: number;
}

export interface SaveEnvelopeV2 {
  schemaVersion: 2 | 3 | 4;
  savedAt: string;
  data: GameState;
}

export interface GameState {
  version: number;
  schemaVersion: 2 | 3 | 4;
  initialized: boolean;
  companyName: string;
  currency: CurrencyCode;
  hqCityId: string;
  cashInr: number;
  reputation: number; // 1.0–5.0
  simHours: number;
  speed: GameSpeed;
  lastProcessedDay: number;
  lastEventCheckHours: number;
  fuelPricesInr: {
    diesel: number;
    petrol: number;
    ev: number;
    electric_rail: number;
    marine_fuel: number;
    atf: number;
  };
  hubs: Hub[];
  vehicles: OwnedVehicle[];
  contracts: Contract[];
  activeTrips: ActiveTrip[];
  loans: ActiveLoan[];
  international: InternationalState;
  emergencyFuelCreditCooldownDay: number;
  worldEvents: DynamicWorldEvent[];
  pendingBreakdown: PendingBreakdownEvent | null;
  pendingBackhaul: PendingBackhaulPrompt | null;
  ledger: FinancialEntry[];
  dailyHistory: DailyPnLSummary[];
  totals: GameTotals;
  milestonesUnlocked: string[];
  toasts: ToastNotice[];
  scenarioId: StartingScenarioId;
  stagedCargo: StagedCargoItem[];
  esg: EsgState;
  lastRecapMonth: number;
  pendingMonthlyRecap: MonthlyRecap | null;
  depotSavingsInr: number;
  regionFuelMultipliers: Partial<Record<RegionName, number>>;
  monthlyTracker: MonthlyTracker;
  quarterStartDay: number;
  // Schema v3 late-game upgrades
  managers: ManagerState[];
  inboxMessages: InboxMessage[];
  activeProjects: MegaProject[];
  activeHedges: ActiveHedges;
  fxSpotMultiplier: number; // fluctuates gently around 1.0 for international FX hedging
  lastInboxCheckHours: number;
  lastProjectCheckHours: number;
  // Schema v4 fleet, scheduling & market polish
  pinnedContractIds: string[];
  busSchedules: BusSchedule[];
}
