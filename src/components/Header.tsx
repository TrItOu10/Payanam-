import { Mail, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { GameSpeed, GameState } from '../types/game';
import { formatMoney, formatSimClock } from '../utils/format';

interface Props {
  state: GameState;
  soundMuted: boolean;
  unreadInboxCount?: number;
  onOpenInbox?: () => void;
  onToggleMute: () => void;
  onSetSpeed: (speed: GameSpeed) => void;
}

const SPEEDS: GameSpeed[] = [0, 1, 2, 5, 10];

export function Header({ state, soundMuted, unreadInboxCount = 0, onOpenInbox, onToggleMute, onSetSpeed }: Props) {
  const clock = formatSimClock(state.simHours);

  return (
    <header className="sticky top-0 z-30 pt-safe px-safe bg-[#0B111A]/95 backdrop-blur-md border-b border-slate-800/90">
      <div className="h-14 px-3 sm:px-5 flex items-center justify-between gap-3">
      {/* Left: Company / Clock */}
      <div className="min-w-0 flex items-center gap-3">
        <div className="min-w-0">
          <div className="font-display font-semibold text-sm sm:text-base text-white truncate leading-tight">
            {state.companyName}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-400 font-mono-num whitespace-nowrap leading-tight">
            Day {clock.day} · {clock.dateLabel} · {clock.timeLabel}
          </div>
        </div>
      </div>

      {/* Center/Right: Cash + Inbox + Mute + Speed Controls */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="hidden sm:block text-right">
          <div className="text-[10px] text-slate-400 leading-tight">Available Cash</div>
          <div
            className={`font-mono-num text-sm font-semibold leading-tight ${
              state.cashInr < 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {formatMoney(state.cashInr, state.currency, { compact: false })}
          </div>
        </div>

        {onOpenInbox && (
          <button
            type="button"
            onClick={onOpenInbox}
            aria-label="Open Freight Office Inbox"
            title="Freight Office Inbox"
            className="relative w-9 h-9 rounded-lg border bg-[#111827] border-slate-800 text-slate-200 hover:text-amber-300 hover:border-amber-500/40 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Mail className="w-4 h-4" />
            {unreadInboxCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold font-mono-num flex items-center justify-center leading-none shadow">
                {unreadInboxCount > 9 ? '9+' : unreadInboxCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={soundMuted ? 'Unmute sounds' : 'Mute sounds'}
          title={soundMuted ? 'Sound muted' : 'Sound on'}
          className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
            soundMuted
              ? 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
              : 'bg-[#111827] border-slate-800 text-amber-400 hover:text-amber-300'
          }`}
        >
          {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {/* Simulation Speed Controls */}
        <div
          className="flex items-center bg-[#111827] border border-slate-800 rounded-lg p-0.5"
          role="group"
          aria-label="Simulation speed controls"
        >
          {SPEEDS.map((spd) => {
            const active = state.speed === spd;
            return (
              <button
                key={spd}
                type="button"
                onClick={() => onSetSpeed(spd)}
                aria-label={spd === 0 ? 'Pause simulation' : `Speed ${spd}x`}
                className={`min-w-[30px] sm:min-w-[34px] h-8 px-1.5 rounded-md text-xs font-mono-num font-medium flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? spd === 0
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {spd === 0 ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : spd === 1 ? (
                  <span className="flex items-center gap-0.5">
                    <Play className="w-2.5 h-2.5 fill-current hidden sm:inline" />
                    1x
                  </span>
                ) : (
                  `${spd}x`
                )}
              </button>
            );
          })}
        </div>
      </div>
      </div>
    </header>
  );
}
