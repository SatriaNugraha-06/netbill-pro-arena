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
import type { Member } from '@/types/billing';

interface MemberFormDialogProps {
  open: boolean;
  editingMember: Member | null;
  onClose: () => void;
}

export function MemberFormDialog({ open, editingMember, onClose }: MemberFormDialogProps) {
  const { saveMember } = useBilling();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('1234');
  const [discountPercent, setDiscountPercent] = useState(10);
  const [initialBalance, setInitialBalance] = useState(0);

  useEffect(() => {
    if (open) {
      setName(editingMember ? editingMember.name : '');
      setPhone(editingMember ? editingMember.phone : '');
      setPin(editingMember ? editingMember.pin || '1234' : '1234');
      setDiscountPercent(editingMember ? editingMember.discountPercent : 10);
      setInitialBalance(0);
    }
  }, [open, editingMember]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    saveMember({
      id: editingMember?.id,
      name,
      phone,
      pin,
      discountPercent,
      initialBalance: editingMember ? undefined : initialBalance,
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <DialogTitle>
            {editingMember ? `Edit Member — ${editingMember.code}` : 'Daftar Member Baru'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="mbrName">Nama Lengkap / Nickname</Label>
            <Input
              id="mbrName"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Reza Gaming"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="mbrPhone">No. WhatsApp / HP</Label>
              <Input
                id="mbrPhone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Contoh: 0812-3456-7890"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mbrPin">PIN Login PC (4–6 digit)</Label>
              <Input
                id="mbrPin"
                required
                minLength={4}
                maxLength={8}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Default: 1234"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="mbrDiscount">Diskon Billing (%)</Label>
              <Input
                id="mbrDiscount"
                type="number"
                min={0}
                max={50}
                value={discountPercent}
                onChange={(e) => setDiscountPercent(Number(e.target.value))}
              />
            </div>

            {!editingMember && (
              <div className="space-y-1.5">
                <Label htmlFor="mbrInitBalance">Saldo Awal (Rp)</Label>
                <Input
                  id="mbrInitBalance"
                  type="number"
                  min={0}
                  step={5000}
                  value={initialBalance}
                  onChange={(e) => setInitialBalance(Number(e.target.value))}
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit">
              <Save className="size-4" />
              Simpan Member
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
