import { Minus, Plus, ShoppingCart, StickyNote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useBilling } from '@/context/BillingContext';
import { formatRp } from '@/utils/formatters';

export function CartPanel() {
  const {
    state,
    cart,
    cartTargetPC,
    setCartTargetPC,
    incrementCartItem,
    decrementCartItem,
    updateCartItemNote,
    clearCart,
    submitCart,
  } = useBilling();

  const activePCs = state.pcs.filter((p) => Boolean(p.session));
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  return (
    <Card className="rounded-2xl p-4 lg:sticky lg:top-5 flex flex-col gap-3.5">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-base text-[#f1f5f9] flex items-center gap-2">
          <ShoppingCart className="size-4 text-[#06b6d4]" />
          Keranjang Pesanan
        </h3>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-[#f87171] hover:underline cursor-pointer"
        >
          Kosongkan
        </button>
      </div>

      <div className="space-y-1.5">
        <Label>Tujuan Pesanan</Label>
        <Select value={cartTargetPC} onValueChange={setCartTargetPC}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="walkin">Langsung Bayar (Non-PC / Walk-in)</SelectItem>
            {activePCs.map((pc) => (
              <SelectItem key={pc.id} value={pc.id}>
                Tagihkan ke {pc.name} ({pc.session?.customer})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {cart.length === 0 ? (
        <div className="text-center py-8 px-3 text-sm text-[#64748b]">
          Belum ada item dipilih
        </div>
      ) : (
        <ScrollArea className="max-h-[360px] pr-1">
          <div className="flex flex-col gap-2.5">
            {cart.map((item) => (
              <div
                key={item.menuId}
                className="bg-[#151f36] px-3 py-2.5 rounded-lg space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <strong className="block text-sm text-[#f1f5f9] truncate">{item.name}</strong>
                    <span className="text-xs text-[#94a3b8] font-mono-num">
                      {formatRp(item.price)} x {item.qty}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => decrementCartItem(item.menuId)}
                      className="size-6 rounded-md border border-[#2d4069] bg-[#0e1526] text-[#f1f5f9] grid place-items-center hover:border-[#06b6d4] cursor-pointer"
                      aria-label="Kurangi jumlah"
                    >
                      <Minus className="size-3" />
                    </button>
                    <span className="font-mono-num text-sm w-5 text-center">{item.qty}</span>
                    <button
                      type="button"
                      onClick={() => incrementCartItem(item.menuId)}
                      className="size-6 rounded-md border border-[#2d4069] bg-[#0e1526] text-[#f1f5f9] grid place-items-center hover:border-[#06b6d4] cursor-pointer"
                      aria-label="Tambah jumlah"
                    >
                      <Plus className="size-3" />
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <StickyNote className="size-3 text-[#64748b] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    value={item.note || ''}
                    onChange={(e) => updateCartItemNote(item.menuId, e.target.value)}
                    placeholder="Catatan (mis. pedas, tanpa es)..."
                    className="h-7 pl-7 text-xs bg-[#070b14] border-[#22304f]"
                  />
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      )}

      <Separator />

      <div className="space-y-3">
        <div className="flex items-center justify-between text-base">
          <span className="text-[#cbd5e1]">Total Pesanan</span>
          <strong className="font-mono-num text-xl text-[#10b981]">{formatRp(cartTotal)}</strong>
        </div>

        <Button
          type="button"
          className="w-full"
          disabled={cart.length === 0}
          onClick={submitCart}
        >
          Proses Pesanan
        </Button>
      </div>
    </Card>
  );
}
