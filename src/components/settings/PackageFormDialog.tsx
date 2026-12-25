import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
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
import { useBilling } from '@/context/BillingContext';
import type { BillingPackage } from '@/types/billing';

interface PackageFormDialogProps {
  open: boolean;
  editingPackage: BillingPackage | null;
  onClose: () => void;
}

export function PackageFormDialog({ open, editingPackage, onClose }: PackageFormDialogProps) {
  const { savePackage } = useBilling();
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState(180);
  const [priceRegular, setPriceRegular] = useState(13000);
  const [priceVip, setPriceVip] = useState(21000);

  useEffect(() => {
    if (open) {
      setName(editingPackage ? editingPackage.name : '');
      setMinutes(editingPackage ? editingPackage.minutes : 180);
      setPriceRegular(editingPackage ? editingPackage.priceRegular : 13000);
      setPriceVip(editingPackage ? editingPackage.priceVip : 21000);
    }
  }, [open, editingPackage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    savePackage({
      id: editingPackage?.id,
      name,
      minutes,
      priceRegular,
      priceVip,
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <DialogTitle>
            {editingPackage ? `Edit ${editingPackage.name}` : 'Tambah Paket Promo'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pkgName">Nama Paket</Label>
            <Input
              id="pkgName"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Paket Begadang 6 Jam"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pkgMinutes">Durasi (Menit)</Label>
            <Input
              id="pkgMinutes"
              type="number"
              min={5}
              max={1440}
              required
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pkgPriceRegular">Harga Regular (Rp)</Label>
              <Input
                id="pkgPriceRegular"
                type="number"
                min={500}
                step={500}
                required
                value={priceRegular}
                onChange={(e) => setPriceRegular(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pkgPriceVip">Harga VIP (Rp)</Label>
              <Input
                id="pkgPriceVip"
                type="number"
                min={500}
                step={500}
                required
                value={priceVip}
                onChange={(e) => setPriceVip(Number(e.target.value))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit">
              <Save className="size-4" />
              Simpan Paket
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
