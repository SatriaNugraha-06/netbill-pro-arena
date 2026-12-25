export type TabId = 'monitor' | 'canteen' | 'members' | 'history' | 'settings';

export type PCTier = 'regular' | 'vip';

export type BillingMode = 'prepaid' | 'open';

export type PaymentMethod = 'Tunai' | 'QRIS' | 'Transfer' | 'Saldo Member';

export type MenuCategory = 'Makanan' | 'Minuman' | 'Snack';

export type OrderQueueStatus = 'pending' | 'preparing' | 'delivered';

export interface IncomingFnbOrder {
  id: string;
  timestamp: number;
  pcId: string;
  pcName: string;
  customer: string;
  items: OrderItem[];
  total: number;
  paidWithBalance: boolean;
  status: OrderQueueStatus;
}

export type PCFilter = 'all' | 'active' | 'idle' | 'regular' | 'vip' | 'paused';

export type StaffRole = 'admin' | 'kasir';

export interface StaffAccount {
  id: string;
  username: string;
  name: string;
  pin: string;
  role: StaffRole;
}

export interface Voucher {
  id: string;
  code: string;
  tier: PCTier;
  durationMinutes: number;
  packageName?: string;
  price: number;
  createdAt: number;
  createdBy?: string;
  usedAt?: number | null;
  usedByPC?: string | null;
}

export interface BillingPackage {
  id: string;
  name: string;
  minutes: number;
  priceRegular: number;
  priceVip: number;
}

export interface Member {
  id: string;
  code: string;
  name: string;
  phone: string;
  pin: string;
  balance: number;
  discountPercent: number;
  points: number;
  totalSpent: number;
  createdAt: number;
}

export interface CashExpense {
  id: string;
  timestamp: number;
  description: string;
  amount: number;
}

export interface CashierShift {
  id: string;
  operatorName: string;
  openedAt: number;
  closedAt: number | null;
  openingCash: number;
  expenses: CashExpense[];
  cashSales?: number;
  qrisSales?: number;
  transferSales?: number;
  memberBalanceSales?: number;
  totalExpenses?: number;
  expectedCash?: number;
  actualCash?: number;
  variance?: number;
  notes?: string;
}

export interface AppSettings {
  shopName: string;
  shopAddress: string;
  receiptFooter: string;
  rateRegular: number;
  rateVip: number;
  minOpenMinutes: number;
  warningMinutes: number;
  soundEnabled: boolean;
  autoChargeOvertime: boolean;
  overtimeIntervalMinutes: number;
  lastBackupAt?: number;
}

export interface OrderItem {
  menuId?: string;
  name: string;
  price: number;
  costPrice?: number;
  qty: number;
  note?: string;
}

export interface CartItem {
  menuId: string;
  name: string;
  price: number;
  costPrice?: number;
  qty: number;
  note?: string;
}

export interface PCSession {
  customer: string;
  memberId?: string;
  memberDiscountPercent?: number;
  mode: BillingMode;
  startTime: number;
  durationMinutes: number;
  orders: OrderItem[];
  warned: boolean;
  expiredAlerted: boolean;
  // Promo package & custom price tracking
  packageId?: string;
  packageName?: string;
  /** Agreed prepaid billing price (package + extensions), excludes overtime */
  customBillingAmount?: number;
  /** Already paid upfront (bayar di depan) */
  prepaidPaid?: boolean;
  prepaidPaidAmount?: number;
  /** Voucher code used to start this session, if any */
  voucherCode?: string;
  /** Whether started directly by customer on PC Client */
  startedByClient?: boolean;
  // Pause timer tracking
  pausedAt?: number | null;
  totalPausedMs?: number;
}

export interface PCUnit {
  id: string;
  name: string;
  tier: PCTier;
  specs: string;
  maintenance: boolean;
  session: PCSession | null;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  costPrice?: number;
  stock: number;
  icon: string;
}

export interface Transaction {
  id: string;
  timestamp: number;
  pcName: string;
  tier: PCTier | '-';
  customer: string;
  memberId?: string;
  cashierName?: string;
  mode: BillingMode | 'fnb' | 'topup' | 'voucher';
  durationText: string;
  billingAmount: number;
  overtimeAmount?: number;
  prepaidDeducted?: number;
  fnbAmount: number;
  orders: OrderItem[];
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  cashReceived: number;
  change: number;
  note?: string;
}

export interface PendingCheckout {
  type: 'pc' | 'walkin';
  pcId: string | null;
  pcName: string;
  tier: PCTier | '-';
  customer: string;
  memberId?: string;
  memberDiscountPercent?: number;
  mode: BillingMode | 'fnb';
  durationText: string;
  /** Gross base billing (before upfront deduction) */
  baseBillingAmount: number;
  /** Overtime charge if auto-charge overtime is active */
  overtimeAmount: number;
  overtimeBilledMinutes: number;
  /** Already paid upfront (bayar di depan) */
  prepaidPaidAmount: number;
  /** Net billing due now = max(0, baseBillingAmount + overtimeAmount - prepaidPaidAmount) */
  billingAmount: number;
  fnbAmount: number;
  orders: OrderItem[];
}

export interface SessionMetrics {
  status: 'active' | 'warning' | 'expired' | 'paused';
  elapsedSec: number;
  remainingSec: number | null;
  overtimeSec: number;
  overtimeBilledMinutes: number;
  /** Base billing (paket/open) excluding overtime */
  baseBillingAmount: number;
  /** Overtime fee (0 if disabled or not expired) */
  overtimeAmount: number;
  /** Already paid upfront */
  prepaidPaidAmount: number;
  /** Total gross billing = baseBillingAmount + overtimeAmount */
  grossBillingAmount: number;
  /** Net billing still unpaid */
  billingAmount: number;
  fnbTotal: number;
  /** Remaining total due at checkout */
  grandTotal: number;
  durationText: string;
}

export interface BillingState {
  settings: AppSettings;
  staff: StaffAccount[];
  vouchers: Voucher[];
  packages: BillingPackage[];
  members: Member[];
  activeShift: CashierShift | null;
  shiftHistory: CashierShift[];
  pcs: PCUnit[];
  menu: MenuItem[];
  incomingOrders: IncomingFnbOrder[];
  transactions: Transaction[];
}
