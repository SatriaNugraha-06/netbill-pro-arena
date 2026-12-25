import { useState } from 'react';
import { AlertTriangle, PackagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useBilling } from '@/context/BillingContext';
import { cn } from '@/lib/utils';
import type { MenuCategory, MenuItem } from '@/types/billing';
import { formatRp } from '@/utils/formatters';
import { CartPanel } from './CartPanel';
import { IncomingOrdersPanel } from './IncomingOrdersPanel';
import { MenuFormDialog } from './MenuFormDialog';

type CategoryFilter = 'all' | 'low_stock' | MenuCategory;

const LOW_STOCK_THRESHOLD = 5;

const CATEGORIES: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'Makanan', label: 'Makanan' },
  { id: 'Minuman', label: 'Minuman' },
  { id: 'Snack', label: 'Snack' },
  { id: 'low_stock', label: 'Stok Menipis' },
];

export function CanteenTab() {
  const { state, addToCart, restockMenuItem, deleteMenuItem } = useBilling();
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [menuDialogOpen, setMenuDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<MenuItem | null>(null);

  const lowStockItems = state.menu.filter((m) => m.stock <= LOW_STOCK_THRESHOLD);

  const filteredMenu = state.menu.filter((m) => {
    if (category === 'all') return true;
    if (category === 'low_stock') return m.stock <= LOW_STOCK_THRESHOLD;
    return m.category === category;
  });

  const handleOpenAdd = () => {
    setEditingItem(null);
    setMenuDialogOpen(true);
  };

  const handleOpenEdit = (item: MenuItem) => {
    setEditingItem(item);
    setMenuDialogOpen(true);
  };

  return (
    <section className="space-y-5">
      <IncomingOrdersPanel />

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_350px] gap-5 items-start">
      <div className="space-y-4">
        {/* Low Stock Alert Banner */}
        {lowStockItems.length > 0 && (
          <div className="bg-[#f59e0b]/12 border border-[#f59e0b]/35 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#fcd34d]">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0 text-[#f59e0b]" />
              <span>
                <strong>{lowStockItems.length} menu</strong> stok menipis (≤ {LOW_STOCK_THRESHOLD}):{' '}
                {lowStockItems.map((m) => `${m.name} (${m.stock})`).join(', ')}
              </span>
            </div>
            {category !== 'low_stock' && (
              <button
                type="button"
                onClick={() => setCategory('low_stock')}
                className="font-semibold underline hover:text-white cursor-pointer"
              >
                Lihat Semua
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={cn(
                  'px-3.5 py-1.5 rounded-full border text-xs font-medium transition-all cursor-pointer',
                  category === cat.id
                    ? 'bg-[#06b6d4] border-[#06b6d4] text-[#04131c] font-semibold'
                    : 'bg-[#0e1526] border-[#22304f] text-[#94a3b8] hover:border-[#2d4069] hover:text-[#f1f5f9]'
                )}
              >
                {cat.label}
                {cat.id === 'low_stock' && lowStockItems.length > 0
                  ? ` (${lowStockItems.length})`
                  : ''}
              </button>
            ))}
          </div>

          <Button size="sm" onClick={handleOpenAdd}>
            <Plus className="size-4" />
            Tambah Menu
          </Button>
        </div>

        {filteredMenu.length === 0 ? (
          <div className="text-center py-12 text-sm text-[#64748b] bg-[#0e1526]/50 border border-[#22304f] rounded-xl">
            Belum ada menu pada kategori ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredMenu.map((item) => {
              const isOut = item.stock <= 0;
              const isLow = item.stock > 0 && item.stock <= LOW_STOCK_THRESHOLD;
              const margin =
                typeof item.costPrice === 'number' && item.costPrice > 0
                  ? item.price - item.costPrice
                  : null;

              return (
                <Card
                  key={item.id}
                  className={cn(
                    'p-3.5 flex flex-col gap-2.5 transition-colors hover:border-[#06b6d4]',
                    isOut && 'border-[#ef4444]/45',
                    isLow && 'border-[#f59e0b]/45'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-3xl leading-none">{item.icon || '🍽️'}</span>
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {isOut && (
                        <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                          Habis
                        </Badge>
                      )}
                      {isLow && (
                        <Badge variant="paused" className="text-[10px] px-1.5 py-0">
                          Menipis
                        </Badge>
                      )}
                      <Badge
                        variant="outline"
                        className="bg-[#151f36] border-transparent text-[0.7rem]"
                      >
                        {item.category}
                      </Badge>
                    </div>
                  </div>

                  <div className="font-semibold text-[0.94rem] text-[#f1f5f9]">{item.name}</div>

                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono-num text-[#06b6d4] font-bold text-sm block">
                        {formatRp(item.price)}
                      </span>
                      {margin !== null && (
                        <span className="text-[10px] font-mono-num text-[#10b981]">
                          Laba +{formatRp(margin)}
                        </span>
                      )}
                    </div>
                    <span
                      className={cn(
                        'text-xs font-mono-num',
                        isOut
                          ? 'text-[#f87171] font-bold'
                          : isLow
                            ? 'text-[#fcd34d] font-semibold'
                            : 'text-[#64748b]'
                      )}
                    >
                      Stok: {item.stock}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 mt-auto pt-1">
                    <Button
                      size="xs"
                      className="flex-1"
                      disabled={isOut}
                      onClick={() => addToCart(item.id)}
                    >
                      {isOut ? 'Habis' : '+ Keranjang'}
                    </Button>
                    <Button
                      variant="secondary"
                      size="xs"
                      className="px-2 text-[#10b981] hover:border-[#10b981]"
                      title="Quick Restok +10"
                      onClick={() => restockMenuItem(item.id, 10)}
                    >
                      <PackagePlus className="size-3.5" />
                      <span className="text-[10px] font-mono-num">+10</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="xs"
                      className="px-2"
                      title="Edit Menu"
                      onClick={() => handleOpenEdit(item)}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="xs"
                      className="px-2"
                      title="Hapus Menu"
                      onClick={() => setDeletingItem(item)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <CartPanel />
      </div>

      <MenuFormDialog
        open={menuDialogOpen}
        editingItem={editingItem}
        onClose={() => setMenuDialogOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingItem)}
        title={`Hapus Menu "${deletingItem?.name || ''}"?`}
        description="Menu ini akan dihapus permanen dari daftar kantin dan keranjang aktif."
        confirmLabel="Ya, Hapus Menu"
        onConfirm={() => deletingItem && deleteMenuItem(deletingItem.id)}
        onCancel={() => setDeletingItem(null)}
      />
    </section>
  );
}
