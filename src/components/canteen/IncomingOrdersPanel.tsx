import { BellRing, CheckCircle2, ChefHat, Trash2, UtensilsCrossed } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useBilling } from '@/context/BillingContext';
import { cn } from '@/lib/utils';
import { formatDateTime, formatRp } from '@/utils/formatters';

interface IncomingOrdersPanelProps {
  /** If true, hides the entire panel when there are no active (pending/preparing) orders */
  onlyWhenActive?: boolean;
}

export function IncomingOrdersPanel({ onlyWhenActive = false }: IncomingOrdersPanelProps) {
  const { state, updateIncomingOrderStatus, clearDeliveredOrders } = useBilling();

  const activeOrders = state.incomingOrders.filter((o) => o.status !== 'delivered');
  const deliveredOrders = state.incomingOrders.filter((o) => o.status === 'delivered');

  if (onlyWhenActive && activeOrders.length === 0) return null;
  if (!onlyWhenActive && state.incomingOrders.length === 0) return null;

  const visibleOrders = onlyWhenActive ? activeOrders : state.incomingOrders.slice(0, 12);

  return (
    <Card
      className={cn(
        'rounded-2xl p-4 space-y-3',
        activeOrders.length > 0
          ? 'border-[#f59e0b]/60 bg-gradient-to-r from-[#f59e0b]/10 via-[#0e1526] to-[#0e1526]'
          : 'border-[#22304f]'
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {activeOrders.length > 0 ? (
            <BellRing className="size-4 text-[#f59e0b] animate-bounce" />
          ) : (
            <UtensilsCrossed className="size-4 text-[#06b6d4]" />
          )}
          <h3 className="font-semibold text-sm text-[#f1f5f9]">
            Pesanan Kantin Masuk dari PC Pelanggan
          </h3>
          {activeOrders.length > 0 && (
            <Badge variant="paused" className="font-mono-num text-xs">
              {activeOrders.length} Menunggu / Disiapkan
            </Badge>
          )}
        </div>

        {!onlyWhenActive && deliveredOrders.length > 0 && (
          <Button variant="secondary" size="xs" onClick={clearDeliveredOrders}>
            <Trash2 className="size-3.5" />
            Bersihkan Selesai ({deliveredOrders.length})
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {visibleOrders.map((order) => {
          const isPending = order.status === 'pending';
          const isPreparing = order.status === 'preparing';
          const isDelivered = order.status === 'delivered';

          return (
            <div
              key={order.id}
              className={cn(
                'rounded-xl border p-3.5 flex flex-col gap-2.5 text-xs',
                isPending && 'bg-[#151f36] border-[#f59e0b]/60 shadow-[0_0_16px_rgba(245,158,11,0.12)]',
                isPreparing && 'bg-[#151f36] border-[#06b6d4]/55',
                isDelivered && 'bg-[#070b14]/70 border-[#22304f] opacity-70'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <strong className="font-display text-sm text-[#f1f5f9]">
                      {order.pcName}
                    </strong>
                    <span className="text-[#94a3b8]">• {order.customer}</span>
                  </div>
                  <span className="text-[10px] text-[#64748b]">
                    {formatDateTime(order.timestamp)}
                  </span>
                </div>

                <div className="flex flex-col items-end gap-1">
                  <Badge
                    variant={isPending ? 'paused' : isPreparing ? 'active' : 'idle'}
                    className="text-[10px] px-2 py-0"
                  >
                    {isPending ? 'Baru Masuk' : isPreparing ? 'Disiapkan' : 'Sudah Diantar'}
                  </Badge>
                  <span
                    className={cn(
                      'text-[10px] font-semibold',
                      order.paidWithBalance ? 'text-[#10b981]' : 'text-[#fcd34d]'
                    )}
                  >
                    {order.paidWithBalance ? 'Lunas Saldo' : 'Tagih di PC'}
                  </span>
                </div>
              </div>

              <div className="space-y-1 bg-[#070b14] border border-[#22304f] rounded-lg p-2.5">
                {order.items.map((item, idx) => (
                  <div key={`${item.name}-${idx}`} className="flex justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[#f1f5f9] font-medium block">
                        {item.name} × {item.qty}
                      </span>
                      {item.note && (
                        <span className="text-[10px] text-[#06b6d4] italic block">
                          Catatan: {item.note}
                        </span>
                      )}
                    </div>
                    <span className="font-mono-num text-[#cbd5e1] shrink-0">
                      {formatRp(item.price * item.qty)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between pt-1.5 mt-1 border-t border-[#22304f] font-semibold">
                  <span className="text-[#94a3b8]">Total</span>
                  <strong className="font-mono-num text-[#10b981]">{formatRp(order.total)}</strong>
                </div>
              </div>

              {!isDelivered && (
                <div className="flex gap-1.5 mt-auto">
                  {isPending && (
                    <Button
                      size="xs"
                      variant="secondary"
                      className="flex-1"
                      onClick={() => updateIncomingOrderStatus(order.id, 'preparing')}
                    >
                      <ChefHat className="size-3.5 text-[#06b6d4]" />
                      Proses / Masak
                    </Button>
                  )}
                  <Button
                    size="xs"
                    variant="success"
                    className="flex-1"
                    onClick={() => updateIncomingOrderStatus(order.id, 'delivered')}
                  >
                    <CheckCircle2 className="size-3.5" />
                    Sudah Diantar
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
