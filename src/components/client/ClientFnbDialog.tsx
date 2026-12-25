import { useState } from 'react';
import { Minus, Plus, ShoppingCart, StickyNote, UtensilsCrossed } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useBilling } from '@/context/BillingContext';
import { cn } from '@/lib/utils';
import type { CartItem, Member, MenuCategory, PCUnit } from '@/types/billing';
import { formatRp } from '@/utils/formatters';

interface ClientFnbDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pc: PCUnit;
  member: Member | null;
}

const CATEGORIES: ('all' | MenuCategory)[] = ['all', 'Makanan', 'Minuman', 'Snack'];

export function ClientFnbDialog({ open, onOpenChange, pc, member }: ClientFnbDialogProps) {
  const { state, clientOrderFnb } = useBilling();
  const [category, setCategory] = useState<'all' | MenuCategory>('all');
  const [items, setItems] = useState<CartItem[]>([]);
  const [payWithBalance, setPayWithBalance] = useState(false);

  const filteredMenu = state.menu.filter(
    (m) => m.stock > 0 && (category === 'all' || m.category === category)
  );

  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const canPayBalance = Boolean(member && member.balance >= total && total > 0);

  const handleAdd = (menuId: string) => {
    const m = state.menu.find((item) => item.id === menuId);
    if (!m || m.stock <= 0) return;
    setItems((prev) => {
      const existing = prev.find((c) => c.menuId === menuId);
      if (existing) {
        if (existing.qty >= m.stock) {
          toast.warning(`Stok ${m.name} tersisa ${m.stock}.`);
          return prev;
        }
        return prev.map((c) => (c.menuId === menuId ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          menuId: m.id,
          name: m.name,
          price: m.price,
          costPrice: m.costPrice ?? 0,
          qty: 1,
          note: '',
        },
      ];
    });
  };

  const handleDelta = (menuId: string, delta: number) => {
    const m = state.menu.find((item) => item.id === menuId);
    setItems((prev) =>
      prev
        .map((c) => {
          if (c.menuId !== menuId) return c;
          const nextQty = c.qty + delta;
          if (delta > 0 && m && nextQty > m.stock) {
            toast.warning(`Stok tersisa ${m.stock}.`);
            return c;
          }
          return { ...c, qty: nextQty };
        })
        .filter((c) => c.qty > 0)
    );
  };

  const handleNote = (menuId: string, note: string) => {
    setItems((prev) => prev.map((c) => (c.menuId === menuId ? { ...c, note } : c)));
  };

  const handleSubmit = () => {
    const res = clientOrderFnb({
      pcId: pc.id,
      items,
      payWithBalance: payWithBalance && canPayBalance,
    });
    if (!res.ok) {
      toast.error(res.error || 'Gagal mengirim pesanan.');
      return;
    }
    toast.success('Pesanan berhasil dikirim ke kasir / dapur!');
    setItems([]);
    setPayWithBalance(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[780px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UtensilsCrossed className="size-4 text-[#f59e0b]" />
            Pesan Kantin F&amp;B — {pc.name}
          </DialogTitle>
          <DialogDescription>
            Pesanan akan langsung muncul di layar kasir dan diantar ke meja {pc.name}.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 grid grid-cols-1 md:grid-cols-[1fr_280px] gap-4">
          {/* Menu List */}
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    'px-3 py-1 rounded-full border text-xs font-medium cursor-pointer transition-all',
                    category === cat
                      ? 'bg-[#06b6d4] border-[#06b6d4] text-[#04131c] font-semibold'
                      : 'bg-[#070b14] border-[#22304f] text-[#94a3b8] hover:text-[#f1f5f9]'
                  )}
                >
                  {cat === 'all' ? 'Semua' : cat}
                </button>
              ))}
            </div>

            <ScrollArea className="h-[340px] pr-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredMenu.map((m) => (
                  <div
                    key={m.id}
                    className="bg-[#151f36] border border-[#22304f] hover:border-[#06b6d4] rounded-xl p-3 flex flex-col gap-2 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <span className="text-2xl leading-none">{m.icon}</span>
                      <Badge variant="outline" className="text-[10px]">
                        Stok {m.stock}
                      </Badge>
                    </div>
                    <div className="text-sm font-semibold text-[#f1f5f9]">{m.name}</div>
                    <div className="flex items-center justify-between mt-auto">
                      <span className="font-mono-num text-xs font-bold text-[#06b6d4]">
                        {formatRp(m.price)}
                      </span>
                      <Button size="xs" onClick={() => handleAdd(m.id)}>
                        <Plus className="size-3" />
                        Tambah
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

          {/* Mini Cart */}
          <div className="bg-[#070b14] border border-[#22304f] rounded-xl p-3.5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <strong className="text-sm flex items-center gap-1.5">
                <ShoppingCart className="size-4 text-[#06b6d4]" />
                Pesanan Anda
              </strong>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => setItems([])}
                  className="text-xs text-[#f87171] hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>

            {items.length === 0 ? (
              <div className="flex-1 grid place-items-center text-xs text-[#64748b] py-10 text-center">
                Pilih makanan atau minuman di sebelah kiri.
              </div>
            ) : (
              <ScrollArea className="flex-1 max-h-[210px] pr-1">
                <div className="space-y-2">
                  {items.map((item) => (
                    <div key={item.menuId} className="bg-[#151f36] rounded-lg p-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block text-xs font-semibold truncate">{item.name}</span>
                          <span className="font-mono-num text-[11px] text-[#94a3b8]">
                            {formatRp(item.price)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDelta(item.menuId, -1)}
                            className="size-6 rounded bg-[#0e1526] border border-[#2d4069] grid place-items-center cursor-pointer"
                          >
                            <Minus className="size-3" />
                          </button>
                          <span className="font-mono-num text-xs w-5 text-center">{item.qty}</span>
                          <button
                            type="button"
                            onClick={() => handleDelta(item.menuId, 1)}
                            className="size-6 rounded bg-[#0e1526] border border-[#2d4069] grid place-items-center cursor-pointer"
                          >
                            <Plus className="size-3" />
                          </button>
                        </div>
                      </div>
                      <div className="relative">
                        <StickyNote className="size-3 text-[#64748b] absolute left-2 top-1/2 -translate-y-1/2" />
                        <Input
                          value={item.note || ''}
                          onChange={(e) => handleNote(item.menuId, e.target.value)}
                          placeholder="Catatan dapur..."
                          className="h-7 pl-6 text-[11px]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}

            {member && items.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[#22304f]">
                <span className="text-[11px] text-[#94a3b8] block">Cara Pembayaran:</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPayWithBalance(false)}
                    className={cn(
                      'px-2 py-1.5 rounded-md border text-[11px] font-semibold cursor-pointer',
                      !payWithBalance
                        ? 'border-[#06b6d4] bg-[#06b6d4]/15 text-[#f1f5f9]'
                        : 'border-[#2d4069] text-[#94a3b8]'
                    )}
                  >
                    Bayar di Kasir
                  </button>
                  <button
                    type="button"
                    disabled={!canPayBalance}
                    onClick={() => setPayWithBalance(true)}
                    className={cn(
                      'px-2 py-1.5 rounded-md border text-[11px] font-semibold cursor-pointer disabled:opacity-40',
                      payWithBalance && canPayBalance
                        ? 'border-[#10b981] bg-[#10b981]/15 text-[#10b981]'
                        : 'border-[#2d4069] text-[#94a3b8]'
                    )}
                  >
                    Potong Saldo
                  </button>
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-[#22304f] space-y-2.5">
              <div className="flex justify-between items-center text-sm">
                <span className="text-[#94a3b8]">Total</span>
                <strong className="font-mono-num text-lg text-[#10b981]">
                  {formatRp(total)}
                </strong>
              </div>
              <Button
                type="button"
                variant="success"
                className="w-full"
                disabled={items.length === 0}
                onClick={handleSubmit}
              >
                Kirim Pesanan ke Kasir
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
