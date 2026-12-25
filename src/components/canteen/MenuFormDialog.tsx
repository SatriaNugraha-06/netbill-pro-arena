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
import type { MenuCategory, MenuItem } from '@/types/billing';
import { formatRp } from '@/utils/formatters';

interface MenuFormDialogProps {
  open: boolean;
  editingItem: MenuItem | null;
  onClose: () => void;
}

export function MenuFormDialog({ open, editingItem, onClose }: MenuFormDialogProps) {
  const { saveMenuItem } = useBilling();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MenuCategory>('Makanan');
  const [icon, setIcon] = useState('🍜');
  const [price, setPrice] = useState(10000);
  const [costPrice, setCostPrice] = useState(5000);
  const [stock, setStock] = useState(20);

  useEffect(() => {
    if (open) {
      setName(editingItem ? editingItem.name : '');
      setCategory(editingItem ? editingItem.category : 'Makanan');
      setIcon(editingItem ? editingItem.icon : '🍜');
      setPrice(editingItem ? editingItem.price : 10000);
      setCostPrice(editingItem ? editingItem.costPrice ?? 0 : 5000);
      setStock(editingItem ? editingItem.stock : 20);
    }
  }, [open, editingItem]);

  const margin = price - costPrice;
  const marginPct = price > 0 ? Math.round((margin / price) * 100) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    saveMenuItem({
      id: editingItem?.id,
      name,
      category,
      icon,
      price,
      costPrice,
      stock,
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{editingItem ? 'Edit Menu Kantin' : 'Tambah Menu Kantin'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="menuItemName">Nama Menu</Label>
            <Input
              id="menuItemName"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Indomie Telor Kornet"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as MenuCategory)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Makanan">Makanan</SelectItem>
                  <SelectItem value="Minuman">Minuman</SelectItem>
                  <SelectItem value="Snack">Snack</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="menuItemIcon">Ikon Emoji</Label>
              <Input
                id="menuItemIcon"
                value={icon}
                maxLength={4}
                onChange={(e) => setIcon(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1.5">
              <Label htmlFor="menuItemPrice">Harga Jual (Rp)</Label>
              <Input
                id="menuItemPrice"
                type="number"
                min={500}
                step={500}
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="menuItemCost">HPP / Modal (Rp)</Label>
              <Input
                id="menuItemCost"
                type="number"
                min={0}
                step={500}
                value={costPrice}
                onChange={(e) => setCostPrice(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="menuItemStock">Stok</Label>
              <Input
                id="menuItemStock"
                type="number"
                min={0}
                required
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#151f36] border border-[#22304f] rounded-lg text-xs">
            <span className="text-[#94a3b8]">Estimasi Laba per Porsi</span>
            <strong
              className={
                margin >= 0 ? 'font-mono-num text-[#10b981]' : 'font-mono-num text-[#ef4444]'
              }
            >
              {formatRp(margin)} ({marginPct}%)
            </strong>
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit">
              <Save className="size-4" />
              Simpan Menu
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
