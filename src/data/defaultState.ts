import type {
  BillingPackage,
  BillingState,
  CashierShift,
  Member,
  MenuItem,
  PCUnit,
  StaffAccount,
  Transaction,
  Voucher,
} from '@/types/billing';

export function buildDefaultStaff(): StaffAccount[] {
  return [
    { id: 'stf-1', username: 'admin', name: 'Owner Admin', pin: '1234', role: 'admin' },
    { id: 'stf-2', username: 'kasir', name: 'Kasir Shift Pagi', pin: '1111', role: 'kasir' },
  ];
}

export function buildDefaultVouchers(now: number = Date.now()): Voucher[] {
  return [
    {
      id: 'vch-demo-1',
      code: 'NB-1001',
      tier: 'regular',
      durationMinutes: 60,
      packageName: '1 Jam',
      price: 5000,
      createdAt: now - 30 * 60 * 1000,
      createdBy: 'Owner Admin',
      usedAt: null,
      usedByPC: null,
    },
    {
      id: 'vch-demo-2',
      code: 'NB-2002',
      tier: 'vip',
      durationMinutes: 120,
      packageName: '2 Jam',
      price: 15000,
      createdAt: now - 20 * 60 * 1000,
      createdBy: 'Owner Admin',
      usedAt: null,
      usedByPC: null,
    },
  ];
}

export function buildDefaultPackages(): BillingPackage[] {
  return [
    { id: 'pkg-1h', name: '1 Jam', minutes: 60, priceRegular: 5000, priceVip: 8000 },
    { id: 'pkg-2h', name: '2 Jam', minutes: 120, priceRegular: 10000, priceVip: 15000 },
    { id: 'pkg-3h', name: 'Paket 3 Jam', minutes: 180, priceRegular: 13000, priceVip: 21000 },
    { id: 'pkg-5h', name: 'Paket 5 Jam', minutes: 300, priceRegular: 20000, priceVip: 35000 },
    { id: 'pkg-night', name: 'Paket Malam (8j)', minutes: 480, priceRegular: 28000, priceVip: 48000 },
  ];
}

export function buildDefaultMembers(now: number = Date.now()): Member[] {
  const day = 24 * 60 * 60 * 1000;
  return [
    {
      id: 'mbr-1',
      code: 'MBR-001',
      name: 'Raka Pratama',
      phone: '0812-9001-1122',
      pin: '1234',
      balance: 45000,
      discountPercent: 10,
      points: 185,
      totalSpent: 185000,
      createdAt: now - 30 * day,
    },
    {
      id: 'mbr-2',
      code: 'MBR-002',
      name: 'Bagas (VIP)',
      phone: '0813-8821-4455',
      pin: '1234',
      balance: 120000,
      discountPercent: 15,
      points: 420,
      totalSpent: 420000,
      createdAt: now - 45 * day,
    },
    {
      id: 'mbr-3',
      code: 'MBR-003',
      name: 'Nadia Putri',
      phone: '0857-2231-7788',
      pin: '1234',
      balance: 30000,
      discountPercent: 10,
      points: 95,
      totalSpent: 95000,
      createdAt: now - 14 * day,
    },
  ];
}

export function buildDefaultShift(now: number = Date.now()): CashierShift {
  return {
    id: 'SHF-DEMO-01',
    operatorName: 'Admin Shift Pagi',
    openedAt: now - 3 * 60 * 60 * 1000,
    closedAt: null,
    openingCash: 200000,
    expenses: [
      {
        id: 'EXP-DEMO-01',
        timestamp: now - 90 * 60 * 1000,
        description: 'Beli galon air minum & es batu',
        amount: 25000,
      },
    ],
  };
}

