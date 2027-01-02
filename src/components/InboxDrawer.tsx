import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Landmark,
  Mail,
  Sparkles,
  X,
} from 'lucide-react';
import { GameState, InboxMessage } from '../types/game';
import { formatSimClock } from '../utils/format';

interface InboxDrawerProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onMarkAllRead: () => void;
  onMarkRead: (messageId: string) => void;
  onAction: (messageId: string, actionId: string) => void;
}

type InboxFilter = 'all' | 'important' | 'unread' | 'read';

function isMessageImportant(msg: InboxMessage, simHours: number): boolean {
  const expired = Boolean(msg.expiresAtHours && simHours > msg.expiresAtHours && !msg.resolved);
  if (msg.resolved || expired) return false;
  if (msg.type === 'driver_alert') return true;
  if (msg.type === 'direct_offer') return true;
  if (msg.actions && msg.actions.length > 0) return true;
  const hay = `${msg.title} ${msg.body}`.toLowerCase();
  return (
    hay.includes('penalty') ||
    hay.includes('missed') ||
    hay.includes('breakdown') ||
    hay.includes('emi') ||
    hay.includes('overdue') ||
    hay.includes('low cash') ||
    hay.includes('bankrupt')
  );
}

function getTypeMeta(type: InboxMessage['type']) {
  if (type === 'direct_offer') {
    return {
      label: 'Client Offer',
      icon: Sparkles,
      badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    };
  }
  if (type === 'driver_alert') {
    return {
      label: 'Driver Alert',
      icon: AlertTriangle,
      badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    };
  }
  if (type === 'bank_notice') {
    return {
      label: 'Treasury / Bank',
      icon: Landmark,
      badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    };
  }
  return {
    label: 'Regulatory',
    icon: Building2,
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  };
}

