import { GameState, OwnedVehicle, ReturnPolicy, SaveEnvelopeV2, VehicleStatus } from '../types/game';

const STORAGE_KEY_V2 = 'payanam_logistics_save_v2';
const LEGACY_STORAGE_KEY_V1 = 'rajmarg_logistics_save_v1';

function migrateStatus(status: string): VehicleStatus {
  if (status === 'in_transit') return 'en_route_with_cargo';
  if (status === 'repositioning') return 'returning_empty';
  if (
    status === 'loading' ||
    status === 'en_route_to_pickup' ||
    status === 'en_route_with_cargo' ||
    status === 'unloading' ||
    status === 'returning_empty' ||
    status === 'charging' ||
    status === 'resting' ||
    status === 'breakdown'
  ) {
    return status;
  }
  return 'idle';
}

function migrateReturnPolicy(policy?: string): ReturnPolicy {
  if (
    policy === 'manual' ||
    policy === 'return_empty' ||
    policy === 'prefer_hub_backhaul' ||
    policy === 'accept_nearby_load'
  ) {
    return policy;
  }
  return 'manual';
}

export function migrateGameState(rawInput: unknown): GameState | null {
  try {
    if (!rawInput || typeof rawInput !== 'object') return null;
    const obj = rawInput as Record<string, unknown>;

    // Unwrap schemaVersion 2, 3, or 4 envelope if present
    const isEnvelope =
      (obj.schemaVersion === 2 || obj.schemaVersion === 3 || obj.schemaVersion === 4) &&
      obj.data &&
      typeof obj.data === 'object';
    const parsed = (isEnvelope ? obj.data : obj) as Partial<GameState>;

    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.companyName ||
      !parsed.hqCityId ||
      !Array.isArray(parsed.hubs) ||
      !Array.isArray(parsed.vehicles) ||
      typeof parsed.cashInr !== 'number'
    ) {
      return null;
    }

    const hq = parsed.hqCityId;
    const simHours = typeof parsed.simHours === 'number' ? parsed.simHours : 8;

    const ownedHubIds = new Set((parsed.hubs ?? []).map((h) => h.cityId));
    const migratedVehicles: OwnedVehicle[] = parsed.vehicles.map((v) => {
      const candidateHub = v.hubId || v.homeHubId || hq;
      const resolvedHub = ownedHubIds.has(candidateHub) ? candidateHub : hq;
      return {
        ...v,
        homeHubId: resolvedHub,
        hubId: resolvedHub,
        status: migrateStatus(v.status as string),
        returnPolicy: migrateReturnPolicy(v.returnPolicy),
        queuedContractId: v.queuedContractId ?? null,
        totalCostInr: typeof v.totalCostInr === 'number' ? v.totalCostInr : 0,
        totalBusyHours: typeof v.totalBusyHours === 'number' ? v.totalBusyHours : 0,
        batteryPct: typeof v.batteryPct === 'number' ? v.batteryPct : 100,
        driver: {
          name: v.driver?.name ?? 'Driver',
          experienceYears: v.driver?.experienceYears ?? 4,
          rating: v.driver?.rating ?? 4.0,
          dailySalaryInr: v.driver?.dailySalaryInr ?? 500,
          skillLevel: v.driver?.skillLevel ?? 'Rookie',
          xpKm: typeof v.driver?.xpKm === 'number' ? v.driver.xpKm : Math.round(v.odometerKm ?? 0),
          cleanDeliveries:
            typeof v.driver?.cleanDeliveries === 'number'
              ? v.driver.cleanDeliveries
              : Math.round(v.tripsCompleted ?? 0),
          fatigue: typeof v.driver?.fatigue === 'number' ? v.driver.fatigue : 0,
        },
        purchasedAtHours:
          typeof v.purchasedAtHours === 'number'
            ? v.purchasedAtHours
            : Math.max(0, (v.purchasedDay - 1) * 24),
      };
    });

    return {
      ...(parsed as GameState),
      version: 4,
      schemaVersion: 4,
      initialized: true,
      simHours,
      fuelPricesInr: {
        diesel: parsed.fuelPricesInr?.diesel ?? 92.5,
        petrol: parsed.fuelPricesInr?.petrol ?? 104.2,
        ev: parsed.fuelPricesInr?.ev ?? 9.2,
        electric_rail: parsed.fuelPricesInr?.electric_rail ?? 18.5,
        marine_fuel: parsed.fuelPricesInr?.marine_fuel ?? 62.0,
        atf: parsed.fuelPricesInr?.atf ?? 98.0,
      },
      vehicles: migratedVehicles,
      contracts: (parsed.contracts ?? []).map((c) => ({ ...c, mode: c.mode ?? 'road' })),
      activeTrips: (parsed.activeTrips ?? []).map((t) => ({
        ...t,
        mode: t.mode ?? 'road',
        phase: t.phase ?? (t.kind === 'reposition' ? 'returning_empty' : 'cargo'),
      })),
      international: {
        unlockedModes: {
          air: Boolean(parsed.international?.unlockedModes?.air),
          sea: Boolean(parsed.international?.unlockedModes?.sea),
          rail: Boolean(parsed.international?.unlockedModes?.rail),
        },
        crossBorderPermit: {
          requestedAtHours: parsed.international?.crossBorderPermit?.requestedAtHours ?? null,
          approvedAtHours: parsed.international?.crossBorderPermit?.approvedAtHours ?? null,
          feePaid: Boolean(parsed.international?.crossBorderPermit?.feePaid),
        },
        deliveriesByCity: parsed.international?.deliveriesByCity ?? {},
        deliveriesByCountry: parsed.international?.deliveriesByCountry ?? {},
      },
      emergencyFuelCreditCooldownDay: parsed.emergencyFuelCreditCooldownDay ?? 0,
      totals: {
        revenueInr: parsed.totals?.revenueInr ?? 0,
        fuelInr: parsed.totals?.fuelInr ?? 0,
        tollsInr: parsed.totals?.tollsInr ?? 0,
        wagesInr: parsed.totals?.wagesInr ?? 0,
        maintenanceInr: parsed.totals?.maintenanceInr ?? 0,
        eventsInr: parsed.totals?.eventsInr ?? 0,
        interestInr: parsed.totals?.interestInr ?? 0,
        customsInr: parsed.totals?.customsInr ?? 0,
        tripsCompleted: parsed.totals?.tripsCompleted ?? 0,
        tripsOnTime: parsed.totals?.tripsOnTime ?? 0,
        tripsLate: parsed.totals?.tripsLate ?? 0,
        slaBonusesInr: parsed.totals?.slaBonusesInr ?? 0,
        slaPenaltiesInr: parsed.totals?.slaPenaltiesInr ?? 0,
        totalKmDriven: parsed.totals?.totalKmDriven ?? 0,
        totalPaxCarried: parsed.totals?.totalPaxCarried ?? 0,
        totalTonnesCarried: parsed.totals?.totalTonnesCarried ?? 0,
        domesticRailContractsCompleted: parsed.totals?.domesticRailContractsCompleted ?? 0,
        internationalTripsCompleted: parsed.totals?.internationalTripsCompleted ?? 0,
        eWayBillInr: parsed.totals?.eWayBillInr ?? 0,
        esgBonusesInr: parsed.totals?.esgBonusesInr ?? 0,
        consolidatedTripsCompleted: parsed.totals?.consolidatedTripsCompleted ?? 0,
        crossDockCount: parsed.totals?.crossDockCount ?? 0,
        breakdownsThisQuarter: parsed.totals?.breakdownsThisQuarter ?? 0,
        managerSalariesInr: parsed.totals?.managerSalariesInr ?? 0,
        hedgeSavingsInr: parsed.totals?.hedgeSavingsInr ?? 0,
        projectsCompleted: parsed.totals?.projectsCompleted ?? 0,
      },
      pendingBackhaul: parsed.pendingBackhaul ?? null,
      scenarioId: parsed.scenarioId ?? 'humble',
      stagedCargo: Array.isArray(parsed.stagedCargo) ? parsed.stagedCargo : [],
      esg: {
        co2SavedKg: parsed.esg?.co2SavedKg ?? 0,
        carbonCredits: parsed.esg?.carbonCredits ?? 0,
        carbonPriceInr: parsed.esg?.carbonPriceInr ?? 1450,
        creditsSoldTotal: parsed.esg?.creditsSoldTotal ?? 0,
        fuelSavingsInr: parsed.esg?.fuelSavingsInr ?? 0,
      },
      lastRecapMonth: typeof parsed.lastRecapMonth === 'number' ? parsed.lastRecapMonth : 0,
      pendingMonthlyRecap: parsed.pendingMonthlyRecap ?? null,
      depotSavingsInr: typeof parsed.depotSavingsInr === 'number' ? parsed.depotSavingsInr : 0,
      regionFuelMultipliers: parsed.regionFuelMultipliers ?? {},
      monthlyTracker: {
        monthIndex: parsed.monthlyTracker?.monthIndex ?? 1,
        revenueInr: parsed.monthlyTracker?.revenueInr ?? 0,
        expensesInr: parsed.monthlyTracker?.expensesInr ?? 0,
        carbonCreditsEarned: parsed.monthlyTracker?.carbonCreditsEarned ?? 0,
        fuelSavingsInr: parsed.monthlyTracker?.fuelSavingsInr ?? 0,
        managerSalariesInr: parsed.monthlyTracker?.managerSalariesInr ?? 0,
        hedgeDeltaInr: parsed.monthlyTracker?.hedgeDeltaInr ?? 0,
        routeProfits: parsed.monthlyTracker?.routeProfits ?? {},
        vehicleProfits: parsed.monthlyTracker?.vehicleProfits ?? {},
      },
      quarterStartDay: typeof parsed.quarterStartDay === 'number' ? parsed.quarterStartDay : 1,
      managers: Array.isArray(parsed.managers) ? parsed.managers : [],
      inboxMessages: Array.isArray(parsed.inboxMessages) ? parsed.inboxMessages.slice(0, 25) : [],
      activeProjects: Array.isArray(parsed.activeProjects)
        ? parsed.activeProjects.map((p) => {
            if (
              p.status === 'active' &&
              (p.deliveredTonnes ?? 0) === 0 &&
              (p.inTransitTonnes ?? 0) === 0 &&
              (!Array.isArray(p.assignedVehicleUids) || p.assignedVehicleUids.length === 0) &&
              p.acceptedAtHours == null
            ) {
              return { ...p, status: 'available' as const };
            }
            return p;
          })
        : [],
      activeHedges: {
        fuel: Array.isArray(parsed.activeHedges?.fuel) ? parsed.activeHedges.fuel : [],
        forex: Array.isArray(parsed.activeHedges?.forex) ? parsed.activeHedges.forex : [],
      },
      fxSpotMultiplier: typeof parsed.fxSpotMultiplier === 'number' ? parsed.fxSpotMultiplier : 1.0,
      lastInboxCheckHours:
        typeof parsed.lastInboxCheckHours === 'number' ? parsed.lastInboxCheckHours : simHours,
      lastProjectCheckHours:
        typeof parsed.lastProjectCheckHours === 'number' ? parsed.lastProjectCheckHours : simHours,
      pinnedContractIds: Array.isArray(parsed.pinnedContractIds) ? parsed.pinnedContractIds : [],
      busSchedules: Array.isArray(parsed.busSchedules) ? parsed.busSchedules : [],
      toasts: [],
    };
  } catch {
    return null;
  }
}

