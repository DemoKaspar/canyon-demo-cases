import { DataRow, FilterParams, KPISummary, TrendPoint, CostCenterVariance, VendorVariance, DrilldownData, PriceVolumeVariance } from './types';

export function applyFilters(data: DataRow[], filters: FilterParams): DataRow[] {
  return data.filter(row => {
    if (filters.from && row.date < filters.from) return false;
    if (filters.to && row.date > filters.to) return false;
    if (filters.cost_center && row.cost_center !== filters.cost_center) return false;
    if (filters.vendor && row.vendor !== filters.vendor) return false;
    if (filters.category && row.category !== filters.category) return false;
    return true;
  });
}

export function calculateKPIs(data: DataRow[]): KPISummary {
  const actualTotal = data.reduce((sum, row) => sum + row.actual_cost_eur, 0);
  const planTotal = data.reduce((sum, row) => sum + row.plan_cost_eur, 0);
  const varianceEur = actualTotal - planTotal;
  const variancePercent = planTotal !== 0 ? (varianceEur / planTotal) * 100 : 0;

  // Price/Volume variance calculation
  let priceVariance = 0;
  let volumeVariance = 0;

  for (const row of data) {
    // Volume variance = (ActualQty - PlanQty) * PlanPrice
    volumeVariance += (row.actual_qty - row.plan_qty) * row.plan_price_eur;
    
    // Price variance = (ActualPrice - PlanPrice) * ActualQty
    priceVariance += (row.actual_price_eur - row.plan_price_eur) * row.actual_qty;
  }

  return {
    actual_total: Math.round(actualTotal * 100) / 100,
    plan_total: Math.round(planTotal * 100) / 100,
    variance_eur: Math.round(varianceEur * 100) / 100,
    variance_percent: Math.round(variancePercent * 100) / 100,
    price_variance: Math.round(priceVariance * 100) / 100,
    volume_variance: Math.round(volumeVariance * 100) / 100,
  };
}