export function buildDefaultState(): BillingState {
  const now = Date.now();
  const min = 60 * 1000;
  const day = 24 * 60 * 60 * 1000;

  const staff = buildDefaultStaff();
  const vouchers = buildDefaultVouchers(now);
  const packages = buildDefaultPackages();
  const members = buildDefaultMembers(now);
  const activeShift = buildDefaultShift(now);

  const pcs: PCUnit[] = [
    {
      id: 'pc-1',
      name: 'PC-01',
      tier: 'regular',
      specs: 'i5-12400F • RTX 3060 • 165Hz',
      maintenance: false,
      session: null,
    },
    {
      id: 'pc-2',
      name: 'PC-02',
      tier: 'regular',
      specs: 'i5-12400F • RTX 3060 • 165Hz',
      maintenance: false,
      session: {
        customer: 'Raka Pratama',
        memberId: 'mbr-1',
        memberDiscountPercent: 10,
        mode: 'prepaid',
        startTime: now - 56.5 * min,
        durationMinutes: 60,
        packageId: 'pkg-1h',
        packageName: '1 Jam',
        customBillingAmount: 5000,
        orders: [],
        warned: false,
        expiredAlerted: false,
        pausedAt: null,
        totalPausedMs: 0,
      },
    },
    {
      id: 'pc-3',
      name: 'PC-03',
      tier: 'regular',
      specs: 'i5-12400F • RTX 3060 • 165Hz',
      maintenance: false,
      session: null,
    },
    {
      id: 'pc-4',
      name: 'PC-04',
      tier: 'regular',
      specs: 'i5-12400F • RTX 3060 • 165Hz',
      maintenance: false,
      session: null,
    },
    {
      id: 'pc-5',
      name: 'PC-05',
      tier: 'regular',
      specs: 'i5-12400F • RTX 3060 • 165Hz',
      maintenance: false,
      session: {
        customer: 'Dimas',
        mode: 'open',
        startTime: now - 75 * min,
        durationMinutes: 0,
        orders: [
          { menuId: 'm-1', name: 'Indomie Goreng Telor', price: 12000, qty: 1 },
          { menuId: 'm-4', name: 'Es Teh Manis Jumbo', price: 5000, qty: 1 },
        ],
        warned: false,
        expiredAlerted: false,
        pausedAt: null,
        totalPausedMs: 0,
      },
    },
    {
      id: 'pc-6',
      name: 'PC-06',
      tier: 'regular',
      specs: 'i5-12400F • RTX 3060 • 165Hz',
      maintenance: false,
      session: null,
    },
    {
      id: 'pc-7',
      name: 'PC-07',
      tier: 'regular',
      specs: 'i5-12400F • RTX 3060 • 165Hz',
      maintenance: false,
      session: null,
    },
    {
      id: 'pc-8',
      name: 'PC-08',
      tier: 'regular',
      specs: 'i5-12400F • RTX 3060 • 165Hz',
      maintenance: false,
      session: null,
    },
    {
      id: 'pc-9',
      name: 'PC-09',
      tier: 'vip',
      specs: 'i7-14700K • RTX 4070 • 240Hz',
      maintenance: false,
      session: {
        customer: 'Bagas (VIP)',
        memberId: 'mbr-2',
        memberDiscountPercent: 15,
        mode: 'prepaid',
        startTime: now - 80 * min,
        durationMinutes: 180,
        packageId: 'pkg-3h',
        packageName: 'Paket 3 Jam',
        customBillingAmount: 21000,
        prepaidPaid: true,
        prepaidPaidAmount: 21000,
        orders: [
          { menuId: 'm-5', name: 'Kopi Susu Gula Aren', price: 14000, qty: 1 },
          { menuId: 'm-7', name: 'Kentang Goreng Crispy', price: 15000, qty: 1 },
        ],
        warned: false,
        expiredAlerted: false,
        pausedAt: null,
        totalPausedMs: 0,
      },
    },
    {
      id: 'pc-10',
      name: 'PC-10',
      tier: 'vip',
      specs: 'i7-14700K • RTX 4070 • 240Hz',
      maintenance: false,
      session: null,
    },
    {
      id: 'pc-11',
      name: 'PC-11',
      tier: 'vip',
      specs: 'i7-14700K • RTX 4070 • 240Hz',
      maintenance: false,
      session: {
        customer: 'Kevin',
        mode: 'prepaid',
        startTime: now - 72 * min,
        durationMinutes: 120,
        packageId: 'pkg-2h',
        packageName: '2 Jam',
        customBillingAmount: 15000,
        orders: [],
        warned: false,
        expiredAlerted: false,
        pausedAt: null,
        totalPausedMs: 0,
      },
    },
    {
      id: 'pc-12',
      name: 'PC-12',
      tier: 'vip',
      specs: 'i7-14700K • RTX 4070 • 240Hz',
      maintenance: false,
      session: null,
    },
  ];

  const menu: MenuItem[] = [
    { id: 'm-1', name: 'Indomie Goreng Telor', category: 'Makanan', price: 12000, costPrice: 6500, stock: 24, icon: '🍜' },
    { id: 'm-2', name: 'Indomie Kuah Soto', category: 'Makanan', price: 11000, costPrice: 6000, stock: 4, icon: '🍲' },
    { id: 'm-3', name: 'Nasi Goreng Spesial', category: 'Makanan', price: 18000, costPrice: 10500, stock: 12, icon: '🍛' },
    { id: 'm-4', name: 'Es Teh Manis Jumbo', category: 'Minuman', price: 5000, costPrice: 1500, stock: 40, icon: '🧋' },
    { id: 'm-5', name: 'Kopi Susu Gula Aren', category: 'Minuman', price: 14000, costPrice: 6500, stock: 18, icon: '☕' },
    { id: 'm-6', name: 'Energy Drink Dingin', category: 'Minuman', price: 10000, costPrice: 6500, stock: 3, icon: '⚡' },
    { id: 'm-7', name: 'Kentang Goreng Crispy', category: 'Snack', price: 15000, costPrice: 7500, stock: 16, icon: '🍟' },
    { id: 'm-8', name: 'Sosis Bakar Lada Hitam', category: 'Snack', price: 12000, costPrice: 6000, stock: 15, icon: '🌭' },
  ];

  const transactions: Transaction[] = [
    {
      id: 'INV-DEMO-001',
      timestamp: now - 140 * min,
      pcName: 'PC-03',
      tier: 'regular',
      customer: 'Fajar',
      cashierName: 'Admin Shift Pagi',
      mode: 'prepaid',
      durationText: '2 Jam',
      billingAmount: 10000,
      fnbAmount: 17000,
      orders: [
        { name: 'Indomie Goreng Telor', price: 12000, qty: 1 },
        { name: 'Es Teh Manis Jumbo', price: 5000, qty: 1 },
      ],
      discount: 0,
      total: 27000,
      paymentMethod: 'Tunai',
      cashReceived: 30000,
      change: 3000,
    },
    {
      id: 'INV-DEMO-002',
      timestamp: now - 45 * min,
      pcName: 'PC-10',
      tier: 'vip',
      customer: 'Nadia Putri',
      memberId: 'mbr-3',
      cashierName: 'Admin Shift Pagi',
      mode: 'prepaid',
      durationText: 'Paket 3 Jam',
      billingAmount: 21000,
      fnbAmount: 14000,
      orders: [{ name: 'Kopi Susu Gula Aren', price: 14000, qty: 1 }],
      discount: 2000,
      total: 33000,
      paymentMethod: 'QRIS',
      cashReceived: 33000,
      change: 0,
    },
    {
      id: 'INV-DEMO-003',
      timestamp: now - 1 * day - 120 * min,
      pcName: 'PC-09',
      tier: 'vip',
      customer: 'Bagas (VIP)',
      memberId: 'mbr-2',
      cashierName: 'Budi (Shift Malam)',
      mode: 'prepaid',
      durationText: 'Paket 5 Jam',
      billingAmount: 35000,
      fnbAmount: 33000,
      orders: [
        { name: 'Nasi Goreng Spesial', price: 18000, qty: 1 },
        { name: 'Kentang Goreng Crispy', price: 15000, qty: 1 },
      ],
      discount: 5000,
      total: 63000,
      paymentMethod: 'Saldo Member',
      cashReceived: 63000,
      change: 0,
    },
    {
      id: 'INV-DEMO-004',
      timestamp: now - 2 * day - 60 * min,
      pcName: 'PC-04',
      tier: 'regular',
      customer: 'Raka Pratama',
      memberId: 'mbr-1',
      cashierName: 'Admin Shift Pagi',
      mode: 'prepaid',
      durationText: 'Paket 3 Jam',
      billingAmount: 13000,
      fnbAmount: 22000,
      orders: [
        { name: 'Indomie Goreng Telor', price: 12000, qty: 1 },
        { name: 'Energy Drink Dingin', price: 10000, qty: 1 },
      ],
      discount: 0,
      total: 35000,
      paymentMethod: 'Transfer',
      cashReceived: 35000,
      change: 0,
    },
    {
      id: 'INV-DEMO-005',
      timestamp: now - 3 * day - 180 * min,
      pcName: 'PC-01',
      tier: 'regular',
      customer: 'Yoga',
      cashierName: 'Budi (Shift Malam)',
      mode: 'prepaid',
      durationText: 'Paket Malam (8j)',
      billingAmount: 28000,
      fnbAmount: 19000,
      orders: [
        { name: 'Kopi Susu Gula Aren', price: 14000, qty: 1 },
        { name: 'Es Teh Manis Jumbo', price: 5000, qty: 1 },
      ],
      discount: 0,
      total: 47000,
      paymentMethod: 'Tunai',
      cashReceived: 50000,
      change: 3000,
    },
  ];

  const shiftHistory: CashierShift[] = [
    {
      id: 'SHF-DEMO-00',
      operatorName: 'Budi (Shift Malam)',
      openedAt: now - 1 * day - 8 * 60 * 60 * 1000,
      closedAt: now - 1 * day,
      openingCash: 200000,
      expenses: [
        {
          id: 'EXP-OLD-01',
          timestamp: now - 1 * day - 4 * 60 * 60 * 1000,
          description: 'Beli tisu & sabun cuci piring',
          amount: 18000,
        },
      ],
      cashSales: 145000,
      qrisSales: 82000,
      transferSales: 35000,
      memberBalanceSales: 63000,
      totalExpenses: 18000,
      expectedCash: 327000,
      actualCash: 327000,
      variance: 0,
      notes: 'Shift berjalan lancar, kas sesuai.',
    },
  ];

  return {
    settings: {
      shopName: 'NetBill Pro Arena',
      shopAddress: 'Jl. Cyber Gaming No. 88, Jakarta • WA: 0812-3456-7890',
      receiptFooter: 'Terima kasih telah bermain! GGWP!',
      rateRegular: 5000,
      rateVip: 8000,
      minOpenMinutes: 15,
      warningMinutes: 5,
      soundEnabled: true,
      autoChargeOvertime: true,
      overtimeIntervalMinutes: 15,
    },
    staff,
    vouchers,
    packages,
    members,
    activeShift,
    shiftHistory,
    pcs,
    menu,
    incomingOrders: [],
    transactions,
  };
}
