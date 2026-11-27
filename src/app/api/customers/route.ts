import { NextRequest, NextResponse } from 'next/server';
import { getAllCustomers, searchCustomers, createCustomer, findCustomerByName } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('search');
    const name = searchParams.get('name');

    if (name) {
      const customers = findCustomerByName(name);
      return NextResponse.json({ customers });
    }

    const customers = query ? searchCustomers(query) : getAllCustomers();
    return NextResponse.json({ customers });
  } catch (error) {
    console.error('Error fetching customers:', error);
    return NextResponse.json({ error: 'Failed to fetch customers' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, phone } = body;

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return NextResponse.json({ error: 'Valid customer name is required (min 2 characters)' }, { status: 400 });
    }

    // Check for duplicate names
    const existing = findCustomerByName(name.trim());
    if (existing.length > 0) {
      return NextResponse.json({
        error: 'Customer with similar name already exists',
        existingCustomers: existing,
        duplicate: true,
      }, { status: 409 });
    }

    const customer = createCustomer(name, phone || '');
    return NextResponse.json({ customer }, { status: 201 });
  } catch (error) {
    console.error('Error creating customer:', error);
    return NextResponse.json({ error: 'Failed to create customer' }, { status: 500 });
  }
}
