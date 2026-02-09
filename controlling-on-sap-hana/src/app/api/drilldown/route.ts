import { NextRequest, NextResponse } from 'next/server';
import { createDataConnector } from '@/lib/hana';
import { calculateDrilldown } from '@/lib/metrics';
import { FilterParams, APIResponse, DrilldownData } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const costCenter = searchParams.get('cost_center');

    if (!costCenter) {
      return NextResponse.json(
        { error: 'cost_center parameter is required' },
        { status: 400 }
      );
    }
    
    const filters: FilterParams = {
      from: searchParams.get('from') || undefined,
      to: searchParams.get('to') || undefined,
      vendor: searchParams.get('vendor') || undefined,
      category: searchParams.get('category') || undefined,
    };

    const connector = createDataConnector();
    const data = await connector.queryRows(filters);
    const drilldownData = calculateDrilldown(data, costCenter);

    const response: APIResponse<DrilldownData> = {
      data: drilldownData,
      filters_applied: { ...filters, cost_center: costCenter },
      record_count: data.filter(row => row.cost_center === costCenter).length,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch drilldown data', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}