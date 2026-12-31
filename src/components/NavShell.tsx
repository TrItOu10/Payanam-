import React, { useState } from 'react';
import {
  Building2,
  ClipboardList,
  Globe,
  Landmark,
  LayoutDashboard,
  Leaf,
  Map,
  Menu,
  Settings,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { GameState, NavTab } from '../types/game';
import { formatMoney, formatStars } from '../utils/format';
import { calculateNetWorthInr } from '../engine/simulation';
import { getCompanyLevel } from '../data/vehicles';

interface Props {
  activeTab: NavTab;
  onSelect: (tab: NavTab) => void;
  state: GameState;
}

interface NavEntry {
  id: NavTab;
  label: string;
  mobileLabel: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SIDEBAR_GROUPS: { title: string; items: NavEntry[] }[] = [
  {
    title: 'Operations',
    items: [
      { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Home', desc: 'Live overview', icon: LayoutDashboard },
      { id: 'map', label: 'India & World Map', mobileLabel: 'Map', desc: 'Routes & hubs', icon: Map },
      { id: 'fleet', label: 'Fleet & Yard', mobileLabel: 'Fleet', desc: 'Vehicles & drivers', icon: Truck },
      { id: 'market', label: 'Contracts', mobileLabel: 'Market', desc: 'Loads & projects', icon: ClipboardList },
    ],
  },
  {
    title: 'Management',
    items: [
      { id: 'hubs', label: 'Hubs & Cross-Dock', mobileLabel: 'Hubs', desc: 'Warehouses & bays', icon: Building2 },
      { id: 'staff', label: 'Staff & Managers', mobileLabel: 'Staff', desc: 'Automated leads', icon: Users },
      { id: 'international', label: 'International', mobileLabel: 'Global', desc: 'Cross-border trade', icon: Globe },
      { id: 'esg', label: 'ESG & Trophies', mobileLabel: 'ESG', desc: 'Credits & awards', icon: Leaf },
    ],
  },
  {
    title: 'Corporate',
    items: [
      { id: 'finance', label: 'Finance & Treasury', mobileLabel: 'Finance', desc: 'P&L, loans & hedges', icon: Landmark },
      { id: 'settings', label: 'Settings', mobileLabel: 'Settings', desc: 'Save, currency & app', icon: Settings },
    ],
  },
];

const MOBILE_PRIMARY: NavEntry[] = SIDEBAR_GROUPS[0].items;
const MOBILE_MORE_ITEMS: NavEntry[] = [...SIDEBAR_GROUPS[1].items, ...SIDEBAR_GROUPS[2].items];
const MORE_TAB_IDS = new Set<NavTab>(MOBILE_MORE_ITEMS.map((i) => i.id));

function getNavBadge(id: NavTab, state: GameState): { text: string; tone: 'danger' | 'neutral' | 'amber' | 'sky' } | null {
  if (id === 'fleet' && (Boolean(state.pendingBreakdown) || state.vehicles.some((v) => v.condition < 35))) {
    return { text: '!', tone: 'danger' };
  }
  if (id === 'dashboard' && state.activeTrips.length > 0) {
    return { text: String(state.activeTrips.length), tone: 'amber' };
  }
  if (id === 'staff') {
    const activeManagers = (state.managers ?? []).filter((m) => m.hired && m.enabled).length;
    if (activeManagers > 0) return { text: String(activeManagers), tone: 'sky' };
  }
  return null;
}

export function DesktopSidebar({ activeTab, onSelect, state }: Props) {
  const netWorth = calculateNetWorthInr(state);
  const levelInfo = getCompanyLevel(netWorth);

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-60 xl:w-64 shrink-0 border-r border-slate-800/90 bg-[#0D1420] min-h-screen sticky top-0 h-screen">
      <div className="h-14 px-5 flex items-center border-b border-slate-800/90">
        <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
          Payanam
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-4">
        {SIDEBAR_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {group.title}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const badge = getNavBadge(item.id, state);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelect(item.id)}
                  className={`w-full h-10 px-3.5 rounded-xl flex items-center justify-between text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-amber-500/14 text-amber-300'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {badge && (
                    <span
                      className={`text-xs font-mono-num ${
                        badge.tone === 'danger'
                          ? 'text-rose-400 font-semibold'
                          : badge.tone === 'sky'
                          ? 'text-sky-400 font-semibold'
                          : 'text-slate-400'
                      }`}
                    >
                      {badge.text}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800/90 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Net Worth (Lv.{levelInfo.level})</span>
          <span className="font-mono-num font-medium text-slate-100">
            {formatMoney(netWorth, state.currency, { compact: true })}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Rating</span>
          <span className="font-mono-num text-amber-400">{formatStars(state.reputation)} / 5.0</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Fleet · Hubs</span>
          <span className="font-mono-num text-slate-300">
            {state.vehicles.length} · {state.hubs.length}
          </span>
        </div>
      </div>
    </aside>
  );
}

export function MobileBottomNav({ activeTab, onSelect, state }: Props) {
  const [moreOpen, setMoreOpen] = useState(false);
  const hasUrgentFleet =
    Boolean(state.pendingBreakdown) || state.vehicles.some((v) => v.condition < 35);
  const idleCount = state.vehicles.filter((v) => v.status === 'idle').length;
  const activeManagers = (state.managers ?? []).filter((m) => m.hired && m.enabled).length;
  const isMoreActive = MORE_TAB_IDS.has(activeTab);

  return (
    <>
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className="absolute inset-0 bg-black/65 backdrop-blur-xs"
            onClick={() => setMoreOpen(false)}
          />
          <div className="relative z-10 rounded-t-3xl bg-[#0E1520] border-t border-slate-700/80 p-4 pb-safe shadow-2xl">
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="font-display text-sm font-bold text-white">Company Sections</h3>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close sections menu"
                className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {MOBILE_MORE_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const badge = getNavBadge(item.id, state);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelect(item.id);
                      setMoreOpen(false);
                    }}
                    className={`min-h-[60px] p-3 rounded-2xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                        : 'bg-[#111827] border-slate-800 text-slate-200 active:bg-slate-800'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        active ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800/80 text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate flex items-center gap-1.5">
                        <span className="truncate">{item.mobileLabel}</span>
                        {badge && (
                          <span className="text-[10px] font-mono-num text-sky-400">{badge.text}</span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{item.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe px-safe bg-[#0B111A]/95 backdrop-blur-md border-t border-slate-800/90"
        aria-label="Primary navigation"
      >
        <div className="h-16 grid grid-cols-5">
          {MOBILE_PRIMARY.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge =
              item.id === 'fleet' && hasUrgentFleet
                ? { text: '!', tone: 'bg-rose-500 text-white' }
                : item.id === 'fleet' && idleCount > 0
                ? { text: String(idleCount), tone: 'bg-sky-500 text-slate-950' }
                : item.id === 'dashboard' && state.activeTrips.length > 0
                ? { text: String(state.activeTrips.length), tone: 'bg-amber-500 text-slate-950' }
                : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onSelect(item.id);
                }}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] min-w-[44px] transition-colors cursor-pointer ${
                  active ? 'text-amber-400' : 'text-slate-400 active:text-slate-200'
                }`}
              >
                <span className="relative">
                  <Icon className="w-5 h-5" />
                  {badge && (
                    <span
                      className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-mono-num font-bold flex items-center justify-center leading-none ${badge.tone}`}
                    >
                      {badge.text}
                    </span>
                  )}
                </span>
                <span className="text-[10px] font-medium whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] min-w-[44px] transition-colors cursor-pointer ${
              isMoreActive || moreOpen ? 'text-amber-400' : 'text-slate-400 active:text-slate-200'
            }`}
          >
            <span className="relative">
              <Menu className="w-5 h-5" />
              {activeManagers > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-mono-num font-bold flex items-center justify-center leading-none bg-sky-500 text-slate-950">
                  {activeManagers}
                </span>
              )}
            </span>
            <span className="text-[10px] font-medium whitespace-nowrap">More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
