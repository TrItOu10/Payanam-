import { City, RegionName, TransportMode } from '../types/game';
import { CITIES as RAW_INDIAN_CITIES } from './indiaData';

const TIER1_GATEWAYS = new Set(['mumbai', 'delhi', 'chennai', 'bengaluru', 'kolkata', 'hyderabad']);
const INTL_AIRPORTS: Record<string, string> = {
  delhi: 'DEL',
  mumbai: 'BOM',
  chennai: 'MAA',
  bengaluru: 'BLR',
  hyderabad: 'HYD',
  kolkata: 'CCU',
  kochi: 'COK',
  ahmedabad: 'AMD',
  pune: 'PNQ',
  jaipur: 'JAI',
  lucknow: 'LKO',
  thiruvananthapuram: 'TRV',
  amritsar: 'ATQ',
  guwahati: 'GAU',
};
const DEEPWATER_PORTS = new Set([
  'mumbai',
  'navi_mumbai',
  'mundra',
  'gandhidham',
  'chennai',
  'ennore',
  'kochi',
  'visakhapatnam',
  'kolkata',
  'haldia',
  'paradip',
  'tuticorin',
  'mangaluru',
  'vasco',
  'vizhinjam',
]);
const BORDER_RAIL_HUBS = new Set([
  'siliguri',
  'guwahati',
  'howrah',
  'kolkata',
  'gorakhpur',
  'amritsar',
  'dimapur',
]);
const MOUNTAIN_CORRIDOR_STATES = new Set([
  'Himachal Pradesh',
  'Uttarakhand',
  'Jammu & Kashmir',
  'Ladakh',
  'Sikkim',
  'Arunachal Pradesh',
  'Nagaland',
  'Manipur',
  'Mizoram',
  'Meghalaya',
]);

// Enrich all 194 domestic Indian cities with full multi-modal & international gateway flags
export const INDIAN_CITIES: City[] = RAW_INDIAN_CITIES.map((raw) => {
  const c = raw as Partial<City> & {
    id: string;
    name: string;
    state: string;
    region: RegionName;
    tier: 1 | 2 | 3;
    lat: number;
    lon: number;
    industries: string[];
    demandScore: number;
    hubCostInr: number;
  };
  const railHub = Boolean(c.hasRailHub || c.railHub);
  const crossBorderRailLink = BORDER_RAIL_HUBS.has(c.id);
  const isIsland = c.region === 'Islands';
  const airportCode = INTL_AIRPORTS[c.id];
  const isInternationalAirport = Boolean(airportCode);
  const isDeepwaterPort = DEEPWATER_PORTS.has(c.id);
  const mountainCorridor = Boolean(c.ghat || MOUNTAIN_CORRIDOR_STATES.has(c.state));

  return {
    ...c,
    country: 'India',
    stateOrRegion: c.state,
    isInternational: false,
    isTier1Gateway: TIER1_GATEWAYS.has(c.id),
    hasRailHub: railHub,
    railHub,
    crossBorderRailLink,
    isBorderRailHub: crossBorderRailLink,
    isPort: Boolean(c.isPort),
    isDeepwaterPort,
    hasAirport: Boolean(c.hasAirport || isInternationalAirport),
    isInternationalAirport,
    airportCode,
    mountainCorridor,
    isIsland,
  };
});

