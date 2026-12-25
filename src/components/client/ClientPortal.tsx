import { ArrowLeft, Monitor, Radio, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useBilling } from '@/context/BillingContext';
import { ClientLockScreen } from './ClientLockScreen';
import { ClientPlayerHUD } from './ClientPlayerHUD';

export function ClientPortal() {
  const { state, now, clientPCId, setClientPCId, exitClientMode } = useBilling();

  const pc = state.pcs.find((p) => p.id === clientPCId) || state.pcs[0];
  const timeText = new Date(now).toLocaleTimeString('id-ID', { hour12: false });

  if (!pc) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <Card className="p-6 text-center space-y-3">
          <p className="text-sm text-[#94a3b8]">Unit PC tidak ditemukan.</p>
          <Button onClick={exitClientMode}>Kembali ke Gerbang Login</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Client Kiosk Header */}
      <header className="border-b border-[#22304f] bg-[#0e1526]/90 backdrop-blur px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-lg bg-gradient-to-br from-[#06b6d4] to-[#a855f7] grid place-items-center font-display font-extrabold text-sm text-white">
            NB
          </div>
          <div>
            <strong className="font-display text-sm text-[#f1f5f9] block leading-tight">
              {state.settings.shopName}
            </strong>
            <span className="text-[11px] text-[#10b981] inline-flex items-center gap-1">
              <Radio className="size-3 animate-pulse" />
              Sinkron Real-Time ke Server Kasir
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 flex-wrap ml-auto">
          {/* Allow switching simulated PC unit cleanly */}
          <div className="flex items-center gap-1.5">
            <Monitor className="size-4 text-[#94a3b8]" />
            <Select value={pc.id} onValueChange={setClientPCId}>
              <SelectTrigger className="h-8 w-[165px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {state.pcs.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name} ({u.tier.toUpperCase()})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <span className="font-mono-num text-sm font-bold text-[#06b6d4] px-2.5 py-1 rounded-lg bg-[#070b14] border border-[#22304f]">
            {timeText}
          </span>

          <Button variant="secondary" size="xs" onClick={exitClientMode}>
            <ArrowLeft className="size-3.5" />
            Gerbang Login
          </Button>
        </div>
      </header>

      {/* Body */}
      {pc.maintenance ? (
        <div className="flex-1 grid place-items-center p-6">
          <Card className="max-w-[440px] w-full p-8 text-center space-y-3 border-dashed">
            <div className="size-14 mx-auto rounded-2xl bg-[#151f36] grid place-items-center text-[#94a3b8]">
              <Wrench className="size-7" />
            </div>
            <h2 className="font-display text-xl font-bold text-[#f1f5f9]">
              {pc.name} Dalam Perawatan
            </h2>
            <p className="text-sm text-[#94a3b8]">
              Unit PC ini sedang berstatus Maintenance oleh teknisi. Silakan gunakan unit lain yang
              tersedia.
            </p>
          </Card>
        </div>
      ) : pc.session ? (
        <ClientPlayerHUD pc={pc} />
      ) : (
        <ClientLockScreen pc={pc} />
      )}
    </div>
  );
}
