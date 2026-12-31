import { DynamicWorldEvent, GameState } from '../types/game';
import { CITY_MAP } from './cities';

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Generates realistic geography-tied dynamic events based directly on the player's
 * active operating regions, owned hubs, and international status.
 */
export function generateGeographyTiedEvent(state: GameState): DynamicWorldEvent | null {
  const activeRegions = Array.from(
    new Set(
      state.hubs
        .map((h) => CITY_MAP[h.cityId]?.region)
        .filter((r): r is NonNullable<typeof r> => Boolean(r))
    )
  );
  const ownedCities = state.hubs.map((h) => CITY_MAP[h.cityId]).filter(Boolean);
  const hasCoastalHub = ownedCities.some((c) => c.coastal || c.isPort);
  const hasAirportHub = ownedCities.some((c) => c.hasAirport);
  const hasIntl =
    state.international.unlockedModes.air ||
    state.international.unlockedModes.sea ||
    state.international.unlockedModes.rail;

  const roll = Math.random();
  const baseId = `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  // 1. Festival freight surge tied to player's active Indian region
  if (roll < 0.30 && activeRegions.length > 0) {
    const region = pick(activeRegions);
    const festByRegion: Record<string, { title: string; cargo: string; mult: number }> = {
      South: { title: 'Pongal & Onam Surge', cargo: 'Textiles', mult: 1.65 },
      West: { title: 'Diwali & Ganesh Freight Boom', cargo: 'Electronics', mult: 1.85 },
      North: { title: 'Festive Retail Peak', cargo: 'FMCG', mult: 1.72 },
      East: { title: 'Durga Puja Express Rush', cargo: 'Garments', mult: 1.80 },
      Central: { title: 'Post-Harvest Grain Rush', cargo: 'Grain', mult: 1.60 },
      Northeast: { title: 'Bihu & Tea Auction Surge', cargo: 'Tea', mult: 1.68 },
      Islands: { title: 'Peak Tourist Supply Rush', cargo: 'Supplies', mult: 1.55 },
    };
    const spec = festByRegion[region] ?? { title: 'Regional Festive Surge', cargo: '', mult: 1.55 };
    return {
      id: baseId,
      type: 'festival',
      title: spec.title,
      description: `${region} corridors seeing ${spec.mult}× payouts on high-demand freight for the next 24h.`,
      region,
      payoutMultiplier: spec.mult,
      createdAtHours: state.simHours,
      expiresAtHours: state.simHours + 24,
    };
  }

  // 2. Regional Monsoon slowing road/port speeds along coastal/ghat corridors
  if (roll < 0.54) {
    const monsoonRegions = activeRegions.filter((r) =>
      ['South', 'West', 'East', 'Northeast', 'Islands'].includes(r)
    );
    const region = monsoonRegions.length > 0 ? pick(monsoonRegions) : 'West';
    const label =
      region === 'West'
        ? 'Konkan Coast Monsoon'
        : region === 'South'
        ? 'Malabar Rain Alert'
        : region === 'East'
        ? 'Bay of Bengal Depression'
        : 'Northeast Hill Rain';
    return {
      id: baseId,
      type: 'monsoon',
      title: label,
      description: `Heavy rain reduces road & port speeds by 25% across ${region} corridors.`,
      region,
      speedMultiplier: 0.75,
      createdAtHours: state.simHours,
      expiresAtHours: state.simHours + 18,
    };
  }

  // 3. Port Congestion (if player operates coastal/port hubs or sea division)
  if (roll < 0.68 && (hasCoastalHub || state.international.unlockedModes.sea)) {
    const portCity = pick(ownedCities.filter((c) => c.isPort));
    const targetName = portCity?.name ?? 'Major Seaports';
    return {
      id: baseId,
      type: 'port_congestion',
      title: `Port Congestion · ${targetName}`,
      description: `Berth backlog slows maritime vessel speeds and adds turnaround pressure for 16h.`,
      region: portCity?.region,
      cityIds: portCity ? [portCity.id] : undefined,
      modeFilter: 'sea',
      speedMultiplier: 0.78,
      createdAtHours: state.simHours,
      expiresAtHours: state.simHours + 16,
    };
  }

  // 4. Airspace Hold (if player operates airport hubs or air division)
  if (roll < 0.80 && (hasAirportHub || state.international.unlockedModes.air)) {
    const airCity = pick(ownedCities.filter((c) => c.hasAirport));
    return {
      id: baseId,
      type: 'airspace_hold',
      title: `Airspace Hold · ${airCity?.airportCode ?? 'ATC'}`,
      description: `Weather rerouting slows air cargo departures by 20% for 12h.`,
      cityIds: airCity ? [airCity.id] : undefined,
      modeFilter: 'air',
      speedMultiplier: 0.80,
      createdAtHours: state.simHours,
      expiresAtHours: state.simHours + 12,
    };
  }

  // 5. International Border Customs Delay
  if (roll < 0.90 && hasIntl) {
    return {
      id: baseId,
      type: 'customs_delay',
      title: 'Border Customs Inspection',
      description: `Tightened clearance checks slow international shipments by 18% and raise fees briefly.`,
      speedMultiplier: 0.82,
      createdAtHours: state.simHours,
      expiresAtHours: state.simHours + 18,
    };
  }

  // 6. Fuel price revision / FASTag toll revision
  const up = Math.random() < 0.55;
  const deltaPct = up ? 6 : -5;
  return {
    id: baseId,
    type: 'fuel',
    title: up ? 'OMCs Hike Fuel Rates (+6%)' : 'Fuel Excise Cut (-5%)',
    description: up
      ? 'Diesel, marine fuel, and jet ATF ticked upward across national depots.'
      : 'Lower global crude eased diesel and aviation fuel rates temporarily.',
    fuelDeltaPct: deltaPct,
    createdAtHours: state.simHours,
    expiresAtHours: state.simHours + 30,
  };
}