// 26 Major International Trade Hubs (Air Cargo, Maritime Ports, Cross-Border Rail)
export const INTERNATIONAL_CITIES: City[] = [
  // Middle East
  { id: 'dubai', name: 'Dubai (Jebel Ali)', country: 'UAE', state: 'UAE', stateOrRegion: 'Middle East', region: 'Middle East', tier: 1, lat: 25.2048, lon: 55.2708, industries: ['Global Re-Export', 'Air Cargo', 'Gold & Tech'], demandScore: 98, hubCostInr: 42000000, isInternational: true, coastal: true, hasAirport: true, isInternationalAirport: true, airportCode: 'DXB', isPort: true, isDeepwaterPort: true },
  { id: 'doha', name: 'Doha', country: 'Qatar', state: 'Qatar', stateOrRegion: 'Middle East', region: 'Middle East', tier: 2, lat: 25.2854, lon: 51.5310, industries: ['LNG & Energy', 'Air Transit', 'Pharma'], demandScore: 86, hubCostInr: 34000000, isInternational: true, coastal: true, hasAirport: true, isInternationalAirport: true, airportCode: 'DOH', isPort: true },

  // South Asia Cross-Border & Maritime Neighbors
  { id: 'colombo', name: 'Colombo', country: 'Sri Lanka', state: 'Sri Lanka', stateOrRegion: 'South Asia', region: 'Asia-Pacific', tier: 2, lat: 6.9271, lon: 79.8612, industries: ['Transshipment Port', 'Tea & Apparel', 'Marine'], demandScore: 84, hubCostInr: 24000000, isInternational: true, coastal: true, isIsland: true, hasAirport: true, isInternationalAirport: true, airportCode: 'CMB', isPort: true, isDeepwaterPort: true },
  { id: 'dhaka', name: 'Dhaka', country: 'Bangladesh', state: 'Bangladesh', stateOrRegion: 'South Asia', region: 'Asia-Pacific', tier: 2, lat: 23.8103, lon: 90.4125, industries: ['RMG Apparel', 'Jute', 'Cross-Border Rail'], demandScore: 82, hubCostInr: 21000000, isInternational: true, hasRailHub: true, railHub: true, crossBorderRailLink: true, hasAirport: true, isInternationalAirport: true, airportCode: 'DAC' },
  { id: 'birgunj', name: 'Birgunj (Nepal ICD)', country: 'Nepal', state: 'Nepal', stateOrRegion: 'South Asia', region: 'Asia-Pacific', tier: 3, lat: 27.0104, lon: 84.8774, industries: ['Indo-Nepal Rail ICD', 'FMCG', 'Steel'], demandScore: 70, hubCostInr: 18000000, isInternational: true, mountainCorridor: true, hasRailHub: true, railHub: true, crossBorderRailLink: true },
  { id: 'phuentsholing', name: 'Phuentsholing', country: 'Bhutan', state: 'Bhutan', stateOrRegion: 'South Asia', region: 'Asia-Pacific', tier: 3, lat: 26.8516, lon: 89.3884, industries: ['Hydro Equipment', 'Agro Trade', 'Border Rail'], demandScore: 62, hubCostInr: 16500000, isInternational: true, mountainCorridor: true, hasRailHub: true, railHub: true, crossBorderRailLink: true },

  // Asia-Pacific & East Asia
  { id: 'singapore', name: 'Singapore', country: 'Singapore', state: 'Singapore', stateOrRegion: 'Southeast Asia', region: 'Asia-Pacific', tier: 1, lat: 1.3521, lon: 103.8198, industries: ['PSA Mega Port', 'Semiconductors', 'Aviation'], demandScore: 100, hubCostInr: 48000000, isInternational: true, coastal: true, isIsland: true, hasAirport: true, isInternationalAirport: true, airportCode: 'SIN', isPort: true, isDeepwaterPort: true },
  { id: 'port_klang', name: 'Port Klang', country: 'Malaysia', state: 'Malaysia', stateOrRegion: 'Southeast Asia', region: 'Asia-Pacific', tier: 2, lat: 3.0005, lon: 101.3928, industries: ['Palm Oil', 'Containers', 'Electronics'], demandScore: 84, hubCostInr: 29000000, isInternational: true, coastal: true, isPort: true, isDeepwaterPort: true },
  { id: 'kuala_lumpur', name: 'Kuala Lumpur', country: 'Malaysia', state: 'Malaysia', stateOrRegion: 'Southeast Asia', region: 'Asia-Pacific', tier: 2, lat: 3.1390, lon: 101.6869, industries: ['Tech Assembly', 'Air Freight', 'Retail'], demandScore: 86, hubCostInr: 31000000, isInternational: true, hasAirport: true, isInternationalAirport: true, airportCode: 'KUL' },
  { id: 'bangkok', name: 'Bangkok', country: 'Thailand', state: 'Thailand', stateOrRegion: 'Southeast Asia', region: 'Asia-Pacific', tier: 2, lat: 13.7563, lon: 100.5018, industries: ['Auto Parts', 'Perishables', 'E-Commerce'], demandScore: 87, hubCostInr: 30000000, isInternational: true, coastal: true, hasAirport: true, isInternationalAirport: true, airportCode: 'BKK', isPort: true },
  { id: 'hong_kong', name: 'Hong Kong', country: 'China SAR', state: 'Hong Kong', stateOrRegion: 'East Asia', region: 'Asia-Pacific', tier: 1, lat: 22.3193, lon: 114.1694, industries: ['Global Air Cargo', 'Electronics', 'Finance'], demandScore: 98, hubCostInr: 52000000, isInternational: true, coastal: true, hasAirport: true, isInternationalAirport: true, airportCode: 'HKG', isPort: true, isDeepwaterPort: true },
  { id: 'shanghai', name: 'Shanghai', country: 'China', state: 'China', stateOrRegion: 'East Asia', region: 'Asia-Pacific', tier: 1, lat: 31.2304, lon: 121.4737, industries: ['Yangshan Mega Port', 'Machinery', 'EV Tech'], demandScore: 100, hubCostInr: 50000000, isInternational: true, coastal: true, hasRailHub: true, railHub: true, hasAirport: true, isInternationalAirport: true, airportCode: 'PVG', isPort: true, isDeepwaterPort: true },
  { id: 'busan', name: 'Busan', country: 'South Korea', state: 'South Korea', stateOrRegion: 'East Asia', region: 'Asia-Pacific', tier: 2, lat: 35.1796, lon: 129.0756, industries: ['Trans-Pacific Port', 'Ship Parts', 'Auto'], demandScore: 89, hubCostInr: 38000000, isInternational: true, coastal: true, isPort: true, isDeepwaterPort: true },
  { id: 'tokyo', name: 'Tokyo (Narita)', country: 'Japan', state: 'Japan', stateOrRegion: 'East Asia', region: 'Asia-Pacific', tier: 1, lat: 35.6762, lon: 139.6503, industries: ['Precision Robotics', 'Auto', 'Air Express'], demandScore: 96, hubCostInr: 54000000, isInternational: true, coastal: true, isIsland: true, hasAirport: true, isInternationalAirport: true, airportCode: 'NRT', isPort: true, isDeepwaterPort: true },
  { id: 'sydney', name: 'Sydney', country: 'Australia', state: 'Australia', stateOrRegion: 'Oceania', region: 'Asia-Pacific', tier: 2, lat: -33.8688, lon: 151.2093, industries: ['Pharma', 'Machinery', 'Pacific Air Hub'], demandScore: 84, hubCostInr: 44000000, isInternational: true, coastal: true, isIsland: true, hasAirport: true, isInternationalAirport: true, airportCode: 'SYD', isPort: true, isDeepwaterPort: true },

  // Europe
  { id: 'frankfurt', name: 'Frankfurt', country: 'Germany', state: 'Germany', stateOrRegion: 'Europe', region: 'Europe', tier: 1, lat: 50.1109, lon: 8.6821, industries: ['EU Air Cargo Hub', 'Auto', 'Chemicals'], demandScore: 96, hubCostInr: 52000000, isInternational: true, hasRailHub: true, railHub: true, hasAirport: true, isInternationalAirport: true, airportCode: 'FRA' },
  { id: 'london', name: 'London (Heathrow)', country: 'United Kingdom', state: 'UK', stateOrRegion: 'Europe', region: 'Europe', tier: 1, lat: 51.5072, lon: -0.1276, industries: ['Pharma', 'High-Value Retail', 'Air Hub'], demandScore: 95, hubCostInr: 58000000, isInternational: true, isIsland: true, hasAirport: true, isInternationalAirport: true, airportCode: 'LHR' },
  { id: 'amsterdam', name: 'Amsterdam (Schiphol)', country: 'Netherlands', state: 'Netherlands', stateOrRegion: 'Europe', region: 'Europe', tier: 1, lat: 52.3676, lon: 4.9041, industries: ['Floriculture', 'Semiconductors', 'Air Cargo'], demandScore: 92, hubCostInr: 48000000, isInternational: true, coastal: true, hasAirport: true, isInternationalAirport: true, airportCode: 'AMS' },
  { id: 'rotterdam', name: 'Rotterdam', country: 'Netherlands', state: 'Netherlands', stateOrRegion: 'Europe', region: 'Europe', tier: 1, lat: 51.9244, lon: 4.4777, industries: ['Europort Containers', 'Energy', 'Chemicals'], demandScore: 96, hubCostInr: 46000000, isInternational: true, coastal: true, isPort: true, isDeepwaterPort: true },
  { id: 'antwerp', name: 'Antwerp', country: 'Belgium', state: 'Belgium', stateOrRegion: 'Europe', region: 'Europe', tier: 2, lat: 51.2194, lon: 4.4025, industries: ['Diamonds & Chem', 'Deepsea Port', 'Steel'], demandScore: 86, hubCostInr: 39000000, isInternational: true, coastal: true, isPort: true, isDeepwaterPort: true },
  { id: 'hamburg', name: 'Hamburg', country: 'Germany', state: 'Germany', stateOrRegion: 'Europe', region: 'Europe', tier: 2, lat: 53.5511, lon: 9.9937, industries: ['Industrial Machinery', 'Port TEU', 'Rail'], demandScore: 88, hubCostInr: 42000000, isInternational: true, coastal: true, hasRailHub: true, railHub: true, isPort: true, isDeepwaterPort: true },

  // Americas
  { id: 'new_york', name: 'New York (JFK)', country: 'USA', state: 'USA', stateOrRegion: 'North America', region: 'Americas', tier: 1, lat: 40.7128, lon: -74.0060, industries: ['Pharma', 'Apparel', 'Express Air Cargo'], demandScore: 99, hubCostInr: 62000000, isInternational: true, coastal: true, hasAirport: true, isInternationalAirport: true, airportCode: 'JFK', isPort: true, isDeepwaterPort: true },
  { id: 'chicago', name: 'Chicago (O’Hare)', country: 'USA', state: 'USA', stateOrRegion: 'North America', region: 'Americas', tier: 1, lat: 41.8781, lon: -87.6298, industries: ['Midwest Intermodal', 'Machinery', 'Air'], demandScore: 94, hubCostInr: 50000000, isInternational: true, hasRailHub: true, railHub: true, hasAirport: true, isInternationalAirport: true, airportCode: 'ORD' },
  { id: 'los_angeles', name: 'Los Angeles (LAX)', country: 'USA', state: 'USA', stateOrRegion: 'North America', region: 'Americas', tier: 1, lat: 34.0522, lon: -118.2437, industries: ['Trans-Pacific Port', 'Electronics', 'Retail'], demandScore: 97, hubCostInr: 56000000, isInternational: true, coastal: true, hasAirport: true, isInternationalAirport: true, airportCode: 'LAX', isPort: true, isDeepwaterPort: true },

  // Africa
  { id: 'durban', name: 'Durban', country: 'South Africa', state: 'South Africa', stateOrRegion: 'Southern Africa', region: 'Africa', tier: 2, lat: -29.8587, lon: 31.0218, industries: ['Minerals', 'Auto Parts', 'Indian Ocean Port'], demandScore: 81, hubCostInr: 31000000, isInternational: true, coastal: true, isPort: true, isDeepwaterPort: true, hasAirport: true, isInternationalAirport: true, airportCode: 'DUR' },
  { id: 'mombasa', name: 'Mombasa', country: 'Kenya', state: 'Kenya', stateOrRegion: 'East Africa', region: 'Africa', tier: 2, lat: -4.0435, lon: 39.6682, industries: ['Tea & Coffee', 'East Africa Port', 'Containers'], demandScore: 80, hubCostInr: 26000000, isInternational: true, coastal: true, isPort: true, isDeepwaterPort: true, hasAirport: true, isInternationalAirport: true, airportCode: 'MBA' },

  // Expanded Middle East, South/SE Asia, Europe & Americas Hubs
  { id: 'riyadh', name: 'Riyadh', country: 'Saudi Arabia', state: 'Saudi Arabia', stateOrRegion: 'Middle East', region: 'Middle East', tier: 1, lat: 24.7136, lon: 46.6753, industries: ['Air Cargo', 'Infra Materials', 'Consumer Tech'], demandScore: 90, hubCostInr: 36000000, isInternational: true, hasAirport: true, isInternationalAirport: true, airportCode: 'RUH' },
  { id: 'salalah', name: 'Salalah', country: 'Oman', state: 'Oman', stateOrRegion: 'Middle East', region: 'Middle East', tier: 2, lat: 17.0151, lon: 54.0924, industries: ['Transshipment Port', 'Petrochem', 'Arabian Sea'], demandScore: 84, hubCostInr: 28000000, isInternational: true, coastal: true, isPort: true, isDeepwaterPort: true },
  { id: 'jeddah', name: 'Jeddah', country: 'Saudi Arabia', state: 'Saudi Arabia', stateOrRegion: 'Middle East', region: 'Middle East', tier: 2, lat: 21.4858, lon: 39.1925, industries: ['Red Sea Port', 'FMCG', 'Air Freight'], demandScore: 87, hubCostInr: 33000000, isInternational: true, coastal: true, isPort: true, isDeepwaterPort: true, hasAirport: true, isInternationalAirport: true, airportCode: 'JED' },
  { id: 'chattogram', name: 'Chattogram', country: 'Bangladesh', state: 'Bangladesh', stateOrRegion: 'South Asia', region: 'Asia-Pacific', tier: 2, lat: 22.3569, lon: 91.7832, industries: ['Bay of Bengal Port', 'Apparel', 'Containers'], demandScore: 82, hubCostInr: 22000000, isInternational: true, coastal: true, isPort: true, isDeepwaterPort: true, hasRailHub: true, railHub: true, crossBorderRailLink: true },
  { id: 'kathmandu', name: 'Kathmandu', country: 'Nepal', state: 'Nepal', stateOrRegion: 'South Asia', region: 'Asia-Pacific', tier: 2, lat: 27.7172, lon: 85.3240, industries: ['Air Express', 'Tourism', 'Highland Cargo'], demandScore: 76, hubCostInr: 20000000, isInternational: true, mountainCorridor: true, hasAirport: true, isInternationalAirport: true, airportCode: 'KTM' },
  { id: 'jakarta', name: 'Jakarta (Tanjung Priok)', country: 'Indonesia', state: 'Indonesia', stateOrRegion: 'Southeast Asia', region: 'Asia-Pacific', tier: 1, lat: -6.2088, lon: 106.8456, industries: ['Palm Oil', 'Archipelago Port', 'Electronics'], demandScore: 91, hubCostInr: 35000000, isInternational: true, coastal: true, isIsland: true, isPort: true, isDeepwaterPort: true, hasAirport: true, isInternationalAirport: true, airportCode: 'CGK' },
  { id: 'ho_chi_minh', name: 'Ho Chi Minh City', country: 'Vietnam', state: 'Vietnam', stateOrRegion: 'Southeast Asia', region: 'Asia-Pacific', tier: 1, lat: 10.8231, lon: 106.6297, industries: ['Electronics Mfg', 'Apparel', 'Container Port'], demandScore: 92, hubCostInr: 33000000, isInternational: true, coastal: true, isPort: true, isDeepwaterPort: true, hasAirport: true, isInternationalAirport: true, airportCode: 'SGN' },
  { id: 'marseille', name: 'Marseille', country: 'France', state: 'France', stateOrRegion: 'Europe', region: 'Europe', tier: 2, lat: 43.2965, lon: 5.3698, industries: ['Med Deepwater Port', 'Petrochem', 'Intermodal'], demandScore: 85, hubCostInr: 40000000, isInternational: true, coastal: true, isPort: true, isDeepwaterPort: true, hasRailHub: true, railHub: true },
  { id: 'milan', name: 'Milan (Malpensa)', country: 'Italy', state: 'Italy', stateOrRegion: 'Europe', region: 'Europe', tier: 1, lat: 45.4642, lon: 9.1900, industries: ['Fashion & Retail', 'Machinery', 'Air Cargo'], demandScore: 91, hubCostInr: 44000000, isInternational: true, hasRailHub: true, railHub: true, hasAirport: true, isInternationalAirport: true, airportCode: 'MXP' },
  { id: 'savannah', name: 'Savannah', country: 'USA', state: 'USA', stateOrRegion: 'North America', region: 'Americas', tier: 2, lat: 32.0809, lon: -81.0912, industries: ['US East Coast Port', 'Containers', 'Auto'], demandScore: 88, hubCostInr: 46000000, isInternational: true, coastal: true, isPort: true, isDeepwaterPort: true },
  { id: 'sao_paulo', name: 'São Paulo (GRU)', country: 'Brazil', state: 'Brazil', stateOrRegion: 'South America', region: 'Americas', tier: 1, lat: -23.5505, lon: -46.6333, industries: ['Pharma', 'Auto Parts', 'LatAm Air Hub'], demandScore: 89, hubCostInr: 42000000, isInternational: true, hasAirport: true, isInternationalAirport: true, airportCode: 'GRU' },
];

