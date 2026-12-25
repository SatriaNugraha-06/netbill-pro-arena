import type { AppSettings, BillingPackage, PCTier, PCUnit, SessionMetrics } from '@/types/billing';

export function formatRp(num: number | string | null | undefined): string {
  const val = Math.round(Number(num) || 0);
  return 'Rp ' + val.toLocaleString('id-ID');
}

export function pad2(n: number): string {
  return String(Math.floor(Math.max(0, n))).padStart(2, '0');
}

export function formatDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

export function formatDateTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isSameDay(tsA: number, tsB: number): boolean {
  const a = new Date(tsA);
  const b = new Date(tsB);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
}

export function getHourlyRate(tier: PCTier, settings: AppSettings): number {
  return tier === 'vip' ? Number(settings.rateVip) : Number(settings.rateRegular);
}

export function getPackagePrice(pkg: BillingPackage, tier: PCTier): number {
  return tier === 'vip' ? Number(pkg.priceVip) : Number(pkg.priceRegular);
}

export function calculateBillingAmount(minutes: number, ratePerHour: number): number {
  return Math.ceil(((minutes / 60) * ratePerHour) / 500) * 500;
}

export function calculateSessionMetrics(
  pc: PCUnit,
  settings: AppSettings,
  now: number = Date.now()
): SessionMetrics | null {
  if (!pc.session) return null;

  const s = pc.session;
  const rate = getHourlyRate(pc.tier, settings);

  // Exclude paused duration from elapsed time
  const activePauseMs = s.pausedAt ? Math.max(0, now - s.pausedAt) : 0;
  const totalPausedMs = (s.totalPausedMs || 0) + activePauseMs;
  const elapsedSec = Math.max(0, Math.floor((now - s.startTime - totalPausedMs) / 1000));
  const fnbTotal = (s.orders || []).reduce((sum, item) => sum + item.price * item.qty, 0);
  const prepaidPaidAmount = s.prepaidPaid ? Math.max(0, Number(s.prepaidPaidAmount) || 0) : 0;

  if (s.mode === 'prepaid') {
    const totalSec = s.durationMinutes * 60;
    const remainingSec = Math.max(0, totalSec - elapsedSec);

    const baseBillingAmount =
      typeof s.customBillingAmount === 'number'
        ? s.customBillingAmount
        : calculateBillingAmount(s.durationMinutes, rate);

    const grossBillingAmount = baseBillingAmount;
    const billingAmount = Math.max(0, grossBillingAmount - prepaidPaidAmount);
    const warnThreshold = (settings.warningMinutes || 5) * 60;

    let status: SessionMetrics['status'] = 'active';
    if (s.pausedAt) {
      status = 'paused';
    } else if (remainingSec <= 0) {
      status = 'expired';
    } else if (remainingSec <= warnThreshold) {
      status = 'warning';
    }

    const durationText = s.packageName
      ? `${s.packageName} (${s.durationMinutes}m)`
      : `${s.durationMinutes} Menit (Paket)`;

    return {
      status,
      elapsedSec: Math.min(elapsedSec, totalSec),
      remainingSec,
      overtimeSec: 0,
      overtimeBilledMinutes: 0,
      baseBillingAmount,
      overtimeAmount: 0,
      prepaidPaidAmount,
      grossBillingAmount,
      billingAmount,
      fnbTotal,
      grandTotal: billingAmount + fnbTotal,
      durationText,
    };
  }

  const elapsedMinutes = Math.max(settings.minOpenMinutes || 15, Math.ceil(elapsedSec / 60));
  const baseBillingAmount = calculateBillingAmount(elapsedMinutes, rate);
  const grossBillingAmount = baseBillingAmount;
  const billingAmount = Math.max(0, grossBillingAmount - prepaidPaidAmount);

  return {
    status: s.pausedAt ? 'paused' : 'active',
    elapsedSec,
    remainingSec: null,
    overtimeSec: 0,
    overtimeBilledMinutes: 0,
    baseBillingAmount,
    overtimeAmount: 0,
    prepaidPaidAmount,
    grossBillingAmount,
    billingAmount,
    fnbTotal,
    grandTotal: billingAmount + fnbTotal,
    durationText: `${Math.ceil(elapsedSec / 60)} Menit (Open)`,
  };
}
