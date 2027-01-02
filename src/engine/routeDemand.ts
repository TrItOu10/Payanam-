import { CITY_MAP } from '../data/cities';
import {
  ActiveTrip,
  City,
  ContractKind,
  DynamicWorldEvent,
  Hub,
  TransportMode,
} from '../types/game';

export type RouteDemandLevel = 'Low' | 'Medium' | 'High' | 'Surge';

export interface RouteDemandInfo {
  score: number; // 0–100
  level: RouteDemandLevel;
  multiplier: number; // 0.8 | 1.0 | 1.3 | 1.7
  reason: string;
  activeSaturation: number;
}

function corridorHash(a: string, b: string, day: number): number {
  const s = `${a}>${b}@${Math.floor(day / 2)}`;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 13) - 6; // -6 .. +6
}

export function getRouteDemand(params: {
  originCityId: string;
  destCityId: string;
  mode: TransportMode;
  kind?: ContractKind;
  simHours: number;
  worldEvents?: DynamicWorldEvent[];
  activeTrips?: ActiveTrip[];
  hubs?: Hub[];
}): RouteDemandInfo {
  const {
    originCityId,
    destCityId,
    mode,
    kind,
    simHours,
    worldEvents = [],
    activeTrips = [],
    hubs = [],
  } = params;

  const orig = CITY_MAP[originCityId];
  const dest = CITY_MAP[destCityId];
  const day = Math.floor(simHours / 24);
  const isWeekend = day % 7 === 5 || day % 7 === 6;
  const isIntl = Boolean(orig?.isInternational || dest?.isInternational);

  const baseOrig = orig?.demandScore ?? 60;
  const baseDest = dest?.demandScore ?? 60;
  let score = Math.round(baseOrig * 0.55 + baseDest * 0.45) + corridorHash(originCityId, destCityId, day);
  let reason = 'Steady corridor volume';

  // Passenger bus weekend/weekday dynamics
  if (kind === 'passenger') {
    if (isWeekend) {
      score += 20;
      reason = 'Weekend travel surge';
    } else {
      score -= 4;
      reason = 'Weekday commuter load';
    }
  }

  // International gateway bias for Air/Sea
  if (isIntl && (mode === 'air' || mode === 'sea')) {
    score += 8;
    if (reason === 'Steady corridor volume') reason = 'Export gateway demand';
  }

  // Owned hub synergy
  const hasOrigHub = hubs.some((h) => h.cityId === originCityId);
  const hasDestHub = hubs.some((h) => h.cityId === destCityId);
  if (hasOrigHub && hasDestHub) {
    score += 6;
  }

  // Dynamic world events
  for (const ev of worldEvents) {
    const regionMatch = !ev.region || orig?.region === ev.region || dest?.region === ev.region;
    if (ev.type === 'festival' && regionMatch) {
      score += kind === 'passenger' ? 24 : 20;
      reason = ev.title || 'Festival surge';
    } else if (ev.type === 'port_congestion' && mode === 'sea') {
      score += 18;
      reason = 'Port backlog premium';
    } else if (ev.type === 'monsoon' && regionMatch && (mode === 'sea' || orig?.coastal || dest?.coastal)) {
      score += 10;
      if (reason === 'Steady corridor volume') reason = 'Monsoon capacity squeeze';
    } else if (ev.type === 'airspace_hold' && mode === 'air') {
      score += 14;
      reason = 'Urgent airlift demand';
    } else if (ev.type === 'customs_delay' && isIntl) {
      score += 12;
      reason = 'Customs clearance premium';
    }
  }

  // Fleet saturation penalty: too many active vehicles on this exact corridor cool demand
  const activeSaturation = activeTrips.filter((t) => {
    if (t.kind === 'reposition') return false;
    const tOrig = t.cargoOriginCityId ?? t.originCityId;
    const tDest = t.cargoDestinationCityId ?? t.destinationCityId;
    return tOrig === originCityId && tDest === destCityId;
  }).length;

  if (activeSaturation > 0) {
    const cooling = Math.min(35, activeSaturation * 14);
    score -= cooling;
    if (activeSaturation >= 2) {
      reason = `Saturated (${activeSaturation} active)`;
    } else if (score < 70 && reason === 'Steady corridor volume') {
      reason = 'Cooling (1 active)';
    }
  }

  const clamped = Math.max(15, Math.min(100, Math.round(score)));
  let level: RouteDemandLevel = 'Medium';
  let multiplier = 1.0;

  if (clamped >= 88) {
    level = 'Surge';
    multiplier = 1.7;
  } else if (clamped >= 70) {
    level = 'High';
    multiplier = 1.3;
  } else if (clamped >= 48) {
    level = 'Medium';
    multiplier = 1.0;
  } else {
    level = 'Low';
    multiplier = 0.8;
  }

  return { score: clamped, level, multiplier, reason, activeSaturation };
}

