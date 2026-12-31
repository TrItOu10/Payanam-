import React, { useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Power,
  Send,
  UserPlus,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { MANAGER_CATALOG, getManagerState } from '../engine/lateGame';
import { GameState, ManagerRole } from '../types/game';
import { formatMoney } from '../utils/format';

interface StaffViewProps {
  state: GameState;
  onHire: (role: ManagerRole) => void;
  onFire: (role: ManagerRole) => void;
  onToggle: (role: ManagerRole) => void;
  onSetMaintenanceThreshold: (threshold: 35 | 45 | 55) => void;
}

type StaffSection = 'all' | ManagerRole;

const ROLE_ICONS: Record<ManagerRole, React.ComponentType<{ className?: string }>> = {
  hr: Briefcase,
  maintenance: Wrench,
  dispatch: Send,
};

const ROLE_SHORT_LABELS: Record<ManagerRole, string> = {
  hr: 'HR & Drivers',
  maintenance: 'Maintenance',
  dispatch: 'Dispatch',
};

export const StaffView: React.FC<StaffViewProps> = ({
  state,
  onHire,
  onFire,
  onToggle,
  onSetMaintenanceThreshold,
}) => {
  const [section, setSection] = useState<StaffSection>('all');

  const hiredManagers = (state.managers ?? []).filter((m) => m.hired);
  const activeManagers = hiredManagers.filter((m) => m.enabled);
  const monthlyPayroll = activeManagers.reduce((s, m) => s + m.monthlySalaryInr, 0);
  const dailyPayroll = Math.round(monthlyPayroll / 30);
  const totalActions = hiredManagers.reduce((s, m) => s + m.actionsPerformed, 0);

  const visibleCatalog =
    section === 'all'
      ? MANAGER_CATALOG
      : MANAGER_CATALOG.filter((item) => item.role === section);

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-5 pb-24 lg:pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <Users className="w-6 h-6 text-amber-400" />
            Staff &amp; Management
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Hire optional salaried department leads to automate fatigue swaps, preventive servicing, and outbound dispatching.
          </p>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
          <div className="text-xs text-slate-400">Active Managers</div>
          <div className="font-mono-num text-xl font-semibold text-white mt-1">
            {activeManagers.length} / {MANAGER_CATALOG.length}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
          <div className="text-xs text-slate-400 flex items-center gap-1">
            <Wallet className="w-3 h-3 text-amber-400" />
            Daily Payroll
          </div>
          <div className="font-mono-num text-xl font-semibold text-amber-300 mt-1">
            {formatMoney(dailyPayroll, state.currency, { compact: true })}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
          <div className="text-xs text-slate-400">Monthly Commitment</div>
          <div className="font-mono-num text-xl font-semibold text-slate-100 mt-1">
            {formatMoney(monthlyPayroll, state.currency, { compact: true })}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800/90">
          <div className="text-xs text-slate-400">Automated Actions</div>
          <div className="font-mono-num text-xl font-semibold text-emerald-400 mt-1">
            {totalActions}
          </div>
        </div>
      </div>

      {/* Separate Department Options */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSection('all')}
          className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            section === 'all'
              ? 'bg-amber-500 text-slate-950'
              : 'bg-[#111827] border border-slate-800 text-slate-300 hover:text-white'
          }`}
        >
          All Departments
        </button>
        {MANAGER_CATALOG.map((meta) => {
          const m = getManagerState(state, meta.role);
          const Icon = ROLE_ICONS[meta.role];
          const active = section === meta.role;
          return (
            <button
              key={meta.role}
              type="button"
              onClick={() => setSection(meta.role)}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-[#111827] border border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{ROLE_SHORT_LABELS[meta.role]}</span>
              {m.hired && (
                <span
                  className={`w-2 h-2 rounded-full ${
                    active ? 'bg-slate-950' : m.enabled ? 'bg-emerald-400' : 'bg-slate-500'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Spacious Department Cards */}
      <div className={section === 'all' ? 'space-y-3' : 'space-y-4'}>
        {visibleCatalog.map((meta) => {
          const m = getManagerState(state, meta.role);
          const Icon = ROLE_ICONS[meta.role];
          const onboarding = Math.round(meta.monthlySalaryInr * 0.5);

          return (
            <div
              key={meta.role}
              className={`rounded-2xl border p-5 transition-colors ${
                m.hired && m.enabled
                  ? 'bg-emerald-950/15 border-emerald-500/35'
                  : 'bg-[#111827] border-slate-800/90'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-3 flex-1 min-w-0">
                  <div className="flex items-start gap-3">
                    <div className="h-11 w-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-base font-bold text-white">
                          {meta.title}
                        </h2>
                        {m.hired ? (
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                              m.enabled
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                          >
                            {m.enabled ? 'Active' : 'Paused'}
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-800/80 text-slate-400 border border-slate-700">
                            Open Role
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{meta.subtitle}</p>
                    </div>
                  </div>

                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {meta.bullets.map((b, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  {m.hired && meta.role === 'maintenance' && (
                    <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 max-w-xs">
                      <div className="text-[10px] font-bold uppercase text-slate-400 mb-2">
                        Auto-Service Condition Threshold
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {([35, 45, 55] as const).map((th) => (
                          <button
                            key={th}
                            type="button"
                            onClick={() => onSetMaintenanceThreshold(th)}
                            className={`min-h-[38px] rounded-lg text-xs font-mono-num font-bold border cursor-pointer ${
                              (m.maintenanceThreshold ?? 45) === th
                                ? 'bg-amber-500 text-slate-950 border-amber-400'
                                : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
                            }`}
                          >
                            &lt;{th}%
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right-side Salary & Actions */}
                <div className="md:w-64 shrink-0 flex flex-col gap-3 pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-slate-800/80 md:pl-5">
                  <div className="flex md:flex-col justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-slate-400">Monthly Salary</div>
                      <div className="font-mono-num text-lg font-bold text-white">
                        {formatMoney(meta.monthlySalaryInr, state.currency, { compact: true })}
                        <span className="text-xs font-normal text-slate-400"> /mo</span>
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-500">
                        ~{formatMoney(Math.round(meta.monthlySalaryInr / 30), state.currency, { compact: true })} /day
                      </div>
                    </div>
                    {m.hired && (
                      <div className="text-right md:text-left">
                        <div className="text-[11px] text-slate-400">Actions Performed</div>
                        <div className="font-mono-num text-base font-semibold text-emerald-400">
                          {m.actionsPerformed}
                        </div>
                      </div>
                    )}
                  </div>

                  {!m.hired ? (
                    <button
                      type="button"
                      onClick={() => onHire(meta.role)}
                      className="min-h-[44px] w-full rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="h-4 w-4" />
                      Hire ({formatMoney(onboarding, state.currency, { compact: true })} retainer)
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onToggle(meta.role)}
                        className={`min-h-[44px] flex-1 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                          m.enabled
                            ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                            : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" />
                        {m.enabled ? 'Pause' : 'Resume'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onFire(meta.role)}
                        className="min-h-[44px] px-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold hover:bg-rose-500/25 cursor-pointer"
                      >
                        Release
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Note on Driver Payroll */}
      <div className="rounded-2xl bg-[#0D1420] border border-slate-800/80 px-4 py-3 text-xs text-slate-400">
        Active driver assignments and fatigue levels are managed directly inside{' '}
        <span className="text-slate-200 font-semibold">Fleet &amp; Yard</span>. Salaries for hired &amp; active managers are prorated daily on your P&amp;L.
      </div>
    </div>
  );
};
