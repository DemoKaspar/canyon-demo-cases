import { NextRequest, NextResponse } from 'next/server';
import { createDataConnector } from '@/lib/hana';
import { calculateTrend } from '@/lib/metrics';
import { FilterParams, APIResponse, TrendPoint } from '@/lib/types';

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

    const groupBy = (searchParams.get('group_by') as 'day' | 'week') || 'day';

    const connector = createDataConnector();
    const data = await connector.queryRows(filters);
    const trend = calculateTrend(data, groupBy);

    const response: APIResponse<TrendPoint[]> = {
      data: trend,
      filters_applied: filters,
      record_count: data.length,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch trend data', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}