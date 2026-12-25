import { useState } from 'react';
import {
  BellRing,
  LayoutGrid,
  Map as MapIcon,
  PauseCircle,
  PlayCircle,
  Search,
  Ticket,
  UtensilsCrossed,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useBilling } from '@/context/BillingContext';
import { cn } from '@/lib/utils';
import type { PCFilter, PCUnit } from '@/types/billing';
import { calculateSessionMetrics, formatRp } from '@/utils/formatters';
import { ExtendTimeDialog } from './ExtendTimeDialog';
import { FloorMapView } from './FloorMapView';
import { IncomingOrdersPanel } from '@/components/canteen/IncomingOrdersPanel';
import { ManagePCOrdersDialog } from './ManagePCOrdersDialog';
import { MovePCDialog } from './MovePCDialog';
import { PCCard } from './PCCard';
import { StartSessionDialog } from './StartSessionDialog';
import { VoidSessionDialog } from './VoidSessionDialog';
import { VoucherDialog } from './VoucherDialog';

const FILTER_OPTIONS: { id: PCFilter; label: string }[] = [
  { id: 'all', label: 'Semua Unit' },
  { id: 'active', label: 'Aktif' },
  { id: 'idle', label: 'Kosong' },
  { id: 'paused', label: 'Dijeda' },
  { id: 'regular', label: 'Regular' },
  { id: 'vip', label: 'VIP' },
];