export const CITIES: City[] = [...INDIAN_CITIES, ...INTERNATIONAL_CITIES];

export const CITY_MAP: Record<string, City> = Object.fromEntries(CITIES.map((c) => [c.id, c]));

export const DOMESTIC_REGION_ORDER: RegionName[] = [
  'South',
  'West',
  'North',
  'Central',
  'East',
  'Northeast',
  'Islands',
];

export const ALL_REGION_ORDER: RegionName[] = [
  ...DOMESTIC_REGION_ORDER,
  'Middle East',
  'Asia-Pacific',
  'Europe',
  'Americas',
  'Africa',
];

export function getIndianCitiesGroupedByState(): { state: string; region: RegionName; cities: City[] }[] {
  const map = new Map<string, { state: string; region: RegionName; cities: City[] }>();
  for (const city of INDIAN_CITIES) {
    if (!map.has(city.state)) {
      map.set(city.state, { state: city.state, region: city.region, cities: [] });
    }
    map.get(city.state)!.cities.push(city);
  }
  return Array.from(map.values()).sort((a, b) => a.state.localeCompare(b.state));
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLon / 2);
  const h = s1 * s1 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * s2 * s2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Generates realistic maritime sea-lane waypoints so vessels curve around the Indian peninsula,
 * Sri Lanka, Arabian Sea, Suez Canal, Strait of Malacca, or Cape of Good Hope instead of crossing land.
 */
