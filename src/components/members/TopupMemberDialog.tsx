import { useEffect, useState } from 'react';
import { Wallet } from 'lucide-react';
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
import type { Member, PaymentMethod } from '@/types/billing';
import { formatRp } from '@/utils/formatters';

interface TopupMemberDialogProps {
  member: Member | null;
  onClose: () => void;
}

const TOPUP_PRESETS = [20000, 50000, 100000, 200000];

export function TopupMemberDialog({ member, onClose }: TopupMemberDialogProps) {
  const { topupMember } = useBilling();
  const [amount, setAmount] = useState(50000);
  const [paymentMethod, setPaymentMethod] =
    useState<Exclude<PaymentMethod, 'Saldo Member'>>('Tunai');

  useEffect(() => {
    if (member) {
      setAmount(50000);
      setPaymentMethod('Tunai');
    }
  }, [member]);

  if (!member) return null;

  const cleanAmount = Math.max(0, Number(amount) || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = topupMember(member.id, cleanAmount, paymentMethod);
    if (ok) onClose();
  };

  return (
    <Dialog open={Boolean(member)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[430px]">
        <DialogHeader>
          <DialogTitle>Top-Up Saldo — {member.name}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-[#151f36] border border-[#22304f] rounded-lg px-3.5 py-2.5 flex items-center justify-between text-sm">
            <span className="text-[#94a3b8]">Saldo Saat Ini ({member.code})</span>
            <strong className="font-mono-num text-[#06b6d4]">{formatRp(member.balance)}</strong>
          </div>

          <div className="space-y-2">
            <Label>Pilih Nominal Cepat</Label>
            <div className="grid grid-cols-2 gap-2">
              {TOPUP_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset)}
                  className={cn(
                    'px-3 py-2 rounded-lg border text-xs font-mono-num font-semibold transition-all cursor-pointer',
                    amount === preset
                      ? 'border-[#06b6d4] bg-[#06b6d4]/15 text-[#f1f5f9]'
                      : 'border-[#2d4069] bg-[#070b14] text-[#94a3b8] hover:border-[#06b6d4]'
                  )}
                >
                  {formatRp(preset)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="topupAmount">Nominal Top-Up (Rp)</Label>
              <Input
                id="topupAmount"
                type="number"
                min={1000}
                step={1000}
                required
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Metode Pembayaran</Label>
              <Select
                value={paymentMethod}
                onValueChange={(v) =>
                  setPaymentMethod(v as Exclude<PaymentMethod, 'Saldo Member'>)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Tunai">Tunai</SelectItem>
                  <SelectItem value="QRIS">QRIS</SelectItem>
                  <SelectItem value="Transfer">Transfer</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between px-3.5 py-3 bg-[#151f36] border border-[#22304f] rounded-lg">
            <span className="text-sm text-[#cbd5e1]">Saldo Setelah Top-Up</span>
            <strong className="font-mono-num text-lg text-[#10b981]">
              {formatRp(member.balance + cleanAmount)}
            </strong>
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" variant="success">
              <Wallet className="size-4" />
              Konfirmasi Top-Up &amp; Struk
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
