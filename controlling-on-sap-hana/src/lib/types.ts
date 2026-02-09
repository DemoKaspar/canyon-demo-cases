export interface DataRow {
  date: string; // YYYY-MM-DD
  cost_center: string;
  vendor: string;
  category: string;
  actual_cost_eur: number;
  plan_cost_eur: number;
  actual_qty: number;
  plan_qty: number;
  actual_price_eur: number; // can be derived: actual_cost_eur/actual_qty
  plan_price_eur: number;   // can be derived: plan_cost_eur/plan_qty
}

export interface FilterParams {
  from?: string;
  to?: string;
  cost_center?: string;
  vendor?: string;
  category?: string;
}

export interface KPISummary {
  actual_total: number;
  plan_total: number;
  variance_eur: number;
  variance_percent: number;
  price_variance: number;
  volume_variance: number;
}

export interface TrendPoint {
  date: string;
  actual: number;
  plan: number;
}

export interface CostCenterVariance {
  cost_center: string;
  variance_eur: number;
  variance_percent: number;
  actual_total: number;
  plan_total: number;
}

export interface VendorVariance {
  vendor: string;
  cost_center?: string;
  variance_eur: number;
  variance_percent: number;
  actual_total: number;
  plan_total: number;
  price_variance: number;
  volume_variance: number;
}

export interface DrilldownData {
  vendors: VendorVariance[];
  categories: {
    category: string;
    variance_eur: number;
    variance_percent: number;
    actual_total: number;
    plan_total: number;
  }[];
}

export interface PriceVolumeVariance {
  price_variance: number;
  volume_variance: number;
  total_variance: number;
}

export interface APIResponse<T> {
  data: T;
  filters_applied: FilterParams;
  record_count: number;
}

export type DataMode = 'mock' | 'hana';

export interface HanaConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  schema: string;
}