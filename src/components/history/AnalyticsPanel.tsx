import { BarChart3, Clock, CreditCard, Flame } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { PaymentMethod, Transaction } from '@/types/billing';
import { formatRp } from '@/utils/formatters';

interface AnalyticsPanelProps {
  transactions: Transaction[];
  allTransactions: Transaction[];
}

export function AnalyticsPanel({ transactions, allTransactions }: AnalyticsPanelProps) {
  // 1. 7-Day Revenue Trend (uses allTransactions so chart always shows last 7 calendar days)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    const start = d.getTime();
    const end = start + 24 * 60 * 60 * 1000;
    const dayTxs = allTransactions.filter((t) => t.timestamp >= start && t.timestamp < end);
    const billing = dayTxs.reduce((s, t) => s + t.billingAmount, 0);
    const fnb = dayTxs.reduce((s, t) => s + t.fnbAmount, 0);
    const total = dayTxs.reduce((s, t) => s + t.total, 0);
    return {
      label: d.toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit' }),
      billing,
      fnb,
      total,
    };
  });

  const maxDayTotal = Math.max(1, ...last7Days.map((d) => d.total));

  // 2. Peak Hours Distribution (from filtered transactions)
  const hourBuckets = [
    { label: '00–04', min: 0, max: 4, count: 0 },
    { label: '04–08', min: 4, max: 8, count: 0 },
    { label: '08–12', min: 8, max: 12, count: 0 },
    { label: '12–16', min: 12, max: 16, count: 0 },
    { label: '16–20', min: 16, max: 20, count: 0 },
    { label: '20–24', min: 20, max: 24, count: 0 },
  ];

  transactions.forEach((tx) => {
    const h = new Date(tx.timestamp).getHours();
    const bucket = hourBuckets.find((b) => h >= b.min && h < b.max);
    if (bucket) bucket.count++;
  });
  const maxHourCount = Math.max(1, ...hourBuckets.map((b) => b.count));

  // 3. Top 5 Best-Selling F&B Items (from filtered transactions)
  const fnbMap = new Map<string, { name: string; qty: number; revenue: number }>();
  transactions.forEach((tx) => {
    (tx.orders || []).forEach((order) => {
      const existing = fnbMap.get(order.name);
      if (existing) {
        existing.qty += order.qty;
        existing.revenue += order.price * order.qty;
      } else {
        fnbMap.set(order.name, {
          name: order.name,
          qty: order.qty,
          revenue: order.price * order.qty,
        });
      }
    });
  });

  const topFnb = [...fnbMap.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  const maxFnbQty = Math.max(1, ...topFnb.map((i) => i.qty));

  // 4. Payment Method Breakdown (from filtered transactions)
  const methods: { method: PaymentMethod; color: string }[] = [
    { method: 'Tunai', color: '#10b981' },
    { method: 'QRIS', color: '#06b6d4' },
    { method: 'Transfer', color: '#3b82f6' },
    { method: 'Saldo Member', color: '#a855f7' },
  ];
  const filteredTotal = transactions.reduce((s, t) => s + t.total, 0);
  const paymentBreakdown = methods.map((m) => {
    const amount = transactions
      .filter((t) => t.paymentMethod === m.method)
      .reduce((s, t) => s + t.total, 0);
    const pct = filteredTotal > 0 ? Math.round((amount / filteredTotal) * 100) : 0;
    return { ...m, amount, pct };
  });

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      {/* 7-Day Revenue Bar Chart */}
      <Card className="rounded-2xl">
        <CardHeader className="pb-2 flex-row items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <BarChart3 className="size-4 text-[#06b6d4]" />
            Tren Pendapatan 7 Hari Terakhir
          </CardTitle>
          <div className="flex items-center gap-3 text-[11px] text-[#94a3b8]">
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-xs bg-[#06b6d4]" />
              Billing
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-xs bg-[#a855f7]" />
              F&amp;B
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-[190px] flex items-end gap-2.5 pt-6">
            {last7Days.map((day) => {
              const totalPct = day.total > 0 ? Math.max(6, (day.total / maxDayTotal) * 100) : 0;
              const fnbShare = day.billing + day.fnb > 0 ? (day.fnb / (day.billing + day.fnb)) * 100 : 0;
              const billingShare = 100 - fnbShare;
              return (
                <div
                  key={day.label}
                  className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                  title={`${day.label}: Total ${formatRp(day.total)} (Billing ${formatRp(day.billing)} • F&B ${formatRp(day.fnb)})`}
                >
                  <span className="font-mono-num text-[10px] text-[#94a3b8] group-hover:text-[#f1f5f9] transition-colors">
                    {day.total > 0 ? `${Math.round(day.total / 1000)}k` : '-'}
                  </span>
                  <div className="w-full max-w-[38px] h-[135px] bg-[#151f36]/60 rounded-t-md flex flex-col justify-end overflow-hidden border border-[#22304f]/60">
                    {totalPct > 0 && (
                      <div
                        className="w-full flex flex-col justify-end transition-all duration-300"
                        style={{ height: `${totalPct}%` }}
                      >
                        {fnbShare > 0 && (
                          <div
                            className="w-full bg-[#a855f7]/90"
                            style={{ height: `${fnbShare}%` }}
                          />
                        )}
                        {billingShare > 0 && (
                          <div
                            className="w-full bg-[#06b6d4]"
                            style={{ height: `${billingShare}%` }}
                          />
                        )}
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-[#94a3b8] whitespace-nowrap">{day.label}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Peak Hours & Payment Methods */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Peak Hours */}
        <Card className="rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Clock className="size-4 text-[#f59e0b]" />
              Jam Ramai (Peak Hours)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-2">
            {hourBuckets.map((b) => {
              const pct = b.count > 0 ? Math.max(8, (b.count / maxHourCount) * 100) : 0;
              return (
                <div key={b.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-mono-num text-[#94a3b8]">{b.label}</span>
                    <strong className="font-mono-num text-[#f1f5f9]">{b.count} trx</strong>
                  </div>
                  <div className="h-2 bg-[#151f36] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#f59e0b] to-[#ef4444] rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Payment Method Breakdown */}
        <Card className="rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <CreditCard className="size-4 text-[#10b981]" />
              Metode Pembayaran
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-2">
            {paymentBreakdown.map((item) => (
              <div key={item.method} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[#cbd5e1] font-medium">{item.method}</span>
                  <span className="font-mono-num text-[#94a3b8]">
                    {formatRp(item.amount)} ({item.pct}%)
                  </span>
                </div>
                <div className="h-2 bg-[#151f36] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Top 5 Menu F&B */}
      <Card className="rounded-2xl xl:col-span-2">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Flame className="size-4 text-[#a855f7]" />
            Top 5 Menu Kantin F&amp;B Terlaris (Sesuai Filter)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {topFnb.length === 0 ? (
            <div className="text-xs text-[#64748b] py-4 text-center">
              Belum ada penjualan menu F&amp;B pada periode filter ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 pt-1">
              {topFnb.map((item, idx) => {
                const pct = Math.max(12, (item.qty / maxFnbQty) * 100);
                return (
                  <div
                    key={item.name}
                    className="bg-[#151f36] border border-[#22304f] rounded-xl p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#06b6d4] font-mono-num">
                        #{idx + 1}
                      </span>
                      <span className="font-mono-num text-xs font-bold text-[#fcd34d]">
                        {item.qty} terjual
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[#f1f5f9] truncate" title={item.name}>
                      {item.name}
                    </div>
                    <div className="h-1.5 bg-[#070b14] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#06b6d4] to-[#a855f7] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="font-mono-num text-[11px] text-[#10b981]">
                      {formatRp(item.revenue)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
