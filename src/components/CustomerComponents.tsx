'use client';

import { formatINR } from '@/lib/utils';
import { User, Phone, IndianRupee } from 'lucide-react';

interface Customer {
  id: number;
  name: string;
  phone: string;
  balance: number;
  created_at: string;
}

export function CustomerCard({
  customer,
  onClick,
}: {
  customer: Customer;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`card-padded cursor-pointer hover:border-primary-200 transition-all duration-200 ${
        onClick ? 'hover:shadow-md' : ''
      }`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center">
            <User className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <h3 className="font-semibold text-navy-800">{customer.name}</h3>
            {customer.phone && (
              <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                <Phone className="w-3 h-3" />
                {customer.phone}
              </p>
            )}
          </div>
        </div>
        <div className="text-right">
          <p className={`text-sm font-bold ${customer.balance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
            {formatINR(customer.balance)}
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">
            {customer.balance > 0 ? 'Outstanding' : 'Clear'}
          </p>
        </div>
      </div>
    </div>
  );
}

export function CustomerBalanceBar({ customer }: { customer: Customer }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
          <span className="text-xs font-semibold text-gray-500">
            {customer.name.charAt(0).toUpperCase()}
          </span>
        </div>
        <span className="text-sm font-medium text-navy-800">{customer.name}</span>
      </div>
      <span className={`text-sm font-semibold ${customer.balance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
        {formatINR(customer.balance)}
      </span>
    </div>
  );
}