export function getSeaLaneWaypoints(fromCityId: string, toCityId: string): [number, number][] {
  const a = CITY_MAP[fromCityId];
  const b = CITY_MAP[toCityId];
  if (!a || !b) return [];

  const isEastCoastIndia = (c: City) => !c.isInternational && c.lon >= 77.6 && c.id !== 'kavaratti';
  const isWestCoastIndia = (c: City) => !c.isInternational && c.lon < 77.6 && c.id !== 'port_blair';
  const isEuropePort = (c: City) => c.region === 'Europe';
  const isGulfPort = (c: City) => c.region === 'Middle East';
  const isEastAsiaPort = (c: City) =>
    ['singapore', 'port_klang', 'bangkok', 'hong_kong', 'shanghai', 'busan', 'tokyo', 'sydney', 'jakarta', 'ho_chi_minh'].includes(c.id);
  const isAmericasPort = (c: City) => c.region === 'Americas';
  const isSouthAfrica = (c: City) => c.id === 'durban' || c.id === 'mombasa';

  const pts: [number, number][] = [[a.lat, a.lon]];

  // Domestic rounding Cape Comorin between West & East coast of India
  if (
    (isWestCoastIndia(a) && isEastCoastIndia(b)) ||
    (isEastCoastIndia(a) && isWestCoastIndia(b))
  ) {
    const forward = isWestCoastIndia(a);
    const cape: [number, number][] = [
      [8.2, 76.0],
      [6.2, 78.2],
      [6.5, 81.8],
    ];
    pts.push(...(forward ? cape : [...cape].reverse()));
  }
  // Domestic Arabian Sea coastal curve (Kutch to South)
  else if (isWestCoastIndia(a) && isWestCoastIndia(b) && Math.abs(a.lat - b.lat) > 5) {
    const midLat = (a.lat + b.lat) / 2;
    const midLon = Math.min(a.lon, b.lon) - 1.5;
    pts.push([midLat, Math.max(67.2, midLon)]);
  }
  // Domestic Bay of Bengal curve
  else if (isEastCoastIndia(a) && isEastCoastIndia(b) && Math.abs(a.lat - b.lat) > 5) {
    const midLat = (a.lat + b.lat) / 2;
    const midLon = Math.max(a.lon, b.lon) + 1.4;
    pts.push([midLat, Math.min(91.8, midLon)]);
  }

  // International routes via major maritime choke points
  const cross = (fn1: (c: City) => boolean, fn2: (c: City) => boolean) =>
    (fn1(a) && fn2(b)) || (fn1(b) && fn2(a));

  if (cross((c) => !c.isInternational, isEuropePort)) {
    const forward = !a.isInternational;
    const route: [number, number][] = [
      ...(isEastCoastIndia(forward ? a : b) ? [[5.9, 80.5] as [number, number]] : []),
      [14.2, 64.5],
      [12.6, 43.3], // Bab-el-Mandeb
      [21.0, 38.2], // Red Sea
      [30.0, 32.5], // Suez Canal
      [35.2, 18.0], // Med
      [36.0, -5.6], // Gibraltar
      [44.5, -9.5], // Biscay
      [50.2, -2.5], // English Channel
    ];
    pts.push(...(forward ? route : [...route].reverse()));
  } else if (cross((c) => !c.isInternational, isGulfPort)) {
    const forward = !a.isInternational;
    const route: [number, number][] = [
      ...(isEastCoastIndia(forward ? a : b) ? [[5.8, 80.2] as [number, number], [8.5, 74.5] as [number, number]] : []),
      [20.5, 65.5],
      [24.5, 59.8], // Gulf of Oman
      [26.2, 56.3], // Strait of Hormuz
    ];
    pts.push(...(forward ? route : [...route].reverse()));
  } else if (cross((c) => !c.isInternational, isEastAsiaPort)) {
    const forward = !a.isInternational;
    const target = forward ? b : a;
    const route: [number, number][] = [
      ...(isWestCoastIndia(forward ? a : b) ? [[5.9, 79.5] as [number, number]] : []),
      [6.2, 95.8], // Andaman entry
      [2.6, 101.0], // Malacca Strait
      ...(target.id === 'hong_kong' || target.id === 'shanghai' || target.id === 'busan' || target.id === 'tokyo' || target.id === 'ho_chi_minh'
        ? [[12.5, 112.5] as [number, number], ...(target.id !== 'ho_chi_minh' ? [[22.5, 118.2] as [number, number]] : [])]
        : []),
      ...(target.id === 'sydney'
        ? [[-6.0, 105.5] as [number, number], [-24.0, 110.5] as [number, number], [-38.5, 140.0] as [number, number]]
        : []),
    ];
    pts.push(...(forward ? route : [...route].reverse()));
  } else if (cross((c) => !c.isInternational, isSouthAfrica)) {
    const forward = !a.isInternational;
    const route: [number, number][] = [
      ...(isEastCoastIndia(forward ? a : b) ? [[5.8, 80.0] as [number, number]] : []),
      [-5.5, 61.0],
      [-21.5, 48.0],
    ];
    pts.push(...(forward ? route : [...route].reverse()));
  } else if (cross((c) => !c.isInternational, isAmericasPort)) {
    const forward = !a.isInternational;
    const target = forward ? b : a;
    const route: [number, number][] =
      target.id === 'los_angeles'
        ? [
            ...(isWestCoastIndia(forward ? a : b) ? [[5.9, 79.5] as [number, number]] : []),
            [2.6, 101.0],
            [18.5, 128.0],
            [32.5, 170.0],
            [35.0, -145.0],
          ]
        : [
            ...(isEastCoastIndia(forward ? a : b) ? [[5.9, 80.2] as [number, number]] : []),
            [12.6, 43.3],
            [30.0, 32.5],
            [36.0, -5.6],
            [38.5, -42.0],
          ];
    pts.push(...(forward ? route : [...route].reverse()));
  }

  pts.push([b.lat, b.lon]);
  return pts;
}

