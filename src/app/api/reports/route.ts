import { NextResponse } from 'next/server';
import { getReportData } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const report = getReportData();
    return NextResponse.json(report);
  } catch (error) {
    console.error('Error fetching report data:', error);
    return NextResponse.json({ error: 'Failed to fetch report data' }, { status: 500 });
  }
}
