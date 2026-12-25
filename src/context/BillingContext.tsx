import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  buildDefaultMembers,
  buildDefaultPackages,
  buildDefaultStaff,
  buildDefaultState,
  buildDefaultVouchers,
} from '@/data/defaultState';
import type {
  AppSettings,
  BillingMode,
  BillingPackage,
  BillingState,
  CartItem,
  CashierShift,
  IncomingFnbOrder,
  Member,
  MenuCategory,
  MenuItem,
  OrderQueueStatus,
  PCTier,
  PCUnit,
  PaymentMethod,
  PendingCheckout,
  StaffAccount,
  StaffRole,
  TabId,
  Transaction,
  Voucher,
} from '@/types/billing';
import {
  calculateBillingAmount,
  calculateSessionMetrics,
  formatRp,
  generateId,
  getHourlyRate,
  getPackagePrice,
  pad2,
} from '@/utils/formatters';
import { soundEngine } from '@/utils/soundEngine';

const STORAGE_KEY = 'netbill_pro_state_v1';
const SYNC_CHANNEL_NAME = 'netbill_pro_sync_v1';
const SESSION_MODE_KEY = 'netbill_tab_mode';
const SESSION_STAFF_KEY = 'netbill_tab_staff_id';
const SESSION_CLIENT_PC_KEY = 'netbill_tab_client_pc_id';

export type AppMode = 'auth' | 'admin' | 'client';

type SyncEventMessage =
  | { type: 'STATE_SYNC'; senderId: string; state: BillingState }
  | {
      type: 'CLIENT_EVENT';
      senderId: string;
      event: 'login' | 'fnb' | 'extend' | 'logout';
      message: string;
    };

function normalizeState(parsed: Partial<BillingState>): BillingState {
  const defaults = buildDefaultState();
  const rawMembers = Array.isArray(parsed.members) ? parsed.members : buildDefaultMembers();
  return {
    settings: {
      ...defaults.settings,
      ...parsed.settings,
      autoChargeOvertime:
        typeof parsed.settings?.autoChargeOvertime === 'boolean'
          ? parsed.settings.autoChargeOvertime
          : true,
      overtimeIntervalMinutes:
        typeof parsed.settings?.overtimeIntervalMinutes === 'number' &&
        parsed.settings.overtimeIntervalMinutes >= 1
          ? parsed.settings.overtimeIntervalMinutes
          : 15,
    },
    staff:
      Array.isArray(parsed.staff) && parsed.staff.length > 0
        ? parsed.staff
        : buildDefaultStaff(),
    vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : buildDefaultVouchers(),
    packages:
      Array.isArray(parsed.packages) && parsed.packages.length > 0
        ? parsed.packages
        : buildDefaultPackages(),
    members: rawMembers.map((m) => ({
      ...m,
      pin: m.pin || '1234',
    })),
    activeShift: parsed.activeShift !== undefined ? parsed.activeShift : defaults.activeShift,
    shiftHistory: Array.isArray(parsed.shiftHistory)
      ? parsed.shiftHistory
      : defaults.shiftHistory,
    pcs: Array.isArray(parsed.pcs) ? parsed.pcs : defaults.pcs,
    menu: Array.isArray(parsed.menu) ? parsed.menu : [],
    incomingOrders: Array.isArray(parsed.incomingOrders) ? parsed.incomingOrders : [],
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
  };
}

function loadInitialState(): BillingState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultState();
    const parsed = JSON.parse(raw) as Partial<BillingState>;
    if (!parsed || !Array.isArray(parsed.pcs) || !parsed.settings) {
      return buildDefaultState();
    }
    return normalizeState(parsed);
  } catch {
    return buildDefaultState();
  }
}

function getInitialRoute(initialState: BillingState): {
  mode: AppMode;
  staffId: string | null;
  clientPCId: string;
} {
  const defaultPCId = initialState.pcs[0]?.id || 'pc-1';
  if (typeof window === 'undefined') {
    return { mode: 'auth', staffId: null, clientPCId: defaultPCId };
  }

  const params = new URLSearchParams(window.location.search);
  const urlMode = params.get('mode');
  const urlPC = params.get('pc');

  if (urlMode === 'client') {
    const validPC =
      urlPC && initialState.pcs.some((p) => p.id === urlPC) ? urlPC : defaultPCId;
    sessionStorage.setItem(SESSION_MODE_KEY, 'client');
    sessionStorage.setItem(SESSION_CLIENT_PC_KEY, validPC);
    return { mode: 'client', staffId: null, clientPCId: validPC };
  }

  const savedMode = sessionStorage.getItem(SESSION_MODE_KEY) as AppMode | null;
  const savedStaffId = sessionStorage.getItem(SESSION_STAFF_KEY);
  const savedPCId = sessionStorage.getItem(SESSION_CLIENT_PC_KEY) || defaultPCId;

  if (savedMode === 'admin' && savedStaffId) {
    const exists = initialState.staff.some((s) => s.id === savedStaffId);
    if (exists) {
      return { mode: 'admin', staffId: savedStaffId, clientPCId: savedPCId };
    }
  }

  if (savedMode === 'client') {
    const validPC = initialState.pcs.some((p) => p.id === savedPCId) ? savedPCId : defaultPCId;
    return { mode: 'client', staffId: null, clientPCId: validPC };
  }

  return { mode: 'auth', staffId: null, clientPCId: defaultPCId };
}

export interface StartSessionPayload {
  pcId: string;
  customer: string;
  memberId?: string;
  memberDiscountPercent?: number;
  mode: BillingMode;
  durationMinutes: number;
  packageId?: string;
  packageName?: string;
  agreedPrice?: number;
  payUpfront?: boolean;
  paymentMethod?: PaymentMethod;
  cashReceived?: number;
}

export interface ExtendSessionPayload {
  pcId: string;
  addMinutes: number;
  extraPrice: number;
  payUpfront?: boolean;
  paymentMethod?: PaymentMethod;
  cashReceived?: number;
}

export interface ClientMemberLoginPayload {
  pcId: string;
  identifier: string;
  pin: string;
  mode: BillingMode;
  durationMinutes: number;
  packageId?: string;
  packageName?: string;
  agreedPrice: number;
}

interface BillingContextValue {
  state: BillingState;
  now: number;
  // App Auth & Portal Mode
  appMode: AppMode;
  currentStaff: StaffAccount | null;
  clientPCId: string;
  loginStaff: (username: string, pin: string) => boolean;
  logoutStaff: () => void;
  enterClientMode: (pcId: string) => void;
  exitClientMode: () => void;
  setClientPCId: (pcId: string) => void;
  openClientInNewTab: (pcId: string) => void;
  // Admin navigation & UI
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  cart: CartItem[];
  cartTargetPC: string;
  setCartTargetPC: (target: string) => void;
  pendingCheckout: PendingCheckout | null;
  activeReceipt: Transaction | null;
  shiftDialogOpen: boolean;
  setShiftDialogOpen: (open: boolean) => void;
  // Audio
  toggleSound: () => void;
  testAlarm: () => void;
  // Monitor PC actions
  startSession: (payload: StartSessionPayload) => boolean;
  extendSession: (payload: ExtendSessionPayload) => boolean;
  moveSession: (fromPCId: string, toPCId: string) => void;
  togglePauseSession: (pcId: string) => void;
  pauseAllSessions: () => void;
  resumeAllSessions: () => void;
  cancelSession: (pcId: string, restoreStock: boolean) => void;
  updatePCOrderQty: (pcId: string, orderIndex: number, delta: number) => void;
  removePCOrder: (pcId: string, orderIndex: number) => void;
  navigateToCanteenForPC: (pcId: string) => void;
  navigateToWalkinCanteen: () => void;
  // Voucher actions
  createVoucher: (payload: {
    tier: PCTier;
    durationMinutes: number;
    packageName?: string;
    price: number;
    paymentMethod: Exclude<PaymentMethod, 'Saldo Member'>;
  }) => Voucher | null;
  deleteVoucher: (voucherId: string) => void;
  // Client PC Self-Service actions
  verifyMemberCredentials: (identifier: string, pin: string) => Member | null;
  clientLoginWithMember: (payload: ClientMemberLoginPayload) => { ok: boolean; error?: string };
  clientLoginWithVoucher: (pcId: string, code: string) => { ok: boolean; error?: string };
  clientOrderFnb: (payload: {
    pcId: string;
    items: CartItem[];
    payWithBalance: boolean;
  }) => { ok: boolean; error?: string };
  clientExtendWithBalance: (payload: {
    pcId: string;
    addMinutes: number;
    extraPrice: number;
  }) => { ok: boolean; error?: string };
  clientLogoutPC: (
    pcId: string,
    payRemainingWithBalance: boolean
  ) => { ok: boolean; error?: string; amountDue?: number };
  // Canteen actions
  addToCart: (menuId: string) => void;
  incrementCartItem: (menuId: string) => void;
  decrementCartItem: (menuId: string) => void;
  updateCartItemNote: (menuId: string, note: string) => void;
  clearCart: () => void;
  submitCart: () => void;
  saveMenuItem: (payload: {
    id?: string;
    name: string;
    category: MenuCategory;
    icon: string;
    price: number;
    costPrice?: number;
    stock: number;
  }) => void;
  restockMenuItem: (menuId: string, addQty: number) => void;
  deleteMenuItem: (menuId: string) => void;
  updateIncomingOrderStatus: (orderId: string, status: OrderQueueStatus) => void;
  clearDeliveredOrders: () => void;
  // Member actions
  saveMember: (payload: {
    id?: string;
    name: string;
    phone: string;
    pin?: string;
    discountPercent: number;
    initialBalance?: number;
  }) => void;
  deleteMember: (memberId: string) => void;
  topupMember: (
    memberId: string,
    amount: number,
    paymentMethod: Exclude<PaymentMethod, 'Saldo Member'>
  ) => boolean;
  // Staff management
  saveStaff: (payload: {
    id?: string;
    username: string;
    name: string;
    pin: string;
    role: StaffRole;
  }) => boolean;
  deleteStaff: (staffId: string) => void;
  // Cashier Shift actions
  openShift: (operatorName: string, openingCash: number) => void;
  addShiftExpense: (description: string, amount: number) => void;
  removeShiftExpense: (expenseId: string) => void;
  closeShift: (actualCash: number, notes: string) => void;
  // Checkout & Receipt actions
  openPCCheckout: (pc: PCUnit) => void;
  openWalkinCheckout: (orders: CartItem[]) => void;
  closeCheckout: () => void;
  confirmCheckout: (discount: number, paymentMethod: PaymentMethod, cashReceived: number) => boolean;
  openReceipt: (tx: Transaction) => void;
  closeReceipt: () => void;
  // Settings actions
  updateSettings: (nextSettings: Omit<AppSettings, 'soundEnabled'>) => void;
  savePackage: (payload: {
    id?: string;
    name: string;
    minutes: number;
    priceRegular: number;
    priceVip: number;
  }) => void;
  deletePackage: (packageId: string) => void;
  savePC: (payload: { id?: string; name: string; tier: PCTier; specs: string }) => void;
  togglePCMaintenance: (pcId: string) => void;
  deletePC: (pcId: string) => void;
  restoreState: (parsed: Partial<BillingState>) => void;
  markBackupDone: () => void;
  resetDemoData: () => void;
}

