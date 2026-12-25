import { Minus, Plus, Trash2, UtensilsCrossed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useBilling } from '@/context/BillingContext';
import { formatRp } from '@/utils/formatters';

interface ManagePCOrdersDialogProps {
  pcId: string | null;
  onClose: () => void;
}

export function ManagePCOrdersDialog({ pcId, onClose }: ManagePCOrdersDialogProps) {
  const { state, updatePCOrderQty, removePCOrder, navigateToCanteenForPC } = useBilling();

  const pc = pcId ? state.pcs.find((p) => p.id === pcId) : null;
  if (!pc || !pc.session) return null;

  const orders = pc.session.orders || [];
  const fnbTotal = orders.reduce((sum, item) => sum + item.price * item.qty, 0);

  return (
    <Dialog open={Boolean(pcId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Kelola Pesanan F&amp;B — {pc.name}</DialogTitle>
          <DialogDescription>
            Kurangi atau hapus item yang salah input. Stok kantin akan otomatis disesuaikan.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-4">
          {orders.length === 0 ? (
            <div className="text-center py-8 text-sm text-[#64748b] bg-[#070b14] border border-[#22304f] rounded-xl">
              Belum ada pesanan F&amp;B di unit ini.
            </div>
          ) : (
            <ScrollArea className="max-h-[300px] pr-1">
              <div className="space-y-2.5">
                {orders.map((order, idx) => (
                  <div
                    key={`${order.menuId || order.name}-${idx}`}
                    className="flex items-center justify-between gap-2 bg-[#151f36] border border-[#22304f] rounded-lg px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <strong className="block text-sm text-[#f1f5f9] truncate">
                        {order.name}
                      </strong>
                      {order.note && (
                        <span className="block text-[11px] text-[#06b6d4] italic truncate">
                          Catatan: {order.note}
                        </span>
                      )}
                      <span className="text-xs text-[#94a3b8] font-mono-num">
                        {formatRp(order.price)} × {order.qty} ={' '}
                        <span className="text-[#fcd34d]">{formatRp(order.price * order.qty)}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updatePCOrderQty(pc.id, idx, -1)}
                        className="size-7 rounded-md border border-[#2d4069] bg-[#0e1526] text-[#f1f5f9] grid place-items-center hover:border-[#06b6d4] cursor-pointer"
                        aria-label="Kurangi jumlah"
                      >
                        <Minus className="size-3.5" />
                      </button>
                      <span className="font-mono-num text-sm w-6 text-center">{order.qty}</span>
                      <button
                        type="button"
                        onClick={() => updatePCOrderQty(pc.id, idx, 1)}
                        className="size-7 rounded-md border border-[#2d4069] bg-[#0e1526] text-[#f1f5f9] grid place-items-center hover:border-[#06b6d4] cursor-pointer"
                        aria-label="Tambah jumlah"
                      >
                        <Plus className="size-3.5" />
                      </button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="xs"
                        className="px-2 ml-1"
                        title="Hapus Item"
                        onClick={() => removePCOrder(pc.id, idx)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}

          <Separator />

          <div className="flex items-center justify-between text-sm">
            <span className="text-[#cbd5e1]">Total F&amp;B di {pc.name}</span>
            <strong className="font-mono-num text-lg text-[#fcd34d]">{formatRp(fnbTotal)}</strong>
          </div>

          <DialogFooter className="sm:justify-between">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                onClose();
                navigateToCanteenForPC(pc.id);
              }}
            >
              <UtensilsCrossed className="size-3.5" />
              Tambah dari Kantin
            </Button>
            <Button type="button" onClick={onClose}>
              Selesai
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
