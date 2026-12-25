import type { AppSettings, Transaction } from '@/types/billing';
import { formatDateTime, formatRp } from '@/utils/formatters';

interface ThermalReceiptProps {
  transaction: Transaction;
  settings: AppSettings;
}

export function ThermalReceipt({ transaction, settings }: ThermalReceiptProps) {
  return (
    <div className="thermal-receipt-paper bg-white text-[#111827] font-mono-num text-[12px] leading-[1.45] px-4 py-4.5 rounded-md max-w-[300px] mx-auto shadow-[inset_0_0_0_1px_#e5e7eb]">
      <div className="text-center">
        <div className="text-[15px] font-bold mb-0.5">{settings.shopName}</div>
        <div>{settings.shopAddress}</div>
        {transaction.note && (
          <div className="mt-1 font-bold uppercase text-[11px]">[{transaction.note}]</div>
        )}
      </div>

      <hr className="border-0 border-t border-dashed border-[#374151] my-2" />

      <div className="flex justify-between gap-2">
        <span>No. Struk</span>
        <span>{transaction.id}</span>
      </div>
      <div className="flex justify-between gap-2">
        <span>Tanggal</span>
        <span>{formatDateTime(transaction.timestamp)}</span>
      </div>
      <div className="flex justify-between gap-2">
        <span>Unit</span>
        <span>{transaction.pcName}</span>
      </div>
      <div className="flex justify-between gap-2">
        <span>Pelanggan</span>
        <span>{transaction.customer}</span>
      </div>
      {transaction.cashierName && (
        <div className="flex justify-between gap-2">
          <span>Kasir</span>
          <span>{transaction.cashierName}</span>
        </div>
      )}

      <hr className="border-0 border-t border-dashed border-[#374151] my-2" />

      {transaction.billingAmount > 0 && (
        <div className="flex justify-between gap-2">
          <span>Billing ({transaction.durationText})</span>
          <span>{formatRp(transaction.billingAmount)}</span>
        </div>
      )}

      {transaction.overtimeAmount && transaction.overtimeAmount > 0 ? (
        <div className="flex justify-between gap-2 text-[11px]">
          <span>*Termasuk Overtime</span>
          <span>{formatRp(transaction.overtimeAmount)}</span>
        </div>
      ) : null}

      {transaction.prepaidDeducted && transaction.prepaidDeducted > 0 ? (
        <div className="flex justify-between gap-2 text-[11px]">
          <span>*Lunas di Depan</span>
          <span>-{formatRp(transaction.prepaidDeducted)}</span>
        </div>
      ) : null}

      {(transaction.orders || []).map((order, idx) => (
        <div key={`${order.name}-${idx}`}>
          <div className="flex justify-between gap-2">
            <span>
              {order.name} x{order.qty}
            </span>
            <span>{formatRp(order.price * order.qty)}</span>
          </div>
          {order.note && (
            <div className="text-[10px] pl-2 italic">* {order.note}</div>
          )}
        </div>
      ))}

      <hr className="border-0 border-t border-dashed border-[#374151] my-2" />

      {transaction.discount > 0 && (
        <div className="flex justify-between gap-2">
          <span>Diskon</span>
          <span>-{formatRp(transaction.discount)}</span>
        </div>
      )}

      <div className="flex justify-between gap-2 font-bold text-[13px]">
        <span>TOTAL</span>
        <span>{formatRp(transaction.total)}</span>
      </div>

      <div className="flex justify-between gap-2">
        <span>Bayar ({transaction.paymentMethod})</span>
        <span>{formatRp(transaction.cashReceived)}</span>
      </div>

      {transaction.paymentMethod === 'Tunai' && (
        <div className="flex justify-between gap-2">
          <span>Kembalian</span>
          <span>{formatRp(transaction.change)}</span>
        </div>
      )}

      <hr className="border-0 border-t border-dashed border-[#374151] my-2" />

      <div className="text-center">{settings.receiptFooter}</div>
    </div>
  );
}
