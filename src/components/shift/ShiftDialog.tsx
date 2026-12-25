import { useEffect, useState } from 'react';
import {
  Briefcase,
  LogOut,
  Play,
  Plus,
  Receipt,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useBilling } from '@/context/BillingContext';
import { cn } from '@/lib/utils';
import { formatDateTime, formatRp } from '@/utils/formatters';

export function ShiftDialog() {
  const {
    state,
    shiftDialogOpen,
    setShiftDialogOpen,
    openShift,
    addShiftExpense,
    removeShiftExpense,
    closeShift,
  } = useBilling();

  const shift = state.activeShift;

  // Open shift form
  const [operatorName, setOperatorName] = useState('Admin Shift');
  const [openingCash, setOpeningCash] = useState(200000);

  // Expense form
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');

  // Close shift form
  const [showCloseForm, setShowCloseForm] = useState(false);
  const [actualCash, setActualCash] = useState(0);
  const [closeNotes, setCloseNotes] = useState('');

  const shiftTxs = shift
    ? state.transactions.filter((t) => t.timestamp >= shift.openedAt)
    : [];
  const cashSales = shiftTxs
    .filter((t) => t.paymentMethod === 'Tunai')
    .reduce((s, t) => s + t.total, 0);
  const qrisSales = shiftTxs
    .filter((t) => t.paymentMethod === 'QRIS')
    .reduce((s, t) => s + t.total, 0);
  const transferSales = shiftTxs
    .filter((t) => t.paymentMethod === 'Transfer')
    .reduce((s, t) => s + t.total, 0);
  const memberSales = shiftTxs
    .filter((t) => t.paymentMethod === 'Saldo Member')
    .reduce((s, t) => s + t.total, 0);
  const totalExpenses = shift ? shift.expenses.reduce((s, e) => s + e.amount, 0) : 0;
  const expectedCash = shift ? shift.openingCash + cashSales - totalExpenses : 0;

  useEffect(() => {
    if (shiftDialogOpen) {
      setShowCloseForm(false);
      setCloseNotes('');
      setExpDesc('');
      setExpAmount('');
      setActualCash(expectedCash);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shiftDialogOpen]);

  const handleOpenShift = (e: React.FormEvent) => {
    e.preventDefault();
    openShift(operatorName, openingCash);
    setShiftDialogOpen(false);
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    addShiftExpense(expDesc, Number(expAmount) || 0);
    setExpDesc('');
    setExpAmount('');
  };

  const handleCloseShift = (e: React.FormEvent) => {
    e.preventDefault();
    closeShift(actualCash, closeNotes);
    setShowCloseForm(false);
  };

  const variance = (Number(actualCash) || 0) - expectedCash;

  return (
    <Dialog open={shiftDialogOpen} onOpenChange={setShiftDialogOpen}>
      <DialogContent className="max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Briefcase className="size-4 text-[#06b6d4]" />
            Manajemen Shift Kasir &amp; Laci Kas
          </DialogTitle>
          <DialogDescription>
            {shift
              ? `Shift aktif dibuka oleh ${shift.operatorName} pada ${formatDateTime(shift.openedAt)}`
              : 'Belum ada shift aktif. Buka shift baru untuk mulai mencatat kasir dan laci kas.'}
          </DialogDescription>
        </DialogHeader>

        {!shift ? (
          <form onSubmit={handleOpenShift} className="p-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="shiftOperator">Nama Operator / Kasir</Label>
              <Input
                id="shiftOperator"
                required
                value={operatorName}
                onChange={(e) => setOperatorName(e.target.value)}
                placeholder="Contoh: Budi (Shift Sore)"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="shiftOpeningCash">Modal Awal Laci Kas (Rp)</Label>
              <Input
                id="shiftOpeningCash"
                type="number"
                min={0}
                step={5000}
                required
                value={openingCash}
                onChange={(e) => setOpeningCash(Number(e.target.value))}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShiftDialogOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" variant="success">
                <Play className="size-4 fill-current" />
                Buka Shift Kasir
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <div className="p-5 space-y-4">
            {/* Live Shift Summary */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-[#070b14] border border-[#22304f] rounded-xl p-3">
                <span className="text-[#94a3b8] block">Modal Awal Laci</span>
                <strong className="font-mono-num text-sm text-[#f1f5f9]">
                  {formatRp(shift.openingCash)}
                </strong>
              </div>
              <div className="bg-[#070b14] border border-[#22304f] rounded-xl p-3">
                <span className="text-[#94a3b8] block">Penjualan Tunai</span>
                <strong className="font-mono-num text-sm text-[#10b981]">
                  +{formatRp(cashSales)}
                </strong>
              </div>
              <div className="bg-[#070b14] border border-[#22304f] rounded-xl p-3">
                <span className="text-[#94a3b8] block">QRIS &amp; Transfer</span>
                <strong className="font-mono-num text-sm text-[#06b6d4]">
                  {formatRp(qrisSales + transferSales)}
                </strong>
                <span className="text-[10px] text-[#64748b] block">
                  QRIS {formatRp(qrisSales)} • TF {formatRp(transferSales)}
                </span>
              </div>
              <div className="bg-[#070b14] border border-[#22304f] rounded-xl p-3">
                <span className="text-[#94a3b8] block">Kas Keluar / Saldo Mbr</span>
                <strong className="font-mono-num text-sm text-[#f87171]">
                  -{formatRp(totalExpenses)}
                </strong>
                <span className="text-[10px] text-[#c084fc] block">
                  Saldo Mbr: {formatRp(memberSales)}
                </span>
              </div>
            </div>

            {/* Expected Cash Banner */}
            <div className="bg-gradient-to-r from-[#06b6d4]/15 to-[#10b981]/15 border border-[#06b6d4]/40 rounded-xl px-4 py-3 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-[#cbd5e1] block">
                  Ekspektasi Uang Tunai di Laci
                </span>
                <span className="text-[11px] text-[#94a3b8]">
                  Modal + Tunai − Pengeluaran ({shiftTxs.length} transaksi)
                </span>
              </div>
              <strong className="font-mono-num text-xl text-[#10b981]">
                {formatRp(expectedCash)}
              </strong>
            </div>

            {!showCloseForm ? (
              <>
                <Separator />

                {/* Petty Cash Expenses */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs text-[#f1f5f9] flex items-center gap-1.5">
                      <Receipt className="size-3.5 text-[#f59e0b]" />
                      Pengeluaran Kas Kecil (Shift Ini)
                    </Label>
                    <Badge variant="outline" className="font-mono-num text-[11px]">
                      {shift.expenses.length} catatan
                    </Badge>
                  </div>

                  <form onSubmit={handleAddExpense} className="flex flex-col sm:flex-row gap-2">
                    <Input
                      value={expDesc}
                      onChange={(e) => setExpDesc(e.target.value)}
                      placeholder="Keterangan (mis. Beli es batu / galon)"
                      className="flex-1 h-9 text-xs"
                    />
                    <Input
                      type="number"
                      min={500}
                      step={500}
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      placeholder="Nominal Rp"
                      className="w-full sm:w-[130px] h-9 text-xs"
                    />
                    <Button type="submit" size="sm" variant="secondary">
                      <Plus className="size-3.5" />
                      Catat
                    </Button>
                  </form>

                  {shift.expenses.length > 0 && (
                    <ScrollArea className="max-h-[140px]">
                      <div className="space-y-1.5 pr-1">
                        {shift.expenses.map((exp) => (
                          <div
                            key={exp.id}
                            className="flex items-center justify-between gap-2 bg-[#151f36] px-3 py-2 rounded-lg text-xs"
                          >
                            <div className="min-w-0">
                              <span className="text-[#f1f5f9] block truncate">
                                {exp.description}
                              </span>
                              <span className="text-[10px] text-[#64748b]">
                                {formatDateTime(exp.timestamp)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <strong className="font-mono-num text-[#fca5a5]">
                                -{formatRp(exp.amount)}
                              </strong>
                              <button
                                type="button"
                                onClick={() => removeShiftExpense(exp.id)}
                                className="text-[#94a3b8] hover:text-[#ef4444] cursor-pointer"
                                title="Hapus pengeluaran"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                </div>

                <DialogFooter className="sm:justify-between">
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      setActualCash(expectedCash);
                      setShowCloseForm(true);
                    }}
                  >
                    <LogOut className="size-4" />
                    Tutup Buku (Closing Shift)
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setShiftDialogOpen(false)}
                  >
                    Tutup Jendela
                  </Button>
                </DialogFooter>
              </>
            ) : (
              <form onSubmit={handleCloseShift} className="space-y-3.5 pt-2 border-t border-[#22304f]">
                <div className="space-y-1.5">
                  <Label htmlFor="actualCashInput">Uang Tunai Fisik di Laci (Rp)</Label>
                  <Input
                    id="actualCashInput"
                    type="number"
                    min={0}
                    step={500}
                    required
                    value={actualCash}
                    onChange={(e) => setActualCash(Number(e.target.value))}
                  />
                </div>

                <div
                  className={cn(
                    'rounded-lg px-3.5 py-2.5 text-xs flex items-center justify-between border',
                    variance === 0
                      ? 'bg-[#10b981]/12 border-[#10b981]/35 text-[#a7f3d0]'
                      : variance > 0
                        ? 'bg-[#06b6d4]/12 border-[#06b6d4]/35 text-[#bae6fd]'
                        : 'bg-[#ef4444]/12 border-[#ef4444]/40 text-[#fca5a5]'
                  )}
                >
                  <span>Selisih Kas (Fisik − Sistem)</span>
                  <strong className="font-mono-num text-sm">
                    {variance === 0
                      ? 'PAS (Rp 0)'
                      : `${variance > 0 ? '+' : '-'}${formatRp(Math.abs(variance))}`}
                  </strong>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="closeNotesInput">Catatan Closing (Opsional)</Label>
                  <Input
                    id="closeNotesInput"
                    value={closeNotes}
                    onChange={(e) => setCloseNotes(e.target.value)}
                    placeholder="Contoh: Semua unit aman, serah terima ke shift malam"
                  />
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setShowCloseForm(false)}
                  >
                    Kembali
                  </Button>
                  <Button type="submit" variant="destructive">
                    <LogOut className="size-4" />
                    Konfirmasi Tutup Shift
                  </Button>
                </DialogFooter>
              </form>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
