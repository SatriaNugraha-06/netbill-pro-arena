import { BellRing, Briefcase, ExternalLink, Keyboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useBilling } from '@/context/BillingContext';
import type { TabId } from '@/types/billing';

const TAB_META: Record<TabId, { title: string; subtitle: string }> = {
  monitor: {
    title: 'Monitor PC',
    subtitle: 'Pantau status unit PC, durasi sesi, dan pesanan kantin secara real-time.',
  },
  canteen: {
    title: 'Kantin F&B',
    subtitle: 'Tambah pesanan makanan & minuman ke PC aktif atau transaksi langsung non-PC.',
  },
  members: {
    title: 'Member & Deposit',
    subtitle: 'Kelola akun member, top-up saldo deposit, diskon otomatis, dan poin loyalitas.',
  },
  history: {
    title: 'Riwayat & Laporan',
    subtitle: 'Analitik omzet, filter periode, laporan tutup shift kasir, struk, dan ekspor CSV.',
  },
  settings: {
    title: 'Pengaturan Sistem',
    subtitle: 'Atur identitas warnet, tarif Regular/VIP, paket promo, unit PC, dan backup data.',
  },
};

interface TopbarProps {
  onOpenShortcuts: () => void;
}

export function Topbar({ onOpenShortcuts }: TopbarProps) {
  const { state, activeTab, setActiveTab, now, setShiftDialogOpen, openClientInNewTab } =
    useBilling();
  const meta = TAB_META[activeTab];
  const currentDate = new Date(now);
  const firstIdlePC = state.pcs.find((p) => !p.session && !p.maintenance) || state.pcs[0];
  const pendingOrdersCount = state.incomingOrders.filter((o) => o.status !== 'delivered').length;

  const dateText = currentDate.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeText = currentDate.toLocaleTimeString('id-ID', { hour12: false });

  return (
    <header className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 pb-4 mb-6 border-b border-[#22304f]/70">
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-xl sm:text-2xl font-bold tracking-wide text-[#f1f5f9] truncate">
          {meta.title}
        </h2>
        <p className="text-xs sm:text-sm text-[#94a3b8] mt-0.5 line-clamp-1">
          {meta.subtitle}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
        {pendingOrdersCount > 0 && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setActiveTab('canteen')}
            className="border-[#f59e0b]/60 bg-[#f59e0b]/15 text-[#fcd34d] hover:bg-[#f59e0b]/25 animate-pulse"
          >
            <BellRing className="size-3.5 text-[#f59e0b]" />
            <span>{pendingOrdersCount} Pesanan</span>
          </Button>
        )}

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => firstIdlePC && openClientInNewTab(firstIdlePC.id)}
          title="Buka Layar Login PC Pelanggan di tab baru (sinkron real-time)"
          className="border-[#a855f7]/45 text-[#e9d5ff] hover:border-[#a855f7]"
        >
          <ExternalLink className="size-3.5 text-[#a855f7]" />
          <span className="hidden sm:inline">Layar PC</span>
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setShiftDialogOpen(true)}
          title="Kelola Shift Kasir (Alt+S)"
          className="max-w-[165px]"
        >
          <Briefcase className="size-3.5 text-[#06b6d4] shrink-0" />
          <span className="truncate">
            {state.activeShift ? state.activeShift.operatorName : 'Buka Shift'}
          </span>
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="icon"
          onClick={onOpenShortcuts}
          title="Pintasan Keyboard Kasir (?)"
          className="hidden sm:inline-flex"
        >
          <Keyboard className="size-4 text-[#94a3b8]" />
        </Button>

        <div className="bg-[#0e1526] border border-[#22304f] rounded-xl px-3.5 py-1.5 text-right flex flex-col justify-center shrink-0">
          <span className="text-[11px] text-[#94a3b8] leading-tight">{dateText}</span>
          <span className="font-mono-num text-base sm:text-lg font-bold text-[#06b6d4] tracking-wider leading-tight">
            {timeText}
          </span>
        </div>
      </div>
    </header>
  );
}
