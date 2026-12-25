import { useEffect, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useBilling } from '@/context/BillingContext';
import type { PCUnit } from '@/types/billing';
import { formatRp, getHourlyRate } from '@/utils/formatters';

interface MovePCDialogProps {
  pc: PCUnit | null;
  onClose: () => void;
}

export function MovePCDialog({ pc, onClose }: MovePCDialogProps) {
  const { state, moveSession } = useBilling();
  const [targetPCId, setTargetPCId] = useState('');

  const availablePCs = pc
    ? state.pcs.filter((p) => !p.session && !p.maintenance && p.id !== pc.id)
    : [];

  useEffect(() => {
    if (pc && availablePCs.length > 0) {
      setTargetPCId(availablePCs[0].id);
    } else {
      setTargetPCId('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pc]);

  if (!pc) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetPCId) return;
    moveSession(pc.id, targetPCId);
    onClose();
  };

  return (
    <Dialog open={Boolean(pc)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Pindah PC — {pc.name}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <Label>Pindahkan sesi &amp; pesanan F&amp;B ke:</Label>
            <Select value={targetPCId} onValueChange={setTargetPCId}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih unit PC tujuan" />
              </SelectTrigger>
              <SelectContent>
                {availablePCs.map((unit) => (
                  <SelectItem key={unit.id} value={unit.id}>
                    {unit.name} ({unit.tier.toUpperCase()} —{' '}
                    {formatRp(getHourlyRate(unit.tier, state.settings))}/jam)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <p className="text-xs text-[#94a3b8]">
            Tarif unit tujuan akan diterapkan untuk perhitungan akhir sesi.
          </p>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={!targetPCId}>
              <ArrowLeftRight className="size-4" />
              Pindahkan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
