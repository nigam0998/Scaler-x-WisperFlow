'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Users, Plus, Search, X, Phone, User,
  ArrowUpCircle, ArrowDownCircle, ChevronLeft,
  Edit2, Save, Loader2,
} from 'lucide-react';
import { formatINR, formatDate, formatRelativeTime } from '@/lib/utils';
import { TransactionRow } from '@/components/TransactionComponents';

interface Customer {
  id: number;
  name: string;
  phone: string;
  balance: number;
  created_at: string;
}

interface Transaction {
  id: number;
  customer_id: number;
  type: 'CREDIT' | 'PAYMENT';
  amount: number;
  description: string;
  created_at: string;
  customer_name?: string;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [addError, setAddError] = useState('');
  const [addLoading, setAddLoading] = useState(false);

  // Detail view
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerTxns, setCustomerTxns] = useState<Transaction[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      const url = search ? `/api/customers?search=${encodeURIComponent(search)}` : '/api/customers';
      const res = await fetch(url);
      const data = await res.json();
      setCustomers(data.customers || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  const fetchCustomerDetail = async (id: number) => {
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/customers/${id}`);
      const data = await res.json();
      setSelectedCustomer(data.customer);
      setCustomerTxns(data.transactions || []);
      setEditName(data.customer.name);
      setEditPhone(data.customer.phone || '');
    } catch {
      // silent
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || newName.trim().length < 2) {
      setAddError('Name must be at least 2 characters');
      return;
    }
    setAddLoading(true);
    setAddError('');
    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim(), phone: newPhone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddError(data.error || 'Failed to add customer');
      } else {
        setShowAdd(false);
        setNewName('');
        setNewPhone('');
        fetchCustomers();
      }
    } catch {
      setAddError('Network error');
    } finally {
      setAddLoading(false);
    }
  };

  const handleEdit = async () => {
    if (!selectedCustomer || !editName.trim()) return;
    try {
      const res = await fetch(`/api/customers/${selectedCustomer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName.trim(), phone: editPhone.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedCustomer(data.customer);
        setEditing(false);
        fetchCustomers();
      }
    } catch {
      // silent
    }
  };

  // Detail view
  if (selectedCustomer) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => { setSelectedCustomer(null); setEditing(false); }}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-navy-800 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Customers
        </button>

        <div className="card-padded">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary-50 flex items-center justify-center">
                <User className="w-7 h-7 text-primary-600" />
              </div>
              <div>
                {editing ? (
                  <div className="space-y-2">
                    <input
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      className="input-field py-2 text-lg font-bold"
                    />
                    <input
                      value={editPhone}
                      onChange={e => setEditPhone(e.target.value)}
                      className="input-field py-1.5 text-sm"
                      placeholder="Phone number"
                    />
                    <div className="flex gap-2">
                      <button onClick={handleEdit} className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1">
                        <Save className="w-3 h-3" /> Save
                      </button>
                      <button onClick={() => setEditing(false)} className="btn-secondary text-xs py-1.5 px-3">
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <h2 className="text-xl font-bold text-navy-900">{selectedCustomer.name}</h2>
                    {selectedCustomer.phone && (
                      <p className="text-sm text-gray-400 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" /> {selectedCustomer.phone}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      Customer since {formatDate(selectedCustomer.created_at)}
                    </p>
                  </>
                )}
              </div>
            </div>
            <div className="text-right">
              <p className={`text-2xl font-bold ${selectedCustomer.balance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                {formatINR(selectedCustomer.balance)}
              </p>
              <p className="text-xs text-gray-400">
                {selectedCustomer.balance > 0 ? 'Outstanding' : 'All Clear'}
              </p>
              {!editing && (
                <button
                  onClick={() => setEditing(true)}
                  className="mt-2 text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1 ml-auto"
                >
                  <Edit2 className="w-3 h-3" /> Edit
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="card-padded">
          <h3 className="text-lg font-semibold text-navy-900 mb-4">Transaction History</h3>
          {customerTxns.length > 0 ? (
            customerTxns.map(txn => <TransactionRow key={txn.id} txn={txn} />)
          ) : (
            <p className="text-sm text-gray-400 text-center py-6">No transactions yet</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-header flex items-center gap-2">
            <Users className="w-7 h-7 text-primary-600" />
            Customers
          </h1>
          <p className="page-subheader">{customers.length} customer{customers.length !== 1 ? 's' : ''} registered</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Add Customer
        </button>
      </div>

      {/* Add Customer Modal */}
      {showAdd && (
        <div className="card-padded border-primary-200">
          <h3 className="font-semibold text-navy-900 mb-3">Add New Customer</h3>
          <form onSubmit={handleAdd} className="space-y-3">
            <input
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="Customer name *"
              className="input-field"
              autoFocus
            />
            <input
              value={newPhone}
              onChange={e => setNewPhone(e.target.value)}
              placeholder="Phone number (optional)"
              className="input-field"
            />
            {addError && <p className="text-sm text-red-500">{addError}</p>}
            <div className="flex gap-2">
              <button type="submit" disabled={addLoading} className="btn-primary text-sm flex items-center gap-2">
                {addLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Add Customer
              </button>
              <button type="button" onClick={() => { setShowAdd(false); setAddError(''); }} className="btn-secondary text-sm">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search customers..."
          className="input-field pl-11"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-4 top-1/2 -translate-y-1/2"
          >
            <X className="w-4 h-4 text-gray-400" />
          </button>
        )}
      </div>

      {/* Customer List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary-400" />
        </div>
      ) : customers.length === 0 ? (
        <div className="card-padded text-center py-12">
          <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">
            {search ? 'No customers match your search' : 'No customers yet. Add your first customer!'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {customers.map(customer => (
            <div
              key={customer.id}
              onClick={() => fetchCustomerDetail(customer.id)}
              className="card-padded cursor-pointer hover:border-primary-200 hover:shadow-md transition-all duration-200"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center">
                    <span className="text-sm font-bold text-primary-600">
                      {customer.name.charAt(0).toUpperCase()}
                    </span>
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
          ))}
        </div>
      )}
    </div>
  );
}