export function getRouteDemandBadgeClass(level: RouteDemandLevel): string {
  switch (level) {
    case 'Surge':
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45';
    case 'High':
      return 'bg-amber-500/18 text-amber-300 border-amber-500/40';
    case 'Medium':
      return 'bg-slate-800/90 text-slate-300 border-slate-700/80';
    case 'Low':
      return 'bg-slate-900 text-slate-500 border-slate-800';
  }
}

export function getRouteDemandStroke(level: RouteDemandLevel | undefined): {
  widthMult: number;
  glowOpacity: number;
} {
  if (level === 'Surge') return { widthMult: 1.55, glowOpacity: 0.42 };
  if (level === 'High') return { widthMult: 1.28, glowOpacity: 0.30 };
  if (level === 'Low') return { widthMult: 0.78, glowOpacity: 0.12 };
  return { widthMult: 1.0, glowOpacity: 0.22 };
}

export function getTerminalLabel(city: City | undefined, mode: TransportMode, kind?: ContractKind): string {
  if (!city) return mode === 'sea' ? 'Port' : mode === 'air' ? 'Airport' : mode === 'rail' ? 'Rail Junction' : kind === 'passenger' ? 'Bus Stand' : 'Highway Hub';
  if (mode === 'sea') return city.isDeepwaterPort ? 'Deepwater Port' : 'Port';
  if (mode === 'air') return city.isInternationalAirport ? 'Intl Airport' : 'Airport';
  if (mode === 'rail') return city.crossBorderRailLink ? 'Cross-Border Rail' : 'Rail Junction';
  if (kind === 'passenger') return 'Bus Stand';
  return 'Highway Hub';
}

export function getShortTerminalLabel(mode: TransportMode, kind?: ContractKind): string {
  if (mode === 'sea') return 'Port';
  if (mode === 'air') return 'Airport';
  if (mode === 'rail') return 'Rail Junction';
  if (kind === 'passenger') return 'Bus Stand';
  return 'Road Hub';
}

export function getCityTerminalBadges(city: City): { label: string; colorClass: string }[] {
  const badges: { label: string; colorClass: string }[] = [];
  if (!city.isIsland && !city.isInternational) {
    badges.push({ label: 'Bus Stand', colorClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' });
    badges.push({ label: 'Road Hub', colorClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35' });
  }
  if (city.railHub || city.hasRailHub || city.crossBorderRailLink) {
    badges.push({
      label: city.crossBorderRailLink ? 'Cross-Border Rail' : 'Rail Junction',
      colorClass: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
    });
  }
  if (city.isPort || city.isDeepwaterPort) {
    badges.push({
      label: city.isDeepwaterPort ? 'Deepwater Port' : 'Port',
      colorClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    });
  }
  if (city.hasAirport || city.isInternationalAirport) {
    badges.push({
      label: city.isInternationalAirport
        ? `Intl Airport${city.airportCode ? ` (${city.airportCode})` : ''}`
        : `Airport${city.airportCode ? ` (${city.airportCode})` : ''}`,
      colorClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    });
  }
  return badges;
}

export function getBusSeatMetrics(params: {
  seatCapacity: number;
  occupancyPct: number;
  payoutInr: number;
  distanceKm: number;
  demandMultiplier?: number;
}): {
  seatCapacity: number;
  seatsFilled: number;
  occupancyPct: number;
  ticketPricePerSeatInr: number;
} {
  const seatCapacity = Math.max(10, Math.round(params.seatCapacity));
  const occupancyPct = Math.max(20, Math.min(100, Math.round(params.occupancyPct)));
  const seatsFilled = Math.max(1, Math.min(seatCapacity, Math.round((seatCapacity * occupancyPct) / 100)));
  const rawPrice =
    seatsFilled > 0
      ? params.payoutInr / seatsFilled
      : (1.9 * params.distanceKm + 190) * (params.demandMultiplier ?? 1);
  const ticketPricePerSeatInr = Math.max(80, Math.round(rawPrice / 10) * 10);
  return {
    seatCapacity,
    seatsFilled,
    occupancyPct,
    ticketPricePerSeatInr,
  };
}
