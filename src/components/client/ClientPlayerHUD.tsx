import { useState } from 'react';
import {
  Award,
  Clock,
  LogOut,
  PauseCircle,
  PowerOff,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useBilling } from '@/context/BillingContext';
import { cn } from '@/lib/utils';
import type { PCUnit } from '@/types/billing';
import {
  calculateBillingAmount,
  calculateSessionMetrics,
  formatDuration,
  formatRp,
  getHourlyRate,
} from '@/utils/formatters';
import { ClientFnbDialog } from './ClientFnbDialog';

interface ClientPlayerHUDProps {
  pc: PCUnit;
}

const QUICK_EXTEND = [
  { label: '+30 Menit', minutes: 30 },
  { label: '+1 Jam', minutes: 60 },
  { label: '+2 Jam', minutes: 120 },
  { label: '+3 Jam', minutes: 180 },
];

export function ClientPlayerHUD({ pc }: ClientPlayerHUDProps) {
  const { state, now, clientExtendWithBalance, clientLogoutPC } = useBilling();
  const [fnbOpen, setFnbOpen] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  if (!pc.session) return null;

  const metrics = calculateSessionMetrics(pc, state.settings, now);
  if (!metrics) return null;

  const member = pc.session.memberId
    ? state.members.find((m) => m.id === pc.session?.memberId) || null
    : null;
  const rate = getHourlyRate(pc.tier, state.settings);
  const isPaused = Boolean(pc.session.pausedAt);
  const isExpiredShutoff = pc.session.mode === 'prepaid' && metrics.status === 'expired';

  const openDiscount =
    pc.session.mode === 'open' && member && member.discountPercent > 0
      ? Math.floor((metrics.billingAmount * (member.discountPercent / 100)) / 500) * 500
      : 0;
  const amountDue = Math.max(0, metrics.grandTotal - openDiscount);
  const canSelfPayLogout = Boolean(member && member.balance >= amountDue);

  const timerValue =
    pc.session.mode === 'prepaid'
      ? formatDuration(metrics.remainingSec ?? 0)
      : formatDuration(metrics.elapsedSec);

  const timerLabel = isPaused
    ? 'SESI DIJEDA OLEH KASIR'
    : pc.session.mode === 'prepaid'
      ? metrics.status === 'expired'
        ? 'WAKTU HABIS — PC OTOMATIS MATI'
        : 'SISA WAKTU BERMAIN'
      : 'DURASI OPEN BILLING';

  const handleExtend = (addMinutes: number) => {
    const raw = calculateBillingAmount(addMinutes, rate);
    const disc =
      member && member.discountPercent > 0
        ? Math.floor((raw * (member.discountPercent / 100)) / 500) * 500
        : 0;
    const finalPrice = Math.max(0, raw - disc);
    const res = clientExtendWithBalance({
      pcId: pc.id,
      addMinutes,
      extraPrice: finalPrice,
    });
    if (!res.ok) {
      toast.error(res.error || 'Gagal menambah waktu.');
      return;
    }
    toast.success(`Berhasil menambah waktu +${addMinutes} menit!`);
    setExtendOpen(false);
  };

  const handleLogout = (payWithBalance: boolean) => {
    const res = clientLogoutPC(pc.id, payWithBalance);
    if (!res.ok) {
      toast.error(res.error || 'Belum dapat logout.');
      return;
    }
    toast.success('Terima kasih telah bermain! Sesi selesai.');
    setLogoutOpen(false);
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[760px] space-y-5">
        {/* Paused Banner */}
        {isPaused && (
          <div className="bg-[#f59e0b]/15 border border-[#f59e0b]/50 rounded-2xl px-5 py-3.5 flex items-center gap-3 text-[#fcd34d]">
            <PauseCircle className="size-6 shrink-0" />
            <div className="text-sm">
              <strong className="block">Timer Anda Sedang Dijeda oleh Operator</strong>
              <span className="text-xs text-[#fde68a]">
                Waktu bermain tidak berkurang selama jeda berlangsung.
              </span>
            </div>
          </div>
        )}

        {/* Full Auto-Shutoff Screen when Prepaid Time Runs Out (with unpaid bill) */}
        {isExpiredShutoff ? (
          <Card className="rounded-3xl p-8 text-center space-y-5 border-[#ef4444] bg-gradient-to-b from-[#ef4444]/16 to-[#0e1526] animate-pulse-alert">
            <div className="size-16 mx-auto rounded-2xl bg-[#ef4444]/20 border border-[#ef4444]/50 grid place-items-center text-[#ef4444]">
              <PowerOff className="size-8" />
            </div>

            <div className="space-y-1.5">
              <Badge variant="destructive" className="uppercase px-3 py-1">
                {pc.name} • PC OTOMATIS MATI / TERKUNCI
              </Badge>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#f1f5f9]">
                WAKTU BERMAIN HABIS
              </h2>
              <div className="font-mono-num text-4xl font-bold text-[#f87171]">00:00:00</div>
              <p className="text-sm text-[#cbd5e1] max-w-md mx-auto">
                Sesi Anda telah dihentikan otomatis agar tidak ada biaya tambahan.
              </p>
            </div>

            <div className="bg-[#070b14] border border-[#22304f] rounded-2xl p-4 max-w-md mx-auto space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#94a3b8]">Pemain</span>
                <strong className="text-[#f1f5f9]">{pc.session.customer}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94a3b8]">Sisa Tagihan (Billing / F&amp;B)</span>
                <strong className="font-mono-num text-lg text-[#fcd34d]">
                  {formatRp(amountDue)}
                </strong>
              </div>
              {member && (
                <div className="flex justify-between text-xs pt-1 border-t border-[#22304f]">
                  <span className="text-[#94a3b8]">Saldo Member Anda</span>
                  <strong className="font-mono-num text-[#10b981]">
                    {formatRp(member.balance)}
                  </strong>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {member && (
                <Button size="lg" onClick={() => setExtendOpen(true)}>
                  <Clock className="size-4" />
                  Tambah Waktu (Hidupkan PC)
                </Button>
              )}
              {canSelfPayLogout ? (
                <Button variant="success" size="lg" onClick={() => handleLogout(true)}>
                  <Wallet className="size-4" />
                  Lunasi ({formatRp(amountDue)}) &amp; Keluar
                </Button>
              ) : (
                <div className="w-full text-xs text-[#fcd34d] bg-[#f59e0b]/12 border border-[#f59e0b]/35 rounded-xl px-4 py-3 max-w-md mx-auto">
                  Silakan selesaikan pembayaran <strong>{formatRp(amountDue)}</strong> di{' '}
                  <strong>Meja Kasir</strong> (atau minta kasir menambah waktu untuk membuka PC
                  kembali).
                </div>
              )}
            </div>
          </Card>
        ) : (
        /* Main Timer HUD Card */
        <Card
          className={cn(
            'rounded-3xl p-6 sm:p-8 text-center space-y-5 border-[#2d4069]',
            metrics.status === 'warning' && 'border-[#ef4444] animate-pulse-alert',
            metrics.status === 'active' &&
              (pc.tier === 'vip'
                ? 'border-[#a855f7]/60 shadow-[0_0_40px_rgba(168,85,247,0.16)]'
                : 'border-[#06b6d4]/60 shadow-[0_0_40px_rgba(6,182,212,0.16)]')
          )}
        >
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Badge variant={pc.tier} className="uppercase px-2.5 py-0.5">
              {pc.name} • {pc.tier}
            </Badge>
            <Badge variant="secondary">
              {pc.session.mode === 'prepaid'
                ? pc.session.packageName || `Paket ${pc.session.durationMinutes}m`
                : 'Open Billing'}
            </Badge>
            {pc.session.voucherCode && (
              <Badge variant="outline" className="font-mono-num">
                Voucher: {pc.session.voucherCode}
              </Badge>
            )}
          </div>

          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-[#94a3b8] block">
              {timerLabel}
            </span>
            <div
              className={cn(
                'font-mono-num text-5xl sm:text-7xl font-bold tracking-wider mt-2',
                isPaused
                  ? 'text-[#fcd34d]'
                  : metrics.status === 'warning' || metrics.status === 'expired'
                    ? 'text-[#f87171]'
                    : 'text-[#f1f5f9]'
              )}
            >
              {timerValue}
            </div>
          </div>

          {/* Player Info Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-left">
            <div className="bg-[#070b14] border border-[#22304f] rounded-xl p-3">
              <span className="text-[11px] text-[#94a3b8] block">Pemain</span>
              <strong className="text-sm text-[#f1f5f9] truncate block">
                {pc.session.customer}
              </strong>
            </div>

            <div className="bg-[#070b14] border border-[#22304f] rounded-xl p-3">
              <span className="text-[11px] text-[#94a3b8] block">Saldo Member</span>
              <strong className="font-mono-num text-sm text-[#10b981] inline-flex items-center gap-1">
                <Wallet className="size-3.5" />
                {member ? formatRp(member.balance) : '-'}
              </strong>
            </div>

            <div className="bg-[#070b14] border border-[#22304f] rounded-xl p-3">
              <span className="text-[11px] text-[#94a3b8] block">Poin Loyalitas</span>
              <strong className="font-mono-num text-sm text-[#fcd34d] inline-flex items-center gap-1">
                <Award className="size-3.5" />
                {member ? `${member.points} pts` : '-'}
              </strong>
            </div>

            <div className="bg-[#070b14] border border-[#22304f] rounded-xl p-3">
              <span className="text-[11px] text-[#94a3b8] block">Sisa Tagihan</span>
              <strong className="font-mono-num text-sm text-[#06b6d4]">
                {formatRp(amountDue)}
              </strong>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <Button
              type="button"
              size="lg"
              className="h-12"
              onClick={() => setFnbOpen(true)}
            >
              <UtensilsCrossed className="size-4" />
              Pesan Kantin F&amp;B
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="h-12"
              disabled={!member || pc.session.mode !== 'prepaid'}
              onClick={() => setExtendOpen(true)}
              title={
                !member
                  ? 'Khusus Member'
                  : pc.session.mode !== 'prepaid'
                    ? 'Khusus Paket Waktu'
                    : 'Tambah Waktu Pakai Saldo'
              }
            >
              <Clock className="size-4 text-[#06b6d4]" />
              Tambah Waktu
            </Button>

            <Button
              type="button"
              variant="destructive"
              size="lg"
              className="h-12"
              onClick={() => setLogoutOpen(true)}
            >
              <LogOut className="size-4" />
              Selesai / Logout
            </Button>
          </div>
        </Card>
        )}

        {/* Live F&B Order Tracking for this PC Session */}
        {(() => {
          const myOrders = state.incomingOrders.filter(
            (o) => o.pcId === pc.id && o.timestamp >= (pc.session?.startTime || 0) - 5000
          );
          if (myOrders.length === 0 && pc.session.orders.length === 0) return null;

          return (
            <Card className="rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <strong className="text-[#fcd34d] inline-flex items-center gap-1.5">
                  <UtensilsCrossed className="size-3.5" />
                  Status Pesanan Kantin Anda ({pc.name})
                </strong>
                {metrics.fnbTotal > 0 && (
                  <strong className="font-mono-num text-[#f1f5f9]">
                    Tagihan F&amp;B: {formatRp(metrics.fnbTotal)}
                  </strong>
                )}
              </div>

              {myOrders.length > 0 ? (
                <div className="space-y-2">
                  {myOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="bg-[#151f36] border border-[#22304f] rounded-xl px-3 py-2.5 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-[11px] text-[#94a3b8]">
                          {ord.paidWithBalance ? 'Lunas Saldo Member' : 'Ditagihkan ke PC'}
                        </span>
                        <Badge
                          variant={
                            ord.status === 'pending'
                              ? 'paused'
                              : ord.status === 'preparing'
                                ? 'active'
                                : 'idle'
                          }
                          className="text-[10px] px-2 py-0"
                        >
                          {ord.status === 'pending'
                            ? 'Menunggu Kasir'
                            : ord.status === 'preparing'
                              ? 'Sedang Disiapkan'
                              : 'Sudah Diantar'}
                        </Badge>
                      </div>
                      <div className="space-y-0.5">
                        {ord.items.map((item, idx) => (
                          <div key={`${item.name}-${idx}`} className="flex justify-between gap-2">
                            <span className="text-[#f1f5f9]">
                              {item.name} × {item.qty}
                              {item.note && (
                                <span className="text-[#06b6d4] italic ml-1.5">({item.note})</span>
                              )}
                            </span>
                            <span className="font-mono-num text-[#cbd5e1]">
                              {formatRp(item.price * item.qty)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {pc.session.orders.map((o, idx) => (
                    <div
                      key={`${o.name}-${idx}`}
                      className="bg-[#151f36] rounded-lg px-3 py-2 text-xs flex justify-between items-center gap-2"
                    >
                      <div className="min-w-0">
                        <span className="text-[#f1f5f9] font-medium block truncate">
                          {o.name} x{o.qty}
                        </span>
                        {o.note && (
                          <span className="text-[10px] text-[#06b6d4] italic">{o.note}</span>
                        )}
                      </div>
                      <span className="font-mono-num text-[#cbd5e1] shrink-0">
                        {formatRp(o.price * o.qty)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          );
        })()}
      </div>

      {/* Self-Order F&B Modal */}
      <ClientFnbDialog open={fnbOpen} onOpenChange={setFnbOpen} pc={pc} member={member} />

      {/* Self-Extend Modal (Member) */}
      <Dialog open={extendOpen} onOpenChange={setExtendOpen}>
        <DialogContent className="max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Tambah Waktu Mandiri — {pc.name}</DialogTitle>
            <DialogDescription>
              Biaya tambahan otomatis dipotong dari Saldo Member Anda (
              {member ? formatRp(member.balance) : 'Rp 0'}).
            </DialogDescription>
          </DialogHeader>
          <div className="p-5 grid grid-cols-2 gap-2.5">
            {QUICK_EXTEND.map((opt) => {
              const raw = calculateBillingAmount(opt.minutes, rate);
              const disc =
                member && member.discountPercent > 0
                  ? Math.floor((raw * (member.discountPercent / 100)) / 500) * 500
                  : 0;
              const price = Math.max(0, raw - disc);
              const affordable = Boolean(member && member.balance >= price);

              return (
                <button
                  key={opt.minutes}
                  type="button"
                  disabled={!affordable}
                  onClick={() => handleExtend(opt.minutes)}
                  className="p-3 rounded-xl border border-[#2d4069] bg-[#070b14] hover:border-[#06b6d4] text-left transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <strong className="block text-sm text-[#f1f5f9]">{opt.label}</strong>
                  <span className="font-mono-num text-xs font-bold text-[#10b981]">
                    {formatRp(price)}
                  </span>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      {/* Logout Confirmation Modal */}
      <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <DialogContent className="max-w-[430px]">
          <DialogHeader>
            <DialogTitle>Akhiri Sesi &amp; Logout dari {pc.name}?</DialogTitle>
            <DialogDescription>
              {amountDue === 0
                ? 'Semua tagihan Anda sudah lunas. Klik tombol di bawah untuk mengunci PC.'
                : 'Anda masih memiliki sisa tagihan yang perlu diselesaikan sebelum logout.'}
            </DialogDescription>
          </DialogHeader>

          <div className="p-5 space-y-4">
            {amountDue > 0 && (
              <div className="bg-[#070b14] border border-[#22304f] rounded-xl p-3.5 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#94a3b8]">Sisa Tagihan</span>
                  <strong className="font-mono-num text-[#10b981] text-base">
                    {formatRp(amountDue)}
                  </strong>
                </div>
                {member && (
                  <div className="flex justify-between text-xs">
                    <span className="text-[#94a3b8]">Saldo Member Anda</span>
                    <strong className="font-mono-num text-[#06b6d4]">
                      {formatRp(member.balance)}
                    </strong>
                  </div>
                )}
              </div>
            )}

            {amountDue > 0 && !canSelfPayLogout && (
              <div className="bg-[#f59e0b]/12 border border-[#f59e0b]/35 rounded-lg px-3.5 py-2.5 text-xs text-[#fcd34d]">
                Silakan menuju <strong>Meja Kasir</strong> untuk melunasi tagihan{' '}
                <strong className="font-mono-num">{formatRp(amountDue)}</strong>. Setelah kasir
                menyelesaikan checkout, layar PC ini akan otomatis terkunci.
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setLogoutOpen(false)}>
                Batal
              </Button>
              {amountDue === 0 ? (
                <Button type="button" variant="destructive" onClick={() => handleLogout(false)}>
                  <LogOut className="size-4" />
                  Logout Sekarang
                </Button>
              ) : canSelfPayLogout ? (
                <Button type="button" variant="success" onClick={() => handleLogout(true)}>
                  <Wallet className="size-4" />
                  Potong Saldo ({formatRp(amountDue)}) &amp; Logout
                </Button>
              ) : null}
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
