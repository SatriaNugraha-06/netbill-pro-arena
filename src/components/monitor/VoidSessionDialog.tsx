import { useEffect, useState } from 'react';
import { AlertTriangle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useBilling } from '@/context/BillingContext';
import type { PCUnit } from '@/types/billing';
import { formatRp } from '@/utils/formatters';

interface VoidSessionDialogProps {
  pc: PCUnit | null;
  onClose: () => void;
}

export function VoidSessionDialog({ pc, onClose }: VoidSessionDialogProps) {
  const { cancelSession } = useBilling();
  const [restoreStock, setRestoreStock] = useState(true);

  useEffect(() => {
    if (pc) {
      setRestoreStock(true);
    }
  }, [pc]);

  if (!pc || !pc.session) return null;

  const orderCount = (pc.session.orders || []).reduce((sum, o) => sum + o.qty, 0);
  const paidUpfrontAmount = pc.session.prepaidPaid ? pc.session.prepaidPaidAmount || 0 : 0;

  const handleConfirmVoid = () => {
    cancelSession(pc.id, restoreStock);
    onClose();
  };

  return (
    <Dialog open={Boolean(pc)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[430px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#fca5a5]">
            <AlertTriangle className="size-5 text-[#ef4444]" />
            Batalkan (Void) Sesi — {pc.name}
          </DialogTitle>
          <DialogDescription>
            Sesi akan dihentikan tanpa membuat transaksi checkout baru di laporan pendapatan.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-4">
          <div className="bg-[#070b14] border border-[#22304f] rounded-xl p-3.5 text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[#94a3b8]">Pelanggan</span>
              <strong className="text-[#f1f5f9]">{pc.session.customer || 'Guest'}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#94a3b8]">Mode</span>
              <span className="text-[#f1f5f9]">
                {pc.session.mode === 'prepaid'
                  ? pc.session.packageName || `${pc.session.durationMinutes} Menit`
                  : 'Open Billing'}
              </span>
            </div>
            {orderCount > 0 && (
              <div className="flex justify-between">
                <span className="text-[#94a3b8]">Pesanan F&amp;B</span>
                <span className="text-[#fcd34d]">{orderCount} item</span>
              </div>
            )}
          </div>

          {paidUpfrontAmount > 0 && (
            <div className="bg-[#f59e0b]/12 border border-[#f59e0b]/35 text-[#fcd34d] rounded-lg px-3.5 py-2.5 text-xs">
              Catatan: Sesi ini memiliki pembayaran di depan sebesar{' '}
              <strong className="font-mono-num">{formatRp(paidUpfrontAmount)}</strong> yang sudah
              tercatat di Riwayat Transaksi. Lakukan pengembalian dana (refund) secara manual jika
              diperlukan.
            </div>
          )}

          {orderCount > 0 && (
            <label className="flex items-center gap-2.5 text-sm text-[#cbd5e1] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={restoreStock}
                onChange={(e) => setRestoreStock(e.target.checked)}
                className="size-4 accent-[#06b6d4] rounded cursor-pointer"
              />
              <span>Kembalikan stok {orderCount} item F&amp;B ke kantin</span>
            </label>
          )}

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              Kembali
            </Button>
            <Button type="button" variant="destructive" onClick={handleConfirmVoid}>
              <XCircle className="size-4" />
              Ya, Batalkan Sesi
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