/**
 * Terrain- & corridor-adjusted distance (never raw straight-line for ground/sea trips).
 * - Plains/highways: 1.15x–1.20x
 * - Ghat / mountain corridors (HP, UK, J&K, Ladakh, Northeast, Western Ghats): 1.30x–1.45x
 * - Sea routes: polyline sum across realistic sea-lane waypoints (minimum 1.38x)
 * - Rail: 1.16x–1.26x depending on terrain
 * - Air: 1.03x great-circle
 */
export function calculateTerrainDistanceKm(
  fromCityId: string,
  toCityId: string,
  mode: TransportMode = 'road'
): { distanceKm: number; terrainFactor: number; waypoints?: [number, number][] } {
  const a = CITY_MAP[fromCityId];
  const b = CITY_MAP[toCityId];
  if (!a || !b || a.id === b.id) return { distanceKm: 0, terrainFactor: 1 };

  const gc = haversineKm(a.lat, a.lon, b.lat, b.lon);

  if (mode === 'air') {
    return { distanceKm: Math.max(120, Math.round(gc * 1.03)), terrainFactor: 1.03 };
  }

  if (mode === 'sea') {
    const waypoints = getSeaLaneWaypoints(fromCityId, toCityId);
    let polyKm = 0;
    for (let i = 0; i < waypoints.length - 1; i++) {
      polyKm += haversineKm(waypoints[i][0], waypoints[i][1], waypoints[i + 1][0], waypoints[i + 1][1]);
    }
    const seaKm = Math.max(160, Math.round(Math.max(polyKm * 1.04, gc * 1.32)));
    return { distanceKm: seaKm, terrainFactor: Number((seaKm / Math.max(1, gc)).toFixed(2)), waypoints };
  }

  if (mode === 'rail') {
    const mountain = Boolean(a.mountainCorridor || b.mountainCorridor);
    const factor = mountain ? 1.28 : 1.16;
    return { distanceKm: Math.max(80, Math.round(gc * factor)), terrainFactor: factor };
  }

  // Road terrain multiplier
  let factor = 1.15;
  if (a.state === 'Ladakh' || b.state === 'Ladakh' || a.region === 'Northeast' || b.region === 'Northeast') {
    factor = 1.44;
  } else if (
    ['Himachal Pradesh', 'Uttarakhand', 'Jammu & Kashmir', 'Sikkim'].includes(a.state) ||
    ['Himachal Pradesh', 'Uttarakhand', 'Jammu & Kashmir', 'Sikkim'].includes(b.state)
  ) {
    factor = 1.38;
  } else if (a.ghat || b.ghat) {
    factor = 1.31;
  } else if (a.tier === 1 && b.tier === 1) {
    factor = 1.15; // Expressways / Golden Quad
  } else {
    factor = 1.19;
  }

  return { distanceKm: Math.max(15, Math.round(gc * factor)), terrainFactor: factor };
}

