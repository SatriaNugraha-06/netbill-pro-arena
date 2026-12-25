import { useState } from 'react';
import {
  ExternalLink,
  KeyRound,
  Monitor,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useBilling } from '@/context/BillingContext';
import { cn } from '@/lib/utils';

export function AuthGate() {
  const { state, loginStaff, enterClientMode, openClientInNewTab } = useBilling();
  const [tab, setTab] = useState<'admin' | 'client'>('admin');

  // Admin login state
  const [username, setUsername] = useState('admin');
  const [pin, setPin] = useState('');

  // Client kiosk selector
  const idleFirst = state.pcs.find((p) => !p.session && !p.maintenance) || state.pcs[0];
  const [selectedPCId, setSelectedPCId] = useState(idleFirst?.id || 'pc-1');

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginStaff(username, pin);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[480px] space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="size-16 mx-auto rounded-2xl bg-gradient-to-br from-[#06b6d4] to-[#a855f7] grid place-items-center font-display font-extrabold text-2xl text-white shadow-[0_0_32px_rgba(6,182,212,0.3)]">
            NB
          </div>
          <h1 className="font-display text-2xl font-bold tracking-wider text-[#f1f5f9]">
            {state.settings.shopName}
          </h1>
          <p className="text-xs uppercase tracking-[0.2em] text-[#06b6d4]">
            Billing &amp; Gaming Cafe OS
          </p>
        </div>

        {/* Mode Switcher Tabs */}
        <Card className="rounded-2xl overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.45)] border-[#2d4069]">
          <div className="grid grid-cols-2 border-b border-[#22304f] bg-[#070b14]/60">
            <button
              type="button"
              onClick={() => setTab('admin')}
              className={cn(
                'flex items-center justify-center gap-2 py-3.5 text-sm font-semibold transition-all cursor-pointer border-b-2',
                tab === 'admin'
                  ? 'border-[#06b6d4] text-[#f1f5f9] bg-[#0e1526]'
                  : 'border-transparent text-[#94a3b8] hover:text-[#f1f5f9]'
              )}
            >
              <ShieldCheck className="size-4 text-[#06b6d4]" />
              Admin / Kasir
            </button>
            <button
              type="button"
              onClick={() => setTab('client')}
              className={cn(
                'flex items-center justify-center gap-2 py-3.5 text-sm font-semibold transition-all cursor-pointer border-b-2',
                tab === 'client'
                  ? 'border-[#a855f7] text-[#f1f5f9] bg-[#0e1526]'
                  : 'border-transparent text-[#94a3b8] hover:text-[#f1f5f9]'
              )}
            >
              <Monitor className="size-4 text-[#a855f7]" />
              Layar PC Pelanggan
            </button>
          </div>

          {tab === 'admin' ? (
            <form onSubmit={handleAdminSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="staffUsername">Username Operator</Label>
                <Input
                  id="staffUsername"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Contoh: admin atau kasir"
                  autoComplete="username"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staffPin">PIN / Password</Label>
                <Input
                  id="staffPin"
                  type="password"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Masukkan PIN kasir..."
                  autoComplete="current-password"
                />
              </div>

              <Button type="submit" className="w-full h-10">
                <KeyRound className="size-4" />
                Masuk Dashboard Kasir
              </Button>

              {/* Quick Demo Login Helper */}
              <div className="pt-3 border-t border-[#22304f] space-y-2">
                <span className="text-[11px] text-[#64748b] block text-center">
                  Akses cepat akun demo (klik untuk isi otomatis):
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setUsername('admin');
                      setPin('1234');
                    }}
                    className="px-2.5 py-2 rounded-lg bg-[#151f36] border border-[#22304f] hover:border-[#06b6d4] text-left transition-colors cursor-pointer"
                  >
                    <strong className="block text-xs text-[#f1f5f9]">Owner Admin</strong>
                    <span className="font-mono-num text-[11px] text-[#06b6d4]">
                      admin • PIN 1234
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUsername('kasir');
                      setPin('1111');
                    }}
                    className="px-2.5 py-2 rounded-lg bg-[#151f36] border border-[#22304f] hover:border-[#06b6d4] text-left transition-colors cursor-pointer"
                  >
                    <strong className="block text-xs text-[#f1f5f9]">Kasir Shift</strong>
                    <span className="font-mono-num text-[11px] text-[#a855f7]">
                      kasir • PIN 1111
                    </span>
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="p-6 space-y-4">
              <div className="bg-[#a855f7]/12 border border-[#a855f7]/35 rounded-xl p-3.5 text-xs text-[#e9d5ff] space-y-1">
                <strong className="block text-sm text-[#f1f5f9]">
                  Mode Layar PC Klien (Sinkronisasi Real-Time)
                </strong>
                <p className="text-[#cbd5e1]">
                  Pelanggan login dengan <strong>Akun Member + PIN</strong> atau{' '}
                  <strong>Kode Voucher</strong>. Begitu pelanggan login di sini, timer langsung
                  berjalan dan muncul real-time di tab Dashboard Admin!
                </p>
              </div>

              <div className="space-y-1.5">
                <Label>Pilih Unit PC yang Akan Dijalankan</Label>
                <Select value={selectedPCId} onValueChange={setSelectedPCId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {state.pcs.map((pc) => (
                      <SelectItem key={pc.id} value={pc.id}>
                        {pc.name} ({pc.tier.toUpperCase()}) —{' '}
                        {pc.maintenance
                          ? 'Maintenance'
                          : pc.session
                            ? `Aktif: ${pc.session.customer}`
                            : 'Kosong'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <Button
                  type="button"
                  className="w-full"
                  onClick={() => enterClientMode(selectedPCId)}
                >
                  <UserCheck className="size-4" />
                  Buka di Tab Ini
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => openClientInNewTab(selectedPCId)}
                >
                  <ExternalLink className="size-4" />
                  Buka di Tab Baru
                </Button>
              </div>

              <div className="pt-3 border-t border-[#22304f] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94a3b8]">
                <span>Demo Member: <code className="font-mono-num text-[#06b6d4]">MBR-001</code> / PIN <code className="font-mono-num text-[#06b6d4]">1234</code></span>
                <Badge variant="vip" className="text-[10px]">
                  Voucher: NB-1001
                </Badge>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
