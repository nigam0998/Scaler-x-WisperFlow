'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  IndianRupee, Users, ArrowUpCircle, ArrowDownCircle,
  Mic, TrendingUp, AlertCircle, RefreshCcw,
} from 'lucide-react';
import { formatINR, formatRelativeTime } from '@/lib/utils';
import { TransactionRow } from '@/components/TransactionComponents';
import { CustomerBalanceBar } from '@/components/CustomerComponents';

interface DashboardData {
  totalOutstanding: number;
  totalCustomers: number;
  todayCredit: number;
  todayPayments: number;
  todayTransactions: number;
  recentTransactions: any[];
  topDebtors: any[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/dashboard');
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json);
    } catch {
      setError('Could not load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="card-padded text-center">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <p className="text-red-600 font-medium">{error}</p>
        <button onClick={fetchData} className="btn-primary mt-4">Retry</button>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Outstanding',
      value: formatINR(data.totalOutstanding),
      icon: IndianRupee,
      color: 'text-red-600',
      bg: 'bg-red-50',
      subtitle: 'All customers',
    },
    {
      title: 'Total Customers',
      value: data.totalCustomers.toString(),
      icon: Users,
      color: 'text-primary-600',
      bg: 'bg-primary-50',
      subtitle: 'Registered',
    },
    {
      title: "Today's Credit",
      value: formatINR(data.todayCredit),
      icon: ArrowUpCircle,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
      subtitle: `${data.todayTransactions} transactions today`,
    },
    {
      title: "Today's Payments",
      value: formatINR(data.todayPayments),
      icon: ArrowDownCircle,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      subtitle: 'Received today',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-header">Dashboard</h1>
          <p className="page-subheader">Your business at a glance</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={fetchData} className="btn-secondary flex items-center gap-2 text-sm">
            <RefreshCcw className="w-4 h-4" /> Refresh
          </button>
          <Link href="/voice" className="btn-primary flex items-center gap-2 text-sm">
            <Mic className="w-4 h-4" /> Voice Command
          </Link>
        </div>
      </div>

      {/* Demo notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-700 flex items-center gap-2">
        <AlertCircle className="w-4 h-4 flex-shrink-0" />
        <span>Sample demo data is loaded for demonstration. Create transactions via Voice Assistant to see live updates.</span>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.title} className="stat-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                  {stat.title}
                </span>
                <div className={`w-9 h-9 rounded-xl ${stat.bg} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${stat.color}`} />
                </div>
              </div>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-gray-400">{stat.subtitle}</p>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="card-padded">
        <h2 className="text-lg font-semibold text-navy-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Link
            href="/voice"
            className="flex flex-col items-center gap-2 p-4 rounded-xl bg-gradient-to-br from-primary-50 to-accent-50 border border-primary-100 hover:shadow-md transition-all"
          >
            <Mic className="w-6 h-6 text-primary-600" />
            <span className="text-xs font-medium text-primary-700">Voice Entry</span>
          </Link>
          <Link
            href="/customers"
            className="flex flex-col items-center gap-2 p-4 rounded-xl bg-gray-50 border border-gray-100 hover:shadow-md transition-all"
          >
            <Users className="w-6 h-6 text-gray-600" />
            <span className="text-xs font-medium text-gray-700">Customers</span>
          </Link>
          <Link
            href="/transactions"
            className="flex flex-col items-center gap-2 p-4 rounded-xl bg-gray-50 border border-gray-100 hover:shadow-md transition-all"
          >
            <ArrowUpCircle className="w-6 h-6 text-gray-600" />
            <span className="text-xs font-medium text-gray-700">Transactions</span>
          </Link>
          <Link
            href="/reports"
            className="flex flex-col items-center gap-2 p-4 rounded-xl bg-gray-50 border border-gray-100 hover:shadow-md transition-all"
          >
            <TrendingUp className="w-6 h-6 text-gray-600" />
            <span className="text-xs font-medium text-gray-700">Reports</span>
          </Link>
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <div className="card-padded">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-navy-900">Recent Transactions</h2>
            <Link href="/transactions" className="text-xs text-primary-600 hover:text-primary-700 font-medium">
              View All →
            </Link>
          </div>
          <div>
            {data.recentTransactions.length > 0 ? (
              data.recentTransactions.slice(0, 5).map((txn) => (
                <TransactionRow key={txn.id} txn={txn} />
              ))
            ) : (
              <p className="text-sm text-gray-400 text-center py-4">No transactions yet</p>
            )}
          </div>
        </div>

        {/* Top Debtors */}
        <div className="card-padded">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-navy-900">Customer Balances</h2>
            <Link href="/customers" className="text-xs text-primary-600 hover:text-primary-700 font-medium">
              View All →
            </Link>
          </div>
          <div>
            {data.topDebtors.length > 0 ? (
              data.topDebtors.map((customer) => (
                <CustomerBalanceBar key={customer.id} customer={customer} />
              ))
            ) : (
              <p className="text-sm text-gray-400 text-center py-4">No outstanding balances</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
