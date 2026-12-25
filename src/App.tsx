import { useEffect, useState } from 'react';
import { AuthGate } from '@/components/auth/AuthGate';
import { CanteenTab } from '@/components/canteen/CanteenTab';
import { CheckoutDialog } from '@/components/checkout/CheckoutDialog';
import { ReceiptDialog } from '@/components/checkout/ReceiptDialog';
import { ClientPortal } from '@/components/client/ClientPortal';
import { HistoryTab } from '@/components/history/HistoryTab';
import { ShortcutsDialog } from '@/components/layout/ShortcutsDialog';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { MembersTab } from '@/components/members/MembersTab';
import { MonitorTab } from '@/components/monitor/MonitorTab';
import { SettingsTab } from '@/components/settings/SettingsTab';
import { ShiftDialog } from '@/components/shift/ShiftDialog';
import { Toaster } from '@/components/ui/sonner';
import { BillingProvider, useBilling } from '@/context/BillingContext';

function AppShell() {
  const { appMode, activeTab, setActiveTab, setShiftDialogOpen } = useBilling();
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // Global cashier keyboard shortcuts (active in Admin mode)
  useEffect(() => {
    if (appMode !== 'admin') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.altKey) {
        if (e.key === '1') {
          e.preventDefault();
          setActiveTab('monitor');
        } else if (e.key === '2') {
          e.preventDefault();
          setActiveTab('canteen');
        } else if (e.key === '3') {
          e.preventDefault();
          setActiveTab('members');
        } else if (e.key === '4') {
          e.preventDefault();
          setActiveTab('history');
        } else if (e.key === '5') {
          e.preventDefault();
          setActiveTab('settings');
        } else if (e.key.toLowerCase() === 's') {
          e.preventDefault();
          setShiftDialogOpen(true);
        }
        return;
      }

      if (isTyping) return;

      if (e.key === '/') {
        const searchEl = document.querySelector<HTMLInputElement>(
          'input[data-shortcut-search="true"]'
        );
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
          searchEl.select();
        }
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [appMode, setActiveTab, setShiftDialogOpen]);

  if (appMode === 'auth') {
    return (
      <>
        <AuthGate />
        <Toaster richColors />
      </>
    );
  }

  if (appMode === 'client') {
    return (
      <>
        <ClientPortal />
        <Toaster richColors />
      </>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-screen">
      <Sidebar />

      <main className="flex-1 p-4 sm:p-6 lg:px-7 lg:py-6 min-w-0">
        <Topbar onOpenShortcuts={() => setShortcutsOpen(true)} />

        {activeTab === 'monitor' && <MonitorTab />}
        {activeTab === 'canteen' && <CanteenTab />}
        {activeTab === 'members' && <MembersTab />}
        {activeTab === 'history' && <HistoryTab />}
        {activeTab === 'settings' && <SettingsTab />}
      </main>

      <CheckoutDialog />
      <ReceiptDialog />
      <ShiftDialog />
      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <Toaster richColors />
    </div>
  );
}

export default function App() {
  return (
    <BillingProvider>
      <AppShell />
    </BillingProvider>
  );
}
