import { VehicleCatalogItem, VehicleCategory } from '../types/game';
import {
  CATEGORY_META_MAP,
  VEHICLE_CATALOG as BASE_CATALOG,
  VEHICLE_CATEGORIES,
  getCompanyLevel,
  isCategoryUnlocked,
} from './vehiclesData';

const ENRICHED_BASE: VehicleCatalogItem[] = BASE_CATALOG.map((item) => {
  if (item.id === 'boeing-777f-widebody') {
    return {
      ...item,
      rangeKm: 9200,
      volumetricCapacityCbm: 650,
      handlingFeeInr: 145000,
      isInternational: true,
      isLongHaulJet: true,
    };
  }
  if (item.mode === 'air') {
    return {
      ...item,
      rangeKm: item.id === 'boeing-737f-freighter' ? 3700 : 1500,
      volumetricCapacityCbm: item.id === 'boeing-737f-freighter' ? 185 : 75,
      handlingFeeInr: item.id === 'boeing-737f-freighter' ? 68000 : 32000,
    };
  }
  if (item.mode === 'sea') {
    return {
      ...item,
      rangeKm: 4200,
      handlingFeeInr: item.id === 'coastal-bulk-carrier' ? 88000 : item.id === 'feeder-container-vessel' ? 62000 : 38000,
    };
  }
  if (item.mode === 'rail') {
    return {
      ...item,
      rangeKm: 3200,
      handlingFeeInr: item.id === 'concor-freight-rake' ? 28000 : 18000,
    };
  }
  if (item.id === 'mahindra-treo-zor') {
    return {
      ...item,
      isEv: true,
      batteryRangeKm: 130,
      chargeHoursBase: 2.2,
    };
  }
  return item;
});

const EV_ADDITIONS: VehicleCatalogItem[] = [
  {
    id: 'tata-ace-ev',
    name: 'Tata Ace EV (Chota Hathi Electric)',
    brand: 'Tata Motors',
    category: 'mini',
    mode: 'road',
    priceInr: 890000,
    capacityKg: 650,
    capacityPax: 0,
    fuelType: 'ev',
    mileage: 9.2,
    speedKmh: 58,
    dailyMaintenanceInr: 110,
    dailyDriverSalaryInr: 520,
    shortDesc: 'Zero-emission mini truck immune to diesel spikes. Ideal for Tier 3 hub feeders.',
    unlockLevel: 1,
    unlockNetWorthInr: 0,
    isEv: true,
    batteryRangeKm: 154,
    chargeHoursBase: 2.4,
  },
  {
    id: 'euler-hiload-ev',
    name: 'Euler HiLoad EV',
    brand: 'Euler Motors',
    category: 'mini',
    mode: 'road',
    priceInr: 420000,
    capacityKg: 688,
    capacityPax: 0,
    fuelType: 'ev',
    mileage: 10.6,
    speedKmh: 46,
    dailyMaintenanceInr: 95,
    dailyDriverSalaryInr: 470,
    shortDesc: 'Heavy-duty electric 3-wheeler with rapid charging & strong urban gradeability.',
    unlockLevel: 1,
    unlockNetWorthInr: 0,
    isEv: true,
    batteryRangeKm: 170,
    chargeHoursBase: 1.9,
  },
  {
    id: 'tata-ultra-ev',
    name: 'Tata Ultra T.7 Electric LCV',
    brand: 'Tata Motors',
    category: 'lcv',
    mode: 'road',
    priceInr: 2250000,
    capacityKg: 3800,
    capacityPax: 0,
    fuelType: 'ev',
    mileage: 5.8,
    speedKmh: 68,
    dailyMaintenanceInr: 240,
    dailyDriverSalaryInr: 760,
    shortDesc: 'Regional zero-emission box truck earning carbon credits & green corporate contracts.',
    unlockLevel: 2,
    unlockNetWorthInr: 1500000,
    isEv: true,
    batteryRangeKm: 240,
    chargeHoursBase: 3.1,
  },
  {
    id: 'switch-electric-bus',
    name: 'Switch EiV 12 Electric Coach',
    brand: 'Switch Mobility',
    category: 'bus',
    mode: 'road',
    priceInr: 9800000,
    capacityKg: 0,
    capacityPax: 40,
    fuelType: 'ev',
    mileage: 3.6,
    speedKmh: 76,
    dailyMaintenanceInr: 680,
    dailyDriverSalaryInr: 1200,
    shortDesc: 'Whisper-quiet AC electric intercity coach with zero diesel cost exposure.',
    unlockLevel: 3,
    unlockNetWorthInr: 5000000,
    isEv: true,
    batteryRangeKm: 300,
    chargeHoursBase: 3.5,
    specialty: 'passenger',
  },
];

