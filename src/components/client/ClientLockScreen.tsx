import { useState } from 'react';
import {
  KeyRound,
  Lock,
  Play,
  Sparkles,
  Ticket,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useBilling } from '@/context/BillingContext';
import { cn } from '@/lib/utils';
import type { BillingMode, Member, PCUnit } from '@/types/billing';
import {
  calculateBillingAmount,
  formatRp,
  getHourlyRate,
  getPackagePrice,
} from '@/utils/formatters';

interface ClientLockScreenProps {
  pc: PCUnit;
}

export function ClientLockScreen({ pc }: ClientLockScreenProps) {
  const {
    state,
    verifyMemberCredentials,
    clientLoginWithMember,
    clientLoginWithVoucher,
  } = useBilling();

  const [loginMethod, setLoginMethod] = useState<'member' | 'voucher'>('member');

  // Member login state
  const [identifier, setIdentifier] = useState('');
  const [pin, setPin] = useState('');
  const [verifiedMember, setVerifiedMember] = useState<Member | null>(null);
  const [billingMode, setBillingMode] = useState<BillingMode>('prepaid');
  const [selectedPkgId, setSelectedPkgId] = useState<string>(state.packages[0]?.id || '');

  // Voucher login state
  const [voucherCode, setVoucherCode] = useState('');

  const rate = getHourlyRate(pc.tier, state.settings);
  const selectedPkg =
    state.packages.find((p) => p.id === selectedPkgId) || state.packages[0] || null;
  const rawPkgPrice = selectedPkg
    ? getPackagePrice(selectedPkg, pc.tier)
    : calculateBillingAmount(60, rate);
  const memberDiscount =
    verifiedMember && verifiedMember.discountPercent > 0
      ? Math.floor((rawPkgPrice * (verifiedMember.discountPercent / 100)) / 500) * 500
      : 0;
  const finalPkgPrice = Math.max(0, rawPkgPrice - memberDiscount);

  const handleVerifyMember = (e: React.FormEvent) => {
    e.preventDefault();
    const mbr = verifyMemberCredentials(identifier, pin);
    if (!mbr) {
      toast.error('Kode/Nama Member atau PIN salah.');
      return;
    }
    setVerifiedMember(mbr);
    if (!selectedPkgId && state.packages[0]) {
      setSelectedPkgId(state.packages[0].id);
    }
    toast.success(`Halo ${mbr.name}! Pilih paket waktu untuk mulai bermain.`);
  };

  const handleStartMemberSession = () => {
    if (!verifiedMember) return;
    const res = clientLoginWithMember({
      pcId: pc.id,
      identifier,
      pin,
      mode: billingMode,
      durationMinutes: selectedPkg?.minutes || 60,
      packageId: selectedPkg?.id,
      packageName: selectedPkg?.name,
      agreedPrice: finalPkgPrice,
    });
    if (!res.ok) {
      toast.error(res.error || 'Gagal memulai sesi.');
      return;
    }
    toast.success(`Selamat bermain di ${pc.name}! Timer telah dimulai.`);
  };

  const handleVoucherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = clientLoginWithVoucher(pc.id, voucherCode);
    if (!res.ok) {
      toast.error(res.error || 'Kode voucher tidak valid.');
      return;
    }
    toast.success(`Voucher aktif! Selamat bermain di ${pc.name}.`);
  };

  const unusedVouchersForTier = state.vouchers.filter(
    (v) => !v.usedAt && (v.tier === pc.tier || (v.tier === 'vip' && pc.tier === 'regular'))
  );

  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[920px] grid grid-cols-1 lg:grid-cols-[1fr_440px] gap-6 items-center">
        {/* Left: Station Identity */}
        <div className="space-y-4 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#06b6d4]/12 border border-[#06b6d4]/35 text-xs text-[#06b6d4] font-semibold">
            <Lock className="size-3.5" />
            PC TERKUNCI — SILAKAN LOGIN UNTUK MULAI
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-center lg:justify-start gap-3">
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-wider text-[#f1f5f9]">
                {pc.name}
              </h1>
              <Badge variant={pc.tier} className="text-xs uppercase px-2.5 py-1">
                ZONA {pc.tier}
              </Badge>
            </div>
            <p className="text-sm text-[#94a3b8]">{pc.specs || 'High-Performance Gaming PC'}</p>
          </div>

          <div className="inline-flex items-center gap-4 bg-[#0e1526] border border-[#22304f] rounded-2xl px-5 py-3.5">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-[#94a3b8] block">
                Tarif Normal
              </span>
              <strong className="font-mono-num text-xl text-[#06b6d4]">
                {formatRp(rate)}/jam
              </strong>
            </div>
            <div className="h-8 w-px bg-[#22304f]" />
            <div>
              <span className="text-[11px] uppercase tracking-wider text-[#94a3b8] block">
                Diskon Member
              </span>
              <strong className="font-mono-num text-xl text-[#a855f7]">Hingga 15%</strong>
            </div>
          </div>
        </div>

        {/* Right: Customer Login Card */}
        <Card className="rounded-2xl overflow-hidden border-[#2d4069] shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
          <div className="grid grid-cols-2 border-b border-[#22304f] bg-[#070b14]/60">
            <button
              type="button"
              onClick={() => setLoginMethod('member')}
              className={cn(
                'flex items-center justify-center gap-2 py-3.5 text-sm font-semibold border-b-2 transition-all cursor-pointer',
                loginMethod === 'member'
                  ? 'border-[#06b6d4] text-[#f1f5f9] bg-[#0e1526]'
                  : 'border-transparent text-[#94a3b8] hover:text-[#f1f5f9]'
              )}
            >
              <UserCheck className="size-4 text-[#06b6d4]" />
              Login Member
            </button>
            <button
              type="button"
              onClick={() => setLoginMethod('voucher')}
              className={cn(
                'flex items-center justify-center gap-2 py-3.5 text-sm font-semibold border-b-2 transition-all cursor-pointer',
                loginMethod === 'voucher'
                  ? 'border-[#a855f7] text-[#f1f5f9] bg-[#0e1526]'
                  : 'border-transparent text-[#94a3b8] hover:text-[#f1f5f9]'
              )}
            >
              <Ticket className="size-4 text-[#a855f7]" />
              Kode Voucher
            </button>
          </div>

          {loginMethod === 'member' ? (
            !verifiedMember ? (
              <form onSubmit={handleVerifyMember} className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="clientMbrId">Kode Member / Nama / No. HP</Label>
                  <Input
                    id="clientMbrId"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Contoh: MBR-001 atau Nadia Putri"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="clientMbrPin">PIN Member</Label>
                  <Input
                    id="clientMbrPin"
                    type="password"
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="Masukkan PIN 4 digit..."
                  />
                </div>

                <Button type="submit" className="w-full h-10">
                  <KeyRound className="size-4" />
                  Lanjut Pilih Paket
                </Button>

                {/* Demo Member Quick-Fill */}
                <div className="pt-3 border-t border-[#22304f] space-y-2">
                  <span className="text-[11px] text-[#64748b] block text-center">
                    Akun Member Demo (PIN semua: 1234):
                  </span>
                  <div className="flex flex-wrap gap-1.5 justify-center">
                    {state.members.slice(0, 3).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setIdentifier(m.code);
                          setPin(m.pin);
                        }}
                        className="px-2.5 py-1 rounded-md bg-[#151f36] border border-[#22304f] hover:border-[#06b6d4] text-[11px] font-mono-num text-[#cbd5e1] cursor-pointer"
                      >
                        {m.code} ({m.name.split(' ')[0]})
                      </button>
                    ))}
                  </div>
                </div>
              </form>
            ) : (
              <div className="p-6 space-y-4">
                <div className="bg-[#151f36] border border-[#06b6d4]/40 rounded-xl p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <strong className="text-sm text-[#f1f5f9] block">{verifiedMember.name}</strong>
                    <span className="text-xs text-[#94a3b8]">
                      {verifiedMember.code} • Diskon {verifiedMember.discountPercent}%
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-[#94a3b8] block">Saldo Deposit</span>
                    <strong className="font-mono-num text-sm text-[#10b981] inline-flex items-center gap-1">
                      <Wallet className="size-3.5" />
                      {formatRp(verifiedMember.balance)}
                    </strong>
                  </div>
                </div>

                <RadioGroup
                  value={billingMode}
                  onValueChange={(v) => setBillingMode(v as BillingMode)}
                  className="grid grid-cols-2 gap-2"
                >
                  <label
                    htmlFor="client-prepaid"
                    className={cn(
                      'border rounded-lg p-2.5 cursor-pointer flex items-start gap-2',
                      billingMode === 'prepaid'
                        ? 'border-[#06b6d4] bg-[#06b6d4]/12'
                        : 'border-[#2d4069] bg-[#070b14]'
                    )}
                  >
                    <RadioGroupItem id="client-prepaid" value="prepaid" className="mt-0.5" />
                    <div>
                      <strong className="block text-xs">Paket Waktu</strong>
                      <span className="text-[11px] text-[#94a3b8]">Potong saldo sekarang</span>
                    </div>
                  </label>
                  <label
                    htmlFor="client-open"
                    className={cn(
                      'border rounded-lg p-2.5 cursor-pointer flex items-start gap-2',
                      billingMode === 'open'
                        ? 'border-[#06b6d4] bg-[#06b6d4]/12'
                        : 'border-[#2d4069] bg-[#070b14]'
                    )}
                  >
                    <RadioGroupItem id="client-open" value="open" className="mt-0.5" />
                    <div>
                      <strong className="block text-xs">Open Billing</strong>
                      <span className="text-[11px] text-[#94a3b8]">Potong saat logout</span>
                    </div>
                  </label>
                </RadioGroup>

                {billingMode === 'prepaid' && (
                  <div className="space-y-2">
                    <Label>Pilih Paket Bermain</Label>
                    <div className="grid grid-cols-2 gap-2 max-h-[160px] overflow-y-auto pr-1">
                      {state.packages.map((pkg) => {
                        const raw = getPackagePrice(pkg, pc.tier);
                        const disc =
                          verifiedMember.discountPercent > 0
                            ? Math.floor((raw * (verifiedMember.discountPercent / 100)) / 500) * 500
                            : 0;
                        const net = Math.max(0, raw - disc);
                        const isSelected = selectedPkg?.id === pkg.id;
                        return (
                          <button
                            key={pkg.id}
                            type="button"
                            onClick={() => setSelectedPkgId(pkg.id)}
                            className={cn(
                              'px-2.5 py-2 rounded-lg border text-left transition-all cursor-pointer',
                              isSelected
                                ? 'border-[#06b6d4] bg-[#06b6d4]/15'
                                : 'border-[#2d4069] bg-[#070b14] hover:border-[#06b6d4]/60'
                            )}
                          >
                            <span className="block text-xs font-semibold text-[#f1f5f9]">
                              {pkg.name}
                            </span>
                            <span className="font-mono-num text-xs font-bold text-[#10b981]">
                              {formatRp(net)}
                            </span>
                            {disc > 0 && (
                              <span className="block text-[10px] text-[#c084fc]">
                                <Sparkles className="size-2.5 inline mr-0.5" />
                                Diskon -{formatRp(disc)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setVerifiedMember(null)}
                  >
                    Ganti Akun
                  </Button>
                  <Button
                    type="button"
                    variant="success"
                    className="flex-1"
                    onClick={handleStartMemberSession}
                  >
                    <Play className="size-4 fill-current" />
                    Mulai Bermain
                    {billingMode === 'prepaid' ? ` (${formatRp(finalPkgPrice)})` : ''}
                  </Button>
                </div>
              </div>
            )
          ) : (
            <form onSubmit={handleVoucherSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="clientVoucherCode">Masukkan Kode Voucher dari Kasir</Label>
                <Input
                  id="clientVoucherCode"
                  required
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: NB-1001"
                  className="font-mono-num text-center text-lg tracking-widest uppercase h-12"
                />
              </div>

              <Button type="submit" variant="success" className="w-full h-11">
                <Play className="size-4 fill-current" />
                Aktifkan Voucher &amp; Mulai
              </Button>

              {unusedVouchersForTier.length > 0 && (
                <div className="pt-3 border-t border-[#22304f] space-y-2">
                  <span className="text-[11px] text-[#64748b] block text-center">
                    Voucher aktif tersedia untuk zona {pc.tier.toUpperCase()} (klik untuk isi):
                  </span>
                  <div className="flex flex-wrap gap-1.5 justify-center">
                    {unusedVouchersForTier.slice(0, 4).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVoucherCode(v.code)}
                        className="px-2.5 py-1 rounded-md bg-[#151f36] border border-[#a855f7]/40 hover:border-[#a855f7] text-xs font-mono-num text-[#e9d5ff] cursor-pointer"
                      >
                        {v.code} ({v.durationMinutes}m)
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
