import { useState } from 'react';
import { Award, Pencil, Plus, Search, Trash2, Wallet } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useBilling } from '@/context/BillingContext';
import type { Member } from '@/types/billing';
import { formatRp } from '@/utils/formatters';
import { MemberFormDialog } from './MemberFormDialog';
import { TopupMemberDialog } from './TopupMemberDialog';

export function MembersTab() {
  const { state, deleteMember } = useBilling();
  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [topupTarget, setTopupTarget] = useState<Member | null>(null);
  const [deletingMember, setDeletingMember] = useState<Member | null>(null);

  const totalMembers = state.members.length;
  const totalBalance = state.members.reduce((sum, m) => sum + m.balance, 0);
  const totalSpent = state.members.reduce((sum, m) => sum + m.totalSpent, 0);
  const totalPoints = state.members.reduce((sum, m) => sum + m.points, 0);

  const query = searchQuery.toLowerCase().trim();
  const filtered = state.members.filter(
    (m) =>
      !query ||
      m.code.toLowerCase().includes(query) ||
      m.name.toLowerCase().includes(query) ||
      m.phone.toLowerCase().includes(query)
  );

  const activeMemberIds = new Set(
    state.pcs.map((p) => p.session?.memberId).filter(Boolean) as string[]
  );

  return (
    <section className="space-y-5">
      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="px-4 py-4">
          <div className="text-xs uppercase tracking-wider text-[#94a3b8]">Total Member</div>
          <div className="font-mono-num text-2xl font-bold text-[#06b6d4] mt-1.5 mb-0.5">
            {totalMembers}
          </div>
          <div className="text-xs text-[#64748b]">
            {activeMemberIds.size} sedang bermain
          </div>
        </Card>

        <Card className="px-4 py-4">
          <div className="text-xs uppercase tracking-wider text-[#94a3b8]">Total Deposit Saldo</div>
          <div className="font-mono-num text-2xl font-bold text-[#10b981] mt-1.5 mb-0.5">
            {formatRp(totalBalance)}
          </div>
          <div className="text-xs text-[#64748b]">Saldo aktif seluruh member</div>
        </Card>

        <Card className="px-4 py-4">
          <div className="text-xs uppercase tracking-wider text-[#94a3b8]">Akumulasi Belanja</div>
          <div className="font-mono-num text-2xl font-bold text-[#a855f7] mt-1.5 mb-0.5">
            {formatRp(totalSpent)}
          </div>
          <div className="text-xs text-[#64748b]">Total transaksi member</div>
        </Card>

        <Card className="px-4 py-4">
          <div className="text-xs uppercase tracking-wider text-[#94a3b8]">Total Poin Loyalitas</div>
          <div className="font-mono-num text-2xl font-bold text-[#f59e0b] mt-1.5 mb-0.5">
            {totalPoints.toLocaleString('id-ID')} pts
          </div>
          <div className="text-xs text-[#64748b]">1 poin per Rp 1.000 belanja</div>
        </Card>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 max-w-[420px]">
          <Search className="size-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            data-shortcut-search="true"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode member, nama, atau nomor HP... (tekan /)"
            className="pl-9"
          />
        </div>

        <Button
          size="sm"
          onClick={() => {
            setEditingMember(null);
            setFormOpen(true);
          }}
        >
          <Plus className="size-4" />
          Daftar Member
        </Button>
      </div>

      {/* Members Table */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode</TableHead>
              <TableHead>Nama Member</TableHead>
              <TableHead>Kontak</TableHead>
              <TableHead>Diskon</TableHead>
              <TableHead>Saldo Deposit</TableHead>
              <TableHead>Poin</TableHead>
              <TableHead>Total Belanja</TableHead>
              <TableHead>Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-[#64748b]">
                  Belum ada data member yang cocok.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((member) => {
                const isPlaying = activeMemberIds.has(member.id);
                return (
                  <TableRow key={member.id}>
                    <TableCell className="font-mono-num font-bold text-[#06b6d4]">
                      {member.code}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <strong className="text-[#f1f5f9]">{member.name}</strong>
                        {isPlaying && (
                          <Badge variant="active" className="text-[10px] px-2 py-0">
                            Bermain
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-[#94a3b8]">{member.phone || '-'}</TableCell>
                    <TableCell>
                      <Badge variant="vip" className="font-mono-num">
                        {member.discountPercent}%
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono-num font-bold text-[#10b981]">
                      {formatRp(member.balance)}
                    </TableCell>
                    <TableCell className="font-mono-num text-[#fcd34d]">
                      <span className="inline-flex items-center gap-1">
                        <Award className="size-3.5" />
                        {member.points}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono-num text-[#cbd5e1]">
                      {formatRp(member.totalSpent)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="success"
                          size="xs"
                          onClick={() => setTopupTarget(member)}
                        >
                          <Wallet className="size-3.5" />
                          Top-Up
                        </Button>
                        <Button
                          variant="secondary"
                          size="xs"
                          className="px-2"
                          title="Edit Member"
                          onClick={() => {
                            setEditingMember(member);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="xs"
                          className="px-2"
                          title="Hapus Member"
                          disabled={isPlaying}
                          onClick={() => setDeletingMember(member)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      <MemberFormDialog
        open={formOpen}
        editingMember={editingMember}
        onClose={() => setFormOpen(false)}
      />
      <TopupMemberDialog member={topupTarget} onClose={() => setTopupTarget(null)} />

      <ConfirmDialog
        open={Boolean(deletingMember)}
        title={`Hapus Member ${deletingMember?.name || ''}?`}
        description={`Akun ${deletingMember?.code || ''} beserta sisa saldo dan poin akan dihapus permanen.`}
        confirmLabel="Ya, Hapus Member"
        onConfirm={() => deletingMember && deleteMember(deletingMember.id)}
        onCancel={() => setDeletingMember(null)}
      />
    </section>
  );
}
