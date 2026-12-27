import type { Currency } from '../types';

// Reference exchange rates against UZS (base storage currency)
export const UZS_PER_CURRENCY: Record<Currency, number> = {
  UZS: 1,
  USD: 12850,
  EUR: 13920,
};

export function convertFromUzs(amountUzs: number, target: Currency): number {
  return amountUzs / UZS_PER_CURRENCY[target];
}

export function formatMoney(amountUzs: number, currency: Currency, compact = false): string {
  const value = convertFromUzs(amountUzs, currency);
  const symbol = currency === 'UZS' ? 'UZS' : currency === 'USD' ? 'USD' : 'EUR';

  if (compact) {
    const abs = Math.abs(value);
    if (currency === 'UZS') {
      if (abs >= 1e9) return `${(value / 1e9).toFixed(1)} млрд UZS`;
      if (abs >= 1e6) return `${(value / 1e6).toFixed(1)} млн UZS`;
      if (abs >= 1e3) return `${(value / 1e3).toFixed(0)} тыс. UZS`;
      return `${Math.round(value)} UZS`;
    }
    if (abs >= 1e6) return `${(value / 1e6).toFixed(2)}M ${symbol}`;
    if (abs >= 1e3) return `${(value / 1e3).toFixed(1)}K ${symbol}`;
    return `${Math.round(value)} ${symbol}`;
  }

  return `${new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: currency === 'UZS' ? 0 : 0,
  }).format(Math.round(value))} ${symbol}`;
}

export function formatNumber(value: number, decimals = 0): string {
  return new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const parts = iso.slice(0, 10).split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toLocaleDateString('ru-RU')} ${d.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function statusColorClass(status: string): string {
  switch (status) {
    case 'completed':
    case 'in_stock':
    case 'active':
    case 'operational':
    case 'resolved':
    case 'approved':
    case 'mandatory':
    case 'low':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'delayed':
    case 'critical':
    case 'high':
    case 'maintenance':
      return 'text-red-700 dark:text-red-400';
    case 'low_stock':
    case 'ordered':
    case 'on_hold':
    case 'in_review':
    case 'medium':
    case 'verify_edition':
    case 'standby':
      return 'text-amber-700 dark:text-amber-400';
    default:
      return 'text-[var(--ink-secondary)]';
  }
}