export function saveGameToStorage(state: GameState): void {
  try {
    const envelope: SaveEnvelopeV2 = {
      schemaVersion: 4,
      savedAt: new Date().toISOString(),
      data: {
        ...state,
        schemaVersion: 4,
        inboxMessages: (state.inboxMessages ?? []).slice(0, 25),
        toasts: [],
      },
    };
    localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(envelope));
  } catch {
    // ignore storage quota errors
  }
}

export function loadGameFromStorage(): GameState | null {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const migrated = migrateGameState(JSON.parse(rawV2));
      if (migrated) return migrated;
    }
    const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY_V1);
    if (rawV1) {
      const migrated = migrateGameState(JSON.parse(rawV1));
      if (migrated) {
        saveGameToStorage(migrated);
        return migrated;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function clearGameStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEY_V2);
    localStorage.removeItem(LEGACY_STORAGE_KEY_V1);
  } catch {
    // ignore
  }
}

export function exportGameAsJson(state: GameState): void {
  const envelope: SaveEnvelopeV2 = {
    schemaVersion: 4,
    savedAt: new Date().toISOString(),
    data: {
      ...state,
      schemaVersion: 4,
      inboxMessages: (state.inboxMessages ?? []).slice(0, 25),
      toasts: [],
    },
  };
  const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = state.companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'payanam';
  a.href = url;
  a.download = `${slug}-save-v4.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedSave(jsonText: string): GameState | null {
  try {
    return migrateGameState(JSON.parse(jsonText));
  } catch {
    return null;
  }
}

export function exportLedgerAsCsv(state: GameState): void {
  const headers = ['Day', 'Hour', 'Category', 'Description', 'Amount (INR)'];
  const rows = state.ledger.map((e) => [
    String(e.day),
    `${String(e.hour).padStart(2, '0')}:00`,
    e.category,
    `"${e.description.replace(/"/g, '""')}"`,
    String(e.amountInr),
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = state.companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'payanam';
  a.href = url;
  a.download = `${slug}-ledger.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
