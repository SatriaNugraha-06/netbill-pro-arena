# NetBill Pro Arena — Sistem Billing Warnet & Gaming Cafe

Aplikasi web billing warnet & gaming cafe modern berbasis **Vite + React + TypeScript + Tailwind CSS + shadcn/ui** dengan dukungan **Login Admin/Kasir**, **Layar PC Pelanggan (Client Kiosk)**, **Sinkronisasi Real-Time Multi-Tab**, **Kantin F&B**, **Member & Deposit**, **Shift Kasir**, serta **Struk Thermal 58mm/80mm**.

## Tech Stack

- **Framework**: React 19 + Vite + TypeScript
- **Styling & UI**: Tailwind CSS v4 + `shadcn/ui` (tema dark-mode cyber/gaming)
- **Ikon & Notifikasi**: `lucide-react`, `sonner`, Web Audio API
- **Penyimpanan & Sinkronisasi**: `localStorage` (`netbill_pro_state_v1`) + `BroadcastChannel` (real-time sync antar tab Admin & PC Klien)

## Fitur Utama

### 1. Login Admin/Kasir & Layar PC Pelanggan (Real-Time Multi-Tab)
- **Role Access**: Login `Admin` (akses penuh) & `Kasir` (operasional harian). Akun demo: `admin` / PIN `1234`, `kasir` / PIN `1111`.
- **Client PC Lock Screen & Player HUD**: Pelanggan login mandiri di layar PC menggunakan **Akun Member (`MBR-001` / PIN `1234`)** atau **Kode Voucher (`NB-1001`, `NB-2002`)** → timer langsung berjalan dan tersinkron real-time ke Dashboard Owner/Admin.
- **Auto-Shutoff**: Saat waktu paket habis (`00:00:00`), PC otomatis mati/terkunci tanpa overtime.
- **Self-Order F&B & Tambah Waktu Mandiri**: Pelanggan bisa pesan makanan/minuman dari meja PC (muncul real-time di panel **Pesanan Masuk** Owner dengan status *Menunggu → Disiapkan → Diantar*) serta tambah durasi pakai saldo member.

### 2. Monitor PC & Operasional
- **Grid Kartu & Denah Ruangan (*Floor Map*)**: 12 unit demo (8 Regular, 4 VIP), pencarian cepat (`/`), filter status/zona.
- **Mode Billing Lengkap**: Paket Promo (harga khusus Regular/VIP), durasi custom, Open Billing (pembulatan ke atas kelipatan Rp 500), **Bayar di Depan (Lunas)** vs **Bayar di Akhir**.
- **Kontrol Sesi**: `+Waktu`, `+F&B` (termasuk edit/hapus item di PC aktif), `Pindah PC`, `Pause / Pause Semua`, `Void Sesi`, dan generator **Kode Voucher**.

### 3. Kantin F&B, Member, Shift Kasir & Laporan
- **Kantin F&B**: CRUD menu, HPP/Modal & estimasi laba bersih, peringatan stok menipis (≤ 5), Quick Restok `+10`, catatan dapur, transaksi PC & Non-PC.
- **Member & Deposit**: Daftar/edit/hapus member, PIN login PC, Top-Up saldo, diskon otomatis, poin loyalitas, dan pembayaran **Saldo Member**.
- **Shift Kasir & Tutup Buku**: Modal awal laci kas, catat pengeluaran kas kecil, kalkulasi ekspektasi kas vs kas fisik & selisih, serta riwayat tutup shift.
- **Riwayat, Analitik & Struk Thermal**: Filter rentang tanggal, grafik tren 7 hari, jam ramai (*peak hours*), Top 5 menu F&B, komposisi pembayaran, cetak struk thermal 58mm/80mm, Export CSV, serta Backup/Restore JSON.
- **Pintasan Keyboard Kasir**: `Alt+1`–`5` pindah tab, `Alt+S` Shift Kasir, `/` fokus cari, `?` panduan pintasan.

## Cara Menjalankan

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
```