export function calculateTrend(data: DataRow[], groupBy: 'day' | 'week' = 'day'): TrendPoint[] {
  const grouped = new Map<string, { actual: number; plan: number }>();

  for (const row of data) {
    let key = row.date;
    
    if (groupBy === 'week') {
      const date = new Date(row.date);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay() + 1); // Monday
      key = weekStart.toISOString().split('T')[0];
    }

    if (!grouped.has(key)) {
      grouped.set(key, { actual: 0, plan: 0 });
    }

    const group = grouped.get(key)!;
    group.actual += row.actual_cost_eur;
    group.plan += row.plan_cost_eur;
  }

  return Array.from(grouped.entries())
    .map(([date, values]) => ({
      date,
      actual: Math.round(values.actual * 100) / 100,
      plan: Math.round(values.plan * 100) / 100,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function calculateCostCenterVariance(data: DataRow[]): CostCenterVariance[] {
  const grouped = new Map<string, { actual: number; plan: number }>();

  for (const row of data) {
    if (!grouped.has(row.cost_center)) {
      grouped.set(row.cost_center, { actual: 0, plan: 0 });
    }

    const group = grouped.get(row.cost_center)!;
    group.actual += row.actual_cost_eur;
    group.plan += row.plan_cost_eur;
  }

  return Array.from(grouped.entries())
    .map(([costCenter, values]) => {
      const varianceEur = values.actual - values.plan;
      const variancePercent = values.plan !== 0 ? (varianceEur / values.plan) * 100 : 0;

      return {
        cost_center: costCenter,
        variance_eur: Math.round(varianceEur * 100) / 100,
        variance_percent: Math.round(variancePercent * 100) / 100,
        actual_total: Math.round(values.actual * 100) / 100,
        plan_total: Math.round(values.plan * 100) / 100,
      };
    })
    .sort((a, b) => Math.abs(b.variance_eur) - Math.abs(a.variance_eur));
}

export function calculateTopVendors(data: DataRow[], limit = 20): VendorVariance[] {
  const grouped = new Map<string, { 
    actual: number; 
    plan: number; 
    actualQty: number; 
    planQty: number; 
    actualPrice: number; 
    planPrice: number; 
    count: number 
  }>();

  for (const row of data) {
    if (!grouped.has(row.vendor)) {
      grouped.set(row.vendor, { 
        actual: 0, 
        plan: 0, 
        actualQty: 0, 
        planQty: 0, 
        actualPrice: 0, 
        planPrice: 0, 
        count: 0 
      });
    }

    const group = grouped.get(row.vendor)!;
    group.actual += row.actual_cost_eur;
    group.plan += row.plan_cost_eur;
    group.actualQty += row.actual_qty;
    group.planQty += row.plan_qty;
    group.actualPrice += row.actual_price_eur * row.actual_qty; // weighted by quantity
    group.planPrice += row.plan_price_eur * row.plan_qty;
    group.count += 1;
  }

  return Array.from(grouped.entries())
    .map(([vendor, values]) => {
      const varianceEur = values.actual - values.plan;
      const variancePercent = values.plan !== 0 ? (varianceEur / values.plan) * 100 : 0;
      
      // Calculate weighted average prices
      const avgActualPrice = values.actualQty > 0 ? values.actualPrice / values.actualQty : 0;
      const avgPlanPrice = values.planQty > 0 ? values.planPrice / values.planQty : 0;
      
      // Price/Volume variance for this vendor
      const volumeVariance = (values.actualQty - values.planQty) * avgPlanPrice;
      const priceVariance = (avgActualPrice - avgPlanPrice) * values.actualQty;

      return {
        vendor,
        variance_eur: Math.round(varianceEur * 100) / 100,
        variance_percent: Math.round(variancePercent * 100) / 100,
        actual_total: Math.round(values.actual * 100) / 100,
        plan_total: Math.round(values.plan * 100) / 100,
        price_variance: Math.round(priceVariance * 100) / 100,
        volume_variance: Math.round(volumeVariance * 100) / 100,
      };
    })
    .sort((a, b) => Math.abs(b.variance_eur) - Math.abs(a.variance_eur))
    .slice(0, limit);
}

export function calculateDrilldown(data: DataRow[], costCenter: string): DrilldownData {
  const costCenterData = data.filter(row => row.cost_center === costCenter);

  const vendors = calculateTopVendors(costCenterData, 10).map(v => ({
    ...v,
    cost_center: costCenter,
  }));

  // Calculate category variance for this cost center
  const categoryGrouped = new Map<string, { actual: number; plan: number }>();
  
  for (const row of costCenterData) {
    if (!categoryGrouped.has(row.category)) {
      categoryGrouped.set(row.category, { actual: 0, plan: 0 });
    }

    const group = categoryGrouped.get(row.category)!;
    group.actual += row.actual_cost_eur;
    group.plan += row.plan_cost_eur;
  }

  const categories = Array.from(categoryGrouped.entries())
    .map(([category, values]) => {
      const varianceEur = values.actual - values.plan;
      const variancePercent = values.plan !== 0 ? (varianceEur / values.plan) * 100 : 0;

      return {
        category,
        variance_eur: Math.round(varianceEur * 100) / 100,
        variance_percent: Math.round(variancePercent * 100) / 100,
        actual_total: Math.round(values.actual * 100) / 100,
        plan_total: Math.round(values.plan * 100) / 100,
      };
    })
    .sort((a, b) => Math.abs(b.variance_eur) - Math.abs(a.variance_eur));

  return { vendors, categories };
}

export function calculatePriceVolumeVariance(data: DataRow[]): PriceVolumeVariance {
  let priceVariance = 0;
  let volumeVariance = 0;

  for (const row of data) {
    // Volume variance = (ActualQty - PlanQty) * PlanPrice
    volumeVariance += (row.actual_qty - row.plan_qty) * row.plan_price_eur;
    
    // Price variance = (ActualPrice - PlanPrice) * ActualQty
    priceVariance += (row.actual_price_eur - row.plan_price_eur) * row.actual_qty;
  }

  const totalVariance = priceVariance + volumeVariance;

  return {
    price_variance: Math.round(priceVariance * 100) / 100,
    volume_variance: Math.round(volumeVariance * 100) / 100,
    total_variance: Math.round(totalVariance * 100) / 100,
  };
}

export function getDateRange(data: DataRow[]): { min: string; max: string } {
  if (data.length === 0) {
    const today = new Date().toISOString().split('T')[0];
    return { min: today, max: today };
  }

  const dates = data.map(row => row.date).sort();
  return {
    min: dates[0],
    max: dates[dates.length - 1],
  };
}

export function getUniqueValues(data: DataRow[], field: keyof DataRow): string[] {
  const values = new Set<string>();
  for (const row of data) {
    const value = row[field];
    if (typeof value === 'string') {
      values.add(value);
    }
  }
  return Array.from(values).sort();
}