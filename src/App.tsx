import { useCallback, useEffect, useRef, useState } from 'react';
import { CurrencyCode, Contract, GameSpeed, GameState, NavTab, ReturnPolicy } from './types/game';
import {
  advanceSimulation,
  buyHub,
  buyVehicle,
  clearQueuedContract,
  createNewGameState,
  deleteBusSchedule,
  dismissBackhaulPrompt,
  dismissMonthlyRecap,
  dispatchConsolidatedLoad,
  dispatchContract,
  calculateNetWorthInr,
  getServiceCostInr,
  pushToast,
  queueContract,
  relocateVehicle,
  repayLoanEarly,
  requestCrossBorderRailPermit,
  resolveBreakdown,
  sellCarbonCredits,
  sellVehicle,
  serviceVehicle,
  setVehicleReturnPolicy,
  startReturnEmpty,
  swapReliefDriver,
  takeEmergencyFuelCredit,
  takeLoan,
  togglePinnedContract,
  unlockInternationalMode,
  upgradeHub,
  upsertBusSchedule,
} from './engine/simulation';
import {
  assignVehicleToProject,
  attemptNegotiateContract,
  fireManager,
  getUnreadInboxCount,
  hireManager,
  markAllInboxRead,
  markInboxRead,
  purchaseForexHedge,
  purchaseFuelHedge,
  resolveInboxAction,
  setMaintenanceThreshold,
  toggleManager,
} from './engine/lateGame';
import { generateContract } from './data/contracts';
import { clearGameStorage, loadGameFromStorage, saveGameToStorage } from './engine/storage';
import {
  isMuted,
  playAlertSound,
  playDispatchSound,
  playPayoutSound,
  playUnlockSound,
  toggleMuted,
} from './utils/sound';
import { OnboardingModal } from './components/OnboardingModal';
import { Header } from './components/Header';
import { DesktopSidebar, MobileBottomNav } from './components/NavShell';
import { DashboardView } from './components/DashboardView';
import { IndiaMap } from './components/IndiaMap';
import { FleetView } from './components/FleetView';
import { MarketView } from './components/MarketView';
import { HubsFinanceView, HubsSubTab } from './components/HubsFinanceView';
import { StaffView } from './components/StaffView';
import { DispatchModal } from './components/DispatchModal';
import { EventModal } from './components/EventModal';
import { BackhaulModal } from './components/BackhaulModal';
import { MonthlyRecapModal } from './components/MonthlyRecapModal';
import { CompanySnapshotModal } from './components/CompanySnapshotModal';
import { InboxDrawer } from './components/InboxDrawer';
import { NegotiateModal } from './components/NegotiateModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ToastStack } from './components/ToastStack';
import { triggerHaptic } from './utils/haptics';

const HUB_SECTIONS = new Set<NavTab>(['hubs', 'international', 'esg', 'finance', 'settings']);

