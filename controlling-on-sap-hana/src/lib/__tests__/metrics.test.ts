import {
  applyFilters,
  calculateKPIs,
  calculateTrend,
  calculateCostCenterVariance,
  calculateTopVendors,
  calculateDrilldown,
  calculatePriceVolumeVariance,
  getDateRange,
  getUniqueValues,
} from '../metrics';
import { DataRow, FilterParams } from '../types';

// Sample test data
const sampleData: DataRow[] = [
  {
    date: '2024-01-01',
    cost_center: 'CC-001',
    vendor: 'SAP SE',
    category: 'Software',
    actual_cost_eur: 1200,
    plan_cost_eur: 1000,
    actual_qty: 12,
    plan_qty: 10,
    actual_price_eur: 100,
    plan_price_eur: 100,
  },
  {
    date: '2024-01-02',
    cost_center: 'CC-002',
    vendor: 'Microsoft Corp',
    category: 'Software',
    actual_cost_eur: 800,
    plan_cost_eur: 900,
    actual_qty: 8,
    plan_qty: 9,
    actual_price_eur: 100,
    plan_price_eur: 100,
  },
  {
    date: '2024-01-03',
    cost_center: 'CC-001',
    vendor: 'Oracle Corp',
    category: 'Database',
    actual_cost_eur: 1500,
    plan_cost_eur: 1200,
    actual_qty: 10,
    plan_qty: 10,
    actual_price_eur: 150,
    plan_price_eur: 120,
  },
];

describe('applyFilters', () => {
  it('should return all data when no filters applied', () => {
    const filters: FilterParams = {};
    const result = applyFilters(sampleData, filters);
    expect(result).toHaveLength(3);
  });

  it('should filter by date range', () => {
    const filters: FilterParams = {
      from: '2024-01-02',
      to: '2024-01-02',
    };
    const result = applyFilters(sampleData, filters);
    expect(result).toHaveLength(1);
    expect(result[0].date).toBe('2024-01-02');
  });

  it('should filter by cost center', () => {
    const filters: FilterParams = {
      cost_center: 'CC-001',
    };
    const result = applyFilters(sampleData, filters);
    expect(result).toHaveLength(2);
    expect(result.every(row => row.cost_center === 'CC-001')).toBe(true);
  });

  it('should filter by vendor', () => {
    const filters: FilterParams = {
      vendor: 'SAP SE',
    };
    const result = applyFilters(sampleData, filters);
    expect(result).toHaveLength(1);
    expect(result[0].vendor).toBe('SAP SE');
  });

  it('should apply multiple filters', () => {
    const filters: FilterParams = {
      cost_center: 'CC-001',
      category: 'Software',
    };
    const result = applyFilters(sampleData, filters);
    expect(result).toHaveLength(1);
    expect(result[0].vendor).toBe('SAP SE');
  });
});

describe('calculateKPIs', () => {
  it('should calculate correct KPI values', () => {
    const result = calculateKPIs(sampleData);
    
    expect(result.actual_total).toBe(3500); // 1200 + 800 + 1500
    expect(result.plan_total).toBe(3100); // 1000 + 900 + 1200
    expect(result.variance_eur).toBe(400); // 3500 - 3100
    expect(result.variance_percent).toBeCloseTo(12.9, 1); // (400/3100) * 100
  });

  it('should calculate price and volume variance', () => {
    const result = calculateKPIs(sampleData);
    
    // Price variance calculations:
    // SAP: (100-100)*12 = 0
    // Microsoft: (100-100)*8 = 0  
    // Oracle: (150-120)*10 = 300
    expect(result.price_variance).toBe(300);
    
    // Volume variance calculations:
    // SAP: (12-10)*100 = 200
    // Microsoft: (8-9)*100 = -100
    // Oracle: (10-10)*120 = 0
    expect(result.volume_variance).toBe(100);
  });
});

describe('calculateTrend', () => {
  it('should group data by day correctly', () => {
    const result = calculateTrend(sampleData, 'day');
    
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({
      date: '2024-01-01',
      actual: 1200,
      plan: 1000,
    });
    expect(result[1]).toEqual({
      date: '2024-01-02',
      actual: 800,
      plan: 900,
    });
  });

  it('should handle empty data', () => {
    const result = calculateTrend([], 'day');
    expect(result).toHaveLength(0);
  });
});

