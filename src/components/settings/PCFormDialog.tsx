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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useBilling } from '@/context/BillingContext';
import type { PCTier, PCUnit } from '@/types/billing';
import { pad2 } from '@/utils/formatters';

interface PCFormDialogProps {
  open: boolean;
  editingPC: PCUnit | null;
  onClose: () => void;
}

export function PCFormDialog({ open, editingPC, onClose }: PCFormDialogProps) {
  const { state, savePC } = useBilling();
  const [name, setName] = useState('');
  const [tier, setTier] = useState<PCTier>('regular');
  const [specs, setSpecs] = useState('');

  useEffect(() => {
    if (open) {
      setName(editingPC ? editingPC.name : `PC-${pad2(state.pcs.length + 1)}`);
      setTier(editingPC ? editingPC.tier : 'regular');
      setSpecs(editingPC ? editingPC.specs || '' : 'i5-12400F • RTX 3060 • 165Hz');
    }
  }, [open, editingPC, state.pcs.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    savePC({
      id: editingPC?.id,
      name,
      tier,
      specs,
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{editingPC ? `Edit ${editingPC.name}` : 'Tambah Unit PC'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="editPCName">Nama Unit PC</Label>
            <Input
              id="editPCName"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: PC-13"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Kategori / Zona</Label>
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
            <Label htmlFor="editPCSpecs">Spesifikasi Singkat</Label>
            <Input
              id="editPCSpecs"
              value={specs}
              onChange={(e) => setSpecs(e.target.value)}
              placeholder="Contoh: RTX 4060 • 240Hz"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit">
              <Save className="size-4" />
              Simpan Unit
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
