import { NextRequest, NextResponse } from 'next/server';
import { createDataConnector } from '@/lib/hana';
import { getUniqueValues, getDateRange } from '@/lib/metrics';
import { FilterParams } from '@/lib/types';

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

    const filterOptions = {
      cost_centers: getUniqueValues(data, 'cost_center'),
      vendors: getUniqueValues(data, 'vendor'),
      categories: getUniqueValues(data, 'category'),
      date_range: getDateRange(data),
    };

    return NextResponse.json({
      data: filterOptions,
      filters_applied: filters,
      record_count: data.length,
    });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch filter options', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}