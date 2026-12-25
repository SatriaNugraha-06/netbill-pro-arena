import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useBilling } from '@/context/BillingContext';
import { ThermalReceipt } from './ThermalReceipt';

export function ReceiptDialog() {
  const { state, activeReceipt, closeReceipt } = useBilling();

  if (!activeReceipt) return null;

  return (
    <>
      <Dialog open={Boolean(activeReceipt)} onOpenChange={(open) => !open && closeReceipt()}>
        <DialogContent className="max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Struk Pembayaran</DialogTitle>
          </DialogHeader>

          <div className="p-5">
            <ThermalReceipt transaction={activeReceipt} settings={state.settings} />

            <DialogFooter>
              <Button type="button" variant="secondary" onClick={closeReceipt}>
                Tutup
              </Button>
              <Button type="button" onClick={() => window.print()}>
                <Printer className="size-4" />
                Cetak Struk
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Hidden Thermal Print Container */}
      <div id="printArea" className="print-only">
        <ThermalReceipt transaction={activeReceipt} settings={state.settings} />
      </div>
    </>
  );
}