export function calculateRoadDistanceKm(
  fromCityId: string,
  toCityId: string,
  mode: TransportMode = 'road'
): number {
  return calculateTerrainDistanceKm(fromCityId, toCityId, mode).distanceKm;
}

export function getCorridorHighway(fromCityId: string, toCityId: string, mode: TransportMode = 'road'): string {
  const a = CITY_MAP[fromCityId];
  const b = CITY_MAP[toCityId];
  if (!a || !b) return 'Corridor';
  const intl = Boolean(a.isInternational || b.isInternational);

  if (mode === 'air') {
    return intl ? `Global Airway (${a.airportCode ?? a.name.slice(0, 3).toUpperCase()}–${b.airportCode ?? b.name.slice(0, 3).toUpperCase()})` : 'DGCA Air Corridor';
  }
  if (mode === 'sea') {
    if (intl) {
      if (a.region === 'Europe' || b.region === 'Europe') return 'Suez–Europe Liner';
      if (a.region === 'Middle East' || b.region === 'Middle East') return 'Arabian–Gulf Sea Lane';
      if (a.region === 'Americas' || b.region === 'Americas') return 'Trans-Oceanic Container Line';
      if (a.id === 'durban' || b.id === 'durban') return 'Indian Ocean Cape Route';
      return 'Malacca–Pacific Sea Lane';
    }
    if (a.lon < 76 && b.lon < 76) return 'Arabian Sea Coastal';
    if (a.lon >= 76 && b.lon >= 76) return 'Bay of Bengal Line';
    return 'Cape Comorin Sea Route';
  }
  if (mode === 'rail') {
    if (intl) return 'Cross-Border Rail Corridor';
    if ((a.region === 'West' && b.region === 'North') || (a.region === 'North' && b.region === 'West')) return 'WDFC Freight Line';
    if ((a.region === 'East' && b.region === 'North') || (a.region === 'North' && b.region === 'East')) return 'EDFC Freight Line';
    return 'IR Broad-Gauge Trunk';
  }

  const pair = new Set([a.id, b.id]);
  if (pair.has('mumbai') && pair.has('pune')) return 'Mumbai–Pune Expressway';
  if (pair.has('delhi') && pair.has('agra')) return 'Yamuna Expressway';
  if (pair.has('delhi') && pair.has('lucknow')) return 'Agra–Lucknow Exp.';
  if (pair.has('chennai') && pair.has('avadi')) return 'NH-48 / CTH Road';
  if (pair.has('chennai') && pair.has('sriperumbudur')) return 'NH-48 Industrial Belt';
  if (pair.has('chennai') && pair.has('bengaluru')) return 'NH-48 (Chennai–Blr)';
  if (pair.has('chennai') && pair.has('puducherry')) return 'ECR (East Coast Road)';
  if (pair.has('chennai') && pair.has('vellore')) return 'NH-48';
  if (pair.has('coimbatore') && pair.has('tiruppur')) return 'NH-544';
  if (pair.has('coimbatore') && pair.has('salem')) return 'NH-544';
  if (pair.has('delhi') && pair.has('noida')) return 'DND Flyway';
  if (pair.has('delhi') && pair.has('gurugram')) return 'NH-48 / Dwarka Exp.';
  if (pair.has('bengaluru') && pair.has('mysuru')) return 'NH-275 Expressway';
  if (pair.has('ahmedabad') && pair.has('vadodara')) return 'NE-1 Expressway';
  if (pair.has('mumbai') && pair.has('nagpur')) return 'Samruddhi Mahamarg';
  if (pair.has('mumbai') && pair.has('delhi')) return 'NE-4 Delhi–Mumbai Exp.';

  const avgLon = (a.lon + b.lon) / 2;
  const dLat = Math.abs(a.lat - b.lat);
  const dLon = Math.abs(a.lon - b.lon);

  if (dLat > dLon * 1.15) {
    if (avgLon < 75.2) return 'NH-66 (West Coast)';
    if (avgLon < 80.2) return 'NH-44 (North–South)';
    return 'NH-16 (East Coast)';
  }
  if (dLon > dLat * 1.15) {
    if ((a.lat + b.lat) / 2 > 24.5) return 'NH-27 (East–West)';
    if ((a.lat + b.lat) / 2 > 18.5) return 'NH-53 (Central)';
    return 'NH-48 / NH-65';
  }
  if (a.region === 'Northeast' || b.region === 'Northeast') return 'NH-27 (Assam Corridor)';
  return 'NH-44 / NH-48';
}

