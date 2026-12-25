import { useEffect, useState } from 'react';
import { BadgeCheck, CheckCircle2, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useBilling } from '@/context/BillingContext';
import { cn } from '@/lib/utils';
import type { PaymentMethod } from '@/types/billing';
import { formatRp } from '@/utils/formatters';

export function CheckoutDialog() {
  const { state, pendingCheckout, closeCheckout, confirmCheckout } = useBilling();
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [cashReceived, setCashReceived] = useState(0);

  const member = pendingCheckout?.memberId
    ? state.members.find((m) => m.id === pendingCheckout.memberId) || null
    : null;

  useEffect(() => {
    if (pendingCheckout) {
      const subtotal = pendingCheckout.billingAmount + pendingCheckout.fnbAmount;
      // Auto-suggest member discount for open billing sessions
      const autoDisc =
        pendingCheckout.mode === 'open' &&
        pendingCheckout.memberDiscountPercent &&
        pendingCheckout.memberDiscountPercent > 0
          ? Math.floor(
              (pendingCheckout.billingAmount * (pendingCheckout.memberDiscountPercent / 100)) / 500
            ) * 500
          : 0;
      setDiscount(autoDisc);
      setPaymentMethod('Tunai');
      setCashReceived(Math.max(0, subtotal - autoDisc));
    }
  }, [pendingCheckout]);

  if (!pendingCheckout) return null;

  const subtotal = pendingCheckout.billingAmount + pendingCheckout.fnbAmount;
  const clampedDiscount = Math.min(subtotal, Math.max(0, Number(discount) || 0));
  const grandTotal = Math.max(0, subtotal - clampedDiscount);
  const isCash = paymentMethod === 'Tunai';
  const isMemberBalance = paymentMethod === 'Saldo Member';
  const isAlreadySettled =
    pendingCheckout.type === 'pc' && grandTotal === 0 && pendingCheckout.prepaidPaidAmount > 0;

  const quickAmounts = [grandTotal, 10000, 20000, 50000, 100000]
    .filter((v, idx, arr) => v >= grandTotal && arr.indexOf(v) === idx)
    .slice(0, 5);

  const change = (Number(cashReceived) || 0) - grandTotal;

  const handleConfirm = () => {
    confirmCheckout(clampedDiscount, paymentMethod, cashReceived);
  };

  return (
    <Dialog open={Boolean(pendingCheckout)} onOpenChange={(open) => !open && closeCheckout()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Checkout — {pendingCheckout.pcName} ({pendingCheckout.customer})
          </DialogTitle>
        </DialogHeader>

        <div className="p-5 space-y-4">
          {member && (
            <div className="bg-[#a855f7]/12 border border-[#a855f7]/35 rounded-lg px-3.5 py-2 text-xs flex items-center justify-between text-[#e9d5ff]">
              <span>
                Member <strong>{member.code}</strong> ({member.discountPercent}% diskon)
              </span>
              <span className="font-mono-num">
                Saldo: <strong className="text-[#10b981]">{formatRp(member.balance)}</strong>
              </span>
            </div>
          )}

          {/* Summary */}
          <div className="bg-[#070b14] border border-[#22304f] rounded-xl p-3.5 space-y-2 text-sm">
            {pendingCheckout.type === 'pc' && (
              <>
                <div className="flex justify-between gap-3">
                  <span className="text-[#cbd5e1]">
                    Billing {pendingCheckout.pcName} • {pendingCheckout.durationText}
                  </span>
                  <strong className="font-mono-num text-[#f1f5f9]">
                    {formatRp(pendingCheckout.baseBillingAmount)}
                  </strong>
                </div>

                {pendingCheckout.overtimeAmount > 0 && (
                  <div className="flex justify-between gap-3 text-[#fca5a5]">
                    <span>Overtime (+{pendingCheckout.overtimeBilledMinutes} menit)</span>
                    <strong className="font-mono-num">
                      +{formatRp(pendingCheckout.overtimeAmount)}
                    </strong>
                  </div>
                )}

                {pendingCheckout.prepaidPaidAmount > 0 && (
                  <div className="flex justify-between gap-3 text-[#10b981]">
                    <span className="inline-flex items-center gap-1">
                      <BadgeCheck className="size-3.5" />
                      Sudah Dibayar di Depan
                    </span>
                    <strong className="font-mono-num">
                      -{formatRp(pendingCheckout.prepaidPaidAmount)}
                    </strong>
                  </div>
                )}
              </>
            )}

            {pendingCheckout.orders.length > 0 && (
              <>
                {pendingCheckout.type === 'pc' && (
                  <div className="border-t border-dashed border-[#2d4069] my-1" />
                )}
                {pendingCheckout.orders.map((order, idx) => (
                  <div key={`${order.name}-${idx}`} className="flex justify-between gap-3">
                    <div>
                      <span className="text-[#cbd5e1] block">
                        {order.name} x{order.qty}
                      </span>
                      {order.note && (
                        <span className="text-[11px] text-[#06b6d4] italic">
                          Catatan: {order.note}
                        </span>
                      )}
                    </div>
                    <span className="font-mono-num text-[#f1f5f9] shrink-0">
                      {formatRp(order.price * order.qty)}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>

          {isAlreadySettled ? (
            <div className="bg-[#10b981]/12 border border-[#10b981]/40 text-[#a7f3d0] px-4 py-3.5 rounded-xl text-sm flex items-start gap-2.5">
              <BadgeCheck className="size-5 text-[#10b981] shrink-0 mt-0.5" />
              <div>
                <strong className="block text-[#f1f5f9]">Tagihan Sudah Lunas di Depan</strong>
                <span className="text-xs text-[#94a3b8]">
                  Tidak ada sisa biaya overtime atau F&amp;B. Klik tombol di bawah untuk mengakhiri
                  sesi dan mengosongkan {pendingCheckout.pcName}.
                </span>
              </div>
            </div>
          ) : (
            <>
              {/* Discount & Payment Method */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="checkoutDiscount">Diskon (Rp)</Label>
                  <Input
                    id="checkoutDiscount"
                    type="number"
                    min={0}
                    step={500}
                    value={discount}
                    onChange={(e) => setDiscount(Number(e.target.value))}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Metode Pembayaran</Label>
                  <Select
                    value={paymentMethod}
                    onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Tunai">Tunai</SelectItem>
                      <SelectItem value="QRIS">QRIS</SelectItem>
                      <SelectItem value="Transfer">Transfer</SelectItem>
                      {member && (
                        <SelectItem value="Saldo Member">
                          Saldo Member ({formatRp(member.balance)})
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Grand Total */}
              <div className="flex items-center justify-between bg-gradient-to-r from-[#06b6d4]/16 to-[#10b981]/16 border border-[#06b6d4]/40 rounded-xl px-4 py-3.5">
                <span className="font-bold tracking-wider text-sm">TOTAL BAYAR</span>
                <strong className="font-mono-num text-2xl text-[#10b981]">
                  {formatRp(grandTotal)}
                </strong>
              </div>

              {/* Cash vs Member Balance vs Non-Cash */}
              {isCash ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="checkoutCashReceived">Uang Diterima (Rp)</Label>
                    <Input
                      id="checkoutCashReceived"
                      type="number"
                      min={0}
                      step={500}
                      value={cashReceived}
                      onChange={(e) => setCashReceived(Number(e.target.value))}
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {quickAmounts.map((amt, idx) => (
                      <Button
                        key={amt}
                        type="button"
                        variant="secondary"
                        size="xs"
                        onClick={() => setCashReceived(amt)}
                      >
                        {idx === 0 ? 'Uang Pas' : formatRp(amt)}
                      </Button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#151f36] rounded-lg">
                    <span className="text-sm text-[#cbd5e1]">Kembalian</span>
                    <strong
                      className={cn(
                        'font-mono-num text-lg',
                        change < 0 ? 'text-[#ef4444]' : 'text-[#06b6d4]'
                      )}
                    >
                      {change < 0 ? `Kurang ${formatRp(Math.abs(change))}` : formatRp(change)}
                    </strong>
                  </div>
                </div>
              ) : isMemberBalance && member ? (
                <div
                  className={cn(
                    'px-3.5 py-3 rounded-lg border text-xs flex items-center justify-between',
                    member.balance < grandTotal
                      ? 'bg-[#ef4444]/12 border-[#ef4444]/40 text-[#fca5a5]'
                      : 'bg-[#a855f7]/12 border-[#a855f7]/40 text-[#e9d5ff]'
                  )}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Wallet className="size-4" />
                    {member.balance < grandTotal
                      ? 'Saldo member tidak mencukupi! Top-up dulu atau pilih metode lain.'
                      : 'Sisa Saldo Member Setelah Checkout'}
                  </span>
                  <strong className="font-mono-num text-sm">
                    {member.balance < grandTotal
                      ? formatRp(member.balance)
                      : formatRp(member.balance - grandTotal)}
                  </strong>
                </div>
              ) : (
                <div className="bg-[#06b6d4]/12 border border-[#06b6d4]/35 text-[#bae6fd] px-3.5 py-2.5 rounded-lg text-xs">
                  Pastikan pembayaran <strong>{paymentMethod}</strong> telah terkonfirmasi sebelum
                  menyelesaikan transaksi.
                </div>
              )}
            </>
          )}

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={closeCheckout}>
              Batal
            </Button>
            <Button type="button" variant="success" onClick={handleConfirm}>
              <CheckCircle2 className="size-4" />
              {isAlreadySettled ? 'Selesaikan Sesi (Lunas)' : 'Selesaikan & Struk'}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
