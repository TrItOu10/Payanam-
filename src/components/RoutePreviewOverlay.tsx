import React from 'react';
import { Clock, Fuel, MapPin, Receipt, Route, TrendingUp, X } from 'lucide-react';
import { CITY_MAP } from '../data/cities';
import { CurrencyCode, RoutePreviewData } from '../types/game';
import { getRouteDemandBadgeClass } from '../engine/routeDemand';
import { formatMoney } from '../utils/format';

interface RoutePreviewOverlayProps {
  preview: RoutePreviewData;
  currency: CurrencyCode;
  onClose: () => void;
  onDispatch: (contractId: string) => void;
}

export const RoutePreviewOverlay: React.FC<RoutePreviewOverlayProps> = ({
  preview,
  currency,
  onClose,
  onDispatch,
}) => {
  const orig = CITY_MAP[preview.originCityId];
  const dest = CITY_MAP[preview.destinationCityId];
  const profitPositive = preview.estNetProfitInr >= 0;

  return (
    <div className="absolute bottom-3 left-3 right-3 sm:left-auto sm:right-4 sm:bottom-4 sm:w-[356px] z-30 rounded-2xl bg-[#0F172A]/95 border border-amber-500/45 shadow-2xl backdrop-blur-md p-3.5">
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-400">
            <Route className="h-3.5 w-3.5 shrink-0" />
            <span>Route Preview · {preview.mode.toUpperCase()}</span>
            {preview.routeDemandLevel && (
              <span
                className={`px-1.5 py-0.5 rounded border text-[9px] font-semibold tracking-normal normal-case ${getRouteDemandBadgeClass(preview.routeDemandLevel)}`}
              >
                {preview.routeDemandLevel} Demand · {(preview.routeDemandMultiplier ?? 1).toFixed(1)}×
              </span>
            )}
          </div>
          <div className="text-sm font-bold text-slate-100 flex items-center gap-1.5 mt-0.5">
            <MapPin className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">{orig?.name ?? 'Origin'}</span>
            <span className="text-slate-500">→</span>
            <span className="truncate">{dest?.name ?? 'Destination'}</span>
          </div>
          <div className="text-[11px] text-slate-400 truncate">
            {preview.terminalOriginLabel && preview.terminalDestLabel
              ? `${preview.terminalOriginLabel} → ${preview.terminalDestLabel} · `
              : ''}
            {preview.highway}
          </div>
          {preview.routeDemandReason && (
            <div className="text-[10px] text-slate-500 mt-0.5 truncate">
              {preview.routeDemandReason}
              {preview.volumetricWeightKg
                ? ` · Vol. ${(preview.volumetricWeightKg / 1000).toFixed(1)}t`
                : ''}
            </div>
          )}
        </div>
        <button
          onClick={onClose}
          aria-label="Close route preview"
          className="h-8 w-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px] mb-3">
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-2.5 py-2">
          <div className="text-slate-400">Adjusted Dist.</div>
          <div className="font-mono-num font-bold text-slate-100">
            {preview.distanceKm.toLocaleString()} km ({preview.terrainMultiplier.toFixed(2)}×)
          </div>
        </div>
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-2.5 py-2">
          <div className="text-slate-400 flex items-center gap-1">
            <Clock className="h-3 w-3 text-sky-400" />
            Est. Transit
          </div>
          <div className="font-mono-num font-bold text-slate-100">{preview.estEtaHours.toFixed(1)} hrs</div>
        </div>
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-2.5 py-2">
          <div className="text-slate-400 flex items-center gap-1">
            <Fuel className="h-3 w-3 text-amber-400" />
            Fuel / Energy
          </div>
          <div className="font-mono-num font-bold text-amber-300">
            {formatMoney(preview.estFuelInr, currency, { compact: true })}
          </div>
        </div>
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-2.5 py-2">
          <div className="text-slate-400 flex items-center gap-1">
            <Receipt className="h-3 w-3 text-rose-400" />
            {preview.handlingFeeInr ? 'Tolls & Handling' : 'Tolls / Fees'}
          </div>
          <div className="font-mono-num font-bold text-slate-200">
            {formatMoney(preview.estFeesInr, currency, { compact: true })}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
        <div>
          <div className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
            <TrendingUp className="h-3 w-3" />
            Projected Net
          </div>
          <div
            className={`text-sm font-mono-num font-bold ${
              profitPositive ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {profitPositive ? '+' : ''}
            {formatMoney(preview.estNetProfitInr, currency)}
          </div>
        </div>
        <button
          onClick={() => onDispatch(preview.contractId)}
          className="min-h-[40px] px-4 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400"
        >
          Dispatch
        </button>
      </div>
    </div>
  );
};