const BillingContext = createContext<BillingContextValue | null>(null);

export function BillingProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<BillingState>(loadInitialState);
  const initialRoute = useRef(getInitialRoute(state)).current;

  const [appMode, setAppMode] = useState<AppMode>(initialRoute.mode);
  const [currentStaffId, setCurrentStaffId] = useState<string | null>(initialRoute.staffId);
  const [clientPCId, setClientPCIdState] = useState<string>(initialRoute.clientPCId);

  const [now, setNow] = useState<number>(() => Date.now());
  const [activeTab, setActiveTab] = useState<TabId>('monitor');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartTargetPC, setCartTargetPC] = useState<string>('walkin');
  const [pendingCheckout, setPendingCheckout] = useState<PendingCheckout | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<Transaction | null>(null);
  const [shiftDialogOpen, setShiftDialogOpen] = useState(false);

  const tabIdRef = useRef(generateId('TAB'));
  const channelRef = useRef<BroadcastChannel | null>(null);
  const hasMountedRef = useRef(false);
  const isApplyingRemoteRef = useRef(false);
  const seenOrderIdsRef = useRef<Set<string>>(
    new Set(state.incomingOrders.map((o) => o.id))
  );
  const stateRef = useRef(state);
  stateRef.current = state;
  const appModeRef = useRef(appMode);
  appModeRef.current = appMode;

  const syncFromStorage = useCallback(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<BillingState>;
      if (!parsed || !Array.isArray(parsed.pcs) || !parsed.settings) return;
      const normalized = normalizeState(parsed);

      // Alert admin if new pending client orders arrived while tab was inactive
      if (appModeRef.current === 'admin') {
        const newlyArrived = normalized.incomingOrders.filter(
          (o) => o.status === 'pending' && !seenOrderIdsRef.current.has(o.id)
        );
        newlyArrived.forEach((o) => {
          seenOrderIdsRef.current.add(o.id);
          soundEngine.playWarning();
          const summary = o.items.map((i) => `${i.name} x${i.qty}`).join(', ');
          toast.warning(`Pesanan baru dari ${o.pcName} (${o.customer}): ${summary}`);
        });
      }

      isApplyingRemoteRef.current = true;
      setState(normalized);
    } catch {
      // Ignore malformed storage payload
    }
  }, []);

  const currentStaff = currentStaffId
    ? state.staff.find((s) => s.id === currentStaffId) || null
    : null;

  const broadcastClientEvent = useCallback(
    (event: 'login' | 'fnb' | 'extend' | 'logout', message: string) => {
      try {
        channelRef.current?.postMessage({
          type: 'CLIENT_EVENT',
          senderId: tabIdRef.current,
          event,
          message,
        } satisfies SyncEventMessage);
      } catch {
        // Ignore if BroadcastChannel unavailable
      }
    },
    []
  );

  // Setup BroadcastChannel + localStorage + tab-focus cross-tab sync
  useEffect(() => {
    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channelRef.current = bc;
      bc.onmessage = (e: MessageEvent<SyncEventMessage>) => {
        const data = e.data;
        if (!data || data.senderId === tabIdRef.current) return;

        if (data.type === 'STATE_SYNC') {
          const normalized = normalizeState(data.state);
          if (appModeRef.current === 'admin') {
            normalized.incomingOrders.forEach((o) => {
              if (o.status === 'pending' && !seenOrderIdsRef.current.has(o.id)) {
                seenOrderIdsRef.current.add(o.id);
              }
            });
          }
          isApplyingRemoteRef.current = true;
          setState(normalized);
        } else if (data.type === 'CLIENT_EVENT' && appModeRef.current === 'admin') {
          if (data.event === 'fnb') {
            soundEngine.playWarning();
            toast.warning(data.message);
          } else if (data.event === 'login') {
            soundEngine.playSuccess();
            toast.success(data.message);
          } else {
            toast.info(data.message);
          }
        }
      };
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      syncFromStorage();
    };

    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        syncFromStorage();
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', syncFromStorage);
    document.addEventListener('visibilitychange', handleFocusOrVisible);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', syncFromStorage);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
      bc?.close();
      channelRef.current = null;
    };
  }, [syncFromStorage]);

  // Persist to localStorage & broadcast to sibling tabs (skip redundant initial mount overwrite)
  useEffect(() => {
    soundEngine.setEnabled(state.settings.soundEnabled);
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      if (!localStorage.getItem(STORAGE_KEY)) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {
          // ignore
        }
      }
      return;
    }
    if (isApplyingRemoteRef.current) {
      isApplyingRemoteRef.current = false;
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      channelRef.current?.postMessage({
        type: 'STATE_SYNC',
        senderId: tabIdRef.current,
        state,
      } satisfies SyncEventMessage);
    } catch (err) {
      console.error('Gagal menyimpan ke localStorage:', err);
    }
  }, [state]);

  // Keep cartTargetPC valid if target PC ends session
  useEffect(() => {
    if (cartTargetPC !== 'walkin') {
      const targetExists = state.pcs.some((p) => p.id === cartTargetPC && p.session);
      if (!targetExists) {
        setCartTargetPC('walkin');
      }
    }
  }, [state.pcs, cartTargetPC]);

  // Real-time 1-second ticker & auto-shutdown when prepaid time hits 00:00:00
  useEffect(() => {
    const checkAlerts = (currentNow: number) => {
      const current = stateRef.current;
      const toWarn: string[] = [];
      const toAutoShutdownFree: string[] = [];
      const toAutoLockUnpaid: { id: string; grandTotal: number }[] = [];

      current.pcs.forEach((pc) => {
        if (!pc.session || pc.session.mode !== 'prepaid' || pc.session.pausedAt) return;
        const metrics = calculateSessionMetrics(pc, current.settings, currentNow);
        if (!metrics) return;

        if (metrics.status === 'warning' && !pc.session.warned) {
          toWarn.push(pc.id);
        }
        if (metrics.status === 'expired') {
          if (metrics.grandTotal === 0) {
            // Already paid upfront / voucher with zero unpaid F&B -> shut down & free PC immediately
            toAutoShutdownFree.push(pc.id);
          } else if (!pc.session.expiredAlerted) {
            // Has unpaid billing or F&B -> stop timer at 00:00:00, lock Client PC, alert Admin
            toAutoLockUnpaid.push({ id: pc.id, grandTotal: metrics.grandTotal });
          }
        }
      });

      if (toWarn.length > 0 || toAutoShutdownFree.length > 0 || toAutoLockUnpaid.length > 0) {
        const unpaidIds = new Set(toAutoLockUnpaid.map((x) => x.id));
        const freeIds = new Set(toAutoShutdownFree);

        setState((prev) => ({
          ...prev,
          pcs: prev.pcs.map((pc) => {
            if (!pc.session) return pc;
            if (freeIds.has(pc.id)) {
              return { ...pc, session: null };
            }
            const markWarned = toWarn.includes(pc.id);
            const markExpired = unpaidIds.has(pc.id);
            if (!markWarned && !markExpired) return pc;
            return {
              ...pc,
              session: {
                ...pc.session,
                warned: pc.session.warned || markWarned,
                expiredAlerted: pc.session.expiredAlerted || markExpired,
              },
            };
          }),
        }));

        if (appModeRef.current === 'admin') {
          toWarn.forEach((id) => {
            const pc = current.pcs.find((p) => p.id === id);
            if (pc?.session) {
              soundEngine.playWarning();
              toast.warning(
                `${pc.name} (${pc.session.customer}) tersisa kurang dari ${current.settings.warningMinutes} menit!`
              );
            }
          });

          toAutoShutdownFree.forEach((id) => {
            const pc = current.pcs.find((p) => p.id === id);
            if (pc?.session) {
              soundEngine.playExpired();
              toast.info(
                `Waktu ${pc.name} (${pc.session.customer}) habis — PC otomatis dimatikan (tagihan sudah lunas).`
              );
            }
          });

          toAutoLockUnpaid.forEach(({ id, grandTotal }) => {
            const pc = current.pcs.find((p) => p.id === id);
            if (pc?.session) {
              soundEngine.playExpired();
              toast.error(
                `Waktu ${pc.name} (${pc.session.customer}) HABIS! PC otomatis mati & menunggu checkout ${formatRp(grandTotal)}.`
              );
            }
          });
        } else if (appModeRef.current === 'client') {
          if (freeIds.has(clientPCId)) {
            soundEngine.playExpired();
            toast.error('Waktu bermain Anda habis! PC otomatis dimatikan.');
          } else if (unpaidIds.has(clientPCId)) {
            soundEngine.playExpired();
            toast.error('Waktu bermain Anda habis! PC otomatis dikunci.');
          }
        }
      }
    };

    checkAlerts(Date.now());

    const timer = window.setInterval(() => {
      const currentNow = Date.now();
      setNow(currentNow);
      checkAlerts(currentNow);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [clientPCId]);

  // --- Auth & Mode Actions ---
  const loginStaff = useCallback((username: string, pin: string): boolean => {
    const cleanUser = username.trim().toLowerCase();
    const cleanPin = pin.trim();
    const matched = stateRef.current.staff.find(
      (s) => s.username.toLowerCase() === cleanUser && s.pin === cleanPin
    );
    if (!matched) {
      toast.error('Username atau PIN salah.');
      return false;
    }

    setCurrentStaffId(matched.id);
    setAppMode('admin');
    sessionStorage.setItem(SESSION_MODE_KEY, 'admin');
    sessionStorage.setItem(SESSION_STAFF_KEY, matched.id);
    soundEngine.playSuccess();
    toast.success(`Selamat datang, ${matched.name}!`);
    return true;
  }, []);

  const logoutStaff = useCallback(() => {
    setCurrentStaffId(null);
    setAppMode('auth');
    sessionStorage.removeItem(SESSION_MODE_KEY);
    sessionStorage.removeItem(SESSION_STAFF_KEY);
    toast.info('Anda telah keluar dari panel Admin/Kasir.');
  }, []);

  const setClientPCId = useCallback((pcId: string) => {
    setClientPCIdState(pcId);
    sessionStorage.setItem(SESSION_CLIENT_PC_KEY, pcId);
  }, []);

  const enterClientMode = useCallback((pcId: string) => {
    setClientPCIdState(pcId);
    setAppMode('client');
    sessionStorage.setItem(SESSION_MODE_KEY, 'client');
    sessionStorage.setItem(SESSION_CLIENT_PC_KEY, pcId);
  }, []);

  const exitClientMode = useCallback(() => {
    setAppMode('auth');
    sessionStorage.removeItem(SESSION_MODE_KEY);
    // Clean URL query params if present
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const openClientInNewTab = useCallback((pcId: string) => {
    const url = `${window.location.origin}${window.location.pathname}?mode=client&pc=${encodeURIComponent(pcId)}`;
    window.open(url, '_blank', 'noopener');
  }, []);

  // --- Audio ---
  const toggleSound = useCallback(() => {
    setState((prev) => {
      const nextEnabled = !prev.settings.soundEnabled;
      soundEngine.setEnabled(nextEnabled);
      if (nextEnabled) {
        soundEngine.playSuccess();
        toast.success('Notifikasi suara diaktifkan.');
      } else {
        toast.info('Notifikasi suara dimatikan.');
      }
      return {
        ...prev,
        settings: { ...prev.settings, soundEnabled: nextEnabled },
      };
    });
  }, []);

  const testAlarm = useCallback(() => {
    if (!stateRef.current.settings.soundEnabled) {
      toast.warning('Audio sedang bisu. Aktifkan dulu di sidebar kiri bawah.');
      return;
    }
    soundEngine.playExpired();
    toast.info('Tes suara alarm peringatan berhasil diputar.');
  }, []);

  // --- Monitor PC Actions ---
  const startSession = useCallback((payload: StartSessionPayload): boolean => {
    const current = stateRef.current;
    const pc = current.pcs.find((p) => p.id === payload.pcId);
    if (!pc || pc.session) return false;

    const member = payload.memberId
      ? current.members.find((m) => m.id === payload.memberId)
      : undefined;

    const cleanCustomer = payload.customer.trim() || member?.name || 'Guest';
    const cleanMinutes =
      payload.mode === 'prepaid' ? Math.max(5, Number(payload.durationMinutes) || 60) : 0;
    const rate = getHourlyRate(pc.tier, current.settings);
    const agreedPrice =
      payload.mode === 'prepaid'
        ? typeof payload.agreedPrice === 'number'
          ? payload.agreedPrice
          : calculateBillingAmount(cleanMinutes, rate)
        : 0;

    const payUpfront = payload.mode === 'prepaid' && Boolean(payload.payUpfront);
    const paymentMethod: PaymentMethod = payload.paymentMethod || 'Tunai';
    const cashReceived =
      paymentMethod === 'Tunai' ? Number(payload.cashReceived) || 0 : agreedPrice;

    if (payUpfront && paymentMethod === 'Tunai' && cashReceived < agreedPrice) {
      toast.error('Nominal uang diterima kurang dari harga paket!');
      return false;
    }

    if (payUpfront && paymentMethod === 'Saldo Member') {
      if (!member) {
        toast.error('Pilih akun member terlebih dahulu untuk bayar pakai Saldo Member.');
        return false;
      }
      if (member.balance < agreedPrice) {
        toast.error('Saldo member tidak mencukupi untuk harga paket ini!');
        return false;
      }
    }

    const startTs = Date.now();
    let upfrontTx: Transaction | null = null;

    if (payUpfront) {
      const durationLabel = payload.packageName
        ? `${payload.packageName} (${cleanMinutes}m)`
        : `${cleanMinutes} Menit (Paket)`;
      upfrontTx = {
        id: generateId('INV'),
        timestamp: startTs,
        pcName: pc.name,
        tier: pc.tier,
        customer: cleanCustomer,
        memberId: member?.id,
        cashierName: current.activeShift?.operatorName,
        mode: 'prepaid',
        durationText: durationLabel,
        billingAmount: agreedPrice,
        fnbAmount: 0,
        orders: [],
        discount: 0,
        total: agreedPrice,
        paymentMethod,
        cashReceived,
        change: Math.max(0, cashReceived - agreedPrice),
        note: 'Bayar di Depan',
      };
    }

    setState((prev) => ({
      ...prev,
      transactions: upfrontTx ? [upfrontTx, ...prev.transactions] : prev.transactions,
      members:
        payUpfront && member
          ? prev.members.map((m) =>
              m.id === member.id
                ? {
                    ...m,
                    balance:
                      paymentMethod === 'Saldo Member'
                        ? Math.max(0, m.balance - agreedPrice)
                        : m.balance,
                    points: m.points + Math.floor(agreedPrice / 1000),
                    totalSpent: m.totalSpent + agreedPrice,
                  }
                : m
            )
          : prev.members,
      pcs: prev.pcs.map((item) =>
        item.id === payload.pcId
          ? {
              ...item,
              session: {
                customer: cleanCustomer,
                memberId: member?.id,
                memberDiscountPercent: member?.discountPercent ?? payload.memberDiscountPercent,
                mode: payload.mode,
                startTime: startTs,
                durationMinutes: cleanMinutes,
                packageId: payload.packageId,
                packageName: payload.packageName,
                customBillingAmount: payload.mode === 'prepaid' ? agreedPrice : undefined,
                prepaidPaid: payUpfront,
                prepaidPaidAmount: payUpfront ? agreedPrice : 0,
                orders: [],
                warned: false,
                expiredAlerted: false,
                pausedAt: null,
                totalPausedMs: 0,
              },
            }
          : item
      ),
    }));

    soundEngine.playSuccess();
    if (upfrontTx) {
      toast.success(
        `${pc.name} dimulai & lunas di depan (${payload.packageName || `${cleanMinutes} menit`}).`
      );
      setActiveReceipt(upfrontTx);
    } else {
      toast.success(
        `${pc.name} berhasil dimulai (${
          payload.mode === 'prepaid'
            ? payload.packageName || `${cleanMinutes} menit`
            : 'Open Billing'
        }).`
      );
    }

    return true;
  }, []);

  const extendSession = useCallback((payload: ExtendSessionPayload): boolean => {
    const current = stateRef.current;
    const pc = current.pcs.find((p) => p.id === payload.pcId);
    if (!pc || !pc.session) return false;

    const cleanAdd = Math.max(5, Number(payload.addMinutes) || 60);
    const rate = getHourlyRate(pc.tier, current.settings);
    const extraPrice =
      typeof payload.extraPrice === 'number'
        ? payload.extraPrice
        : calculateBillingAmount(cleanAdd, rate);

    const payUpfront = Boolean(payload.payUpfront);
    const paymentMethod: PaymentMethod = payload.paymentMethod || 'Tunai';
    const cashReceived =
      paymentMethod === 'Tunai' ? Number(payload.cashReceived) || 0 : extraPrice;

    const member = pc.session.memberId
      ? current.members.find((m) => m.id === pc.session?.memberId)
      : undefined;

    if (payUpfront && paymentMethod === 'Tunai' && cashReceived < extraPrice) {
      toast.error('Nominal uang diterima kurang dari biaya tambahan waktu!');
      return false;
    }

    if (payUpfront && paymentMethod === 'Saldo Member') {
      if (!member) {
        toast.error('Sesi ini tidak terhubung dengan akun member.');
        return false;
      }
      if (member.balance < extraPrice) {
        toast.error('Saldo member tidak mencukupi!');
        return false;
      }
    }

    let extendTx: Transaction | null = null;
    if (payUpfront) {
      extendTx = {
        id: generateId('INV'),
        timestamp: Date.now(),
        pcName: pc.name,
        tier: pc.tier,
        customer: pc.session.customer || 'Guest',
        memberId: member?.id,
        cashierName: current.activeShift?.operatorName,
        mode: 'prepaid',
        durationText: `Tambah +${cleanAdd} Menit`,
        billingAmount: extraPrice,
        fnbAmount: 0,
        orders: [],
        discount: 0,
        total: extraPrice,
        paymentMethod,
        cashReceived,
        change: Math.max(0, cashReceived - extraPrice),
        note: 'Tambah Waktu (Bayar di Depan)',
      };
    }

    setState((prev) => ({
      ...prev,
      transactions: extendTx ? [extendTx, ...prev.transactions] : prev.transactions,
      members:
        payUpfront && member
          ? prev.members.map((m) =>
              m.id === member.id
                ? {
                    ...m,
                    balance:
                      paymentMethod === 'Saldo Member'
                        ? Math.max(0, m.balance - extraPrice)
                        : m.balance,
                    points: m.points + Math.floor(extraPrice / 1000),
                    totalSpent: m.totalSpent + extraPrice,
                  }
                : m
            )
          : prev.members,
      pcs: prev.pcs.map((item) => {
        if (item.id !== payload.pcId || !item.session) return item;
        const currentBase =
          typeof item.session.customBillingAmount === 'number'
            ? item.session.customBillingAmount
            : calculateBillingAmount(item.session.durationMinutes, rate);
        // If PC was already expired/locked, credit the dead locked time so user gets full added duration
        const nowTs = Date.now();
        const activePause = item.session.pausedAt ? Math.max(0, nowTs - item.session.pausedAt) : 0;
        const prevPaused = item.session.totalPausedMs || 0;
        const elapsedMs = nowTs - item.session.startTime - prevPaused - activePause;
        const totalMs = item.session.durationMinutes * 60 * 1000;
        const deadLockedMs = elapsedMs > totalMs ? elapsedMs - totalMs : 0;

        return {
          ...item,
          session: {
            ...item.session,
            durationMinutes: item.session.durationMinutes + cleanAdd,
            totalPausedMs: prevPaused + deadLockedMs,
            customBillingAmount: currentBase + extraPrice,
            prepaidPaid: item.session.prepaidPaid || payUpfront,
            prepaidPaidAmount:
              (item.session.prepaidPaidAmount || 0) + (payUpfront ? extraPrice : 0),
            warned: false,
            expiredAlerted: false,
          },
        };
      }),
    }));

    soundEngine.playSuccess();
    if (extendTx) {
      toast.success(`${pc.name} ditambah +${cleanAdd} menit (lunas di depan).`);
      setActiveReceipt(extendTx);
    } else {
      toast.success(`${pc.name} ditambah +${cleanAdd} menit.`);
    }

    return true;
  }, []);

  const moveSession = useCallback((fromPCId: string, toPCId: string) => {
    const current = stateRef.current;
    const fromPC = current.pcs.find((p) => p.id === fromPCId);
    const toPC = current.pcs.find((p) => p.id === toPCId);
    if (!fromPC || !toPC || !fromPC.session || toPC.session) return;

    const movingSession = { ...fromPC.session };

    if (movingSession.mode === 'prepaid' && fromPC.tier !== toPC.tier) {
      const newRate = getHourlyRate(toPC.tier, current.settings);
      const matchedPkg = movingSession.packageId
        ? current.packages.find((pkg) => pkg.id === movingSession.packageId)
        : undefined;
      if (matchedPkg) {
        const extraMins = Math.max(0, movingSession.durationMinutes - matchedPkg.minutes);
        movingSession.customBillingAmount =
          getPackagePrice(matchedPkg, toPC.tier) +
          (extraMins > 0 ? calculateBillingAmount(extraMins, newRate) : 0);
      } else {
        movingSession.customBillingAmount = calculateBillingAmount(
          movingSession.durationMinutes,
          newRate
        );
      }
    }

    setState((prev) => ({
      ...prev,
      pcs: prev.pcs.map((item) => {
        if (item.id === fromPCId) return { ...item, session: null };
        if (item.id === toPCId) return { ...item, session: movingSession };
        return item;
      }),
    }));

    toast.success(`Sesi dipindahkan dari ${fromPC.name} ke ${toPC.name}.`);
  }, []);

  const togglePauseSession = useCallback((pcId: string) => {
    const pc = stateRef.current.pcs.find((p) => p.id === pcId);
    if (!pc || !pc.session) return;

    const isCurrentlyPaused = Boolean(pc.session.pausedAt);
    const ts = Date.now();

    setState((prev) => ({
      ...prev,
      pcs: prev.pcs.map((item) => {
        if (item.id !== pcId || !item.session) return item;
        if (item.session.pausedAt) {
          const addedPause = Math.max(0, ts - item.session.pausedAt);
          return {
            ...item,
            session: {
              ...item.session,
              pausedAt: null,
              totalPausedMs: (item.session.totalPausedMs || 0) + addedPause,
            },
          };
        }
        return {
          ...item,
          session: {
            ...item.session,
            pausedAt: ts,
          },
        };
      }),
    }));

    toast.info(
      isCurrentlyPaused
        ? `Timer ${pc.name} dilanjutkan kembali.`
        : `Timer ${pc.name} dijeda (Paused).`
    );
  }, []);

  const pauseAllSessions = useCallback(() => {
    const runningCount = stateRef.current.pcs.filter(
      (p) => p.session && !p.session.pausedAt
    ).length;
    if (runningCount === 0) {
      toast.info('Semua sesi aktif sudah dalam status jeda.');
      return;
    }

    const ts = Date.now();
    setState((prev) => ({
      ...prev,
      pcs: prev.pcs.map((item) => {
        if (!item.session || item.session.pausedAt) return item;
        return {
          ...item,
          session: { ...item.session, pausedAt: ts },
        };
      }),
    }));

    toast.warning(`${runningCount} unit PC aktif dijeda (Pause Semua).`);
  }, []);

  const resumeAllSessions = useCallback(() => {
    const pausedCount = stateRef.current.pcs.filter(
      (p) => p.session && Boolean(p.session.pausedAt)
    ).length;
    if (pausedCount === 0) {
      toast.info('Tidak ada sesi yang sedang dijeda.');
      return;
    }

    const ts = Date.now();
    setState((prev) => ({
      ...prev,
      pcs: prev.pcs.map((item) => {
        if (!item.session || !item.session.pausedAt) return item;
        const addedPause = Math.max(0, ts - item.session.pausedAt);
        return {
          ...item,
          session: {
            ...item.session,
            pausedAt: null,
            totalPausedMs: (item.session.totalPausedMs || 0) + addedPause,
          },
        };
      }),
    }));

    soundEngine.playSuccess();
    toast.success(`${pausedCount} unit PC dilanjutkan kembali.`);
  }, []);

  const cancelSession = useCallback((pcId: string, restoreStock: boolean) => {
    const pc = stateRef.current.pcs.find((p) => p.id === pcId);
    if (!pc || !pc.session) return;

    const cancelledOrders = (pc.session.orders || []).map((o) => ({ ...o }));

    setState((prev) => ({
      ...prev,
      pcs: prev.pcs.map((item) => (item.id === pcId ? { ...item, session: null } : item)),
      menu: restoreStock
        ? prev.menu.map((m) => {
            const matched = cancelledOrders.find((o) => o.menuId === m.id);
            if (!matched) return m;
            return { ...m, stock: m.stock + matched.qty };
          })
        : prev.menu,
    }));

    toast.info(
      `Sesi ${pc.name} dibatalkan (Void)${
        restoreStock && cancelledOrders.length > 0 ? ' & stok F&B dikembalikan' : ''
      }.`
    );
  }, []);

  const updatePCOrderQty = useCallback((pcId: string, orderIndex: number, delta: number) => {
    const current = stateRef.current;
    const pc = current.pcs.find((p) => p.id === pcId);
    if (!pc || !pc.session) return;
    const order = pc.session.orders[orderIndex];
    if (!order) return;

    if (delta > 0 && order.menuId) {
      const menuObj = current.menu.find((m) => m.id === order.menuId);
      if (!menuObj || menuObj.stock < delta) {
        toast.warning(`Stok ${order.name} di kantin habis.`);
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      pcs: prev.pcs.map((item) => {
        if (item.id !== pcId || !item.session) return item;
        const nextOrders = item.session.orders
          .map((o, idx) => (idx === orderIndex ? { ...o, qty: o.qty + delta } : o))
          .filter((o) => o.qty > 0);
        return {
          ...item,
          session: { ...item.session, orders: nextOrders },
        };
      }),
      menu: order.menuId
        ? prev.menu.map((m) =>
            m.id === order.menuId ? { ...m, stock: Math.max(0, m.stock - delta) } : m
          )
        : prev.menu,
    }));
  }, []);

  const removePCOrder = useCallback((pcId: string, orderIndex: number) => {
    const current = stateRef.current;
    const pc = current.pcs.find((p) => p.id === pcId);
    if (!pc || !pc.session) return;
    const order = pc.session.orders[orderIndex];
    if (!order) return;

    setState((prev) => ({
      ...prev,
      pcs: prev.pcs.map((item) => {
        if (item.id !== pcId || !item.session) return item;
        return {
          ...item,
          session: {
            ...item.session,
            orders: item.session.orders.filter((_, idx) => idx !== orderIndex),
          },
        };
      }),
      menu: order.menuId
        ? prev.menu.map((m) => (m.id === order.menuId ? { ...m, stock: m.stock + order.qty } : m))
        : prev.menu,
    }));

    toast.info(`${order.name} dihapus dari ${pc.name} & stok dikembalikan.`);
  }, []);

  const navigateToCanteenForPC = useCallback((pcId: string) => {
    const pc = stateRef.current.pcs.find((p) => p.id === pcId);
    setActiveTab('canteen');
    setCartTargetPC(pcId);
    if (pc) {
      toast.info(`Pesanan kantin diarahkan ke ${pc.name}.`);
    }
  }, []);

  const navigateToWalkinCanteen = useCallback(() => {
    setActiveTab('canteen');
    setCartTargetPC('walkin');
    toast.info('Pilih menu F&B untuk transaksi langsung (Non-PC).');
  }, []);

  // --- Voucher Operations ---
  const createVoucher = useCallback(
    (payload: {
      tier: PCTier;
      durationMinutes: number;
      packageName?: string;
      price: number;
      paymentMethod: Exclude<PaymentMethod, 'Saldo Member'>;
    }): Voucher | null => {
      const current = stateRef.current;
      const cleanMins = Math.max(5, Number(payload.durationMinutes) || 60);
      const cleanPrice = Math.max(500, Number(payload.price) || 5000);

      let code = '';
      for (let i = 0; i < 10; i++) {
        const candidate = `NB-${Math.floor(1000 + Math.random() * 9000)}`;
        if (!current.vouchers.some((v) => v.code === candidate)) {
          code = candidate;
          break;
        }
      }
      if (!code) code = `NB-${Date.now().toString().slice(-4)}`;

      const createdBy =
        current.activeShift?.operatorName ||
        current.staff.find((s) => s.id === currentStaffId)?.name ||
        'Kasir';

      const voucher: Voucher = {
        id: generateId('VCH'),
        code,
        tier: payload.tier,
        durationMinutes: cleanMins,
        packageName: payload.packageName,
        price: cleanPrice,
        createdAt: Date.now(),
        createdBy,
        usedAt: null,
        usedByPC: null,
      };

      const tx: Transaction = {
        id: generateId('VTX'),
        timestamp: voucher.createdAt,
        pcName: `Voucher ${payload.tier.toUpperCase()}`,
        tier: payload.tier,
        customer: `Kode: ${code}`,
        cashierName: createdBy,
        mode: 'voucher',
        durationText: payload.packageName
          ? `${payload.packageName} (${cleanMins}m)`
          : `${cleanMins} Menit`,
        billingAmount: cleanPrice,
        fnbAmount: 0,
        orders: [],
        discount: 0,
        total: cleanPrice,
        paymentMethod: payload.paymentMethod,
        cashReceived: cleanPrice,
        change: 0,
        note: `Tiket Voucher ${code}`,
      };

      setState((prev) => ({
        ...prev,
        vouchers: [voucher, ...prev.vouchers],
        transactions: [tx, ...prev.transactions],
      }));

      soundEngine.playSuccess();
      toast.success(`Voucher ${code} berhasil dibuat!`);
      return voucher;
    },
    [currentStaffId]
  );

  const deleteVoucher = useCallback((voucherId: string) => {
    setState((prev) => ({
      ...prev,
      vouchers: prev.vouchers.filter((v) => v.id !== voucherId),
    }));
    toast.info('Voucher dihapus.');
  }, []);

  // --- Client PC Self-Service Actions ---
  const verifyMemberCredentials = useCallback((identifier: string, pin: string): Member | null => {
    const cleanId = identifier.trim().toLowerCase();
    const cleanPin = pin.trim();
    if (!cleanId || !cleanPin) return null;

    return (
      stateRef.current.members.find(
        (m) =>
          (m.code.toLowerCase() === cleanId ||
            m.name.toLowerCase() === cleanId ||
            m.phone.replace(/\D/g, '') === cleanId.replace(/\D/g, '')) &&
          m.pin === cleanPin
      ) || null
    );
  }, []);

  const clientLoginWithMember = useCallback(
    (payload: ClientMemberLoginPayload): { ok: boolean; error?: string } => {
      const current = stateRef.current;
      const pc = current.pcs.find((p) => p.id === payload.pcId);
      if (!pc) return { ok: false, error: 'Unit PC tidak ditemukan.' };
      if (pc.maintenance) return { ok: false, error: 'Unit PC sedang dalam perawatan.' };
      if (pc.session) return { ok: false, error: 'Unit PC ini sedang digunakan.' };

      const member = verifyMemberCredentials(payload.identifier, payload.pin);
      if (!member) {
        return { ok: false, error: 'Kode/Nama Member atau PIN tidak cocok.' };
      }

      const alreadyActivePC = current.pcs.find((p) => p.session?.memberId === member.id);
      if (alreadyActivePC) {
        return {
          ok: false,
          error: `Akun ${member.code} sedang aktif bermain di ${alreadyActivePC.name}.`,
        };
      }

      const rate = getHourlyRate(pc.tier, current.settings);
      const minOpenPrice = calculateBillingAmount(current.settings.minOpenMinutes || 15, rate);

      if (payload.mode === 'prepaid') {
        if (member.balance < payload.agreedPrice) {
          return {
            ok: false,
            error: `Saldo tidak mencukupi (${formatRp(member.balance)}). Silakan top-up di kasir.`,
          };
        }
      } else if (member.balance < minOpenPrice) {
        return {
          ok: false,
          error: `Saldo minimal untuk Open Billing adalah ${formatRp(minOpenPrice)}. Silakan top-up di kasir.`,
        };
      }

      const startTs = Date.now();
      const isPrepaid = payload.mode === 'prepaid';
      const durationLabel = payload.packageName
        ? `${payload.packageName} (${payload.durationMinutes}m)`
        : `${payload.durationMinutes} Menit`;

      const upfrontTx: Transaction | null = isPrepaid
        ? {
            id: generateId('INV'),
            timestamp: startTs,
            pcName: pc.name,
            tier: pc.tier,
            customer: member.name,
            memberId: member.id,
            cashierName: current.activeShift?.operatorName || 'Self-Service PC',
            mode: 'prepaid',
            durationText: durationLabel,
            billingAmount: payload.agreedPrice,
            fnbAmount: 0,
            orders: [],
            discount: 0,
            total: payload.agreedPrice,
            paymentMethod: 'Saldo Member',
            cashReceived: payload.agreedPrice,
            change: 0,
            note: 'Login PC Mandiri',
          }
        : null;

      setState((prev) => ({
        ...prev,
        transactions: upfrontTx ? [upfrontTx, ...prev.transactions] : prev.transactions,
        members: isPrepaid
          ? prev.members.map((m) =>
              m.id === member.id
                ? {
                    ...m,
                    balance: Math.max(0, m.balance - payload.agreedPrice),
                    points: m.points + Math.floor(payload.agreedPrice / 1000),
                    totalSpent: m.totalSpent + payload.agreedPrice,
                  }
                : m
            )
          : prev.members,
        pcs: prev.pcs.map((item) =>
          item.id === pc.id
            ? {
                ...item,
                session: {
                  customer: member.name,
                  memberId: member.id,
                  memberDiscountPercent: member.discountPercent,
                  mode: payload.mode,
                  startTime: startTs,
                  durationMinutes: isPrepaid ? payload.durationMinutes : 0,
                  packageId: payload.packageId,
                  packageName: payload.packageName,
                  customBillingAmount: isPrepaid ? payload.agreedPrice : undefined,
                  prepaidPaid: isPrepaid,
                  prepaidPaidAmount: isPrepaid ? payload.agreedPrice : 0,
                  startedByClient: true,
                  orders: [],
                  warned: false,
                  expiredAlerted: false,
                  pausedAt: null,
                  totalPausedMs: 0,
                },
              }
            : item
        ),
      }));

      soundEngine.playSuccess();
      broadcastClientEvent(
        'login',
        `${member.name} login mandiri di ${pc.name} (${isPrepaid ? durationLabel : 'Open Billing'}).`
      );
      return { ok: true };
    },
    [verifyMemberCredentials, broadcastClientEvent]
  );

  const clientLoginWithVoucher = useCallback(
    (pcId: string, code: string): { ok: boolean; error?: string } => {
      const current = stateRef.current;
      const pc = current.pcs.find((p) => p.id === pcId);
      if (!pc) return { ok: false, error: 'Unit PC tidak ditemukan.' };
      if (pc.maintenance) return { ok: false, error: 'Unit PC sedang dalam perawatan.' };
      if (pc.session) return { ok: false, error: 'Unit PC ini sedang digunakan.' };

      const cleanCode = code.trim().toUpperCase();
      const voucher = current.vouchers.find((v) => v.code.toUpperCase() === cleanCode);
      if (!voucher) {
        return { ok: false, error: 'Kode voucher tidak ditemukan.' };
      }
      if (voucher.usedAt) {
        return {
          ok: false,
          error: `Voucher ${voucher.code} sudah digunakan sebelumnya di ${voucher.usedByPC || 'PC lain'}.`,
        };
      }
      if (voucher.tier === 'regular' && pc.tier === 'vip') {
        return {
          ok: false,
          error: 'Voucher zona REGULAR tidak bisa dipakai di PC zona VIP.',
        };
      }

      const startTs = Date.now();
      setState((prev) => ({
        ...prev,
        vouchers: prev.vouchers.map((v) =>
          v.id === voucher.id ? { ...v, usedAt: startTs, usedByPC: pc.name } : v
        ),
        pcs: prev.pcs.map((item) =>
          item.id === pc.id
            ? {
                ...item,
                session: {
                  customer: `Voucher ${voucher.code}`,
                  mode: 'prepaid',
                  startTime: startTs,
                  durationMinutes: voucher.durationMinutes,
                  packageName: voucher.packageName || `${voucher.durationMinutes} Menit`,
                  customBillingAmount: voucher.price,
                  prepaidPaid: true,
                  prepaidPaidAmount: voucher.price,
                  voucherCode: voucher.code,
                  startedByClient: true,
                  orders: [],
                  warned: false,
                  expiredAlerted: false,
                  pausedAt: null,
                  totalPausedMs: 0,
                },
              }
            : item
        ),
      }));

      soundEngine.playSuccess();
      broadcastClientEvent(
        'login',
        `Voucher ${voucher.code} (${voucher.durationMinutes}m) diaktifkan di ${pc.name}.`
      );
      return { ok: true };
    },
    [broadcastClientEvent]
  );

  const clientOrderFnb = useCallback(
    (payload: {
      pcId: string;
      items: CartItem[];
      payWithBalance: boolean;
    }): { ok: boolean; error?: string } => {
      const current = stateRef.current;
      const pc = current.pcs.find((p) => p.id === payload.pcId);
      if (!pc || !pc.session) return { ok: false, error: 'Sesi PC tidak aktif.' };
      if (payload.items.length === 0) return { ok: false, error: 'Keranjang kosong.' };

      for (const item of payload.items) {
        const menuObj = current.menu.find((m) => m.id === item.menuId);
        if (!menuObj || menuObj.stock < item.qty) {
          return { ok: false, error: `Stok ${item.name} tidak mencukupi.` };
        }
      }

      const total = payload.items.reduce((s, i) => s + i.price * i.qty, 0);
      const member = pc.session.memberId
        ? current.members.find((m) => m.id === pc.session?.memberId)
        : undefined;

      if (payload.payWithBalance) {
        if (!member) return { ok: false, error: 'Hanya member yang dapat bayar dengan saldo.' };
        if (member.balance < total) {
          return { ok: false, error: 'Saldo member tidak mencukupi untuk pesanan ini.' };
        }
      }

      const orderItemsClean = payload.items.map((i) => ({
        ...i,
        note: (i.note || '').trim() || undefined,
      }));
      const itemsSummary = orderItemsClean.map((i) => `${i.name} x${i.qty}`).join(', ');
      const incomingOrder: IncomingFnbOrder = {
        id: generateId('ORD'),
        timestamp: Date.now(),
        pcId: pc.id,
        pcName: pc.name,
        customer: pc.session.customer || 'Guest',
        items: orderItemsClean,
        total,
        paidWithBalance: Boolean(payload.payWithBalance && member),
        status: 'pending',
      };
      seenOrderIdsRef.current.add(incomingOrder.id);

      const paidTx: Transaction | null =
        payload.payWithBalance && member
          ? {
              id: generateId('FNB'),
              timestamp: incomingOrder.timestamp,
              pcName: pc.name,
              tier: pc.tier,
              customer: member.name,
              memberId: member.id,
              cashierName: current.activeShift?.operatorName || 'Self-Service PC',
              mode: 'fnb',
              durationText: 'Kantin dari PC',
              billingAmount: 0,
              fnbAmount: total,
              orders: orderItemsClean,
              discount: 0,
              total,
              paymentMethod: 'Saldo Member',
              cashReceived: total,
              change: 0,
              note: 'Order F&B Mandiri (Lunas Saldo)',
            }
          : null;

      setState((prev) => ({
        ...prev,
        incomingOrders: [incomingOrder, ...prev.incomingOrders],
        transactions: paidTx ? [paidTx, ...prev.transactions] : prev.transactions,
        members:
          payload.payWithBalance && member
            ? prev.members.map((m) =>
                m.id === member.id
                  ? {
                      ...m,
                      balance: Math.max(0, m.balance - total),
                      points: m.points + Math.floor(total / 1000),
                      totalSpent: m.totalSpent + total,
                    }
                  : m
              )
            : prev.members,
        menu: prev.menu.map((m) => {
          const ordered = payload.items.find((i) => i.menuId === m.id);
          if (!ordered) return m;
          return { ...m, stock: Math.max(0, m.stock - ordered.qty) };
        }),
        pcs: payload.payWithBalance
          ? prev.pcs
          : prev.pcs.map((item) => {
              if (item.id !== pc.id || !item.session) return item;
              const nextOrders = item.session.orders.map((o) => ({ ...o }));
              payload.items.forEach((cItem) => {
                const cleanNote = (cItem.note || '').trim();
                const existing = nextOrders.find(
                  (o) => o.menuId === cItem.menuId && (o.note || '').trim() === cleanNote
                );
                if (existing) existing.qty += cItem.qty;
                else nextOrders.push({ ...cItem, note: cleanNote || undefined });
              });
              return {
                ...item,
                session: { ...item.session, orders: nextOrders },
              };
            }),
      }));

      soundEngine.playSuccess();
      broadcastClientEvent(
        'fnb',
        `Pesanan F&B dari ${pc.name} (${pc.session.customer}): ${itemsSummary}${
          payload.payWithBalance ? ' [LUNAS SALDO]' : ' [TAGIH KE PC]'
        }`
      );
      return { ok: true };
    },
    [broadcastClientEvent]
  );

  const clientExtendWithBalance = useCallback(
    (payload: {
      pcId: string;
      addMinutes: number;
      extraPrice: number;
    }): { ok: boolean; error?: string } => {
      const current = stateRef.current;
      const pc = current.pcs.find((p) => p.id === payload.pcId);
      if (!pc || !pc.session) return { ok: false, error: 'Sesi tidak aktif.' };
      if (pc.session.mode !== 'prepaid') {
        return { ok: false, error: 'Tambah waktu hanya untuk mode Paket Waktu.' };
      }

      const member = pc.session.memberId
        ? current.members.find((m) => m.id === pc.session?.memberId)
        : undefined;
      if (!member) {
        return { ok: false, error: 'Fitur tambah waktu mandiri khusus Member.' };
      }
      if (member.balance < payload.extraPrice) {
        return { ok: false, error: 'Saldo member tidak mencukupi. Top-up di kasir.' };
      }

      const rate = getHourlyRate(pc.tier, current.settings);
      const tx: Transaction = {
        id: generateId('INV'),
        timestamp: Date.now(),
        pcName: pc.name,
        tier: pc.tier,
        customer: member.name,
        memberId: member.id,
        cashierName: current.activeShift?.operatorName || 'Self-Service PC',
        mode: 'prepaid',
        durationText: `Tambah +${payload.addMinutes} Menit`,
        billingAmount: payload.extraPrice,
        fnbAmount: 0,
        orders: [],
        discount: 0,
        total: payload.extraPrice,
        paymentMethod: 'Saldo Member',
        cashReceived: payload.extraPrice,
        change: 0,
        note: 'Tambah Waktu Mandiri',
      };

      setState((prev) => ({
        ...prev,
        transactions: [tx, ...prev.transactions],
        members: prev.members.map((m) =>
          m.id === member.id
            ? {
                ...m,
                balance: Math.max(0, m.balance - payload.extraPrice),
                points: m.points + Math.floor(payload.extraPrice / 1000),
                totalSpent: m.totalSpent + payload.extraPrice,
              }
            : m
        ),
        pcs: prev.pcs.map((item) => {
          if (item.id !== pc.id || !item.session) return item;
          const currentBase =
            typeof item.session.customBillingAmount === 'number'
              ? item.session.customBillingAmount
              : calculateBillingAmount(item.session.durationMinutes, rate);
          const nowTs = Date.now();
          const activePause = item.session.pausedAt ? Math.max(0, nowTs - item.session.pausedAt) : 0;
          const prevPaused = item.session.totalPausedMs || 0;
          const elapsedMs = nowTs - item.session.startTime - prevPaused - activePause;
          const totalMs = item.session.durationMinutes * 60 * 1000;
          const deadLockedMs = elapsedMs > totalMs ? elapsedMs - totalMs : 0;

          return {
            ...item,
            session: {
              ...item.session,
              durationMinutes: item.session.durationMinutes + payload.addMinutes,
              totalPausedMs: prevPaused + deadLockedMs,
              customBillingAmount: currentBase + payload.extraPrice,
              prepaidPaid: true,
              prepaidPaidAmount: (item.session.prepaidPaidAmount || 0) + payload.extraPrice,
              warned: false,
              expiredAlerted: false,
            },
          };
        }),
      }));

      soundEngine.playSuccess();
      broadcastClientEvent(
        'extend',
        `${pc.name} (${member.name}) menambah waktu +${payload.addMinutes} menit pakai saldo.`
      );
      return { ok: true };
    },
    [broadcastClientEvent]
  );

  const clientLogoutPC = useCallback(
    (
      pcId: string,
      payRemainingWithBalance: boolean
    ): { ok: boolean; error?: string; amountDue?: number } => {
      const current = stateRef.current;
      const pc = current.pcs.find((p) => p.id === pcId);
      if (!pc || !pc.session) return { ok: true };

      const metrics = calculateSessionMetrics(pc, current.settings, Date.now());
      if (!metrics) return { ok: true };

      const member = pc.session.memberId
        ? current.members.find((m) => m.id === pc.session?.memberId)
        : undefined;

      // Apply member discount if open billing
      const openDiscount =
        pc.session.mode === 'open' &&
        member &&
        member.discountPercent > 0
          ? Math.floor((metrics.billingAmount * (member.discountPercent / 100)) / 500) * 500
          : 0;
      const amountDue = Math.max(0, metrics.grandTotal - openDiscount);

      if (amountDue === 0) {
        const custName = pc.session.customer;
        setState((prev) => ({
          ...prev,
          pcs: prev.pcs.map((p) => (p.id === pc.id ? { ...p, session: null } : p)),
        }));
        broadcastClientEvent('logout', `${custName} logout selesai dari ${pc.name}.`);
        return { ok: true };
      }

      if (!payRemainingWithBalance || !member) {
        return {
          ok: false,
          amountDue,
          error: `Masih ada sisa tagihan ${formatRp(amountDue)}. Silakan bayar di kasir.`,
        };
      }

      if (member.balance < amountDue) {
        return {
          ok: false,
          amountDue,
          error: `Saldo member (${formatRp(member.balance)}) kurang dari sisa tagihan (${formatRp(amountDue)}). Bayar di kasir.`,
        };
      }

      const tx: Transaction = {
        id: generateId('INV'),
        timestamp: Date.now(),
        pcName: pc.name,
        tier: pc.tier,
        customer: member.name,
        memberId: member.id,
        cashierName: current.activeShift?.operatorName || 'Self-Service PC',
        mode: pc.session.mode,
        durationText: metrics.durationText,
        billingAmount: metrics.billingAmount,
        overtimeAmount: metrics.overtimeAmount > 0 ? metrics.overtimeAmount : undefined,
        prepaidDeducted: metrics.prepaidPaidAmount > 0 ? metrics.prepaidPaidAmount : undefined,
        fnbAmount: metrics.fnbTotal,
        orders: (pc.session.orders || []).map((o) => ({ ...o })),
        discount: openDiscount,
        total: amountDue,
        paymentMethod: 'Saldo Member',
        cashReceived: amountDue,
        change: 0,
        note: 'Checkout Mandiri (Saldo Member)',
      };

      setState((prev) => ({
        ...prev,
        transactions: [tx, ...prev.transactions],
        members: prev.members.map((m) =>
          m.id === member.id
            ? {
                ...m,
                balance: Math.max(0, m.balance - amountDue),
                points: m.points + Math.floor(amountDue / 1000),
                totalSpent: m.totalSpent + amountDue,
              }
            : m
        ),
        pcs: prev.pcs.map((p) => (p.id === pc.id ? { ...p, session: null } : p)),
      }));

      soundEngine.playSuccess();
      broadcastClientEvent(
        'logout',
        `${member.name} checkout mandiri (${formatRp(amountDue)} saldo) & logout dari ${pc.name}.`
      );
      return { ok: true };
    },
    [broadcastClientEvent]
  );

  // --- Canteen Actions ---
  const addToCart = useCallback((menuId: string) => {
    const menuObj = stateRef.current.menu.find((m) => m.id === menuId);
    if (!menuObj || menuObj.stock <= 0) return;

    setCart((prev) => {
      const existing = prev.find((c) => c.menuId === menuId);
      if (existing) {
        if (existing.qty >= menuObj.stock) {
          toast.warning(`Stok ${menuObj.name} tersisa ${menuObj.stock}.`);
          return prev;
        }
        return prev.map((c) => (c.menuId === menuId ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          menuId: menuObj.id,
          name: menuObj.name,
          price: menuObj.price,
          costPrice: menuObj.costPrice ?? 0,
          qty: 1,
          note: '',
        },
      ];
    });
  }, []);

  const updateCartItemNote = useCallback((menuId: string, note: string) => {
    setCart((prev) => prev.map((c) => (c.menuId === menuId ? { ...c, note } : c)));
  }, []);

  const incrementCartItem = useCallback((menuId: string) => {
    const menuObj = stateRef.current.menu.find((m) => m.id === menuId);
    setCart((prev) => {
      const item = prev.find((c) => c.menuId === menuId);
      if (item && menuObj && item.qty < menuObj.stock) {
        return prev.map((c) => (c.menuId === menuId ? { ...c, qty: c.qty + 1 } : c));
      }
      toast.warning('Mencapai batas stok tersedia.');
      return prev;
    });
  }, []);

  const decrementCartItem = useCallback((menuId: string) => {
    setCart((prev) =>
      prev
        .map((c) => (c.menuId === menuId ? { ...c, qty: c.qty - 1 } : c))
        .filter((c) => c.qty > 0)
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const openWalkinCheckout = useCallback((orders: CartItem[]) => {
    const fnbAmount = orders.reduce((s, o) => s + o.price * o.qty, 0);
    setPendingCheckout({
      type: 'walkin',
      pcId: null,
      pcName: 'Kantin Non-PC',
      tier: '-',
      customer: 'Walk-in Guest',
      mode: 'fnb',
      durationText: '-',
      baseBillingAmount: 0,
      overtimeAmount: 0,
      overtimeBilledMinutes: 0,
      prepaidPaidAmount: 0,
      billingAmount: 0,
      fnbAmount,
      orders: orders.map((o) => ({ ...o, note: (o.note || '').trim() || undefined })),
    });
  }, []);

  const submitCart = useCallback(() => {
    if (cart.length === 0) return;

    if (cartTargetPC === 'walkin') {
      openWalkinCheckout(cart);
      return;
    }

    const pc = stateRef.current.pcs.find((p) => p.id === cartTargetPC);
    if (!pc || !pc.session) {
      toast.error('PC tujuan sudah tidak aktif.');
      setCartTargetPC('walkin');
      return;
    }

    const cartSnapshot = cart.map((c) => ({ ...c }));

    setState((prev) => ({
      ...prev,
      pcs: prev.pcs.map((item) => {
        if (item.id !== cartTargetPC || !item.session) return item;
        const nextOrders = item.session.orders.map((o) => ({ ...o }));
        cartSnapshot.forEach((cItem) => {
          const cleanNote = (cItem.note || '').trim();
          const existing = nextOrders.find(
            (o) => o.menuId === cItem.menuId && (o.note || '').trim() === cleanNote
          );
          if (existing) {
            existing.qty += cItem.qty;
          } else {
            nextOrders.push({
              ...cItem,
              note: cleanNote || undefined,
            });
          }
        });
        return {
          ...item,
          session: {
            ...item.session,
            orders: nextOrders,
          },
        };
      }),
      menu: prev.menu.map((m) => {
        const ordered = cartSnapshot.find((c) => c.menuId === m.id);
        if (!ordered) return m;
        return { ...m, stock: Math.max(0, m.stock - ordered.qty) };
      }),
    }));

    setCart([]);
    soundEngine.playSuccess();
    toast.success(`Pesanan F&B ditambahkan ke billing ${pc.name}.`);
  }, [cart, cartTargetPC, openWalkinCheckout]);

  const saveMenuItem = useCallback(
    (payload: {
      id?: string;
      name: string;
      category: MenuCategory;
      icon: string;
      price: number;
      costPrice?: number;
      stock: number;
    }) => {
      const nextItem: MenuItem = {
        id: payload.id || generateId('M'),
        name: payload.name.trim(),
        category: payload.category,
        icon: payload.icon.trim() || '🍽️',
        price: Math.max(500, Number(payload.price) || 0),
        costPrice: Math.max(0, Number(payload.costPrice) || 0),
        stock: Math.max(0, Number(payload.stock) || 0),
      };

      setState((prev) => {
        const exists = prev.menu.some((m) => m.id === nextItem.id);
        return {
          ...prev,
          menu: exists
            ? prev.menu.map((m) => (m.id === nextItem.id ? nextItem : m))
            : [...prev.menu, nextItem],
        };
      });

      toast.success(`Menu "${nextItem.name}" disimpan.`);
    },
    []
  );

  const restockMenuItem = useCallback((menuId: string, addQty: number) => {
    const cleanQty = Math.max(1, Math.round(Number(addQty) || 0));
    const target = stateRef.current.menu.find((m) => m.id === menuId);
    if (!target) return;

    setState((prev) => ({
      ...prev,
      menu: prev.menu.map((m) =>
        m.id === menuId ? { ...m, stock: m.stock + cleanQty } : m
      ),
    }));
    toast.success(`Stok ${target.name} ditambah +${cleanQty} (sekarang ${target.stock + cleanQty}).`);
  }, []);

  const deleteMenuItem = useCallback((menuId: string) => {
    setState((prev) => ({
      ...prev,
      menu: prev.menu.filter((m) => m.id !== menuId),
    }));
    setCart((prev) => prev.filter((c) => c.menuId !== menuId));
    toast.info('Menu dihapus.');
  }, []);

  const updateIncomingOrderStatus = useCallback(
    (orderId: string, status: OrderQueueStatus) => {
      setState((prev) => ({
        ...prev,
        incomingOrders: prev.incomingOrders.map((o) =>
          o.id === orderId ? { ...o, status } : o
        ),
      }));
      if (status === 'preparing') {
        toast.info('Pesanan ditandai: Sedang Disiapkan.');
      } else if (status === 'delivered') {
        soundEngine.playSuccess();
        toast.success('Pesanan ditandai: Sudah Diantar ke PC.');
      }
    },
    []
  );

  const clearDeliveredOrders = useCallback(() => {
    setState((prev) => ({
      ...prev,
      incomingOrders: prev.incomingOrders.filter((o) => o.status !== 'delivered'),
    }));
    toast.info('Riwayat pesanan yang sudah diantar dibersihkan.');
  }, []);

  // --- Member Operations ---
  const saveMember = useCallback(
    (payload: {
      id?: string;
      name: string;
      phone: string;
      pin?: string;
      discountPercent: number;
      initialBalance?: number;
    }) => {
      const cleanName = payload.name.trim();
      const cleanPhone = payload.phone.trim();
      const cleanPin = (payload.pin || '1234').trim() || '1234';
      const discountPercent = Math.min(50, Math.max(0, Number(payload.discountPercent) || 0));

      setState((prev) => {
        if (payload.id) {
          return {
            ...prev,
            members: prev.members.map((m) =>
              m.id === payload.id
                ? { ...m, name: cleanName, phone: cleanPhone, pin: cleanPin, discountPercent }
                : m
            ),
          };
        }
        const nextNum = prev.members.length + 1;
        const newMember: Member = {
          id: generateId('MBR'),
          code: `MBR-${pad2(nextNum)}`,
          name: cleanName,
          phone: cleanPhone,
          pin: cleanPin,
          balance: Math.max(0, Number(payload.initialBalance) || 0),
          discountPercent,
          points: 0,
          totalSpent: 0,
          createdAt: Date.now(),
        };
        return {
          ...prev,
          members: [newMember, ...prev.members],
        };
      });

      toast.success(`Member "${cleanName}" berhasil disimpan.`);
    },
    []
  );

  const deleteMember = useCallback((memberId: string) => {
    const current = stateRef.current;
    const isPlaying = current.pcs.some((p) => p.session?.memberId === memberId);
    if (isPlaying) {
      toast.error('Tidak dapat menghapus member yang sedang aktif bermain di PC.');
      return;
    }
    const target = current.members.find((m) => m.id === memberId);
    setState((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== memberId),
    }));
    if (target) toast.info(`Member ${target.name} dihapus.`);
  }, []);

  const topupMember = useCallback(
    (
      memberId: string,
      amount: number,
      paymentMethod: Exclude<PaymentMethod, 'Saldo Member'>
    ): boolean => {
      const current = stateRef.current;
      const member = current.members.find((m) => m.id === memberId);
      const cleanAmount = Math.max(0, Math.round(Number(amount) || 0));
      if (!member || cleanAmount < 1000) {
        toast.error('Nominal top-up minimal Rp 1.000.');
        return false;
      }

      const tx: Transaction = {
        id: generateId('TOP'),
        timestamp: Date.now(),
        pcName: 'Top-Up Member',
        tier: '-',
        customer: `${member.name} (${member.code})`,
        memberId: member.id,
        cashierName: current.activeShift?.operatorName,
        mode: 'topup',
        durationText: 'Deposit Saldo',
        billingAmount: cleanAmount,
        fnbAmount: 0,
        orders: [],
        discount: 0,
        total: cleanAmount,
        paymentMethod,
        cashReceived: cleanAmount,
        change: 0,
        note: 'Top-Up Saldo Member',
      };

      setState((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === memberId ? { ...m, balance: m.balance + cleanAmount } : m
        ),
        transactions: [tx, ...prev.transactions],
      }));

      soundEngine.playSuccess();
      toast.success(`Top-up saldo ${member.name} berhasil!`);
      setActiveReceipt(tx);
      return true;
    },
    []
  );

  // --- Staff Management ---
  const saveStaff = useCallback(
    (payload: {
      id?: string;
      username: string;
      name: string;
      pin: string;
      role: StaffRole;
    }): boolean => {
      const cleanUser = payload.username.trim().toLowerCase();
      const cleanName = payload.name.trim();
      const cleanPin = payload.pin.trim();
      if (!cleanUser || !cleanName || cleanPin.length < 4) {
        toast.error('Username, nama, dan PIN minimal 4 karakter wajib diisi.');
        return false;
      }

      const duplicate = stateRef.current.staff.some(
        (s) => s.username.toLowerCase() === cleanUser && s.id !== payload.id
      );
      if (duplicate) {
        toast.error(`Username "${cleanUser}" sudah digunakan.`);
        return false;
      }

      setState((prev) => {
        if (payload.id) {
          return {
            ...prev,
            staff: prev.staff.map((s) =>
              s.id === payload.id
                ? { ...s, username: cleanUser, name: cleanName, pin: cleanPin, role: payload.role }
                : s
            ),
          };
        }
        return {
          ...prev,
          staff: [
            ...prev.staff,
            {
              id: generateId('STF'),
              username: cleanUser,
              name: cleanName,
              pin: cleanPin,
              role: payload.role,
            },
          ],
        };
      });

      toast.success(`Akun ${cleanName} berhasil disimpan.`);
      return true;
    },
    []
  );

  const deleteStaff = useCallback(
    (staffId: string) => {
      const current = stateRef.current;
      if (staffId === currentStaffId) {
        toast.error('Tidak dapat menghapus akun yang sedang login.');
        return;
      }
      const target = current.staff.find((s) => s.id === staffId);
      if (!target) return;
      if (target.role === 'admin') {
        const adminCount = current.staff.filter((s) => s.role === 'admin').length;
        if (adminCount <= 1) {
          toast.error('Minimal harus ada 1 akun Admin.');
          return;
        }
      }
      setState((prev) => ({
        ...prev,
        staff: prev.staff.filter((s) => s.id !== staffId),
      }));
      toast.info(`Akun ${target.name} dihapus.`);
    },
    [currentStaffId]
  );

  // --- Cashier Shift Operations ---
  const openShift = useCallback((operatorName: string, openingCash: number) => {
    const cleanName = operatorName.trim() || 'Kasir';
    const nextShift: CashierShift = {
      id: generateId('SHF'),
      operatorName: cleanName,
      openedAt: Date.now(),
      closedAt: null,
      openingCash: Math.max(0, Math.round(Number(openingCash) || 0)),
      expenses: [],
    };
    setState((prev) => ({
      ...prev,
      activeShift: nextShift,
    }));
    soundEngine.playSuccess();
    toast.success(`Shift kasir "${cleanName}" dibuka.`);
  }, []);

  const addShiftExpense = useCallback((description: string, amount: number) => {
    const cleanDesc = description.trim();
    const cleanAmt = Math.max(0, Math.round(Number(amount) || 0));
    if (!cleanDesc || cleanAmt <= 0) {
      toast.error('Isi keterangan dan nominal pengeluaran yang valid.');
      return;
    }
    setState((prev) => {
      if (!prev.activeShift) return prev;
      return {
        ...prev,
        activeShift: {
          ...prev.activeShift,
          expenses: [
            {
              id: generateId('EXP'),
              timestamp: Date.now(),
              description: cleanDesc,
              amount: cleanAmt,
            },
            ...prev.activeShift.expenses,
          ],
        },
      };
    });
    toast.info(`Pengeluaran kas "${cleanDesc}" dicatat.`);
  }, []);

  const removeShiftExpense = useCallback((expenseId: string) => {
    setState((prev) => {
      if (!prev.activeShift) return prev;
      return {
        ...prev,
        activeShift: {
          ...prev.activeShift,
          expenses: prev.activeShift.expenses.filter((e) => e.id !== expenseId),
        },
      };
    });
    toast.info('Catatan pengeluaran dihapus.');
  }, []);

  const closeShift = useCallback((actualCash: number, notes: string) => {
    const current = stateRef.current;
    const shift = current.activeShift;
    if (!shift) return;

    const shiftTxs = current.transactions.filter((t) => t.timestamp >= shift.openedAt);
    const cashSales = shiftTxs
      .filter((t) => t.paymentMethod === 'Tunai')
      .reduce((s, t) => s + t.total, 0);
    const qrisSales = shiftTxs
      .filter((t) => t.paymentMethod === 'QRIS')
      .reduce((s, t) => s + t.total, 0);
    const transferSales = shiftTxs
      .filter((t) => t.paymentMethod === 'Transfer')
      .reduce((s, t) => s + t.total, 0);
    const memberBalanceSales = shiftTxs
      .filter((t) => t.paymentMethod === 'Saldo Member')
      .reduce((s, t) => s + t.total, 0);
    const totalExpenses = shift.expenses.reduce((s, e) => s + e.amount, 0);
    const expectedCash = shift.openingCash + cashSales - totalExpenses;
    const cleanActual = Math.max(0, Math.round(Number(actualCash) || 0));
    const variance = cleanActual - expectedCash;

    const closedShift: CashierShift = {
      ...shift,
      closedAt: Date.now(),
      cashSales,
      qrisSales,
      transferSales,
      memberBalanceSales,
      totalExpenses,
      expectedCash,
      actualCash: cleanActual,
      variance,
      notes: notes.trim() || undefined,
    };

    setState((prev) => ({
      ...prev,
      activeShift: null,
      shiftHistory: [closedShift, ...prev.shiftHistory],
    }));

    soundEngine.playSuccess();
    toast.success(`Shift "${shift.operatorName}" berhasil ditutup & disimpan ke riwayat.`);
  }, []);

  // --- Checkout & Receipt ---
  const openPCCheckout = useCallback((pc: PCUnit) => {
    if (!pc.session) return;
    const metrics = calculateSessionMetrics(pc, stateRef.current.settings, Date.now());
    if (!metrics) return;

    setPendingCheckout({
      type: 'pc',
      pcId: pc.id,
      pcName: pc.name,
      tier: pc.tier,
      customer: pc.session.customer || 'Guest',
      memberId: pc.session.memberId,
      memberDiscountPercent: pc.session.memberDiscountPercent,
      mode: pc.session.mode,
      durationText: metrics.durationText,
      baseBillingAmount: metrics.baseBillingAmount,
      overtimeAmount: metrics.overtimeAmount,
      overtimeBilledMinutes: metrics.overtimeBilledMinutes,
      prepaidPaidAmount: metrics.prepaidPaidAmount,
      billingAmount: metrics.billingAmount,
      fnbAmount: metrics.fnbTotal,
      orders: (pc.session.orders || []).map((o) => ({ ...o })),
    });
  }, []);

  const closeCheckout = useCallback(() => {
    setPendingCheckout(null);
  }, []);

  const confirmCheckout = useCallback(
    (discountInput: number, paymentMethod: PaymentMethod, cashInput: number): boolean => {
      if (!pendingCheckout) return false;

      const current = stateRef.current;
      const subtotal = pendingCheckout.billingAmount + pendingCheckout.fnbAmount;
      const discount = Math.min(subtotal, Math.max(0, Number(discountInput) || 0));
      const total = Math.max(0, subtotal - discount);
      const cashReceived = paymentMethod === 'Tunai' ? Number(cashInput) || 0 : total;

      const member = pendingCheckout.memberId
        ? current.members.find((m) => m.id === pendingCheckout.memberId)
        : undefined;

      if (total > 0 && paymentMethod === 'Tunai' && cashReceived < total) {
        toast.error('Nominal uang diterima kurang dari total tagihan!');
        return false;
      }

      if (total > 0 && paymentMethod === 'Saldo Member') {
        if (!member) {
          toast.error('Transaksi ini tidak terhubung dengan akun member.');
          return false;
        }
        if (member.balance < total) {
          toast.error('Saldo member tidak mencukupi untuk menyelesaikan tagihan!');
          return false;
        }
      }

      const ckSnapshot = pendingCheckout;

      if (ckSnapshot.type === 'pc' && total === 0 && ckSnapshot.prepaidPaidAmount > 0) {
        setState((prev) => ({
          ...prev,
          pcs: prev.pcs.map((p) => (p.id === ckSnapshot.pcId ? { ...p, session: null } : p)),
        }));
        setPendingCheckout(null);
        soundEngine.playSuccess();
        toast.success(`Sesi ${ckSnapshot.pcName} selesai (tagihan sudah lunas di depan).`);
        return true;
      }

      const tx: Transaction = {
        id: generateId('INV'),
        timestamp: Date.now(),
        pcName: ckSnapshot.pcName,
        tier: ckSnapshot.tier,
        customer: ckSnapshot.customer,
        memberId: member?.id,
        cashierName: current.activeShift?.operatorName,
        mode: ckSnapshot.mode,
        durationText: ckSnapshot.durationText,
        billingAmount: ckSnapshot.billingAmount,
        overtimeAmount: ckSnapshot.overtimeAmount > 0 ? ckSnapshot.overtimeAmount : undefined,
        prepaidDeducted:
          ckSnapshot.prepaidPaidAmount > 0 ? ckSnapshot.prepaidPaidAmount : undefined,
        fnbAmount: ckSnapshot.fnbAmount,
        orders: ckSnapshot.orders.map((o) => ({ ...o })),
        discount,
        total,
        paymentMethod,
        cashReceived,
        change: Math.max(0, cashReceived - total),
        note: ckSnapshot.prepaidPaidAmount > 0 ? 'Pelunasan Sisa / F&B' : undefined,
      };

      setState((prev) => ({
        ...prev,
        transactions: [tx, ...prev.transactions],
        members: member
          ? prev.members.map((m) =>
              m.id === member.id
                ? {
                    ...m,
                    balance:
                      paymentMethod === 'Saldo Member'
                        ? Math.max(0, m.balance - total)
                        : m.balance,
                    points: m.points + Math.floor(total / 1000),
                    totalSpent: m.totalSpent + total,
                  }
                : m
            )
          : prev.members,
        pcs:
          ckSnapshot.type === 'pc'
            ? prev.pcs.map((p) => (p.id === ckSnapshot.pcId ? { ...p, session: null } : p))
            : prev.pcs,
        menu:
          ckSnapshot.type === 'walkin'
            ? prev.menu.map((m) => {
                const ordered = ckSnapshot.orders.find((o) => o.menuId === m.id);
                if (!ordered) return m;
                return { ...m, stock: Math.max(0, m.stock - ordered.qty) };
              })
            : prev.menu,
      }));

      if (ckSnapshot.type === 'walkin') {
        setCart([]);
      }

      setPendingCheckout(null);
      soundEngine.playSuccess();
      toast.success(`Transaksi ${tx.id} berhasil diselesaikan!`);
      setActiveReceipt(tx);
      return true;
    },
    [pendingCheckout]
  );

  const openReceipt = useCallback((tx: Transaction) => {
    setActiveReceipt(tx);
  }, []);

  const closeReceipt = useCallback(() => {
    setActiveReceipt(null);
  }, []);

  const updateSettings = useCallback((nextSettings: Omit<AppSettings, 'soundEnabled'>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        shopName: nextSettings.shopName.trim(),
        shopAddress: nextSettings.shopAddress.trim(),
        receiptFooter: nextSettings.receiptFooter.trim(),
        rateRegular: Math.max(1000, Number(nextSettings.rateRegular) || 5000),
        rateVip: Math.max(1000, Number(nextSettings.rateVip) || 8000),
        minOpenMinutes: Math.max(1, Number(nextSettings.minOpenMinutes) || 15),
        warningMinutes: Math.max(1, Number(nextSettings.warningMinutes) || 5),
        autoChargeOvertime: Boolean(nextSettings.autoChargeOvertime),
        overtimeIntervalMinutes: Math.max(
          1,
          Math.min(60, Number(nextSettings.overtimeIntervalMinutes) || 15)
        ),
      },
    }));
    toast.success('Pengaturan tarif, overtime, dan profil warnet berhasil disimpan.');
  }, []);

  const savePackage = useCallback(
    (payload: {
      id?: string;
      name: string;
      minutes: number;
      priceRegular: number;
      priceVip: number;
    }) => {
      const nextPkg: BillingPackage = {
        id: payload.id || generateId('PKG'),
        name: payload.name.trim(),
        minutes: Math.max(5, Number(payload.minutes) || 60),
        priceRegular: Math.max(500, Number(payload.priceRegular) || 5000),
        priceVip: Math.max(500, Number(payload.priceVip) || 8000),
      };

      setState((prev) => {
        const exists = prev.packages.some((p) => p.id === nextPkg.id);
        return {
          ...prev,
          packages: exists
            ? prev.packages.map((p) => (p.id === nextPkg.id ? nextPkg : p))
            : [...prev.packages, nextPkg],
        };
      });

      toast.success(`Paket "${nextPkg.name}" berhasil disimpan.`);
    },
    []
  );

  const deletePackage = useCallback((packageId: string) => {
    setState((prev) => ({
      ...prev,
      packages: prev.packages.filter((p) => p.id !== packageId),
    }));
    toast.info('Paket promo dihapus.');
  }, []);

  const savePC = useCallback(
    (payload: { id?: string; name: string; tier: PCTier; specs: string }) => {
      const cleanName = payload.name.trim();
      const cleanSpecs = payload.specs.trim();

      setState((prev) => {
        if (payload.id) {
          return {
            ...prev,
            pcs: prev.pcs.map((pc) =>
              pc.id === payload.id
                ? { ...pc, name: cleanName, tier: payload.tier, specs: cleanSpecs }
                : pc
            ),
          };
        }
        return {
          ...prev,
          pcs: [
            ...prev.pcs,
            {
              id: generateId('PC'),
              name: cleanName,
              tier: payload.tier,
              specs: cleanSpecs,
              maintenance: false,
              session: null,
            },
          ],
        };
      });

      toast.success(`Unit ${cleanName} berhasil disimpan.`);
    },
    []
  );

  const togglePCMaintenance = useCallback((pcId: string) => {
    const pc = stateRef.current.pcs.find((p) => p.id === pcId);
    if (!pc || pc.session) return;

    const nextMaint = !pc.maintenance;
    setState((prev) => ({
      ...prev,
      pcs: prev.pcs.map((item) =>
        item.id === pcId ? { ...item, maintenance: nextMaint } : item
      ),
    }));
    toast.info(`${pc.name} status diubah ke ${nextMaint ? 'Maintenance' : 'Siap Pakai'}.`);
  }, []);

  const deletePC = useCallback((pcId: string) => {
    const pc = stateRef.current.pcs.find((p) => p.id === pcId);
    if (!pc || pc.session) return;

    setState((prev) => ({
      ...prev,
      pcs: prev.pcs.filter((item) => item.id !== pcId),
    }));
    toast.info(`${pc.name} dihapus.`);
  }, []);

  const restoreState = useCallback((parsed: Partial<BillingState>) => {
    setState(normalizeState(parsed));
    setCart([]);
    toast.success('Data berhasil direstore dari file backup!');
  }, []);

  const markBackupDone = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, lastBackupAt: Date.now() },
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    setState(buildDefaultState());
    setCart([]);
    setCartTargetPC('walkin');
    toast.info('Data berhasil direset ke mode demo awal.');
  }, []);

  return (
    <BillingContext.Provider
      value={{
        state,
        now,
        appMode,
        currentStaff,
        clientPCId,
        loginStaff,
        logoutStaff,
        enterClientMode,
        exitClientMode,
        setClientPCId,
        openClientInNewTab,
        activeTab,
        setActiveTab,
        cart,
        cartTargetPC,
        setCartTargetPC,
        pendingCheckout,
        activeReceipt,
        shiftDialogOpen,
        setShiftDialogOpen,
        toggleSound,
        testAlarm,
        startSession,
        extendSession,
        moveSession,
        togglePauseSession,
        pauseAllSessions,
        resumeAllSessions,
        cancelSession,
        updatePCOrderQty,
        removePCOrder,
        navigateToCanteenForPC,
        navigateToWalkinCanteen,
        createVoucher,
        deleteVoucher,
        verifyMemberCredentials,
        clientLoginWithMember,
        clientLoginWithVoucher,
        clientOrderFnb,
        clientExtendWithBalance,
        clientLogoutPC,
        addToCart,
        incrementCartItem,
        decrementCartItem,
        updateCartItemNote,
        clearCart,
        submitCart,
        saveMenuItem,
        restockMenuItem,
        deleteMenuItem,
        updateIncomingOrderStatus,
        clearDeliveredOrders,
        saveMember,
        deleteMember,
        topupMember,
        saveStaff,
        deleteStaff,
        openShift,
        addShiftExpense,
        removeShiftExpense,
        closeShift,
        openPCCheckout,
        openWalkinCheckout,
        closeCheckout,
        confirmCheckout,
        openReceipt,
        closeReceipt,
        updateSettings,
        savePackage,
        deletePackage,
        savePC,
        togglePCMaintenance,
        deletePC,
        restoreState,
        markBackupDone,
        resetDemoData,
      }}
    >
      {children}
    </BillingContext.Provider>
  );
}

export function useBilling() {
  const ctx = useContext(BillingContext);
  if (!ctx) {
    throw new Error('useBilling must be used within a BillingProvider');
  }
  return ctx;
}
