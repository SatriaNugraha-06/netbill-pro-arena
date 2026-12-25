import { useEffect, useState } from 'react';
import { Check, Copy, Plus, Ticket, Trash2 } from 'lucide-react';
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
import { cn } from '@/lib/utils';
import type { PCTier, PaymentMethod, Voucher } from '@/types/billing';
import {
  calculateBillingAmount,
  formatDateTime,
  formatRp,
  getHourlyRate,
  getPackagePrice,
} from '@/utils/formatters';

interface VoucherDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function VoucherDialog({ open, onOpenChange }: VoucherDialogProps) {
  const { state, createVoucher, deleteVoucher } = useBilling();
  const [tier, setTier] = useState<PCTier>('regular');
  const [selectedPkgId, setSelectedPkgId] = useState<string>(state.packages[0]?.id || 'custom');
  const [customMinutes, setCustomMinutes] = useState(60);
  const [paymentMethod, setPaymentMethod] =
    useState<Exclude<PaymentMethod, 'Saldo Member'>>('Tunai');
  const [lastCreated, setLastCreated] = useState<Voucher | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setLastCreated(null);
      if (state.packages[0] && selectedPkgId === '') {
        setSelectedPkgId(state.packages[0].id);
      }
    }
  }, [open, state.packages, selectedPkgId]);

  const selectedPkg =
    selectedPkgId !== 'custom'
      ? state.packages.find((p) => p.id === selectedPkgId) || null
      : null;

  const durationMinutes = selectedPkg
    ? selectedPkg.minutes
    : Math.max(5, Number(customMinutes) || 60);
  const rate = getHourlyRate(tier, state.settings);
  const price = selectedPkg
    ? getPackagePrice(selectedPkg, tier)
    : calculateBillingAmount(durationMinutes, rate);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createVoucher({
      tier,
      durationMinutes,
      packageName: selectedPkg?.name,
      price,
      paymentMethod,
    });
    if (created) {
      setLastCreated(created);
    }
  };

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    toast.info(`Kode voucher ${code} disalin.`);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const activeVouchers = state.vouchers.filter((v) => !v.usedAt);
  const usedVouchers = state.vouchers.filter((v) => Boolean(v.usedAt)).slice(0, 6);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Ticket className="size-4 text-[#06b6d4]" />
            Buat &amp; Kelola Kode Voucher PC
          </DialogTitle>
          <DialogDescription>
            Berikan kode voucher ke pelanggan non-member untuk langsung login di layar PC klien.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-4">
          {/* Generate Form */}
          <form onSubmit={handleGenerate} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Zona PC</Label>
                <Select value={tier} onValueChange={(v) => setTier(v as PCTier)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="regular">Regular</SelectItem>
                    <SelectItem value="vip">VIP</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Paket / Durasi</Label>
                <Select value={selectedPkgId} onValueChange={setSelectedPkgId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {state.packages.map((pkg) => (
                      <SelectItem key={pkg.id} value={pkg.id}>
                        {pkg.name} ({formatRp(getPackagePrice(pkg, tier))})
                      </SelectItem>
                    ))}
                    <SelectItem value="custom">Durasi Custom (Menit)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {selectedPkgId === 'custom' && (
                <div className="space-y-1.5">
                  <Label htmlFor="voucherCustomMin">Durasi Custom (Menit)</Label>
                  <Input
                    id="voucherCustomMin"
                    type="number"
                    min={5}
                    max={1440}
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(Number(e.target.value))}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Metode Pembayaran</Label>
                <Select
                  value={paymentMethod}
                  onValueChange={(v) =>
                    setPaymentMethod(v as Exclude<PaymentMethod, 'Saldo Member'>)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Tunai">Tunai</SelectItem>
                    <SelectItem value="QRIS">QRIS</SelectItem>
                    <SelectItem value="Transfer">Transfer</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-end">
                <Button type="submit" variant="success" className="w-full h-10">
                  <Plus className="size-4" />
                  Buat Voucher ({formatRp(price)})
                </Button>
              </div>
            </div>
          </form>

          {/* Highlight Newly Created Voucher */}
          {lastCreated && (
            <div className="bg-gradient-to-r from-[#06b6d4]/16 to-[#a855f7]/16 border border-[#06b6d4]/50 rounded-xl p-4 flex items-center justify-between gap-3">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-[#94a3b8] block">
                  Kode Voucher Baru ({lastCreated.tier.toUpperCase()} • {lastCreated.durationMinutes}m)
                </span>
                <strong className="font-mono-num text-2xl tracking-widest text-[#f1f5f9]">
                  {lastCreated.code}
                </strong>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => handleCopy(lastCreated.code)}
              >
                {copiedCode === lastCreated.code ? (
                  <>
                    <Check className="size-4 text-[#10b981]" />
                    Disalin
                  </>
                ) : (
                  <>
                    <Copy className="size-4" />
                    Salin Kode
                  </>
                )}
              </Button>
            </div>
          )}

          <Separator />

          {/* Active Unused Vouchers */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#f1f5f9]">
                Voucher Aktif Belum Dipakai ({activeVouchers.length})
              </span>
            </div>

            {activeVouchers.length === 0 ? (
              <div className="text-xs text-[#64748b] text-center py-4 bg-[#070b14] rounded-lg border border-[#22304f]">
                Belum ada voucher aktif.
              </div>
            ) : (
              <ScrollArea className="max-h-[180px] pr-1">
                <div className="space-y-1.5">
                  {activeVouchers.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between gap-2 bg-[#151f36] border border-[#22304f] rounded-lg px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <strong className="font-mono-num text-sm text-[#06b6d4]">{v.code}</strong>
                        <Badge variant={v.tier} className="text-[10px] uppercase px-1.5 py-0">
                          {v.tier}
                        </Badge>
                        <span className="text-[#cbd5e1] truncate">
                          {v.packageName || `${v.durationMinutes}m`} • {formatRp(v.price)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="secondary"
                          size="xs"
                          className="px-2"
                          onClick={() => handleCopy(v.code)}
                          title="Salin Kode"
                        >
                          {copiedCode === v.code ? (
                            <Check className="size-3.5 text-[#10b981]" />
                          ) : (
                            <Copy className="size-3.5" />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="xs"
                          className="px-2"
                          onClick={() => deleteVoucher(v.id)}
                          title="Hapus Voucher"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>

          {/* Recently Used Vouchers */}
          {usedVouchers.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[#64748b]">
                Terakhir Digunakan
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {usedVouchers.map((v) => (
                  <div
                    key={v.id}
                    className={cn(
                      'px-2.5 py-1.5 rounded-lg bg-[#070b14] border border-[#22304f] text-[11px] text-[#64748b] flex items-center justify-between'
                    )}
                  >
                    <span className="font-mono-num line-through">{v.code}</span>
                    <span>
                      {v.usedByPC} • {v.usedAt ? formatDateTime(v.usedAt).split(',')[1] : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