export function getModeAvailabilityError(fromCityId: string, toCityId: string, mode: TransportMode): string | null {
  const a = CITY_MAP[fromCityId];
  const b = CITY_MAP[toCityId];
  if (!a || !b) return 'Invalid city';
  if (mode === 'road') {
    if (a.isIsland || b.isIsland) {
      return 'Islands are not road-connected — use Sea or Air.';
    }
    if (a.isInternational || b.isInternational) {
      return 'Road transport is domestic only inside India.';
    }
  }
  if (mode === 'rail') {
    if (!a.railHub || !b.railHub) return 'Both cities must be Rail Hubs.';
    if ((a.isInternational || b.isInternational) && (!a.crossBorderRailLink || !b.crossBorderRailLink)) {
      return 'Cross-border rail requires linked border hubs.';
    }
  }
  if (mode === 'sea' && (!a.isPort || !b.isPort)) {
    return 'Both cities must be Sea Ports.';
  }
  if (mode === 'air') {
    if (!a.hasAirport || !b.hasAirport) return 'Both cities must have Cargo Airports.';
    if ((a.isInternational || b.isInternational) && (!a.isInternationalAirport || !b.isInternationalAirport)) {
      return 'International air cargo requires International Airports.';
    }
  }
  return null;
}

export const CROSS_BORDER_RAIL_LINKS: [string, string][] = [
  ['kolkata', 'dhaka'],
  ['siliguri', 'birgunj'],
  ['gorakhpur', 'birgunj'],
  ['siliguri', 'phuentsholing'],
  ['guwahati', 'phuentsholing'],
  ['howrah', 'dhaka'],
];

export {
  BACKDROP_HIGHWAYS,
  DRIVER_NAMES,
  STATE_RTO_PREFIX,
  REGION_CENTROIDS,
  INDIA_MAINLAND_COORDS,
  SRI_LANKA_COORDS,
  ANDAMAN_COORDS,
  LAKSHADWEEP_ISLANDS,
} from './indiaData';