describe('calculateCostCenterVariance', () => {
  it('should calculate variance by cost center', () => {
    const result = calculateCostCenterVariance(sampleData);
    
    expect(result).toHaveLength(2);
    
    // CC-001: actual = 2700, plan = 2200, variance = 500
    const cc001 = result.find(cc => cc.cost_center === 'CC-001');
    expect(cc001).toBeDefined();
    expect(cc001!.actual_total).toBe(2700);
    expect(cc001!.plan_total).toBe(2200);
    expect(cc001!.variance_eur).toBe(500);
    
    // CC-002: actual = 800, plan = 900, variance = -100
    const cc002 = result.find(cc => cc.cost_center === 'CC-002');
    expect(cc002).toBeDefined();
    expect(cc002!.variance_eur).toBe(-100);
  });

  it('should sort by absolute variance descending', () => {
    const result = calculateCostCenterVariance(sampleData);
    
    // CC-001 has |500| variance, CC-002 has |100| variance
    expect(result[0].cost_center).toBe('CC-001');
    expect(result[1].cost_center).toBe('CC-002');
  });
});

describe('calculateTopVendors', () => {
  it('should calculate vendor variance correctly', () => {
    const result = calculateTopVendors(sampleData, 10);
    
    expect(result).toHaveLength(3);
    
    // Oracle should have highest variance due to price increase
    const oracle = result.find(v => v.vendor === 'Oracle Corp');
    expect(oracle).toBeDefined();
    expect(oracle!.variance_eur).toBe(300); // 1500 - 1200
    expect(oracle!.price_variance).toBe(300); // (150-120)*10
    expect(oracle!.volume_variance).toBe(0); // (10-10)*120
  });

  it('should sort by absolute variance descending', () => {
    const result = calculateTopVendors(sampleData, 10);
    
    // Oracle has highest absolute variance
    expect(result[0].vendor).toBe('Oracle Corp');
  });

  it('should limit results correctly', () => {
    const result = calculateTopVendors(sampleData, 2);
    expect(result).toHaveLength(2);
  });
});

describe('calculateDrilldown', () => {
  it('should return vendors and categories for specific cost center', () => {
    const result = calculateDrilldown(sampleData, 'CC-001');
    
    expect(result.vendors).toHaveLength(2);
    expect(result.categories).toHaveLength(2);
    
    // Check vendors
    const sapVendor = result.vendors.find(v => v.vendor === 'SAP SE');
    const oracleVendor = result.vendors.find(v => v.vendor === 'Oracle Corp');
    expect(sapVendor).toBeDefined();
    expect(oracleVendor).toBeDefined();
    expect(sapVendor!.cost_center).toBe('CC-001');
    
    // Check categories
    const softwareCategory = result.categories.find(c => c.category === 'Software');
    const databaseCategory = result.categories.find(c => c.category === 'Database');
    expect(softwareCategory).toBeDefined();
    expect(databaseCategory).toBeDefined();
  });

  it('should return empty arrays for non-existent cost center', () => {
    const result = calculateDrilldown(sampleData, 'CC-999');
    
    expect(result.vendors).toHaveLength(0);
    expect(result.categories).toHaveLength(0);
  });
});

describe('calculatePriceVolumeVariance', () => {
  it('should calculate price and volume variance correctly', () => {
    const result = calculatePriceVolumeVariance(sampleData);
    
    expect(result.price_variance).toBe(300);
    expect(result.volume_variance).toBe(100);
    expect(result.total_variance).toBe(400);
  });
});

describe('getDateRange', () => {
  it('should return correct date range', () => {
    const result = getDateRange(sampleData);
    
    expect(result.min).toBe('2024-01-01');
    expect(result.max).toBe('2024-01-03');
  });

  it('should handle empty data', () => {
    const result = getDateRange([]);
    expect(result.min).toBe(result.max); // Should be today's date
  });
});

describe('getUniqueValues', () => {
  it('should return unique cost centers', () => {
    const result = getUniqueValues(sampleData, 'cost_center');
    
    expect(result).toEqual(['CC-001', 'CC-002']);
  });

  it('should return unique vendors', () => {
    const result = getUniqueValues(sampleData, 'vendor');
    
    expect(result).toEqual(['Microsoft Corp', 'Oracle Corp', 'SAP SE']);
  });

  it('should return sorted results', () => {
    const result = getUniqueValues(sampleData, 'vendor');
    
    // Should be alphabetically sorted
    expect(result[0]).toBe('Microsoft Corp');
    expect(result[1]).toBe('Oracle Corp');
    expect(result[2]).toBe('SAP SE');
  });
});