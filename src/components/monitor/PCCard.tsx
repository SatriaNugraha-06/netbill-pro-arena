import {
  ArrowLeftRight,
  BadgeCheck,
  Clock,
  CreditCard,
  ExternalLink,
  Pause,
  Pencil,
  Play,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { AppSettings, PCUnit } from '@/types/billing';
import {
  calculateSessionMetrics,
  formatDuration,
  formatRp,
  getHourlyRate,
} from '@/utils/formatters';

interface PCCardProps {
  pc: PCUnit;
  settings: AppSettings;
  now: number;
  onStart: (pc: PCUnit) => void;
  onExtend: (pc: PCUnit) => void;
  onMove: (pc: PCUnit) => void;
  onTogglePause: (pcId: string) => void;
  onVoid: (pc: PCUnit) => void;
  onManageOrders: (pcId: string) => void;
  onOrderFnb: (pcId: string) => void;
  onCheckout: (pc: PCUnit) => void;
  onOpenClientScreen: (pcId: string) => void;
}

export function PCCard({
  pc,
  settings,
  now,
  onStart,
  onExtend,
  onMove,
  onTogglePause,
  onVoid,
  onManageOrders,
  onOrderFnb,
  onCheckout,
  onOpenClientScreen,
}: PCCardProps) {
  const rate = getHourlyRate(pc.tier, settings);
  const metrics = pc.session ? calculateSessionMetrics(pc, settings, now) : null;
  const cardStatus = pc.maintenance ? 'maintenance' : metrics ? metrics.status : 'idle';

  const statusTextMap = {
    idle: 'Kosong',
    active: pc.session?.mode === 'open' ? 'Open Billing' : 'Aktif',
    warning: 'Segera Habis',
    expired: 'PC Mati • Habis',
    paused: 'Dijeda',
    maintenance: 'Maintenance',
  } as const;

  const statusBadgeVariant =
    cardStatus === 'expired' || cardStatus === 'warning' ? 'warning' : cardStatus;

  const dotColorClass = {
    idle: 'bg-[#10b981]',
    active: 'bg-[#06b6d4]',
    warning: 'bg-[#ef4444] animate-blink-dot',
    expired: 'bg-[#ef4444] animate-blink-dot',
    paused: 'bg-[#f59e0b]',
    maintenance: 'bg-[#64748b]',
  }[cardStatus];

  const cardStatusClass = cn(
    'rounded-2xl p-4 flex flex-col gap-3 relative transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2d4069]',
    cardStatus === 'active' &&
      pc.tier === 'regular' &&
      'border-[#06b6d4]/55 shadow-[0_0_22px_rgba(6,182,212,0.1)]',
    cardStatus === 'active' &&
      pc.tier === 'vip' &&
      'border-[#a855f7]/65 shadow-[0_0_24px_rgba(168,85,247,0.14)]',
    cardStatus === 'paused' &&
      'border-[#f59e0b]/60 bg-gradient-to-b from-[#f59e0b]/8 to-[#0e1526]',
    cardStatus === 'warning' && 'border-[#ef4444]! animate-pulse-alert',
    cardStatus === 'expired' &&
      'border-[#ef4444]! bg-gradient-to-b from-[#ef4444]/14 to-[#0e1526] animate-pulse-alert-fast',
    cardStatus === 'maintenance' && 'opacity-60 border-dashed'
  );

  if (!pc.session || !metrics) {
    return (
      <Card className={cardStatusClass}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-display text-[1.05rem] font-bold text-[#f1f5f9]">
              {pc.name}
            </span>
            <Badge
              variant={pc.tier}
              className="text-[0.68rem] uppercase tracking-wider px-1.5 py-0.5"
            >
              {pc.tier}
            </Badge>
            <button
              type="button"
              onClick={() => onOpenClientScreen(pc.id)}
              title={`Buka Layar Klien ${pc.name} di Tab Baru`}
              className="text-[#64748b] hover:text-[#06b6d4] transition-colors cursor-pointer"
            >
              <ExternalLink className="size-3.5" />
            </button>
          </div>
          <Badge variant={statusBadgeVariant} className="text-[0.72rem] px-2.5 py-0.5">
            <span className={cn('size-[7px] rounded-full', dotColorClass)} />
            {statusTextMap[cardStatus]}
          </Badge>
        </div>

        <div className="text-xs text-[#64748b] -mt-1.5">
          {pc.specs || 'Standard Gaming Spec'}
        </div>

        <div className="bg-[#070b14] border border-[#22304f] rounded-xl p-3 text-center">
          <div className="text-[0.72rem] text-[#94a3b8] uppercase tracking-wider">
            Tarif Per Jam
          </div>
          <div className="font-mono-num text-xl font-bold mt-0.5 text-[#94a3b8]">
            {formatRp(rate)}
          </div>
        </div>

        <div className="mt-auto">
          {pc.maintenance ? (
            <Button variant="secondary" size="sm" className="w-full" disabled>
              Dalam Perbaikan
            </Button>
          ) : (
            <Button size="sm" className="w-full" onClick={() => onStart(pc)}>
              <Play className="size-3.5 fill-current" />
              Mulai Sesi
            </Button>
          )}
        </div>
      </Card>
    );
  }

  const isPaused = Boolean(pc.session.pausedAt);
  const timerLabel = isPaused
    ? 'Timer Dijeda'
    : pc.session.mode === 'prepaid'
      ? metrics.status === 'expired'
        ? 'PC Otomatis Mati • Menunggu Bayar'
        : 'Sisa Waktu'
      : 'Durasi Berjalan';

  const timerValue =
    pc.session.mode === 'prepaid'
      ? formatDuration(metrics.remainingSec ?? 0)
      : formatDuration(metrics.elapsedSec);

  const totalItems = (pc.session.orders || []).reduce((sum, item) => sum + item.qty, 0);
  const isPaidUpfrontZeroDue = metrics.prepaidPaidAmount > 0 && metrics.grandTotal === 0;

  return (
    <Card className={cardStatusClass}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-display text-[1.05rem] font-bold text-[#f1f5f9]">{pc.name}</span>
          <Badge
            variant={pc.tier}
            className="text-[0.68rem] uppercase tracking-wider px-1.5 py-0.5"
          >
            {pc.tier}
          </Badge>
          <button
            type="button"
            onClick={() => onOpenClientScreen(pc.id)}
            title={`Buka Layar Klien ${pc.name} di Tab Baru`}
            className="text-[#64748b] hover:text-[#06b6d4] transition-colors cursor-pointer"
          >
            <ExternalLink className="size-3.5" />
          </button>
        </div>
        <Badge variant={statusBadgeVariant} className="text-[0.72rem] px-2.5 py-0.5">
          <span className={cn('size-[7px] rounded-full', dotColorClass)} />
          {statusTextMap[cardStatus]}
        </Badge>
      </div>

      <div className="flex items-center justify-between gap-2 -mt-1.5">
        <div className="text-xs text-[#64748b] truncate">
          Pelanggan: <strong className="text-[#cbd5e1]">{pc.session.customer || 'Guest'}</strong>
        </div>
        {pc.session.prepaidPaid && (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#10b981] bg-[#10b981]/12 border border-[#10b981]/30 rounded-full px-2 py-0.5 shrink-0">
            <BadgeCheck className="size-3" />
            Lunas Depan
          </span>
        )}
      </div>

      <div className="bg-[#070b14] border border-[#22304f] rounded-xl p-3 text-center">
        <div className="text-[0.72rem] text-[#94a3b8] uppercase tracking-wider">{timerLabel}</div>
        <div
          className={cn(
            'font-mono-num text-2xl font-bold mt-0.5',
            isPaused
              ? 'text-[#fcd34d]'
              : cardStatus === 'warning' || cardStatus === 'expired'
                ? 'text-[#f87171]'
                : 'text-[#f1f5f9]'
          )}
        >
          {timerValue}
        </div>
      </div>

      <div className="flex flex-col gap-1 text-xs">
        <div className="flex justify-between text-[#94a3b8]">
          <span>
            {pc.session.mode === 'prepaid'
              ? pc.session.packageName || `Paket ${pc.session.durationMinutes}m`
              : 'Billing Open'}
          </span>
          <strong className="font-mono-num text-[#f1f5f9]">
            {formatRp(metrics.baseBillingAmount)}
          </strong>
        </div>

        {metrics.overtimeAmount > 0 && (
          <div className="flex justify-between text-[#fca5a5]">
            <span>Overtime (+{metrics.overtimeBilledMinutes}m)</span>
            <strong className="font-mono-num">+{formatRp(metrics.overtimeAmount)}</strong>
          </div>
        )}

        {metrics.prepaidPaidAmount > 0 && (
          <div className="flex justify-between text-[#10b981]">
            <span>Dibayar di Depan</span>
            <strong className="font-mono-num">-{formatRp(metrics.prepaidPaidAmount)}</strong>
          </div>
        )}

        <div className="flex justify-between text-[#94a3b8] pt-0.5 border-t border-[#22304f]/60">
          <span>{metrics.prepaidPaidAmount > 0 ? 'Sisa Tagihan' : 'Total Sementara'}</span>
          <strong className="font-mono-num text-[#10b981]">{formatRp(metrics.grandTotal)}</strong>
        </div>
      </div>

      {totalItems > 0 && (
        <button
          type="button"
          onClick={() => onManageOrders(pc.id)}
          title="Klik untuk edit atau hapus pesanan F&B di PC ini"
          className="w-full bg-[#f59e0b]/14 hover:bg-[#f59e0b]/22 border border-[#f59e0b]/35 text-[#fcd34d] rounded-lg px-2.5 py-1.5 text-xs flex justify-between items-center transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <UtensilsCrossed className="size-3.5" />
            {totalItems} Item F&amp;B
            <Pencil className="size-3 opacity-75" />
          </span>
          <strong className="font-mono-num">{formatRp(metrics.fnbTotal)}</strong>
        </button>
      )}

      <div className="grid grid-cols-2 gap-1.5 mt-auto">
        {pc.session.mode === 'prepaid' && (
          <Button variant="secondary" size="xs" onClick={() => onExtend(pc)}>
            <Clock className="size-3.5" />
            +Waktu
          </Button>
        )}

        <Button variant="secondary" size="xs" onClick={() => onOrderFnb(pc.id)}>
          <UtensilsCrossed className="size-3.5" />
          +F&amp;B
        </Button>

        <Button variant="secondary" size="xs" onClick={() => onMove(pc)}>
          <ArrowLeftRight className="size-3.5" />
          Pindah
        </Button>

        <Button
          variant="secondary"
          size="xs"
          onClick={() => onTogglePause(pc.id)}
          className={isPaused ? 'border-[#f59e0b]/50 text-[#fcd34d]' : undefined}
        >
          {isPaused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
          {isPaused ? 'Lanjut' : 'Pause'}
        </Button>

        <Button
          variant="destructive"
          size="xs"
          onClick={() => onVoid(pc)}
          className={pc.session.mode === 'open' ? undefined : 'col-span-1'}
        >
          <XCircle className="size-3.5" />
          Void
        </Button>

        <Button
          variant="success"
          size="xs"
          className={pc.session.mode === 'open' ? 'col-span-2' : 'col-span-1'}
          onClick={() => onCheckout(pc)}
        >
          <CreditCard className="size-3.5" />
          {isPaidUpfrontZeroDue ? 'Selesai' : 'Checkout'}
        </Button>
      </div>
    </Card>
  );
}
