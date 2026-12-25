import { useState } from 'react';
import { Briefcase, Calendar, Download, Printer, ReceiptText, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useBilling } from '@/context/BillingContext';
import { cn } from '@/lib/utils';
import { formatDateTime, formatRp, isSameDay } from '@/utils/formatters';
import { AnalyticsPanel } from './AnalyticsPanel';

type DatePreset = 'all' | 'today' | '7d' | '30d' | 'custom';
type HistorySubTab = 'transactions' | 'shifts';

export function HistoryTab() {
  const { state, openReceipt, setShiftDialogOpen } = useBilling();
  const [subTab, setSubTab] = useState<HistorySubTab>('transactions');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('all');

  const nowTs = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const dateFiltered = state.transactions.filter((tx) => {
    if (datePreset === 'today') return isSameDay(tx.timestamp, nowTs);
    if (datePreset === '7d') return tx.timestamp >= nowTs - 7 * dayMs;
    if (datePreset === '30d') return tx.timestamp >= nowTs - 30 * dayMs;
    if (datePreset === 'custom') {
      if (customStart) {
        const startTs = new Date(`${customStart}T00:00:00`).getTime();
        if (tx.timestamp < startTs) return false;
      }
      if (customEnd) {
        const endTs = new Date(`${customEnd}T23:59:59.999`).getTime();
        if (tx.timestamp > endTs) return false;
      }
    }
    return true;
  });

  const query = searchQuery.toLowerCase().trim();
  const filtered = dateFiltered.filter((t) => {
    const matchMethod = methodFilter === 'all' || t.paymentMethod === methodFilter;
    const matchQuery =
      !query ||
      t.id.toLowerCase().includes(query) ||
      t.pcName.toLowerCase().includes(query) ||
      (t.customer || '').toLowerCase().includes(query) ||
      (t.cashierName || '').toLowerCase().includes(query);
    return matchMethod && matchQuery;
  });

  const totalRev = filtered.reduce((sum, t) => sum + t.total, 0);
  const billingRev = filtered.reduce((sum, t) => sum + t.billingAmount, 0);
  const fnbRev = filtered.reduce((sum, t) => sum + t.fnbAmount, 0);
  const fnbCost = filtered.reduce((sum, t) => {
    const orderCost = (t.orders || []).reduce((oSum, o) => {
      const unitCost =
        typeof o.costPrice === 'number'
          ? o.costPrice
          : state.menu.find((m) => m.id === o.menuId || m.name === o.name)?.costPrice ?? 0;
      return oSum + unitCost * o.qty;
    }, 0);
    return sum + orderCost;
  }, 0);
  const fnbProfit = Math.max(0, fnbRev - fnbCost);
  const avgRev = filtered.length ? totalRev / filtered.length : 0;

  const handleExportCSV = () => {
    if (filtered.length === 0) {
      toast.warning('Belum ada data transaksi pada filter ini untuk diekspor.');
      return;
    }

    const headers = [
      'No Struk',
      'Tanggal',
      'Kasir',
      'Unit PC',
      'Pelanggan',
      'Durasi',
      'Billing (Rp)',
      'F&B (Rp)',
      'Diskon (Rp)',
      'Total (Rp)',
      'Metode',
      'Catatan',
    ];
    const rows = filtered.map((t) => [
      t.id,
      formatDateTime(t.timestamp),
      t.cashierName || '-',
      t.pcName,
      t.customer,
      t.durationText,
      t.billingAmount,
      t.fnbAmount,
      t.discount,
      t.total,
      t.paymentMethod,
      t.note || '',
    ]);

    const csvLines = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csvLines], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `netbill-transaksi-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`File CSV (${filtered.length} transaksi) berhasil diunduh.`);
  };

  return (
    <section className="space-y-5">
      {/* Sub-navigation: Transaksi & Analitik vs Laporan Shift */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSubTab('transactions')}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer',
              subTab === 'transactions'
                ? 'bg-[#06b6d4]/15 border-[#06b6d4] text-[#f1f5f9]'
                : 'bg-[#0e1526] border-[#22304f] text-[#94a3b8] hover:text-[#f1f5f9]'
            )}
          >
            <ReceiptText className="size-4 text-[#06b6d4]" />
            Transaksi &amp; Analitik
          </button>

          <button
            type="button"
            onClick={() => setSubTab('shifts')}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer',
              subTab === 'shifts'
                ? 'bg-[#06b6d4]/15 border-[#06b6d4] text-[#f1f5f9]'
                : 'bg-[#0e1526] border-[#22304f] text-[#94a3b8] hover:text-[#f1f5f9]'
            )}
          >
            <Briefcase className="size-4 text-[#a855f7]" />
            Riwayat Tutup Shift ({state.shiftHistory.length})
          </button>
        </div>

        <Button variant="secondary" size="sm" onClick={() => setShiftDialogOpen(true)}>
          <Briefcase className="size-4 text-[#06b6d4]" />
          {state.activeShift ? 'Kelola Shift Aktif' : 'Buka Shift Baru'}
        </Button>
      </div>

      {subTab === 'transactions' ? (
        <>
          {/* Date Range Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0e1526] border border-[#22304f] rounded-xl px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#94a3b8] inline-flex items-center gap-1.5 mr-1">
                <Calendar className="size-3.5 text-[#06b6d4]" />
                Periode:
              </span>
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'today', label: 'Hari Ini' },
                  { id: '7d', label: '7 Hari' },
                  { id: '30d', label: '30 Hari' },
                  { id: 'custom', label: 'Custom' },
                ] as { id: DatePreset; label: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setDatePreset(p.id)}
                  className={cn(
                    'px-3 py-1 rounded-full border text-xs font-medium transition-all cursor-pointer',
                    datePreset === p.id
                      ? 'bg-[#06b6d4] border-[#06b6d4] text-[#04131c] font-semibold'
                      : 'bg-[#070b14] border-[#22304f] text-[#94a3b8] hover:text-[#f1f5f9]'
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {datePreset === 'custom' && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="h-8 w-auto text-xs"
                />
                <span className="text-[#94a3b8]">s/d</span>
                <Input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="h-8 w-auto text-xs"
                />
              </div>
            )}
          </div>

          {/* 4 Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Card className="px-4 py-4">
              <div className="text-xs uppercase tracking-wider text-[#94a3b8]">
                Total Pendapatan
              </div>
              <div className="font-mono-num text-2xl font-bold text-[#06b6d4] mt-1.5 mb-0.5">
                {formatRp(totalRev)}
              </div>
              <div className="text-xs text-[#64748b]">{filtered.length} transaksi</div>
            </Card>

            <Card className="px-4 py-4">
              <div className="text-xs uppercase tracking-wider text-[#94a3b8]">
                Pendapatan Billing &amp; Top-Up
              </div>
              <div className="font-mono-num text-2xl font-bold text-[#10b981] mt-1.5 mb-0.5">
                {formatRp(billingRev)}
              </div>
              <div className="text-xs text-[#64748b]">Sewa PC Regular, VIP &amp; Deposit</div>
            </Card>

            <Card className="px-4 py-4">
              <div className="text-xs uppercase tracking-wider text-[#94a3b8]">
                Pendapatan Kantin
              </div>
              <div className="font-mono-num text-2xl font-bold text-[#a855f7] mt-1.5 mb-0.5">
                {formatRp(fnbRev)}
              </div>
              <div className="text-xs text-[#10b981] font-mono-num">
                Est. Laba Bersih: {formatRp(fnbProfit)}
              </div>
            </Card>

            <Card className="px-4 py-4">
              <div className="text-xs uppercase tracking-wider text-[#94a3b8]">
                Rata-rata Transaksi
              </div>
              <div className="font-mono-num text-2xl font-bold text-[#f59e0b] mt-1.5 mb-0.5">
                {formatRp(avgRev)}
              </div>
              <div className="text-xs text-[#64748b]">Per struk selesai</div>
            </Card>
          </div>

          {/* Analytics Charts */}
          <AnalyticsPanel transactions={filtered} allTransactions={state.transactions} />

          {/* Search & Export Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row gap-2.5 flex-1 max-w-[580px]">
              <div className="relative flex-1">
                <Search className="size-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  data-shortcut-search="true"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari ID struk, PC, pelanggan, atau kasir... (tekan /)"
                  className="pl-9"
                />
              </div>

              <Select value={methodFilter} onValueChange={setMethodFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Metode</SelectItem>
                  <SelectItem value="Tunai">Tunai</SelectItem>
                  <SelectItem value="QRIS">QRIS</SelectItem>
                  <SelectItem value="Transfer">Transfer</SelectItem>
                  <SelectItem value="Saldo Member">Saldo Member</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button variant="success" size="sm" onClick={handleExportCSV}>
              <Download className="size-4" />
              Export CSV
            </Button>
          </div>

          {/* Transactions Table */}
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. Struk</TableHead>
                  <TableHead>Waktu</TableHead>
                  <TableHead>Unit / Pelanggan</TableHead>
                  <TableHead>Billing</TableHead>
                  <TableHead>F&amp;B</TableHead>
                  <TableHead>Diskon</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Metode</TableHead>
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-10 text-[#64748b]">
                      Belum ada riwayat transaksi yang cocok dengan filter ini.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((tx) => (
                    <TableRow key={tx.id}>
                      <TableCell className="font-mono-num font-bold text-[#f1f5f9]">
                        {tx.id}
                      </TableCell>
                      <TableCell className="text-[#cbd5e1]">
                        <div>{formatDateTime(tx.timestamp)}</div>
                        {tx.cashierName && (
                          <span className="text-[11px] text-[#64748b]">{tx.cashierName}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div>
                          <strong className="text-[#f1f5f9]">{tx.pcName}</strong>{' '}
                          <span className="text-[#94a3b8]">• {tx.customer}</span>
                        </div>
                        {tx.note && (
                          <span className="text-[11px] text-[#06b6d4]">{tx.note}</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono-num">{formatRp(tx.billingAmount)}</TableCell>
                      <TableCell className="font-mono-num">{formatRp(tx.fnbAmount)}</TableCell>
                      <TableCell className="font-mono-num">
                        {tx.discount > 0 ? `-${formatRp(tx.discount)}` : '-'}
                      </TableCell>
                      <TableCell className="font-mono-num font-bold text-[#10b981]">
                        {formatRp(tx.total)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={tx.paymentMethod === 'Saldo Member' ? 'vip' : 'secondary'}
                          className="text-xs"
                        >
                          {tx.paymentMethod}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="secondary" size="xs" onClick={() => openReceipt(tx)}>
                          <Printer className="size-3.5" />
                          Struk
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </>
      ) : (
        /* Shift Closing History Table */
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Operator / Shift</TableHead>
                <TableHead>Waktu Buka — Tutup</TableHead>
                <TableHead>Modal Awal</TableHead>
                <TableHead>Tunai</TableHead>
                <TableHead>Non-Tunai</TableHead>
                <TableHead>Kas Keluar</TableHead>
                <TableHead>Ekspektasi Kas</TableHead>
                <TableHead>Kas Fisik</TableHead>
                <TableHead>Selisih</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.shiftHistory.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-10 text-[#64748b]">
                    Belum ada riwayat tutup shift kasir.
                  </TableCell>
                </TableRow>
              ) : (
                state.shiftHistory.map((sh) => {
                  const nonCash =
                    (sh.qrisSales || 0) + (sh.transferSales || 0) + (sh.memberBalanceSales || 0);
                  const variance = sh.variance || 0;
                  return (
                    <TableRow key={sh.id}>
                      <TableCell>
                        <strong className="text-[#f1f5f9] block">{sh.operatorName}</strong>
                        {sh.notes && (
                          <span className="text-[11px] text-[#94a3b8]">{sh.notes}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-[#cbd5e1]">
                        <div>Buka: {formatDateTime(sh.openedAt)}</div>
                        <div>Tutup: {sh.closedAt ? formatDateTime(sh.closedAt) : '-'}</div>
                      </TableCell>
                      <TableCell className="font-mono-num">{formatRp(sh.openingCash)}</TableCell>
                      <TableCell className="font-mono-num text-[#10b981]">
                        +{formatRp(sh.cashSales || 0)}
                      </TableCell>
                      <TableCell className="font-mono-num text-[#06b6d4]">
                        {formatRp(nonCash)}
                      </TableCell>
                      <TableCell className="font-mono-num text-[#fca5a5]">
                        -{formatRp(sh.totalExpenses || 0)}
                      </TableCell>
                      <TableCell className="font-mono-num font-semibold">
                        {formatRp(sh.expectedCash || 0)}
                      </TableCell>
                      <TableCell className="font-mono-num font-bold text-[#f1f5f9]">
                        {formatRp(sh.actualCash || 0)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            variance === 0
                              ? 'idle'
                              : variance > 0
                                ? 'active'
                                : 'destructive'
                          }
                          className="font-mono-num"
                        >
                          {variance === 0
                            ? 'PAS'
                            : `${variance > 0 ? '+' : '-'}${formatRp(Math.abs(variance))}`}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </Card>
      )}
    </section>
  );
}
