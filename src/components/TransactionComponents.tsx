'use client';

import { formatINR, formatRelativeTime } from '@/lib/utils';
import { ArrowUpCircle, ArrowDownCircle } from 'lucide-react';

interface Transaction {
  id: number;
  customer_id: number;
  type: 'CREDIT' | 'PAYMENT';
  amount: number;
  description: string;
  created_at: string;
  customer_name?: string;
}

export function TransactionRow({ txn }: { txn: Transaction }) {
  const isCredit = txn.type === 'CREDIT';

  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
          isCredit ? 'bg-red-50' : 'bg-emerald-50'
        }`}>
          {isCredit
            ? <ArrowUpCircle className="w-5 h-5 text-red-500" />
            : <ArrowDownCircle className="w-5 h-5 text-emerald-500" />
          }
        </div>
        <div>
          <p className="text-sm font-medium text-navy-800">
            {txn.customer_name || `Customer #${txn.customer_id}`}
          </p>
          <p className="text-xs text-gray-400">
            {txn.description || txn.type} · {formatRelativeTime(txn.created_at)}
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className={`text-sm font-semibold ${isCredit ? 'text-red-600' : 'text-emerald-600'}`}>
          {isCredit ? '+' : '-'}{formatINR(txn.amount)}
        </p>
        <span className={isCredit ? 'badge-credit' : 'badge-payment'}>
          {txn.type}
        </span>
      </div>
    </div>
  );
}

export function TransactionTable({ transactions }: { transactions: Transaction[] }) {
  if (transactions.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <p>No transactions found</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100">
            <th className="text-left py-3 px-4 font-medium text-gray-500">Customer</th>
            <th className="text-left py-3 px-4 font-medium text-gray-500">Type</th>
            <th className="text-right py-3 px-4 font-medium text-gray-500">Amount</th>
            <th className="text-left py-3 px-4 font-medium text-gray-500">Description</th>
            <th className="text-left py-3 px-4 font-medium text-gray-500">Date</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((txn) => (
            <tr key={txn.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
              <td className="py-3 px-4 font-medium text-navy-800">
                {txn.customer_name || `#${txn.customer_id}`}
              </td>
              <td className="py-3 px-4">
                <span className={txn.type === 'CREDIT' ? 'badge-credit' : 'badge-payment'}>
                  {txn.type}
                </span>
              </td>
              <td className={`py-3 px-4 text-right font-semibold ${
                txn.type === 'CREDIT' ? 'text-red-600' : 'text-emerald-600'
              }`}>
                {txn.type === 'CREDIT' ? '+' : '-'}{formatINR(txn.amount)}
              </td>
              <td className="py-3 px-4 text-gray-500 max-w-[200px] truncate">
                {txn.description || '-'}
              </td>
              <td className="py-3 px-4 text-gray-400 text-xs">
                {formatRelativeTime(txn.created_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
