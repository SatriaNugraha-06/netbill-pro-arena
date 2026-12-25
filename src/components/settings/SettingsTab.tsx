import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useBilling } from '@/context/BillingContext';
import type { BillingPackage, BillingState, PCUnit, StaffAccount, StaffRole } from '@/types/billing';
import { formatDateTime, formatRp } from '@/utils/formatters';
import { PCFormDialog } from './PCFormDialog';
import { PackageFormDialog } from './PackageFormDialog';

export function SettingsTab() {
  const {
    state,
    currentStaff,
    updateSettings,
    deletePackage,
    saveStaff,
    deleteStaff,
    togglePCMaintenance,
    deletePC,
    restoreState,
    markBackupDone,
    resetDemoData,
  } = useBilling();

  const isAdmin = currentStaff?.role === 'admin';

  const [shopName, setShopName] = useState(state.settings.shopName);
  const [shopAddress, setShopAddress] = useState(state.settings.shopAddress);
  const [receiptFooter, setReceiptFooter] = useState(state.settings.receiptFooter);
  const [rateRegular, setRateRegular] = useState(state.settings.rateRegular);
  const [rateVip, setRateVip] = useState(state.settings.rateVip);
  const [minOpenMinutes, setMinOpenMinutes] = useState(state.settings.minOpenMinutes);
  const [warningMinutes, setWarningMinutes] = useState(state.settings.warningMinutes);

  const [pcDialogOpen, setPcDialogOpen] = useState(false);
  const [editingPC, setEditingPC] = useState<PCUnit | null>(null);
  const [pkgDialogOpen, setPkgDialogOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<BillingPackage | null>(null);
  const [deletingPC, setDeletingPC] = useState<PCUnit | null>(null);
  const [deletingPackage, setDeletingPackage] = useState<BillingPackage | null>(null);
  const [deletingStaff, setDeletingStaff] = useState<StaffAccount | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [newStaffUsername, setNewStaffUsername] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffPin, setNewStaffPin] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>('kasir');
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setShopName(state.settings.shopName);
    setShopAddress(state.settings.shopAddress);
    setReceiptFooter(state.settings.receiptFooter);
    setRateRegular(state.settings.rateRegular);
    setRateVip(state.settings.rateVip);
    setMinOpenMinutes(state.settings.minOpenMinutes);
    setWarningMinutes(state.settings.warningMinutes);
  }, [state.settings]);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      shopName,
      shopAddress,
      receiptFooter,
      rateRegular,
      rateVip,
      minOpenMinutes,
      warningMinutes,
      autoChargeOvertime: false,
      overtimeIntervalMinutes: 15,
    });
  };

  const handleBackupJSON = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `netbill-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    markBackupDone();
    toast.success('Backup JSON berhasil diunduh.');
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<BillingState>;
        if (!parsed || !Array.isArray(parsed.pcs) || !parsed.settings) {
          throw new Error('Struktur JSON tidak valid');
        }
        restoreState(parsed);
      } catch (err) {
        toast.error(
          'Gagal restore JSON: ' + (err instanceof Error ? err.message : 'Format tidak dikenal')
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const lastBackupAt = state.settings.lastBackupAt;
  const backupOverdue = !lastBackupAt || Date.now() - lastBackupAt > 7 * 24 * 60 * 60 * 1000;

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = saveStaff({
      username: newStaffUsername,
      name: newStaffName,
      pin: newStaffPin,
      role: newStaffRole,
    });
    if (ok) {
      setNewStaffUsername('');
      setNewStaffName('');
      setNewStaffPin('');
      setNewStaffRole('kasir');
    }
  };

  if (!isAdmin) {
    return (
      <Card className="rounded-2xl max-w-[540px] mx-auto mt-8 p-8 text-center space-y-3">
        <div className="size-12 mx-auto rounded-xl bg-[#f59e0b]/15 border border-[#f59e0b]/40 grid place-items-center text-[#fcd34d]">
          <Lock className="size-6" />
        </div>
        <h3 className="font-display text-lg font-bold text-[#f1f5f9]">
          Akses Khusus Owner / Admin
        </h3>
        <p className="text-sm text-[#94a3b8]">
          Anda sedang login sebagai <strong>{currentStaff?.name}</strong> (Role: Kasir). Pengubahan
          tarif, unit PC, akun operator, dan reset data hanya dapat diakses oleh akun{' '}
          <strong>Admin</strong>.
        </p>
      </Card>
    );
  }

  return (
    <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      {/* Shop Profile & Tariffs */}
      <Card className="rounded-2xl overflow-hidden">
        <CardHeader className="border-b border-[#22304f]">
          <CardTitle>Profil Warnet &amp; Tarif</CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="setShopName">Nama Warnet / Gaming Cafe</Label>
              <Input
                id="setShopName"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="setShopAddress">Alamat / Kontak (Tampil di Struk)</Label>
              <Input
                id="setShopAddress"
                required
                value={shopAddress}
                onChange={(e) => setShopAddress(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="setReceiptFooter">Pesan Footer Struk</Label>
              <Input
                id="setReceiptFooter"
                required
                value={receiptFooter}
                onChange={(e) => setReceiptFooter(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="setRateRegular">Tarif Regular / Jam (Rp)</Label>
                <Input
                  id="setRateRegular"
                  type="number"
                  min={1000}
                  step={500}
                  required
                  value={rateRegular}
                  onChange={(e) => setRateRegular(Number(e.target.value))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="setRateVip">Tarif VIP / Jam (Rp)</Label>
                <Input
                  id="setRateVip"
                  type="number"
                  min={1000}
                  step={500}
                  required
                  value={rateVip}
                  onChange={(e) => setRateVip(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="setMinOpenCharge">Minimum Open Billing (Menit)</Label>
                <Input
                  id="setMinOpenCharge"
                  type="number"
                  min={1}
                  max={120}
                  required
                  value={minOpenMinutes}
                  onChange={(e) => setMinOpenMinutes(Number(e.target.value))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="setWarningMinutes">Alert Sisa Waktu (Menit)</Label>
                <Input
                  id="setWarningMinutes"
                  type="number"
                  min={1}
                  max={30}
                  required
                  value={warningMinutes}
                  onChange={(e) => setWarningMinutes(Number(e.target.value))}
                />
              </div>
            </div>

            <Button type="submit">
              <Save className="size-4" />
              Simpan Pengaturan
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Right column: PC Unit Management */}
      <Card className="rounded-2xl overflow-hidden">
        <CardHeader className="border-b border-[#22304f] flex-row items-center justify-between">
          <CardTitle>Manajemen Unit PC</CardTitle>
          <Button
            size="sm"
            onClick={() => {
              setEditingPC(null);
              setPcDialogOpen(true);
            }}
          >
            <Plus className="size-4" />
            Tambah PC
          </Button>
        </CardHeader>
        <CardContent className="pt-5">
          <ScrollArea className="h-[520px] pr-2">
            <div className="flex flex-col gap-2">
              {state.pcs.map((pc) => (
                <div
                  key={pc.id}
                  className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 bg-[#151f36] border border-[#22304f] rounded-lg"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <strong className="text-sm text-[#f1f5f9]">{pc.name}</strong>
                      <Badge
                        variant={pc.tier}
                        className="text-[0.65rem] uppercase tracking-wider px-1.5 py-0"
                      >
                        {pc.tier}
                      </Badge>
                    </div>
                    <div className="text-xs text-[#94a3b8] truncate">{pc.specs || '-'}</div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="xs"
                      disabled={Boolean(pc.session)}
                      onClick={() => togglePCMaintenance(pc.id)}
                    >
                      {pc.maintenance ? (
                        <>
                          <CheckCircle2 className="size-3.5 text-[#10b981]" />
                          Aktifkan
                        </>
                      ) : (
                        <>
                          <Wrench className="size-3.5" />
                          Maint
                        </>
                      )}
                    </Button>
                    <Button
                      variant="secondary"
                      size="xs"
                      className="px-2"
                      onClick={() => {
                        setEditingPC(pc);
                        setPcDialogOpen(true);
                      }}
                      title="Edit PC"
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="xs"
                      className="px-2"
                      disabled={Boolean(pc.session)}
                      onClick={() => setDeletingPC(pc)}
                      title="Hapus PC"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Promo Packages Management */}
      <Card className="rounded-2xl overflow-hidden xl:col-span-2">
        <CardHeader className="border-b border-[#22304f] flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-[#fcd34d]" />
            Manajemen Paket Promo Billing
          </CardTitle>
          <Button
            size="sm"
            onClick={() => {
              setEditingPackage(null);
              setPkgDialogOpen(true);
            }}
          >
            <Plus className="size-4" />
            Tambah Paket
          </Button>
        </CardHeader>
        <CardContent className="pt-5">
          {state.packages.length === 0 ? (
            <div className="text-center py-6 text-sm text-[#64748b]">
              Belum ada paket promo. Klik Tambah Paket untuk membuat preset harga khusus.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {state.packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="bg-[#151f36] border border-[#22304f] rounded-xl p-3.5 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <strong className="text-sm text-[#f1f5f9] block">{pkg.name}</strong>
                      <span className="text-xs text-[#94a3b8]">{pkg.minutes} menit</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="secondary"
                        size="xs"
                        className="px-2"
                        title="Edit Paket"
                        onClick={() => {
                          setEditingPackage(pkg);
                          setPkgDialogOpen(true);
                        }}
                      >
                        <Pencil className="size-3" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="xs"
                        className="px-2"
                        title="Hapus Paket"
                        onClick={() => setDeletingPackage(pkg)}
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-[#22304f]">
                    <span className="text-[#06b6d4] font-mono-num font-semibold">
                      Reg: {formatRp(pkg.priceRegular)}
                    </span>
                    <span className="text-[#d8b4fe] font-mono-num font-semibold">
                      VIP: {formatRp(pkg.priceVip)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Staff / Operator Accounts Management */}
      <Card className="rounded-2xl overflow-hidden xl:col-span-2">
        <CardHeader className="border-b border-[#22304f]">
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-[#06b6d4]" />
            Manajemen Akun Admin &amp; Kasir
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5 space-y-4">
          <form onSubmit={handleAddStaff} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            <Input
              required
              value={newStaffUsername}
              onChange={(e) => setNewStaffUsername(e.target.value)}
              placeholder="Username (mis. budi)"
              className="h-9 text-xs"
            />
            <Input
              required
              value={newStaffName}
              onChange={(e) => setNewStaffName(e.target.value)}
              placeholder="Nama Operator"
              className="h-9 text-xs"
            />
            <Input
              required
              minLength={4}
              value={newStaffPin}
              onChange={(e) => setNewStaffPin(e.target.value)}
              placeholder="PIN (min 4 digit)"
              className="h-9 text-xs"
            />
            <Select value={newStaffRole} onValueChange={(v) => setNewStaffRole(v as StaffRole)}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="kasir">Kasir</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
            <Button type="submit" size="sm" className="h-9">
              <Plus className="size-4" />
              Tambah Akun
            </Button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {state.staff.map((acc) => (
              <div
                key={acc.id}
                className="flex items-center justify-between gap-2 px-3 py-2.5 bg-[#151f36] border border-[#22304f] rounded-xl text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <strong className="text-[#f1f5f9] truncate">{acc.name}</strong>
                    <Badge
                      variant={acc.role === 'admin' ? 'vip' : 'regular'}
                      className="text-[10px] uppercase px-1.5 py-0"
                    >
                      {acc.role}
                    </Badge>
                  </div>
                  <span className="font-mono-num text-[#94a3b8]">
                    @{acc.username} • PIN: {acc.pin}
                  </span>
                </div>
                <Button
                  variant="destructive"
                  size="xs"
                  className="px-2"
                  disabled={acc.id === currentStaff?.id}
                  onClick={() => setDeletingStaff(acc)}
                  title="Hapus Akun"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Backup, Restore, Reset */}
      <Card className="rounded-2xl overflow-hidden xl:col-span-2">
        <CardHeader className="border-b border-[#22304f]">
          <CardTitle>Backup &amp; Reset Data</CardTitle>
        </CardHeader>
        <CardContent className="pt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-sm text-[#94a3b8]">
              Semua data sesi aktif, paket promo, member, menu kantin, riwayat transaksi, dan tarif
              tersimpan otomatis di{' '}
              <code className="font-mono-num text-[#06b6d4] bg-[#151f36] px-1.5 py-0.5 rounded">
                localStorage
              </code>{' '}
              browser.
            </p>
            <div className="text-xs flex items-center gap-1.5">
              {backupOverdue ? (
                <span className="text-[#fcd34d] inline-flex items-center gap-1.5">
                  <AlertTriangle className="size-3.5 text-[#f59e0b]" />
                  {lastBackupAt
                    ? `Backup terakhir lebih dari 7 hari lalu (${formatDateTime(lastBackupAt)}). Disarankan backup rutin.`
                    : 'Belum pernah melakukan Backup JSON. Disarankan backup rutin agar data aman.'}
                </span>
              ) : (
                <span className="text-[#10b981] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5" />
                  Backup terakhir: {formatDateTime(lastBackupAt!)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={handleBackupJSON}>
              <Download className="size-4" />
              Backup JSON
            </Button>

            <input
              ref={restoreInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleRestoreFile}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => restoreInputRef.current?.click()}
            >
              <Upload className="size-4" />
              Restore JSON
            </Button>

            <Button variant="destructive" size="sm" onClick={() => setConfirmResetOpen(true)}>
              <RotateCcw className="size-4" />
              Reset Data Demo
            </Button>
          </div>
        </CardContent>
      </Card>

      <PCFormDialog
        open={pcDialogOpen}
        editingPC={editingPC}
        onClose={() => setPcDialogOpen(false)}
      />

      <PackageFormDialog
        open={pkgDialogOpen}
        editingPackage={editingPackage}
        onClose={() => setPkgDialogOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingPC)}
        title={`Hapus Unit ${deletingPC?.name || ''}?`}
        description="Unit PC ini akan dihapus permanen dari daftar monitor."
        confirmLabel="Ya, Hapus Unit"
        onConfirm={() => deletingPC && deletePC(deletingPC.id)}
        onCancel={() => setDeletingPC(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingPackage)}
        title={`Hapus Paket "${deletingPackage?.name || ''}"?`}
        description="Paket promo ini akan dihapus dari pilihan saat memulai sesi baru."
        confirmLabel="Ya, Hapus Paket"
        onConfirm={() => deletingPackage && deletePackage(deletingPackage.id)}
        onCancel={() => setDeletingPackage(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingStaff)}
        title={`Hapus Akun ${deletingStaff?.name || ''}?`}
        description={`Akun @${deletingStaff?.username || ''} tidak akan bisa login ke sistem kasir lagi.`}
        confirmLabel="Ya, Hapus Akun"
        onConfirm={() => deletingStaff && deleteStaff(deletingStaff.id)}
        onCancel={() => setDeletingStaff(null)}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset Seluruh Data ke Mode Demo?"
        description="Semua transaksi lokal, member, pengaturan, dan sesi aktif akan diganti ulang dengan data demo bawaan."
        confirmLabel="Ya, Reset Data Demo"
        onConfirm={resetDemoData}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </section>
  );
}
