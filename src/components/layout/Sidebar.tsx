import {
  Briefcase,
  LogOut,
  Monitor,
  ReceiptText,
  Settings,
  ShieldCheck,
  Users,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useBilling } from '@/context/BillingContext';
import { cn } from '@/lib/utils';
import type { TabId } from '@/types/billing';
import { formatRp, isSameDay } from '@/utils/formatters';

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'monitor', label: 'Monitor PC', icon: Monitor },
  { id: 'canteen', label: 'Kantin F&B', icon: UtensilsCrossed },
  { id: 'members', label: 'Member', icon: Users },
  { id: 'history', label: 'Riwayat & Laporan', icon: ReceiptText },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

export function Sidebar() {
  const {
    state,
    now,
    currentStaff,
    logoutStaff,
    activeTab,
    setActiveTab,
    toggleSound,
    setShiftDialogOpen,
  } = useBilling();

  const activeCount = state.pcs.filter((p) => Boolean(p.session)).length;
  const pendingOrdersCount = state.incomingOrders.filter((o) => o.status !== 'delivered').length;
  const todayRevenue = state.transactions
    .filter((t) => isSameDay(t.timestamp, now))
    .reduce((sum, t) => sum + t.total, 0);
  const soundEnabled = state.settings.soundEnabled;

  return (
    <aside className="w-full lg:w-[260px] bg-[#0e1526]/96 border-b lg:border-b-0 lg:border-r border-[#22304f] flex flex-col px-4 py-5 lg:sticky lg:top-0 lg:h-screen shrink-0 z-20">
      {/* Brand */}
      <div className="flex items-center gap-3 px-2 pb-5 border-b border-[#22304f] mb-5">
        <div className="size-11 rounded-xl bg-gradient-to-br from-[#06b6d4] to-[#a855f7] grid place-items-center font-display font-extrabold text-base text-white shadow-[0_0_20px_rgba(6,182,212,0.22)] shrink-0">
          NB
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-[1.05rem] font-bold tracking-wide leading-tight truncate text-[#f1f5f9]">
            {state.settings.shopName}
          </h1>
          <span className="text-[0.72rem] text-[#06b6d4] uppercase tracking-widest block">
            Billing &amp; Cafe OS
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex flex-row lg:flex-col gap-1.5 flex-1 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={cn(
                'flex items-center gap-3 px-3.5 py-3 rounded-xl border text-sm font-medium transition-all text-left whitespace-nowrap cursor-pointer',
                isActive
                  ? 'bg-gradient-to-r from-[#06b6d4]/16 to-[#a855f7]/8 border-[#06b6d4]/45 text-[#f1f5f9] shadow-[0_0_18px_rgba(6,182,212,0.12)]'
                  : 'border-transparent bg-transparent text-[#94a3b8] hover:bg-[#151f36] hover:text-[#f1f5f9]'
              )}
            >
              <Icon
                className={cn('size-[18px] shrink-0', isActive ? 'text-[#06b6d4]' : 'text-[#94a3b8]')}
              />
              <span>{item.label}</span>
              {item.id === 'monitor' && (
                <Badge
                  variant="default"
                  className="ml-auto rounded-full px-2 py-0.5 font-mono-num text-[0.72rem] font-bold"
                >
                  {activeCount}
                </Badge>
              )}
              {item.id === 'canteen' && pendingOrdersCount > 0 && (
                <Badge
                  variant="paused"
                  className="ml-auto rounded-full px-2 py-0.5 font-mono-num text-[0.72rem] font-bold animate-pulse"
                >
                  {pendingOrdersCount}
                </Badge>
              )}
              {item.id === 'members' && (
                <Badge
                  variant="vip"
                  className="ml-auto rounded-full px-2 py-0.5 font-mono-num text-[0.72rem] font-bold"
                >
                  {state.members.length}
                </Badge>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-[#22304f] pt-4 mt-3 lg:mt-0 flex flex-row lg:flex-col items-center lg:items-stretch justify-between gap-2.5 flex-wrap">
        <button
          type="button"
          onClick={() => setShiftDialogOpen(true)}
          className={cn(
            'flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer flex-1 lg:flex-none',
            state.activeShift
              ? 'bg-[#151f36] border-[#10b981]/35 hover:border-[#10b981]'
              : 'bg-[#f59e0b]/10 border-[#f59e0b]/45 hover:border-[#f59e0b]'
          )}
        >
          <div className="min-w-0">
            <span className="text-[0.68rem] uppercase tracking-wider text-[#94a3b8] flex items-center gap-1.5">
              <span
                className={cn(
                  'size-2 rounded-full',
                  state.activeShift ? 'bg-[#10b981]' : 'bg-[#f59e0b]'
                )}
              />
              {state.activeShift ? 'Shift Aktif' : 'Shift Tutup'}
            </span>
            <strong className="block text-xs text-[#f1f5f9] truncate mt-0.5">
              {state.activeShift ? state.activeShift.operatorName : 'Klik Buka Shift'}
            </strong>
          </div>
          <Briefcase className="size-4 text-[#06b6d4] shrink-0" />
        </button>

        <div className="bg-[#151f36] border border-[#22304f] rounded-xl px-3.5 py-2.5 flex-1 lg:flex-none">
          <span className="block text-[0.72rem] text-[#94a3b8] mb-0.5">Pendapatan Hari Ini</span>
          <strong className="font-mono-num text-[1.08rem] text-[#10b981] font-bold">
            {formatRp(todayRevenue)}
          </strong>
        </div>

        <div className="flex items-center gap-1.5 w-full">
          <Button
            type="button"
            variant="secondary"
            onClick={toggleSound}
            title="Aktifkan/Matikan Suara Notifikasi"
            className={cn(
              'flex-1 h-9 text-xs',
              !soundEnabled
                ? 'border-[#ef4444]/40 text-[#ef4444] hover:border-[#ef4444] hover:text-[#fca5a5]'
                : 'text-[#94a3b8] hover:border-[#06b6d4] hover:text-[#f1f5f9]'
            )}
          >
            {soundEnabled ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            <span>{soundEnabled ? 'Audio' : 'Bisu'}</span>
          </Button>

          <Button
            type="button"
            variant="destructive"
            onClick={logoutStaff}
            title={`Keluar (${currentStaff?.name || 'Admin'})`}
            className="h-9 px-3 text-xs"
          >
            <LogOut className="size-3.5" />
            <span>Keluar</span>
          </Button>
        </div>

        {currentStaff && (
          <div className="flex items-center justify-between px-2 text-[11px] text-[#94a3b8]">
            <span className="inline-flex items-center gap-1 truncate">
              <ShieldCheck className="size-3.5 text-[#06b6d4] shrink-0" />
              {currentStaff.name}
            </span>
            <Badge
              variant={currentStaff.role === 'admin' ? 'vip' : 'regular'}
              className="text-[9px] uppercase px-1.5 py-0"
            >
              {currentStaff.role}
            </Badge>
          </div>
        )}
      </div>
    </aside>
  );
}
