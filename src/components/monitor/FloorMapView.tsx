import { Monitor, Pause, Play, UtensilsCrossed, Wrench } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { AppSettings, PCUnit } from '@/types/billing';
import { calculateSessionMetrics, formatDuration, formatRp } from '@/utils/formatters';

interface FloorMapViewProps {
  pcs: PCUnit[];
  settings: AppSettings;
  now: number;
  onStart: (pc: PCUnit) => void;
  onCheckout: (pc: PCUnit) => void;
  onTogglePause: (pcId: string) => void;
  onOrderFnb: (pcId: string) => void;
}

export function FloorMapView({
  pcs,
  settings,
  now,
  onStart,
  onCheckout,
  onTogglePause,
  onOrderFnb,
}: FloorMapViewProps) {
  const regularPCs = pcs.filter((p) => p.tier === 'regular');
  const vipPCs = pcs.filter((p) => p.tier === 'vip');

  const renderTile = (pc: PCUnit) => {
    const metrics = pc.session ? calculateSessionMetrics(pc, settings, now) : null;
    const status = pc.maintenance ? 'maintenance' : metrics ? metrics.status : 'idle';
    const isPaused = Boolean(pc.session?.pausedAt);
    const fnbCount = (pc.session?.orders || []).reduce((s, o) => s + o.qty, 0);

    const tileStyle = cn(
      'rounded-xl border p-3 flex flex-col gap-2 transition-all relative text-left',
      status === 'idle' &&
        'bg-[#10b981]/8 border-[#10b981]/35 hover:border-[#10b981] hover:bg-[#10b981]/14 cursor-pointer',
      status === 'active' &&
        pc.tier === 'regular' &&
        'bg-[#06b6d4]/12 border-[#06b6d4]/50 hover:border-[#06b6d4] cursor-pointer',
      status === 'active' &&
        pc.tier === 'vip' &&
        'bg-[#a855f7]/14 border-[#a855f7]/55 hover:border-[#a855f7] cursor-pointer',
      status === 'paused' &&
        'bg-[#f59e0b]/12 border-[#f59e0b]/55 hover:border-[#f59e0b] cursor-pointer',
      (status === 'warning' || status === 'expired') &&
        'bg-[#ef4444]/16 border-[#ef4444] animate-pulse-alert cursor-pointer',
      status === 'maintenance' &&
        'bg-[#151f36]/60 border-dashed border-[#2d4069] opacity-55 cursor-not-allowed'
    );

    const timerText = !pc.session || !metrics
      ? pc.maintenance
        ? 'Maintenance'
        : 'Kosong'
      : pc.session.mode === 'prepaid'
        ? metrics.status === 'expired'
          ? 'MATI (00:00:00)'
          : formatDuration(metrics.remainingSec ?? 0)
        : formatDuration(metrics.elapsedSec);

    return (
      <div
        key={pc.id}
        role="button"
        tabIndex={pc.maintenance ? -1 : 0}
        onClick={() => {
          if (pc.maintenance) return;
          if (pc.session) onCheckout(pc);
          else onStart(pc);
        }}
        onKeyDown={(e) => {
          if (pc.maintenance) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (pc.session) onCheckout(pc);
            else onStart(pc);
          }
        }}
        className={tileStyle}
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="font-display text-sm font-bold text-[#f1f5f9] flex items-center gap-1.5">
            {pc.maintenance ? (
              <Wrench className="size-3.5 text-[#94a3b8]" />
            ) : (
              <Monitor className="size-3.5 text-current opacity-80" />
            )}
            {pc.name}
          </span>
          {fnbCount > 0 && (
            <span className="text-[10px] font-mono-num bg-[#f59e0b]/25 text-[#fcd34d] px-1.5 py-0.5 rounded-full">
              {fnbCount} F&amp;B
            </span>
          )}
        </div>

        <div className="text-[11px] text-[#cbd5e1] truncate">
          {pc.session ? pc.session.customer || 'Guest' : pc.maintenance ? 'Perbaikan' : 'Klik Mulai'}
        </div>

        <div className="flex items-center justify-between gap-1 mt-auto pt-1 border-t border-white/10">
          <span
            className={cn(
              'font-mono-num text-xs font-bold',
              status === 'idle' && 'text-[#10b981]',
              status === 'paused' && 'text-[#fcd34d]',
              (status === 'warning' || status === 'expired') && 'text-[#fca5a5]',
              status === 'active' && 'text-[#f1f5f9]'
            )}
          >
            {timerText}
          </span>

          {pc.session && metrics && (
            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => onTogglePause(pc.id)}
                title={isPaused ? 'Lanjutkan' : 'Pause'}
                className="size-6 rounded bg-[#070b14]/70 border border-[#22304f] grid place-items-center text-[#cbd5e1] hover:border-[#06b6d4] cursor-pointer"
              >
                {isPaused ? <Play className="size-3" /> : <Pause className="size-3" />}
              </button>
              <button
                type="button"
                onClick={() => onOrderFnb(pc.id)}
                title="Pesan F&B"
                className="size-6 rounded bg-[#070b14]/70 border border-[#22304f] grid place-items-center text-[#fcd34d] hover:border-[#f59e0b] cursor-pointer"
              >
                <UtensilsCrossed className="size-3" />
              </button>
            </div>
          )}
        </div>

        {pc.session && metrics && (
          <div className="text-[10px] font-mono-num text-[#10b981]">
            Tagihan: {formatRp(metrics.grandTotal)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#94a3b8] bg-[#0e1526] border border-[#22304f] rounded-xl px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-[#10b981]" /> Kosong (Klik Mulai)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-[#06b6d4]" /> Aktif Regular
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-[#a855f7]" /> Aktif VIP
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-[#f59e0b]" /> Dijeda
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ef4444]" /> Segera Habis / Habis
        </span>
        <span className="ml-auto text-[11px] text-[#64748b]">
          Klik unit aktif untuk langsung Checkout
        </span>
      </div>

      {/* Regular Zone */}
      {regularPCs.length > 0 && (
        <Card className="rounded-2xl">
          <CardHeader className="pb-3 border-b border-[#22304f]">
            <CardTitle className="text-sm font-display text-[#06b6d4] flex items-center justify-between">
              <span>ZONA REGULAR ({regularPCs.length} UNIT)</span>
              <span className="text-xs font-sans font-normal text-[#94a3b8]">
                {regularPCs.filter((p) => p.session).length} aktif
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
              {regularPCs.map(renderTile)}
            </div>
          </CardContent>
        </Card>
      )}

      {/* VIP Zone */}
      {vipPCs.length > 0 && (
        <Card className="rounded-2xl border-[#a855f7]/35">
          <CardHeader className="pb-3 border-b border-[#22304f]">
            <CardTitle className="text-sm font-display text-[#d8b4fe] flex items-center justify-between">
              <span>ZONA VIP ARENA ({vipPCs.length} UNIT)</span>
              <span className="text-xs font-sans font-normal text-[#94a3b8]">
                {vipPCs.filter((p) => p.session).length} aktif
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
              {vipPCs.map(renderTile)}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
