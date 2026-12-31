import { CurrencyCode } from '../types/game';

export const CURRENCY_META: Record<
  CurrencyCode,
  { code: CurrencyCode; symbol: string; name: string; rateFromInr: number; inrPerUnit: number }
> = {
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', rateFromInr: 1, inrPerUnit: 1 },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', rateFromInr: 1 / 84, inrPerUnit: 84 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', rateFromInr: 1 / 91, inrPerUnit: 91 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', rateFromInr: 1 / 106, inrPerUnit: 106 },
};

export function convertFromInr(amountInr: number, currency: CurrencyCode): number {
  return amountInr * CURRENCY_META[currency].rateFromInr;
}

export function formatMoney(
  amountInr: number,
  currency: CurrencyCode,
  opts?: { compact?: boolean; signed?: boolean }
): string {
  const { symbol, rateFromInr } = CURRENCY_META[currency];
  const value = amountInr * rateFromInr;
  const absVal = Math.abs(value);
  const sign = value < 0 ? '-' : opts?.signed && value > 0 ? '+' : '';

  if (opts?.compact) {
    if (currency === 'INR') {
      if (absVal >= 1e7) {
        return `${sign}${symbol}${(absVal / 1e7).toFixed(absVal >= 1e8 ? 1 : 2)} Cr`;
      }
      if (absVal >= 1e5) {
        return `${sign}${symbol}${(absVal / 1e5).toFixed(absVal >= 1e6 ? 1 : 2)} L`;
      }
      if (absVal >= 1e3) {
        return `${sign}${symbol}${(absVal / 1e3).toFixed(1)}k`;
      }
      return `${sign}${symbol}${Math.round(absVal).toLocaleString('en-IN')}`;
    } else {
      if (absVal >= 1e6) {
        return `${sign}${symbol}${(absVal / 1e6).toFixed(2)}M`;
      }
      if (absVal >= 1e3) {
        return `${sign}${symbol}${(absVal / 1e3).toFixed(1)}k`;
      }
      return `${sign}${symbol}${absVal.toFixed(0)}`;
    }
  }

  if (currency === 'INR') {
    return `${sign}${symbol}${Math.round(absVal).toLocaleString('en-IN')}`;
  }

  return `${sign}${symbol}${absVal.toLocaleString('en-US', {
    minimumFractionDigits: absVal < 100 ? 2 : 0,
    maximumFractionDigits: absVal < 100 ? 2 : 0,
  })}`;
}

export function formatFuelRate(rateInr: number, currency: CurrencyCode, unit: string): string {
  const { symbol, rateFromInr } = CURRENCY_META[currency];
  const val = rateInr * rateFromInr;
  return `${symbol}${val.toFixed(currency === 'INR' ? 1 : 2)}/${unit}`;
}

export function formatKm(km: number): string {
  if (km >= 1000) {
    return `${Math.round(km).toLocaleString('en-IN')} km`;
  }
  return `${Math.round(km)} km`;
}

export function formatSimClock(simHours: number): {
  day: number;
  hour: number;
  minute: number;
  dateLabel: string;
  timeLabel: string;
  season: 'Winter' | 'Summer' | 'Monsoon' | 'Festive';
} {
  const totalMinutes = Math.floor(simHours * 60);
  const day = Math.floor(totalMinutes / (24 * 60)) + 1;
  const minOfDay = totalMinutes % (24 * 60);
  const hour = Math.floor(minOfDay / 60);
  const minute = minOfDay % 60;

  // Map game day to Indian calendar months starting Oct 1 (festive quarter feels lively)
  const start = new Date(2026, 9, 1); // Oct 1, 2026
  const current = new Date(start.getTime() + (day - 1) * 86400000);
  const dateLabel = current.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timeLabel = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

  const month = current.getMonth();
  let season: 'Winter' | 'Summer' | 'Monsoon' | 'Festive' = 'Winter';
  if (month >= 9 && month <= 10) season = 'Festive';
  else if (month >= 5 && month <= 8) season = 'Monsoon';
  else if (month >= 2 && month <= 4) season = 'Summer';
  else season = 'Winter';

  return { day, hour, minute, dateLabel, timeLabel, season };
}

export function formatDurationHours(hours: number): string {
  if (hours < 1) {
    return `${Math.max(1, Math.round(hours * 60))}m`;
  }
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h >= 24) {
    const d = Math.floor(h / 24);
    const remH = h % 24;
    return remH > 0 ? `${d}d ${remH}h` : `${d}d`;
  }
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatStars(rating: number): string {
  return rating.toFixed(1);
}
