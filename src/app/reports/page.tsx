'use client';

import { useEffect, useState } from 'react';
import {
  BarChart3, IndianRupee, Users, ArrowUpCircle,
  ArrowDownCircle, Loader2, AlertCircle,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { CustomerBalanceBar } from '@/components/CustomerComponents';
import { TransactionRow } from '@/components/TransactionComponents';

interface ReportData {
  totalOutstanding: number;
  totalCustomers: number;
  todayCredit: number;
  todayPayments: number;
  todayTransactions: number;
  totalTransactions: number;
  totalCredit: number;
  totalPaymentsReceived: number;
  recentTransactions: any[];
  allCustomerBalances: any[];
  dailyBreakdown: { date: string; label: string; credit: number; payment: number }[];
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/reports');
        const json = await res.json();
        setData(json);
      } catch {} finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-primary-400" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card-padded text-center py-12">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <p className="text-red-600">Could not load report data</p>
      </div>
    );
  }

  const summaryCards = [
    { label: 'Total Outstanding', value: formatINR(data.totalOutstanding), icon: IndianRupee, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'All-Time Credit', value: formatINR(data.totalCredit), icon: ArrowUpCircle, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'All-Time Payments', value: formatINR(data.totalPaymentsReceived), icon: ArrowDownCircle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Total Transactions', value: data.totalTransactions.toString(), icon: BarChart3, color: 'text-primary-600', bg: 'bg-primary-50' },
  ];

  const maxDaily = Math.max(
    ...data.dailyBreakdown.map(d => Math.max(d.credit, d.payment)),
    1
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-header flex items-center gap-2">
          <BarChart3 className="w-7 h-7 text-primary-600" />
          Business Reports
        </h1>
        <p className="page-subheader">Financial overview from your database</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map(card => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="stat-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">{card.label}</span>
                <div className={`w-9 h-9 rounded-xl ${card.bg} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${card.color}`} />
                </div>
              </div>
              <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Today's Summary */}
      <div className="card-padded">
        <h2 className="text-lg font-semibold text-navy-900 mb-4">Today&apos;s Summary</h2>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-orange-600">{formatINR(data.todayCredit)}</p>
            <p className="text-xs text-gray-500 mt-1">Credit Given</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-emerald-600">{formatINR(data.todayPayments)}</p>
            <p className="text-xs text-gray-500 mt-1">Payments Received</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-primary-600">{data.todayTransactions}</p>
            <p className="text-xs text-gray-500 mt-1">Transactions</p>
          </div>
        </div>
      </div>

      {/* 7-Day Chart (CSS bar chart) */}
      <div className="card-padded">
        <h2 className="text-lg font-semibold text-navy-900 mb-4">Last 7 Days</h2>
        <div className="flex items-end gap-3 h-40">
          {data.dailyBreakdown.map((day) => (
            <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full flex gap-0.5 items-end justify-center h-28">
                <div
                  className="w-3 bg-red-400 rounded-t"
                  style={{ height: `${(day.credit / maxDaily) * 100}%`, minHeight: day.credit > 0 ? '4px' : '0' }}
                  title={`Credit: ${formatINR(day.credit)}`}
                />
                <div
                  className="w-3 bg-emerald-400 rounded-t"
                  style={{ height: `${(day.payment / maxDaily) * 100}%`, minHeight: day.payment > 0 ? '4px' : '0' }}
                  title={`Payment: ${formatINR(day.payment)}`}
                />
              </div>
              <span className="text-[10px] text-gray-400 text-center leading-tight">{day.label}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-center gap-6 mt-3">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 bg-red-400 rounded" />
            <span className="text-xs text-gray-500">Credit</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 bg-emerald-400 rounded" />
            <span className="text-xs text-gray-500">Payment</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Customer Balances */}
        <div className="card-padded">
          <h2 className="text-lg font-semibold text-navy-900 mb-4">All Customer Balances</h2>
          <div className="max-h-80 overflow-y-auto">
            {data.allCustomerBalances.map(c => (
              <CustomerBalanceBar key={c.id} customer={c} />
            ))}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="card-padded">
          <h2 className="text-lg font-semibold text-navy-900 mb-4">Recent Transactions</h2>
          <div className="max-h-80 overflow-y-auto">
            {data.recentTransactions.slice(0, 10).map(txn => (
              <TransactionRow key={txn.id} txn={txn} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
