import { NextRequest, NextResponse } from 'next/server';
import { createDataConnector } from '@/lib/hana';
import { calculateCostCenterVariance } from '@/lib/metrics';
import { FilterParams, APIResponse, CostCenterVariance } from '@/lib/types';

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
    const costCenterVariance = calculateCostCenterVariance(data).slice(0, limit);

    const response: APIResponse<CostCenterVariance[]> = {
      data: costCenterVariance,
      filters_applied: filters,
      record_count: data.length,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch cost center data', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}