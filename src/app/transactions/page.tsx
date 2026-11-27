'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  ArrowLeftRight, Filter, Calendar, Loader2,
} from 'lucide-react';
import { TransactionTable } from '@/components/TransactionComponents';

interface Transaction {
  id: number;
  customer_id: number;
  type: 'CREDIT' | 'PAYMENT';
  amount: number;
  description: string;
  created_at: string;
  customer_name?: string;
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>('');
  const [filterDate, setFilterDate] = useState<string>('');

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterType) params.set('type', filterType);
      if (filterDate) params.set('date', filterDate);
      const res = await fetch(`/api/transactions?${params.toString()}`);
      const data = await res.json();
      setTransactions(data.transactions || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [filterType, filterDate]);

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="page-header flex items-center gap-2">
          <ArrowLeftRight className="w-7 h-7 text-primary-600" />
          Transactions
        </h1>
        <p className="page-subheader">All credit and payment records</p>
      </div>

      {/* Filters */}
      <div className="card-padded">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-500">Filters:</span>
          </div>
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            className="input-field py-2 text-sm w-40"
          >
            <option value="">All Types</option>
            <option value="CREDIT">Credit Only</option>
            <option value="PAYMENT">Payment Only</option>
          </select>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <input
              type="date"
              value={filterDate}
              onChange={e => setFilterDate(e.target.value)}
              className="input-field py-2 text-sm w-44"
            />
          </div>
          {(filterType || filterDate) && (
            <button
              onClick={() => { setFilterType(''); setFilterDate(''); }}
              className="text-xs text-primary-600 hover:text-primary-700 font-medium"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Transactions */}
      <div className="card-padded">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary-400" />
          </div>
        ) : (
          <TransactionTable transactions={transactions} />
        )}
      </div>
    </div>
  );
}
