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
  acceptMegaProject,
  assignVehicleToProject,
  attemptNegotiateContract,
  buildProjectSpotContract,
  declineMegaProject,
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
import { ensureBalancedModeContracts, ensureGuaranteedLocalContracts, generateContract } from './data/contracts';
import { isCategoryUnlocked } from './data/vehicles';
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
import { BackhaulModal } from './components/BackhaulModal';
import { MonthlyRecapModal } from './components/MonthlyRecapModal';
import { CompanySnapshotModal } from './components/CompanySnapshotModal';
import { InboxDrawer } from './components/InboxDrawer';
import { NegotiateModal } from './components/NegotiateModal';
import { CriticalAlertBanner } from './components/CriticalAlertBanner';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ToastStack } from './components/ToastStack';
import { triggerHaptic } from './utils/haptics';
import {
  NotificationPrefs,
  loadNotificationPrefs,
  saveNotificationPrefs,
} from './utils/notificationPrefs';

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
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() => loadNotificationPrefs());
  const [recapModalOpen, setRecapModalOpen] = useState(false);

  const handleUpdateNotifPrefs = useCallback((next: NotificationPrefs) => {
    setNotifPrefs(next);
    saveNotificationPrefs(next);
  }, []);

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
      const cutoff = Date.now() - 3000;
      setState((prev) => {
        if (!prev) return prev;
        const nextToasts = prev.toasts.filter((t) => t.timestamp > cutoff);
        if (nextToasts.length === prev.toasts.length) return prev;
        return { ...prev, toasts: nextToasts };
      });
    }, 350);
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

  const shouldPauseForCritical =
    notifPrefs.autoPauseCriticalOnly &&
    Boolean(state?.pendingBreakdown || (state && state.cashInr < 0));
  const shouldPauseForRecapModal =
    notifPrefs.monthlyRecapModal && Boolean(state?.pendingMonthlyRecap);

  useEffect(() => {
    if (
      !isVisible ||
      !state?.initialized ||
      state.speed === 0 ||
      shouldPauseForCritical ||
      shouldPauseForRecapModal ||
      recapModalOpen ||
      Boolean(state.pendingBackhaul)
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
    shouldPauseForCritical,
    shouldPauseForRecapModal,
    recapModalOpen,
    state?.pendingBackhaul,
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
    ? dispatchContractId.startsWith('mega:')
      ? (() => {
          const projId = dispatchContractId.slice(5);
          const proj = (state.activeProjects ?? []).find((p) => p.id === projId && p.status === 'active');
          return proj ? buildProjectSpotContract(proj, state) : null;
        })()
      : state.contracts.find((c) => c.id === dispatchContractId) ?? null
    : null;
  const negotiateContractObj = negotiateContractId
    ? state.contracts.find((c) => c.id === negotiateContractId) ?? null
    : null;
  const unreadInboxCount = getUnreadInboxCount(state);

  const visibleToasts = notifPrefs.showDeliveryToasts
    ? state.toasts
    : state.toasts.filter((t) => {
        if (t.category === 'delivery') return false;
        const title = t.title.toLowerCase();
        if (
          title.includes('delivery complete') ||
          title.includes('delivered late') ||
          title.includes('express sla bonus') ||
          title.includes('consolidated delivery') ||
          title.includes('driver promoted') ||
          title.includes('returned to hub') ||
          title.includes('cargo staged') ||
          title.includes('scheduled bus departed') ||
          title.includes('loading started') ||
          title.includes('dispatched to pickup') ||
          title.includes('project vehicle dispatched')
        ) {
          return false;
        }
        return true;
      });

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
              onAcceptProject={(projectId) => {
                const res = acceptMegaProject(state, projectId);
                handleActionResult(res);
                if (!res.error) triggerHaptic('success');
              }}
              onDeclineProject={(projectId) =>
                setState((prev) => (prev ? forceSave(declineMegaProject(prev, projectId)) : prev))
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
                  const nw = calculateNetWorthInr(prev);
                  let refreshed = Array.from({ length: 20 }, () =>
                    generateContract({
                      simHours: prev.simHours,
                      hubs: prev.hubs,
                      vehicles: prev.vehicles,
                      worldEvents: prev.worldEvents,
                      reputation: prev.reputation,
                      international: prev.international,
                    })
                  );
                  refreshed = ensureGuaranteedLocalContracts({
                    contracts: refreshed,
                    simHours: prev.simHours,
                    hqCityId: prev.hqCityId,
                    hubs: prev.hubs,
                    vehicles: prev.vehicles,
                    worldEvents: prev.worldEvents,
                    reputation: prev.reputation,
                    international: prev.international,
                  });
                  refreshed = ensureBalancedModeContracts({
                    contracts: refreshed,
                    simHours: prev.simHours,
                    hubs: prev.hubs,
                    vehicles: prev.vehicles,
                    worldEvents: prev.worldEvents,
                    reputation: prev.reputation,
                    international: prev.international,
                    railUnlocked: isCategoryUnlocked('rail', nw),
                    seaUnlocked: isCategoryUnlocked('sea', nw),
                    airUnlocked: isCategoryUnlocked('air', nw),
                  });
                  return forceSave({
                    ...prev,
                    contracts: refreshed,
                    toasts: pushToast(prev, 'info', 'Contracts Refreshed', `${refreshed.length} fresh tenders loaded across your network.`),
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
              notificationPrefs={notifPrefs}
              onUpdateNotificationPrefs={handleUpdateNotifPrefs}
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
            const res =
              dispatchContractObj?.isMegaProject && dispatchContractObj.projectId
                ? assignVehicleToProject(state, dispatchContractObj.projectId, vehicleUid)
                : dispatchContract(state, contractId, vehicleUid, opts);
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

      {/* Non-blocking critical emergency banner & minimized monthly recap badge */}
      <CriticalAlertBanner
        breakdown={state.pendingBreakdown}
        isBankruptWarning={state.cashInr < 0}
        cashInr={state.cashInr}
        minimizedRecap={
          state.pendingMonthlyRecap && !notifPrefs.monthlyRecapModal && !recapModalOpen
            ? state.pendingMonthlyRecap
            : null
        }
        currency={state.currency}
        onResolveBreakdown={(choice) =>
          setState((prev) => (prev ? forceSave(resolveBreakdown(prev, choice)) : prev))
        }
        onOpenInbox={() => setInboxOpen(true)}
        onOpenFinance={() => setActiveTab('finance')}
        onOpenRecap={() => setRecapModalOpen(true)}
        onDismissRecap={() =>
          setState((prev) => (prev ? forceSave(dismissMonthlyRecap(prev)) : prev))
        }
      />

      {/* Direct Return Load Decision Modal — shown immediately when a manual vehicle finishes away from home */}
      {state.pendingBackhaul && (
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
          onReturnEmpty={(vehicleUid, homeHubId) => {
            handleActionResult(startReturnEmpty(state, vehicleUid, homeHubId));
          }}
          onKeepParked={() => {
            setState((prev) => (prev ? forceSave(dismissBackhaulPrompt(prev)) : prev));
          }}
        />
      )}

      {/* Monthly Recap Modal — only auto-opens if player enabled it in Settings, or when tapped from badge */}
      {state.pendingMonthlyRecap && (notifPrefs.monthlyRecapModal || recapModalOpen) && (
        <MonthlyRecapModal
          recap={state.pendingMonthlyRecap}
          currency={state.currency}
          companyName={state.companyName}
          onClose={() => {
            setRecapModalOpen(false);
            setState((prev) => (prev ? forceSave(dismissMonthlyRecap(prev)) : prev));
          }}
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
          if (res.breakdownChoice) {
            setState((prev) => (prev ? forceSave(resolveBreakdown(prev, res.breakdownChoice!)) : prev));
            triggerHaptic('light');
            return;
          }
          if (res.openBackhaul) {
            setState(forceSave(res.state));
            setInboxOpen(false);
            return;
          }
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

      {notifPrefs.showToasts && (
        <ToastStack
          toasts={visibleToasts}
          onDismiss={(id) =>
            setState((prev) =>
              prev ? { ...prev, toasts: prev.toasts.filter((t) => t.id !== id) } : prev
            )
          }
          onTapToast={(t) => {
            const hay = `${t.title} ${t.message}`.toLowerCase();
            if (hay.includes('inbox') || hay.includes('breakdown') || hay.includes('recap') || hay.includes('offer')) {
              setInboxOpen(true);
            } else if (hay.includes('hub') || hay.includes('park') || hay.includes('fleet')) {
              setActiveTab('fleet');
            } else if (hay.includes('contract') || hay.includes('market') || hay.includes('tender')) {
              setActiveTab('market');
            }
          }}
        />
      )}
    </div>
  );
}