export default function App() {
  const [state, setState] = useState<GameState | null>(() => loadGameFromStorage());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [dispatchContractId, setDispatchContractId] = useState<string | null>(null);
  const [marketCityFilter, setMarketCityFilter] = useState<string | null>(null);
  const [soundMuted, setSoundMuted] = useState<boolean>(() => isMuted());
  const [showSnapshot, setShowSnapshot] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [negotiateContractId, setNegotiateContractId] = useState<string | null>(null);
  const [previewContract, setPreviewContract] = useState<Contract | null>(null);

  const lastSaveRef = useRef<number>(0);
  const prevTripsRef = useRef<number>(state?.totals.tripsCompleted ?? 0);
  const prevMilestonesRef = useRef<number>(state?.milestonesUnlocked.length ?? 0);
  const prevBreakdownRef = useRef<boolean>(Boolean(state?.pendingBreakdown));

  useEffect(() => {
    if (!state?.initialized) return;
    const now = Date.now();
    if (now - lastSaveRef.current > 1500) {
      lastSaveRef.current = now;
      saveGameToStorage(state);
    }
  }, [state]);

  const [isVisible, setIsVisible] = useState<boolean>(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );

  useEffect(() => {
    const handleVisibilityChange = () => {
      const visible = !document.hidden;
      setIsVisible(visible);
      if (!visible && state?.initialized) {
        saveGameToStorage(state);
      }
    };
    const handleUnload = () => {
      if (state?.initialized) saveGameToStorage(state);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [state]);

  useEffect(() => {
    if (!state || state.toasts.length === 0) return;
    const timer = window.setInterval(() => {
      const cutoff = Date.now() - 6200;
      setState((prev) => {
        if (!prev) return prev;
        const nextToasts = prev.toasts.filter((t) => t.timestamp > cutoff);
        if (nextToasts.length === prev.toasts.length) return prev;
        return { ...prev, toasts: nextToasts };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [state?.toasts.length]);

  useEffect(() => {
    if (!state?.initialized) return;
    if (state.totals.tripsCompleted > prevTripsRef.current) {
      playPayoutSound();
      triggerHaptic('success');
    }
    prevTripsRef.current = state.totals.tripsCompleted;

    if (state.milestonesUnlocked.length > prevMilestonesRef.current) {
      playUnlockSound();
      triggerHaptic('success');
    }
    prevMilestonesRef.current = state.milestonesUnlocked.length;

    const hasBreakdown = Boolean(state.pendingBreakdown);
    if (hasBreakdown && !prevBreakdownRef.current) {
      playAlertSound();
      triggerHaptic('warning');
    }
    prevBreakdownRef.current = hasBreakdown;
  }, [
    state?.initialized,
    state?.totals.tripsCompleted,
    state?.milestonesUnlocked.length,
    state?.pendingBreakdown,
  ]);

  useEffect(() => {
    if (
      !isVisible ||
      !state?.initialized ||
      state.speed === 0 ||
      state.pendingBreakdown ||
      state.pendingBackhaul ||
      state.pendingMonthlyRecap
    ) {
      return;
    }
    let lastTime = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(1, (now - lastTime) / 1000);
      lastTime = now;
      setState((prev) => (prev ? advanceSimulation(prev, dt) : prev));
    }, 120);
    return () => window.clearInterval(interval);
  }, [
    isVisible,
    state?.initialized,
    state?.speed,
    state?.pendingBreakdown,
    state?.pendingBackhaul,
    state?.pendingMonthlyRecap,
  ]);

  const forceSave = useCallback((next: GameState) => {
    lastSaveRef.current = Date.now();
    saveGameToStorage(next);
    return next;
  }, []);

  useEffect(() => {
    if (!state?.initialized) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setState((prev) => (prev ? forceSave({ ...prev, speed: prev.speed === 0 ? 1 : 0 }) : prev));
      } else if (e.key === '1') {
        setState((prev) => (prev ? forceSave({ ...prev, speed: 1 }) : prev));
      } else if (e.key === '2') {
        setState((prev) => (prev ? forceSave({ ...prev, speed: 2 }) : prev));
      } else if (e.key === '3') {
        setState((prev) => (prev ? forceSave({ ...prev, speed: 5 }) : prev));
      } else if (e.key === '4') {
        setState((prev) => (prev ? forceSave({ ...prev, speed: 10 }) : prev));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state?.initialized, forceSave]);

  const handleActionResult = useCallback(
    (result: { state: GameState; error?: string }) => {
      if (result.error) {
        setState((prev) =>
          prev
            ? { ...prev, toasts: pushToast(prev, 'danger', 'Action Blocked', result.error!) }
            : prev
        );
      } else {
        setState(forceSave(result.state));
      }
    },
    [forceSave]
  );

  const openInternationalPanel = useCallback(() => {
    setActiveTab('international');
  }, []);

  if (!state) {
    return (
      <OnboardingModal
        onStart={(cfg) => {
          const fresh = createNewGameState(cfg);
          setState(forceSave(fresh));
          setActiveTab('dashboard');
          setSelectedCityId(cfg.hqCityId);
        }}
        onImportSave={(loaded) => {
          setState(forceSave(loaded));
          setActiveTab('dashboard');
        }}
      />
    );
  }

  const dispatchContractObj = dispatchContractId
    ? state.contracts.find((c) => c.id === dispatchContractId) ?? null
    : null;
  const negotiateContractObj = negotiateContractId
    ? state.contracts.find((c) => c.id === negotiateContractId) ?? null
    : null;
  const unreadInboxCount = getUnreadInboxCount(state);

  return (
    <div className="min-h-screen bg-[#0B111A] text-slate-100 flex">
      <DesktopSidebar
        activeTab={activeTab}
        onSelect={(tab) => setActiveTab(tab)}
        state={state}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          state={state}
          soundMuted={soundMuted}
          unreadInboxCount={unreadInboxCount}
          onOpenInbox={() => setInboxOpen(true)}
          onToggleMute={() => setSoundMuted(toggleMuted())}
          onSetSpeed={(speed: GameSpeed) =>
            setState((prev) => (prev ? forceSave({ ...prev, speed }) : prev))
          }
        />

        <main className="flex-1 min-w-0">
          {activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              onNavigate={(tab) => {
                if (tab === 'market') setMarketCityFilter(null);
                setActiveTab(tab);
              }}
              onOpenInternational={openInternationalPanel}
              onOpenSnapshot={() => setShowSnapshot(true)}
              onTakeEmergencyCredit={() => handleActionResult(takeEmergencyFuelCredit(state))}
              onInspectCity={(cityId) => {
                setSelectedCityId(cityId);
                setActiveTab('map');
              }}
              onOpenDispatch={(contractId) => setDispatchContractId(contractId)}
            />
          )}

          {activeTab === 'map' && (
            <IndiaMap
              state={state}
              selectedCityId={selectedCityId}
              previewContract={previewContract}
              onClearPreview={() => setPreviewContract(null)}
              onDispatchPreview={(contractId) => {
                setPreviewContract(null);
                setDispatchContractId(contractId);
              }}
              onSelectCity={setSelectedCityId}
              onBuyHub={(cityId) => handleActionResult(buyHub(state, cityId))}
              onUpgradeHub={(cityId) => handleActionResult(upgradeHub(state, cityId))}
              onOpenDispatchForContract={(contractId) => setDispatchContractId(contractId)}
              onRelocateVehicle={(uid, destCityId) =>
                handleActionResult(relocateVehicle(state, uid, destCityId))
              }
              onOpenInternational={openInternationalPanel}
            />
          )}

          {activeTab === 'fleet' && (
            <FleetView
              state={state}
              onBuyVehicle={(catalogId, cityId) =>
                handleActionResult(buyVehicle(state, catalogId, cityId))
              }
              onSellVehicle={(uid) => handleActionResult(sellVehicle(state, uid))}
              onServiceVehicle={(uid) => handleActionResult(serviceVehicle(state, uid))}
              onServiceAllIdle={() => {
                setState((prev) => {
                  if (!prev) return prev;
                  const candidates = prev.vehicles.filter((v) => v.status === 'idle' && v.condition < 96);
                  const totalCost = candidates.reduce((s, v) => s + getServiceCostInr(v), 0);
                  if (candidates.length === 0 || prev.cashInr < totalCost) return prev;
                  const ids = new Set(candidates.map((v) => v.uid));
                  return forceSave({
                    ...prev,
                    cashInr: prev.cashInr - totalCost,
                    vehicles: prev.vehicles.map((v) => (ids.has(v.uid) ? { ...v, condition: 100 } : v)),
                    totals: { ...prev.totals, maintenanceInr: prev.totals.maintenanceInr + totalCost },
                    toasts: pushToast(prev, 'success', 'Fleet Serviced', `${candidates.length} idle vehicles restored to 100%.`),
                  });
                });
              }}
              onReturnEmpty={(uid, homeHubId) =>
                handleActionResult(startReturnEmpty(state, uid, homeHubId))
              }
              onRelocateVehicle={(uid, destCityId, reassignHomeHub) =>
                handleActionResult(relocateVehicle(state, uid, destCityId, reassignHomeHub))
              }
              onSaveBusSchedule={(params) =>
                handleActionResult(upsertBusSchedule(state, params))
              }
              onDeleteBusSchedule={(uid) =>
                setState((prev) => (prev ? forceSave(deleteBusSchedule(prev, uid)) : prev))
              }
              onSetReturnPolicy={(uid: string, policy: ReturnPolicy) =>
                setState((prev) => (prev ? forceSave(setVehicleReturnPolicy(prev, uid, policy)) : prev))
              }
              onClearQueuedContract={(uid: string) =>
                setState((prev) => (prev ? forceSave(clearQueuedContract(prev, uid)) : prev))
              }
              onSwapReliefDriver={(uid: string) => handleActionResult(swapReliefDriver(state, uid))}
              onQuickDispatchFromCity={(cityId) => {
                setMarketCityFilter(cityId);
                setActiveTab('market');
              }}
              onNavigateToMap={(cityId) => {
                setSelectedCityId(cityId);
                setActiveTab('map');
              }}
            />
          )}

          {activeTab === 'market' && (
            <MarketView
              state={state}
              initialCityFilter={marketCityFilter}
              onOpenDispatch={(contractId) => setDispatchContractId(contractId)}
              onPreviewOnMap={(cityId) => {
                setSelectedCityId(cityId);
                setActiveTab('map');
              }}
              onPreviewRoute={(contract) => {
                setPreviewContract(contract);
                setSelectedCityId(null);
                setActiveTab('map');
              }}
              onOpenNegotiate={(contractId) => setNegotiateContractId(contractId)}
              onTogglePinContract={(contractId) =>
                setState((prev) => (prev ? forceSave(togglePinnedContract(prev, contractId)) : prev))
              }
              onDispatchProjectVehicle={(projectId, vehicleUid) => {
                const res = assignVehicleToProject(state, projectId, vehicleUid);
                handleActionResult(res);
                if (!res.error) {
                  playDispatchSound();
                  triggerHaptic('light');
                }
              }}
              onRefreshMarket={() => {
                setState((prev) => {
                  if (!prev) return prev;
                  const refreshed = Array.from({ length: 20 }, () =>
                    generateContract({
                      simHours: prev.simHours,
                      hubs: prev.hubs,
                      vehicles: prev.vehicles,
                      worldEvents: prev.worldEvents,
                      reputation: prev.reputation,
                      international: prev.international,
                    })
                  );
                  return forceSave({
                    ...prev,
                    contracts: refreshed,
                    toasts: pushToast(prev, 'info', 'Contracts Refreshed', '20 new tenders loaded across your network.'),
                  });
                });
              }}
            />
          )}

          {activeTab === 'staff' && (
            <StaffView
              state={state}
              onHire={(role) => handleActionResult(hireManager(state, role))}
              onFire={(role) => setState((prev) => (prev ? forceSave(fireManager(prev, role)) : prev))}
              onToggle={(role) => setState((prev) => (prev ? forceSave(toggleManager(prev, role)) : prev))}
              onSetMaintenanceThreshold={(th) =>
                setState((prev) => (prev ? forceSave(setMaintenanceThreshold(prev, th)) : prev))
              }
            />
          )}

          {HUB_SECTIONS.has(activeTab) && (
            <HubsFinanceView
              state={state}
              activeSection={activeTab as HubsSubTab}
              onBuyHub={(cityId) => handleActionResult(buyHub(state, cityId))}
              onUpgradeHub={(cityId) => handleActionResult(upgradeHub(state, cityId))}
              onUnlockInternationalMode={(mode) => handleActionResult(unlockInternationalMode(state, mode))}
              onRequestRailPermit={() => handleActionResult(requestCrossBorderRailPermit(state))}
              onTakeLoan={(offerId) => handleActionResult(takeLoan(state, offerId))}
              onRepayLoan={(loanId) => handleActionResult(repayLoanEarly(state, loanId))}
              onSellCarbonCredits={(qty) => handleActionResult(sellCarbonCredits(state, qty))}
              onConsolidateDispatch={(hubCityId, stagedIds, vehicleUid, destCityId) => {
                const res = dispatchConsolidatedLoad(state, hubCityId, stagedIds, vehicleUid, destCityId);
                handleActionResult(res);
                if (!res.error) {
                  playDispatchSound();
                  triggerHaptic('light');
                }
              }}
              onBuyFuelHedge={(fuelType, days) =>
                handleActionResult(purchaseFuelHedge(state, fuelType, days, calculateNetWorthInr(state)))
              }
              onBuyForexHedge={(ccy, days) =>
                handleActionResult(purchaseForexHedge(state, ccy, days, calculateNetWorthInr(state)))
              }
              onOpenSnapshot={() => setShowSnapshot(true)}
              onChangeCurrency={(currency: CurrencyCode) =>
                setState((prev) => (prev ? forceSave({ ...prev, currency }) : prev))
              }
              onRenameCompany={(newName: string) =>
                setState((prev) =>
                  prev
                    ? forceSave({
                        ...prev,
                        companyName: newName,
                        toasts: pushToast(prev, 'success', 'Updated', `Company renamed to ${newName}.`),
                      })
                    : prev
                )
              }
              onImportSave={(loaded) => {
                setState(forceSave(loaded));
                setActiveTab('dashboard');
              }}
              onResetGame={() => {
                clearGameStorage();
                setState(null);
                setSelectedCityId(null);
                setDispatchContractId(null);
              }}
              onLocateCity={(cityId) => {
                setSelectedCityId(cityId);
                setActiveTab('map');
              }}
            />
          )}
        </main>
      </div>

      <MobileBottomNav
        activeTab={activeTab}
        onSelect={(tab) => setActiveTab(tab)}
        state={state}
      />

      {dispatchContractObj && (
        <DispatchModal
          state={state}
          contract={dispatchContractObj}
          onClose={() => setDispatchContractId(null)}
          onConfirmDispatch={(contractId, vehicleUid, opts) => {
            const res = dispatchContract(state, contractId, vehicleUid, opts);
            handleActionResult(res);
            if (!res.error) {
              playDispatchSound();
              triggerHaptic('light');
              setDispatchContractId(null);
            }
          }}
          onQueueContract={(contractId, vehicleUid) => {
            const res = queueContract(state, contractId, vehicleUid);
            handleActionResult(res);
            if (!res.error) {
              triggerHaptic('light');
              setDispatchContractId(null);
            }
          }}
          onRelocateToOrigin={(vehicleUid, originCityId) => {
            const res = relocateVehicle(state, vehicleUid, originCityId, false);
            handleActionResult(res);
            if (!res.error) {
              playDispatchSound();
              triggerHaptic('light');
            }
          }}
          onGoToDealer={() => {
            setDispatchContractId(null);
            setActiveTab('fleet');
          }}
        />
      )}

      {state.pendingBreakdown && (
        <EventModal
          event={state.pendingBreakdown}
          currency={state.currency}
          onResolve={(choice) =>
            setState((prev) => (prev ? forceSave(resolveBreakdown(prev, choice)) : prev))
          }
        />
      )}

      {!state.pendingBreakdown && state.pendingBackhaul && (
        <BackhaulModal
          state={state}
          prompt={state.pendingBackhaul}
          onAcceptBackhaul={(contractId, vehicleUid) => {
            const cleared = dismissBackhaulPrompt(state);
            const res = dispatchContract(cleared, contractId, vehicleUid);
            handleActionResult(res);
            if (!res.error) {
              playDispatchSound();
              triggerHaptic('light');
            }
          }}
          onReturnEmpty={(vehicleUid, homeHubId) =>
            handleActionResult(startReturnEmpty(state, vehicleUid, homeHubId))
          }
          onKeepParked={() =>
            setState((prev) => (prev ? forceSave(dismissBackhaulPrompt(prev)) : prev))
          }
        />
      )}

      {!state.pendingBreakdown && state.pendingMonthlyRecap && (
        <MonthlyRecapModal
          recap={state.pendingMonthlyRecap}
          currency={state.currency}
          companyName={state.companyName}
          onClose={() =>
            setState((prev) => (prev ? forceSave(dismissMonthlyRecap(prev)) : prev))
          }
        />
      )}

      {showSnapshot && (
        <CompanySnapshotModal state={state} onClose={() => setShowSnapshot(false)} />
      )}

      <InboxDrawer
        open={inboxOpen}
        state={state}
        onClose={() => setInboxOpen(false)}
        onMarkAllRead={() => setState((prev) => (prev ? forceSave(markAllInboxRead(prev)) : prev))}
        onMarkRead={(id) => setState((prev) => (prev ? forceSave(markInboxRead(prev, id)) : prev))}
        onAction={(msgId, actId) => {
          const res = resolveInboxAction(state, msgId, actId);
          handleActionResult(res);
          if (!res.error && res.acceptedContractId) {
            triggerHaptic('success');
          }
        }}
      />

      {negotiateContractObj && (
        <NegotiateModal
          state={state}
          contract={negotiateContractObj}
          onClose={() => setNegotiateContractId(null)}
          onSubmit={(payoutBoostPct, deadlineBoostPct) => {
            const res = attemptNegotiateContract(state, negotiateContractObj.id, payoutBoostPct, deadlineBoostPct);
            setState(forceSave(res.state));
            triggerHaptic(res.accepted ? 'success' : 'warning');
            if (res.accepted) playPayoutSound();
            setNegotiateContractId(null);
          }}
        />
      )}

      <OfflineIndicator />

      <ToastStack
        toasts={state.toasts}
        onDismiss={(id) =>
          setState((prev) =>
            prev ? { ...prev, toasts: prev.toasts.filter((t) => t.id !== id) } : prev
          )
        }
      />
    </div>
  );
}