export function MonitorTab() {
  const {
    state,
    now,
    testAlarm,
    togglePauseSession,
    pauseAllSessions,
    resumeAllSessions,
    navigateToCanteenForPC,
    navigateToWalkinCanteen,
    openPCCheckout,
    openClientInNewTab,
  } = useBilling();

  const [filter, setFilter] = useState<PCFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [voucherOpen, setVoucherOpen] = useState(false);
  const [startPC, setStartPC] = useState<PCUnit | null>(null);
  const [extendPC, setExtendPC] = useState<PCUnit | null>(null);
  const [movePC, setMovePC] = useState<PCUnit | null>(null);
  const [voidPC, setVoidPC] = useState<PCUnit | null>(null);
  const [manageOrdersPCId, setManageOrdersPCId] = useState<string | null>(null);

  let activeTotal = 0;
  let activeReg = 0;
  let activeVip = 0;
  let pausedCount = 0;
  let idleCount = 0;
  let warnCount = 0;
  let runningEst = 0;

  state.pcs.forEach((pc) => {
    if (pc.session) {
      activeTotal++;
      if (pc.tier === 'vip') activeVip++;
      else activeReg++;
      if (pc.session.pausedAt) pausedCount++;
      const m = calculateSessionMetrics(pc, state.settings, now);
      if (m) {
        runningEst += m.grandTotal;
        if (m.status === 'warning' || m.status === 'expired') warnCount++;
      }
    } else if (!pc.maintenance) {
      idleCount++;
    }
  });

  const allActivePaused = activeTotal > 0 && pausedCount === activeTotal;
  const query = searchQuery.toLowerCase().trim();

  const filteredPCs = state.pcs.filter((pc) => {
    const matchFilter =
      filter === 'all'
        ? true
        : filter === 'active'
          ? Boolean(pc.session)
          : filter === 'idle'
            ? !pc.session && !pc.maintenance
            : filter === 'paused'
              ? Boolean(pc.session?.pausedAt)
              : filter === 'regular'
                ? pc.tier === 'regular'
                : pc.tier === 'vip';

    const matchSearch =
      !query ||
      pc.name.toLowerCase().includes(query) ||
      (pc.specs || '').toLowerCase().includes(query) ||
      (pc.session?.customer || '').toLowerCase().includes(query);

    return matchFilter && matchSearch;
  });

  const handleOpenMove = (pc: PCUnit) => {
    const available = state.pcs.filter((p) => !p.session && !p.maintenance && p.id !== pc.id);
    if (available.length === 0) {
      toast.warning('Tidak ada PC kosong untuk pemindahan.');
      return;
    }
    setMovePC(pc);
  };

  return (
    <section className="space-y-5">
      {/* Live Incoming F&B Orders from Client PCs */}
      <IncomingOrdersPanel onlyWhenActive />

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="px-4 py-4">
          <div className="text-xs uppercase tracking-wider text-[#94a3b8]">PC Aktif</div>
          <div className="font-mono-num text-2xl font-bold text-[#06b6d4] mt-1.5 mb-0.5">
            {activeTotal} / {state.pcs.length}
          </div>
          <div className="text-xs text-[#64748b]">
            {activeReg} Reg • {activeVip} VIP{pausedCount > 0 ? ` • ${pausedCount} Jeda` : ''}
          </div>
        </Card>

        <Card className="px-4 py-4">
          <div className="text-xs uppercase tracking-wider text-[#94a3b8]">PC Tersedia</div>
          <div className="font-mono-num text-2xl font-bold text-[#10b981] mt-1.5 mb-0.5">
            {idleCount}
          </div>
          <div className="text-xs text-[#64748b]">Siap digunakan</div>
        </Card>

        <Card className="px-4 py-4">
          <div className="text-xs uppercase tracking-wider text-[#94a3b8]">Peringatan Waktu</div>
          <div className="font-mono-num text-2xl font-bold text-[#ef4444] mt-1.5 mb-0.5">
            {warnCount}
          </div>
          <div className="text-xs text-[#64748b]">
            &lt; {state.settings.warningMinutes} menit / habis
          </div>
        </Card>

        <Card className="px-4 py-4">
          <div className="text-xs uppercase tracking-wider text-[#94a3b8]">Sisa Tagihan Aktif</div>
          <div className="font-mono-num text-2xl font-bold text-[#a855f7] mt-1.5 mb-0.5">
            {formatRp(runningEst)}
          </div>
          <div className="text-xs text-[#64748b]">Billing belum lunas + F&amp;B</div>
        </Card>
      </div>

      {/* Filter, Search & Actions Toolbar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={cn(
                  'px-3.5 py-1.5 rounded-full border text-xs font-medium transition-all cursor-pointer',
                  filter === opt.id
                    ? 'bg-[#06b6d4] border-[#06b6d4] text-[#04131c] font-semibold'
                    : 'bg-[#0e1526] border-[#22304f] text-[#94a3b8] hover:border-[#2d4069] hover:text-[#f1f5f9]'
                )}
              >
                {opt.label}
                {opt.id === 'paused' && pausedCount > 0 ? ` (${pausedCount})` : ''}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {activeTotal > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={allActivePaused ? resumeAllSessions : pauseAllSessions}
                className={
                  allActivePaused
                    ? 'border-[#10b981]/50 text-[#10b981]'
                    : 'border-[#f59e0b]/45 text-[#fcd34d]'
                }
              >
                {allActivePaused ? (
                  <>
                    <PlayCircle className="size-3.5" />
                    Lanjutkan Semua
                  </>
                ) : (
                  <>
                    <PauseCircle className="size-3.5" />
                    Pause Semua
                  </>
                )}
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setVoucherOpen(true)}
              className="border-[#a855f7]/45 text-[#e9d5ff] hover:border-[#a855f7]"
            >
              <Ticket className="size-3.5 text-[#a855f7]" />
              Voucher ({state.vouchers.filter((v) => !v.usedAt).length})
            </Button>
            <Button variant="secondary" size="sm" onClick={testAlarm}>
              <BellRing className="size-3.5" />
              Tes Alarm
            </Button>
            <Button size="sm" onClick={navigateToWalkinCanteen}>
              <UtensilsCrossed className="size-3.5" />
              Transaksi Kantin Non-PC
            </Button>
          </div>
        </div>

        {/* Search + View Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 max-w-[360px]">
            <Search className="size-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              data-shortcut-search="true"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari unit PC, pelanggan, atau spek... (tekan /)"
              className="pl-9 h-9 text-xs"
            />
          </div>

          <div className="inline-flex rounded-lg border border-[#22304f] bg-[#0e1526] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer',
                viewMode === 'grid'
                  ? 'bg-[#151f36] text-[#06b6d4]'
                  : 'text-[#94a3b8] hover:text-[#f1f5f9]'
              )}
            >
              <LayoutGrid className="size-3.5" />
              Grid Kartu
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer',
                viewMode === 'map'
                  ? 'bg-[#151f36] text-[#06b6d4]'
                  : 'text-[#94a3b8] hover:text-[#f1f5f9]'
              )}
            >
              <MapIcon className="size-3.5" />
              Denah Ruangan
            </button>
          </div>
        </div>
      </div>

      {/* PC Grid or Floor Map */}
      {filteredPCs.length === 0 ? (
        <div className="text-center py-12 text-sm text-[#64748b] bg-[#0e1526]/50 border border-[#22304f] rounded-xl">
          Tidak ada unit PC yang cocok dengan filter atau pencarian ini.
        </div>
      ) : viewMode === 'map' ? (
        <FloorMapView
          pcs={filteredPCs}
          settings={state.settings}
          now={now}
          onStart={setStartPC}
          onCheckout={openPCCheckout}
          onTogglePause={togglePauseSession}
          onOrderFnb={navigateToCanteenForPC}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredPCs.map((pc) => (
            <PCCard
              key={pc.id}
              pc={pc}
              settings={state.settings}
              now={now}
              onStart={setStartPC}
              onExtend={setExtendPC}
              onMove={handleOpenMove}
              onTogglePause={togglePauseSession}
              onVoid={setVoidPC}
              onManageOrders={setManageOrdersPCId}
              onOrderFnb={navigateToCanteenForPC}
              onCheckout={openPCCheckout}
              onOpenClientScreen={openClientInNewTab}
            />
          ))}
        </div>
      )}

      {/* Dialogs */}
      <StartSessionDialog pc={startPC} onClose={() => setStartPC(null)} />
      <ExtendTimeDialog pc={extendPC} onClose={() => setExtendPC(null)} />
      <MovePCDialog pc={movePC} onClose={() => setMovePC(null)} />
      <VoidSessionDialog pc={voidPC} onClose={() => setVoidPC(null)} />
      <ManagePCOrdersDialog pcId={manageOrdersPCId} onClose={() => setManageOrdersPCId(null)} />
      <VoucherDialog open={voucherOpen} onOpenChange={setVoucherOpen} />
    </section>
  );
}
