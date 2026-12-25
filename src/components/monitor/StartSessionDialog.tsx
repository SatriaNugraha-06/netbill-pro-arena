import { useEffect, useState } from 'react';
import { Play, Sparkles, UserCheck } from 'lucide-react';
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useBilling } from '@/context/BillingContext';
import { cn } from '@/lib/utils';
import type { BillingMode, PCUnit, PaymentMethod } from '@/types/billing';
import {
  calculateBillingAmount,
  formatRp,
  getHourlyRate,
  getPackagePrice,
} from '@/utils/formatters';

interface StartSessionDialogProps {
  pc: PCUnit | null;
  onClose: () => void;
}

export function StartSessionDialog({ pc, onClose }: StartSessionDialogProps) {
  const { state, startSession } = useBilling();
  const [selectedMemberId, setSelectedMemberId] = useState<string>('guest');
  const [customer, setCustomer] = useState('');
  const [mode, setMode] = useState<BillingMode>('prepaid');
  const [selectedPkgId, setSelectedPkgId] = useState<string | null>(null);
  const [minutes, setMinutes] = useState(60);
  const [payUpfront, setPayUpfront] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [cashReceived, setCashReceived] = useState(0);

  const firstPkg = state.packages[0] || null;

  useEffect(() => {
    if (pc) {
      setSelectedMemberId('guest');
      setCustomer('');
      setMode('prepaid');
      setPayUpfront(false);
      setPaymentMethod('Tunai');
      if (firstPkg) {
        setSelectedPkgId(firstPkg.id);
        setMinutes(firstPkg.minutes);
        setCashReceived(getPackagePrice(firstPkg, pc.tier));
      } else {
        setSelectedPkgId(null);
        setMinutes(60);
        setCashReceived(calculateBillingAmount(60, getHourlyRate(pc.tier, state.settings)));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pc]);

  if (!pc) return null;

  const selectedMember =
    selectedMemberId !== 'guest'
      ? state.members.find((m) => m.id === selectedMemberId) || null
      : null;

  const rate = getHourlyRate(pc.tier, state.settings);
  const selectedPkg = selectedPkgId
    ? state.packages.find((pkg) => pkg.id === selectedPkgId) || null
    : null;
  const validMinutes = selectedPkg ? selectedPkg.minutes : Math.max(5, Number(minutes) || 60);
  const normalPrice = calculateBillingAmount(validMinutes, rate);
  const rawPrice = selectedPkg ? getPackagePrice(selectedPkg, pc.tier) : normalPrice;

  // Apply member discount automatically if member selected
  const memberDiscountAmount =
    selectedMember && selectedMember.discountPercent > 0
      ? Math.floor((rawPrice * (selectedMember.discountPercent / 100)) / 500) * 500
      : 0;
  const agreedPrice = Math.max(0, rawPrice - memberDiscountAmount);
  const savings = Math.max(0, normalPrice - agreedPrice);

  const quickCashAmounts = [agreedPrice, 10000, 20000, 50000, 100000]
    .filter((v, idx, arr) => v >= agreedPrice && arr.indexOf(v) === idx)
    .slice(0, 5);
  const change = (Number(cashReceived) || 0) - agreedPrice;

  const recalcCash = (nextMemberId: string, basePrice: number) => {
    const mbr = nextMemberId !== 'guest' ? state.members.find((m) => m.id === nextMemberId) : null;
    const disc =
      mbr && mbr.discountPercent > 0
        ? Math.floor((basePrice * (mbr.discountPercent / 100)) / 500) * 500
        : 0;
    setCashReceived(Math.max(0, basePrice - disc));
  };

  const handleMemberChange = (val: string) => {
    setSelectedMemberId(val);
    if (val === 'guest') {
      if (paymentMethod === 'Saldo Member') setPaymentMethod('Tunai');
      recalcCash('guest', rawPrice);
    } else {
      const mbr = state.members.find((m) => m.id === val);
      if (mbr) {
        setCustomer(mbr.name);
        recalcCash(val, rawPrice);
      }
    }
  };

  const handleSelectPackage = (pkgId: string) => {
    const pkg = state.packages.find((p) => p.id === pkgId);
    if (!pkg) return;
    setSelectedPkgId(pkg.id);
    setMinutes(pkg.minutes);
    recalcCash(selectedMemberId, getPackagePrice(pkg, pc.tier));
  };

  const handleCustomMinutesChange = (val: number) => {
    setSelectedPkgId(null);
    setMinutes(val);
    const est = calculateBillingAmount(Math.max(5, val || 60), rate);
    recalcCash(selectedMemberId, est);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = startSession({
      pcId: pc.id,
      customer,
      memberId: selectedMember?.id,
      memberDiscountPercent: selectedMember?.discountPercent,
      mode,
      durationMinutes: validMinutes,
      packageId: selectedPkg?.id,
      packageName: selectedPkg?.name,
      agreedPrice,
      payUpfront: mode === 'prepaid' ? payUpfront : false,
      paymentMethod,
      cashReceived,
    });
    if (ok) onClose();
  };

  return (
    <Dialog open={Boolean(pc)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Mulai Sesi — {pc.name}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-[#151f36] border border-[#22304f] rounded-lg px-3.5 py-2.5 text-sm text-[#06b6d4] font-semibold">
            {pc.tier.toUpperCase()} • {formatRp(rate)}/jam {pc.specs ? `• ${pc.specs}` : ''}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Akun Member (Opsional)</Label>
              <Select value={selectedMemberId} onValueChange={handleMemberChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="guest">Pelanggan Umum (Non-Member)</SelectItem>
                  {state.members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.code} • {m.name} ({formatRp(m.balance)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="startCustomerName">Nama Pelanggan</Label>
              <Input
                id="startCustomerName"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                placeholder="Contoh: Andi / Guest"
              />
            </div>
          </div>

          {selectedMember && (
            <div className="bg-[#a855f7]/12 border border-[#a855f7]/35 rounded-lg px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2 text-[#e9d5ff]">
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="size-3.5 text-[#c084fc]" />
                Member <strong>{selectedMember.code}</strong> • Diskon{' '}
                <strong>{selectedMember.discountPercent}%</strong>
              </span>
              <span className="font-mono-num">
                Saldo: <strong className="text-[#10b981]">{formatRp(selectedMember.balance)}</strong>
              </span>
            </div>
          )}

          <div className="space-y-2">
            <Label>Tipe Billing</Label>
            <RadioGroup
              value={mode}
              onValueChange={(v) => setMode(v as BillingMode)}
              className="grid grid-cols-2 gap-2.5"
            >
              <label
                htmlFor="mode-prepaid"
                className={cn(
                  'border rounded-lg p-3 cursor-pointer transition-all flex items-start gap-2.5',
                  mode === 'prepaid'
                    ? 'border-[#06b6d4] bg-[#06b6d4]/12'
                    : 'border-[#2d4069] bg-[#070b14] hover:border-[#06b6d4]/50'
                )}
              >
                <RadioGroupItem id="mode-prepaid" value="prepaid" className="mt-0.5" />
                <div>
                  <strong className="block text-sm text-[#f1f5f9]">Paket Waktu</strong>
                  <span className="text-xs text-[#94a3b8]">Harga paket promo &amp; countdown</span>
                </div>
              </label>

              <label
                htmlFor="mode-open"
                className={cn(
                  'border rounded-lg p-3 cursor-pointer transition-all flex items-start gap-2.5',
                  mode === 'open'
                    ? 'border-[#06b6d4] bg-[#06b6d4]/12'
                    : 'border-[#2d4069] bg-[#070b14] hover:border-[#06b6d4]/50'
                )}
              >
                <RadioGroupItem id="mode-open" value="open" className="mt-0.5" />
                <div>
                  <strong className="block text-sm text-[#f1f5f9]">Open Billing (Loss)</strong>
                  <span className="text-xs text-[#94a3b8]">Timer berjalan, bayar saat selesai</span>
                </div>
              </label>
            </RadioGroup>
          </div>

          {mode === 'prepaid' && (
            <div className="space-y-4">
              {state.packages.length > 0 && (
                <div className="space-y-2">
                  <Label>Pilih Paket Promo</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {state.packages.map((pkg) => {
                      const pkgPrice = getPackagePrice(pkg, pc.tier);
                      const stdPrice = calculateBillingAmount(pkg.minutes, rate);
                      const pkgSave = Math.max(0, stdPrice - pkgPrice);
                      const isSelected = selectedPkgId === pkg.id;

                      return (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => handleSelectPackage(pkg.id)}
                          className={cn(
                            'px-2.5 py-2 rounded-lg border text-left transition-all cursor-pointer flex flex-col gap-0.5',
                            isSelected
                              ? 'border-[#06b6d4] bg-[#06b6d4]/15 text-[#f1f5f9]'
                              : 'border-[#2d4069] bg-[#070b14] text-[#94a3b8] hover:border-[#06b6d4] hover:text-[#f1f5f9]'
                          )}
                        >
                          <span className="text-xs font-semibold truncate">{pkg.name}</span>
                          <span className="font-mono-num text-xs font-bold text-[#10b981]">
                            {formatRp(pkgPrice)}
                          </span>
                          {pkgSave > 0 && (
                            <span className="text-[10px] text-[#fcd34d] inline-flex items-center gap-0.5">
                              <Sparkles className="size-2.5" />
                              Hemat {formatRp(pkgSave)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="startCustomMinutes">
                  Durasi Custom (Menit){' '}
                  {selectedPkg && (
                    <span className="text-[#06b6d4]">— aktif: {selectedPkg.name}</span>
                  )}
                </Label>
                <Input
                  id="startCustomMinutes"
                  type="number"
                  min={5}
                  max={1440}
                  value={minutes}
                  onChange={(e) => handleCustomMinutesChange(Number(e.target.value))}
                />
              </div>

              <div className="flex items-center justify-between px-3.5 py-3 bg-[#151f36] border border-[#22304f] rounded-lg">
                <div>
                  <span className="text-sm text-[#cbd5e1] block">
                    {selectedPkg ? `Harga ${selectedPkg.name}` : 'Estimasi Biaya Custom'}
                    {memberDiscountAmount > 0 && (
                      <span className="text-xs text-[#c084fc] ml-1.5">
                        (Diskon Member -{formatRp(memberDiscountAmount)})
                      </span>
                    )}
                  </span>
                  {savings > 0 && (
                    <span className="text-xs text-[#fcd34d]">
                      Total hemat {formatRp(savings)} dari tarif reguler
                    </span>
                  )}
                </div>
                <strong className="font-mono-num text-lg text-[#10b981]">
                  {formatRp(agreedPrice)}
                </strong>
              </div>

              {/* Payment timing: Pay Now (Upfront) vs Pay at Checkout */}
              <div className="space-y-2.5 pt-1">
                <Label>Waktu Pembayaran Paket</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPayUpfront(false)}
                    className={cn(
                      'px-3 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer text-center',
                      !payUpfront
                        ? 'border-[#06b6d4] bg-[#06b6d4]/15 text-[#f1f5f9]'
                        : 'border-[#2d4069] bg-[#070b14] text-[#94a3b8] hover:text-[#f1f5f9]'
                    )}
                  >
                    Bayar di Akhir (Checkout)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPayUpfront(true);
                      setCashReceived(agreedPrice);
                    }}
                    className={cn(
                      'px-3 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer text-center',
                      payUpfront
                        ? 'border-[#10b981] bg-[#10b981]/15 text-[#10b981]'
                        : 'border-[#2d4069] bg-[#070b14] text-[#94a3b8] hover:text-[#f1f5f9]'
                    )}
                  >
                    Bayar di Depan (Lunas)
                  </button>
                </div>

                {payUpfront && (
                  <div className="bg-[#070b14] border border-[#10b981]/35 rounded-xl p-3.5 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <Label>Metode Bayar</Label>
                        <Select
                          value={paymentMethod}
                          onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Tunai">Tunai</SelectItem>
                            <SelectItem value="QRIS">QRIS</SelectItem>
                            <SelectItem value="Transfer">Transfer</SelectItem>
                            {selectedMember && (
                              <SelectItem value="Saldo Member">
                                Saldo Member ({formatRp(selectedMember.balance)})
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                      {paymentMethod === 'Tunai' && (
                        <div className="space-y-1">
                          <Label htmlFor="upfrontCash">Uang Diterima (Rp)</Label>
                          <Input
                            id="upfrontCash"
                            type="number"
                            min={0}
                            step={500}
                            className="h-9"
                            value={cashReceived}
                            onChange={(e) => setCashReceived(Number(e.target.value))}
                          />
                        </div>
                      )}
                    </div>

                    {paymentMethod === 'Saldo Member' && selectedMember && (
                      <div className="text-xs text-[#e9d5ff] flex justify-between pt-1 border-t border-[#22304f]">
                        <span>Sisa Saldo Setelah Bayar</span>
                        <strong
                          className={cn(
                            'font-mono-num',
                            selectedMember.balance < agreedPrice
                              ? 'text-[#ef4444]'
                              : 'text-[#10b981]'
                          )}
                        >
                          {selectedMember.balance < agreedPrice
                            ? 'Saldo Kurang!'
                            : formatRp(selectedMember.balance - agreedPrice)}
                        </strong>
                      </div>
                    )}

                    {paymentMethod === 'Tunai' && (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {quickCashAmounts.map((amt, idx) => (
                            <Button
                              key={amt}
                              type="button"
                              variant="secondary"
                              size="xs"
                              onClick={() => setCashReceived(amt)}
                            >
                              {idx === 0 ? 'Uang Pas' : formatRp(amt)}
                            </Button>
                          ))}
                        </div>
                        <div className="flex items-center justify-between text-xs pt-1 border-t border-[#22304f]">
                          <span className="text-[#94a3b8]">Kembalian</span>
                          <strong
                            className={cn(
                              'font-mono-num text-sm',
                              change < 0 ? 'text-[#ef4444]' : 'text-[#06b6d4]'
                            )}
                          >
                            {change < 0
                              ? `Kurang ${formatRp(Math.abs(change))}`
                              : formatRp(change)}
                          </strong>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" variant={mode === 'prepaid' && payUpfront ? 'success' : 'default'}>
              <Play className="size-4 fill-current" />
              {mode === 'prepaid' && payUpfront ? 'Bayar & Mulai Billing' : 'Mulai Billing'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
