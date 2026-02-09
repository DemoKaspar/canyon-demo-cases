import { NextRequest, NextResponse } from 'next/server';
import { createDataConnector } from '@/lib/hana';
import { calculateTopVendors } from '@/lib/metrics';
import { FilterParams, APIResponse, VendorVariance } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    
    const filters: FilterParams = {
      from: searchParams.get('from') || undefined,
      to: searchParams.get('to') || undefined,
      cost_center: searchParams.get('cost_center') || undefined,
      vendor: searchParams.get('vendor') || undefined,
      category: searchParams.get('category') || undefined,
    };

    const limit = parseInt(searchParams.get('limit') || '20');

    const connector = createDataConnector();
    const data = await connector.queryRows(filters);
    const topVendors = calculateTopVendors(data, limit);

    const response: APIResponse<VendorVariance[]> = {
      data: topVendors,
      filters_applied: filters,
      record_count: data.length,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch top vendors data', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}