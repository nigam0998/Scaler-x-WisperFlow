import { NextRequest, NextResponse } from 'next/server';
import { createTransaction, getTransactions, getCustomerById } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || undefined;
    const date = searchParams.get('date') || undefined;
    const customerId = searchParams.get('customerId');
    const limit = searchParams.get('limit');

    const transactions = getTransactions({
      type,
      date,
      customerId: customerId ? parseInt(customerId) : undefined,
      limit: limit ? parseInt(limit) : undefined,
    });

    return NextResponse.json({ transactions });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerId, type, amount, description } = body;

    // Validate customer ID
    if (!customerId || typeof customerId !== 'number' || customerId <= 0) {
      return NextResponse.json({ error: 'Valid customer ID is required' }, { status: 400 });
    }

    // Validate type
    if (!type || (type !== 'CREDIT' && type !== 'PAYMENT')) {
      return NextResponse.json({ error: 'Transaction type must be CREDIT or PAYMENT' }, { status: 400 });
    }

    // Validate amount
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json({ error: 'Amount must be a positive number' }, { status: 400 });
    }

    // Check customer exists
    const customer = getCustomerById(customerId);
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Check for overpayment
    if (type === 'PAYMENT' && amount > customer.balance) {
      return NextResponse.json({
        error: `Payment of ₹${amount} exceeds outstanding balance of ₹${customer.balance}`,
        warning: 'overpayment',
        currentBalance: customer.balance,
      }, { status: 400 });
    }

    const transaction = createTransaction(customerId, type, amount, description || '');
    const updatedCustomer = getCustomerById(customerId);

    return NextResponse.json({
      transaction,
      customer: updatedCustomer,
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating transaction:', error);
    return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 });
  }
}