const SPECIALIZED_TRUCK_ADDITIONS: VehicleCatalogItem[] = [
  {
    id: 'bharatbenz-reefer-1617',
    name: 'BharatBenz 1617R Cold-Chain Reefer',
    brand: 'BharatBenz',
    category: 'lcv',
    mode: 'road',
    priceInr: 2450000,
    capacityKg: 7000,
    capacityPax: 0,
    fuelType: 'diesel',
    mileage: 6.8,
    speedKmh: 72,
    dailyMaintenanceInr: 680,
    dailyDriverSalaryInr: 980,
    shortDesc: 'Insulated refrigerated box truck for pharma, dairy, seafood & cold-chain runs (+22% bonus).',
    unlockLevel: 2,
    unlockNetWorthInr: 1500000,
    specialty: 'reefer',
  },
  {
    id: 'tata-lpt-tanker-2818',
    name: 'Tata LPT 2818 Liquid Fuel Tanker',
    brand: 'Tata Motors',
    category: 'heavy',
    mode: 'road',
    priceInr: 4450000,
    capacityKg: 20000,
    capacityPax: 0,
    fuelType: 'diesel',
    mileage: 4.5,
    speedKmh: 68,
    dailyMaintenanceInr: 1080,
    dailyDriverSalaryInr: 1380,
    shortDesc: 'Certified cylindrical tanker for diesel, ATF, edible oil & chemical haulage (+20% bonus).',
    unlockLevel: 3,
    unlockNetWorthInr: 4500000,
    specialty: 'tanker',
  },
  {
    id: 'ashok-leyland-flatbed-3520',
    name: 'Ashok Leyland 3520 Flatbed Carrier',
    brand: 'Ashok Leyland',
    category: 'heavy',
    mode: 'road',
    priceInr: 4100000,
    capacityKg: 25000,
    capacityPax: 0,
    fuelType: 'diesel',
    mileage: 4.6,
    speedKmh: 70,
    dailyMaintenanceInr: 960,
    dailyDriverSalaryInr: 1320,
    shortDesc: 'Open low-deck flatbed trailer for steel coils, autos, machinery & wind blades (+18% bonus).',
    unlockLevel: 3,
    unlockNetWorthInr: 4500000,
    specialty: 'flatbed',
  },
];

