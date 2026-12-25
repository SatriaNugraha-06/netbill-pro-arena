import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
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
import type { PCUnit, PaymentMethod } from '@/types/billing';
import { calculateBillingAmount, formatRp, getHourlyRate } from '@/utils/formatters';

interface ExtendTimeDialogProps {
  pc: PCUnit | null;
  onClose: () => void;
}

const EXTEND_PRESETS = [
  { label: '+30 Menit', minutes: 30 },
  { label: '+1 Jam', minutes: 60 },
  { label: '+2 Jam', minutes: 120 },
  { label: '+3 Jam', minutes: 180 },
];

export function ExtendTimeDialog({ pc, onClose }: ExtendTimeDialogProps) {
  const { state, extendSession } = useBilling();
  const [minutes, setMinutes] = useState(60);
  const [payUpfront, setPayUpfront] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [cashReceived, setCashReceived] = useState(0);

  useEffect(() => {
    if (pc) {
      const rate = getHourlyRate(pc.tier, state.settings);
      setMinutes(60);
      setPayUpfront(Boolean(pc.session?.prepaidPaid));
      setPaymentMethod('Tunai');
      setCashReceived(calculateBillingAmount(60, rate));
    }
  }, [pc, state.settings]);

  if (!pc) return null;

  const sessionMember = pc.session?.memberId
    ? state.members.find((m) => m.id === pc.session?.memberId) || null
    : null;
  const rate = getHourlyRate(pc.tier, state.settings);
  const validMinutes = Math.max(5, Number(minutes) || 60);
  const extraPrice = calculateBillingAmount(validMinutes, rate);
  const change = (Number(cashReceived) || 0) - extraPrice;

  const updateMinutes = (val: number) => {
    setMinutes(val);
    setCashReceived(calculateBillingAmount(Math.max(5, val || 60), rate));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = extendSession({
      pcId: pc.id,
      addMinutes: validMinutes,
      extraPrice,
      payUpfront,
      paymentMethod,
      cashReceived,
    });
    if (ok) onClose();
  };

  return (
    <Dialog open={Boolean(pc)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[440px]">
        <DialogHeader>
          <DialogTitle>Tambah Waktu — {pc.name}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {EXTEND_PRESETS.map((preset) => (
              <button
                key={preset.minutes}
                type="button"
                onClick={() => updateMinutes(preset.minutes)}
                className={cn(
                  'px-2.5 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer',
                  minutes === preset.minutes
                    ? 'border-[#06b6d4] bg-[#06b6d4]/15 text-[#f1f5f9]'
                    : 'border-[#2d4069] bg-[#070b14] text-[#94a3b8] hover:border-[#06b6d4] hover:text-[#f1f5f9]'
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="extendMinutesInput">Tambahan Durasi (Menit)</Label>
            <Input
              id="extendMinutesInput"
              type="number"
              min={5}
              max={720}
              value={minutes}
              onChange={(e) => updateMinutes(Number(e.target.value))}
            />
          </div>

          <div className="flex items-center justify-between px-3.5 py-3 bg-[#151f36] border border-[#22304f] rounded-lg">
            <span className="text-sm text-[#cbd5e1]">Tambahan Biaya</span>
            <strong className="font-mono-num text-lg text-[#10b981]">{formatRp(extraPrice)}</strong>
          </div>

          <div className="space-y-2">
            <Label>Pembayaran Tambahan</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPayUpfront(false)}
                className={cn(
                  'px-2.5 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer',
                  !payUpfront
                    ? 'border-[#06b6d4] bg-[#06b6d4]/15 text-[#f1f5f9]'
                    : 'border-[#2d4069] bg-[#070b14] text-[#94a3b8]'
                )}
              >
                Tagih di Checkout
              </button>
              <button
                type="button"
                onClick={() => {
                  setPayUpfront(true);
                  setCashReceived(extraPrice);
                }}
                className={cn(
                  'px-2.5 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer',
                  payUpfront
                    ? 'border-[#10b981] bg-[#10b981]/15 text-[#10b981]'
                    : 'border-[#2d4069] bg-[#070b14] text-[#94a3b8]'
                )}
              >
                Bayar Sekarang
              </button>
            </div>

            {payUpfront && (
              <div className="bg-[#070b14] border border-[#10b981]/35 rounded-xl p-3 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label>Metode</Label>
                    <Select
                      value={paymentMethod}
                      onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Tunai">Tunai</SelectItem>
                        <SelectItem value="QRIS">QRIS</SelectItem>
                        <SelectItem value="Transfer">Transfer</SelectItem>
                        {sessionMember && (
                          <SelectItem value="Saldo Member">
                            Saldo Member ({formatRp(sessionMember.balance)})
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {paymentMethod === 'Tunai' && (
                    <div className="space-y-1">
                      <Label htmlFor="extendCash">Diterima (Rp)</Label>
                      <Input
                        id="extendCash"
                        type="number"
                        min={0}
                        step={500}
                        className="h-9"
                        value={cashReceived}
                        onChange={(e) => setCashReceived(Number(e.target.value))}
                      />
                    </div>
                  )}
                </div>

                {paymentMethod === 'Tunai' && (
                  <div className="flex justify-between text-xs pt-1 border-t border-[#22304f]">
                    <span className="text-[#94a3b8]">Kembalian</span>
                    <strong
                      className={cn(
                        'font-mono-num',
                        change < 0 ? 'text-[#ef4444]' : 'text-[#06b6d4]'
                      )}
                    >
                      {change < 0 ? `Kurang ${formatRp(Math.abs(change))}` : formatRp(change)}
                    </strong>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" variant={payUpfront ? 'success' : 'default'}>
              <Clock className="size-4" />
              {payUpfront ? 'Bayar & Tambah' : 'Tambah Durasi'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