export const InboxDrawer: React.FC<InboxDrawerProps> = ({
  open,
  state,
  onClose,
  onMarkAllRead,
  onMarkRead,
  onAction,
}) => {
  const [filter, setFilter] = useState<InboxFilter>('all');

  const { importantList, unreadList, readList, totalUnread, totalImportant } = useMemo(() => {
    const raw = [...(state.inboxMessages ?? [])].sort((a, b) => {
      // Unread always rises to the top, then newest first
      if (a.read !== b.read) return a.read ? 1 : -1;
      return b.createdAtHours - a.createdAtHours;
    });

    const important: InboxMessage[] = [];
    const unread: InboxMessage[] = [];
    const read: InboxMessage[] = [];

    let unreadCount = 0;
    let importantCount = 0;

    for (const msg of raw) {
      const imp = isMessageImportant(msg, state.simHours);
      if (!msg.read) unreadCount += 1;
      if (imp) importantCount += 1;

      if (imp) {
        important.push(msg);
      } else if (!msg.read) {
        unread.push(msg);
      } else {
        read.push(msg);
      }
    }

    return {
      importantList: important,
      unreadList: unread,
      readList: read,
      totalUnread: unreadCount,
      totalImportant: importantCount,
    };
  }, [state.inboxMessages, state.simHours]);

  if (!open) return null;

  const allCount = (state.inboxMessages ?? []).length;
  const allUnread = [...(state.inboxMessages ?? [])]
    .filter((m) => !m.read)
    .sort((a, b) => b.createdAtHours - a.createdAtHours);
  const allRead = [...(state.inboxMessages ?? [])]
    .filter((m) => m.read)
    .sort((a, b) => b.createdAtHours - a.createdAtHours);
  const allImportant = [...(state.inboxMessages ?? [])]
    .filter((m) => isMessageImportant(m, state.simHours))
    .sort((a, b) => {
      if (a.read !== b.read) return a.read ? 1 : -1;
      return b.createdAtHours - a.createdAtHours;
    });

  const renderMessage = (msg: InboxMessage, highlightImportant?: boolean) => {
    const meta = getTypeMeta(msg.type);
    const Icon = meta.icon;
    const clk = formatSimClock(msg.createdAtHours);
    const expired = Boolean(msg.expiresAtHours && state.simHours > msg.expiresAtHours && !msg.resolved);

    return (
      <div
        key={msg.id}
        onClick={() => !msg.read && onMarkRead(msg.id)}
        className={`rounded-2xl border p-3.5 transition ${
          highlightImportant
            ? 'bg-rose-950/20 border-rose-500/40 shadow-sm'
            : msg.read
            ? 'bg-slate-900/50 border-slate-800/80'
            : 'bg-slate-900/95 border-amber-500/45 shadow-sm shadow-amber-500/5'
        }`}
      >
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border ${meta.badge}`}>
              <Icon className="h-3 w-3" />
              {meta.label}
            </span>
            {!msg.read && (
              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                New
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] text-slate-500 font-mono-num flex items-center gap-1">
              {!msg.read && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
              D{clk.day} {String(clk.hour).padStart(2, '0')}:00
            </span>
          </div>
        </div>

        <div className="text-[13px] font-bold text-slate-100 leading-snug">{msg.title}</div>
        <div className="text-[11px] text-slate-400 mt-0.5">{msg.sender}</div>
        <p className="text-xs text-slate-300 mt-2 leading-relaxed">{msg.body}</p>

        {msg.expiresAtHours && !msg.resolved && (
          <div className={`mt-2 flex items-center gap-1 text-[11px] font-mono-num ${expired ? 'text-rose-400' : 'text-amber-400'}`}>
            <Clock className="h-3 w-3" />
            {expired
              ? 'Offer expired'
              : `Expires in ${Math.max(0.5, msg.expiresAtHours - state.simHours).toFixed(1)}h`}
          </div>
        )}

        {msg.resolved && msg.resolvedLabel && (
          <div className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-lg">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {msg.resolvedLabel}
          </div>
        )}

        {!msg.resolved && !expired && msg.actions && msg.actions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {msg.actions.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAction(msg.id, act.id);
                }}
                className={`min-h-[44px] sm:min-h-[40px] flex-1 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  act.style === 'primary'
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : act.style === 'danger'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30'
                    : 'bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700'
                }`}
              >
                {act.label}
              </button>
            ))}
          </div>
        )}

        {!msg.read && (
          <div className="mt-3 pt-2.5 border-t border-slate-800/70 flex justify-end">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onMarkRead(msg.id);
              }}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-500/20 border border-slate-700 hover:border-emerald-500/40 text-xs font-semibold text-slate-200 hover:text-emerald-300 transition cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              Mark as read
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderSection = (
    title: string,
    count: number,
    accent: string,
    items: InboxMessage[],
    highlightImportant?: boolean
  ) => {
    if (items.length === 0) return null;
    return (
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1 pt-1">
          <h3 className={`text-[11px] font-bold uppercase tracking-wider ${accent}`}>
            {title}
          </h3>
          <span className="text-[10px] font-mono-num text-slate-500">{count}</span>
        </div>
        <div className="space-y-2">
          {items.map((m) => renderMessage(m, highlightImportant))}
        </div>
      </section>
    );
  };

  const tabs: { id: InboxFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: allCount },
    { id: 'important', label: 'Important', count: totalImportant },
    { id: 'unread', label: 'Unread', count: totalUnread },
    { id: 'read', label: 'Read', count: allRead.length },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/65 backdrop-blur-xs"
        onClick={onClose}
      />
      <aside className="relative z-10 w-full max-w-md h-full bg-[#0E1520] border-l border-slate-800 flex flex-col shadow-2xl pt-safe pb-safe">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-800/90">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Mail className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 leading-tight">Freight Office</h2>
              <p className="text-[11px] text-slate-400">
                {totalUnread > 0 ? `${totalUnread} unread` : 'All caught up'}
                {totalImportant > 0 ? ` · ${totalImportant} important` : ''}
                {` · ${allCount}/25`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {totalUnread > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="min-h-[38px] inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-400 hover:text-amber-300 px-2.5 py-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 transition cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Freight Office"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Sort/Filter Tabs */}
        <div className="px-3 pt-2.5 pb-2 border-b border-slate-800/70 flex items-center gap-1.5 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition cursor-pointer ${
                filter === tab.id
                  ? tab.id === 'important'
                    ? 'bg-rose-500 text-white'
                    : 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] font-mono-num px-1.5 py-0.5 rounded-full ${
                  filter === tab.id ? 'bg-black/20' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {allCount === 0 ? (
            <div className="py-16 text-center px-6">
              <Mail className="h-9 w-9 text-slate-700 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-300">Inbox is quiet</p>
              <p className="text-xs text-slate-500 mt-1">
                Direct client spot offers, live driver alerts, loan reminders, and project notices appear here.
              </p>
            </div>
          ) : filter === 'all' ? (
            <>
              {renderSection('Important · Action Needed', importantList.length, 'text-rose-400', importantList, true)}
              {renderSection('Unread', unreadList.length, 'text-amber-400', unreadList)}
              {renderSection('Read', readList.length, 'text-slate-400', readList)}
            </>
          ) : filter === 'important' ? (
            allImportant.length > 0 ? (
              renderSection('Important · Action Needed', allImportant.length, 'text-rose-400', allImportant, true)
            ) : (
              <p className="text-xs text-slate-500 text-center py-12">No urgent items needing action.</p>
            )
          ) : filter === 'unread' ? (
            allUnread.length > 0 ? (
              renderSection('Unread', allUnread.length, 'text-amber-400', allUnread)
            ) : (
              <p className="text-xs text-slate-500 text-center py-12">No unread messages — all caught up!</p>
            )
          ) : allRead.length > 0 ? (
            renderSection('Read', allRead.length, 'text-slate-400', allRead)
          ) : (
            <p className="text-xs text-slate-500 text-center py-12">No read messages yet.</p>
          )}
        </div>
      </aside>
    </div>
  );
};