const INTERNATIONAL_ADDITIONS: VehicleCatalogItem[] = [
  // Long-Haul Air Cargo Jets (International Air Division)
  {
    id: 'boeing-767f-longhaul',
    name: 'Boeing 767-300F Long-Haul Jet',
    brand: 'Boeing Cargo',
    category: 'air',
    mode: 'air',
    priceInr: 112000000,
    capacityKg: 52700,
    capacityPax: 0,
    volumetricCapacityCbm: 438,
    rangeKm: 6025,
    handlingFeeInr: 115000,
    fuelType: 'atf',
    mileage: 0.21,
    speedKmh: 850,
    dailyMaintenanceInr: 44000,
    dailyDriverSalaryInr: 28000,
    shortDesc: 'Transcontinental freighter linking India to Gulf, East Asia & Europe.',
    unlockLevel: 6,
    unlockNetWorthInr: 100000000,
    isInternational: true,
    isLongHaulJet: true,
  },
  {
    id: 'airbus-a330-200f',
    name: 'Airbus A330-200F Wide-Body',
    brand: 'Airbus Freight',
    category: 'air',
    mode: 'air',
    priceInr: 128000000,
    capacityKg: 70000,
    capacityPax: 0,
    volumetricCapacityCbm: 475,
    rangeKm: 7400,
    handlingFeeInr: 128000,
    fuelType: 'atf',
    mileage: 0.19,
    speedKmh: 870,
    dailyMaintenanceInr: 49000,
    dailyDriverSalaryInr: 32000,
    shortDesc: 'High-volume intercontinental freighter for pharma, tech & express hubs.',
    unlockLevel: 6,
    unlockNetWorthInr: 100000000,
    isInternational: true,
    isLongHaulJet: true,
  },
  // Ocean-Going Container Ships (Global Maritime Division)
  {
    id: 'panamax-container-ship',
    name: 'Panamax Container Ship (4,500 TEU)',
    brand: 'Hyundai Heavy / Global',
    category: 'sea',
    mode: 'sea',
    priceInr: 85000000,
    capacityKg: 6200000,
    capacityPax: 0,
    rangeKm: 18500,
    handlingFeeInr: 185000,
    fuelType: 'marine_fuel',
    mileage: 0.24,
    speedKmh: 41,
    dailyMaintenanceInr: 32000,
    dailyDriverSalaryInr: 18000,
    shortDesc: 'Ocean-going liner built for Jebel Ali, Singapore, Colombo & Suez routes.',
    unlockLevel: 5,
    unlockNetWorthInr: 40000000,
    isInternational: true,
    isOceanVessel: true,
  },
  {
    id: 'post-panamax-ultra',
    name: 'Post-Panamax Ultra Carrier (9,500 TEU)',
    brand: 'Global Maritime Works',
    category: 'sea',
    mode: 'sea',
    priceInr: 165000000,
    capacityKg: 12500000,
    capacityPax: 0,
    rangeKm: 24000,
    handlingFeeInr: 260000,
    fuelType: 'marine_fuel',
    mileage: 0.17,
    speedKmh: 44,
    dailyMaintenanceInr: 56000,
    dailyDriverSalaryInr: 28000,
    shortDesc: 'Flagship deepsea vessel connecting India to Rotterdam, Shanghai & LA.',
    unlockLevel: 5,
    unlockNetWorthInr: 40000000,
    isInternational: true,
    isOceanVessel: true,
  },
  // Cross-Border International Rail Rakes
  {
    id: 'cross-border-freight-rake',
    name: 'Cross-Border Intermodal Rail Rake',
    brand: 'IR / CONCOR Intl',
    category: 'rail',
    mode: 'rail',
    priceInr: 24000000,
    capacityKg: 580000,
    capacityPax: 0,
    rangeKm: 3500,
    handlingFeeInr: 48000,
    fuelType: 'electric_rail',
    mileage: 1.05,
    speedKmh: 82,
    dailyMaintenanceInr: 8200,
    dailyDriverSalaryInr: 5200,
    shortDesc: 'Dual-gauge certified freight rake for Bangladesh, Nepal & Bhutan links.',
    unlockLevel: 4,
    unlockNetWorthInr: 15000000,
    isInternational: true,
    isCrossBorderRake: true,
  },
];

export const VEHICLE_CATALOG: VehicleCatalogItem[] = [
  ...ENRICHED_BASE,
  ...EV_ADDITIONS,
  ...SPECIALIZED_TRUCK_ADDITIONS,
  ...INTERNATIONAL_ADDITIONS,
].map((v) => ({
  ...v,
  specialty:
    v.specialty ??
    (v.category === 'bus'
      ? 'passenger'
      : v.mode === 'rail'
      ? 'rail'
      : v.mode === 'sea'
      ? 'sea'
      : v.mode === 'air'
      ? 'air'
      : v.isEv
      ? 'ev_van'
      : 'general'),
}));

export const VEHICLE_MAP: Record<string, VehicleCatalogItem> = Object.fromEntries(
  VEHICLE_CATALOG.map((v) => [v.id, v])
);

export { CATEGORY_META_MAP, VEHICLE_CATEGORIES, getCompanyLevel, isCategoryUnlocked };
export type { VehicleCategory };
