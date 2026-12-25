import { Keyboard } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface ShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SHORTCUTS = [
  { keys: 'Alt + 1', desc: 'Buka tab Monitor PC' },
  { keys: 'Alt + 2', desc: 'Buka tab Kantin F&B' },
  { keys: 'Alt + 3', desc: 'Buka tab Member & Deposit' },
  { keys: 'Alt + 4', desc: 'Buka tab Riwayat & Laporan' },
  { keys: 'Alt + 5', desc: 'Buka tab Pengaturan' },
  { keys: 'Alt + S', desc: 'Buka modal Shift Kasir & Laci Kas' },
  { keys: '/', desc: 'Fokus kolom pencarian pada tab aktif' },
  { keys: '?', desc: 'Tampilkan / tutup daftar pintasan keyboard' },
  { keys: 'Esc', desc: 'Tutup dialog yang sedang terbuka' },
];

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="size-4 text-[#06b6d4]" />
            Pintasan Keyboard Kasir
          </DialogTitle>
          <DialogDescription>
            Gunakan tombol pintas berikut untuk mempercepat navigasi kasir saat jam ramai.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-2">
          {SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#151f36] border border-[#22304f] text-xs"
            >
              <span className="text-[#cbd5e1]">{item.desc}</span>
              <kbd className="font-mono-num px-2 py-1 rounded bg-[#070b14] border border-[#2d4069] text-[#06b6d4] font-semibold shrink-0">
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
