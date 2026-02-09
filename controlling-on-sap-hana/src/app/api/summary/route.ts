import { NextRequest, NextResponse } from 'next/server';
import { createDataConnector } from '@/lib/hana';
import { calculateKPIs } from '@/lib/metrics';
import { FilterParams, APIResponse, KPISummary } from '@/lib/types';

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

    const connector = createDataConnector();
    const data = await connector.queryRows(filters);
    const kpis = calculateKPIs(data);

    const response: APIResponse<KPISummary> = {
      data: kpis,
      filters_applied: filters,
      record_count: data.length,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch summary data', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}