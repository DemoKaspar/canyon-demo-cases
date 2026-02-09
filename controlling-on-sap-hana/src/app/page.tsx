'use client';

import { useState, useEffect } from 'react';
import { FilterParams, KPISummary, TrendPoint, CostCenterVariance, VendorVariance, DrilldownData, PriceVolumeVariance } from '@/lib/types';
import { calculatePriceVolumeVariance } from '@/lib/metrics';
import { KPICard } from '@/components/KPICard';
import { TrendChart } from '@/components/TrendChart';
import { VarianceChart } from '@/components/VarianceChart';
import { VendorTable } from '@/components/VendorTable';
import { PriceVolumeChart } from '@/components/PriceVolumeChart';
import { FilterControls } from '@/components/FilterControls';

export default function Dashboard() {
  const [filters, setFilters] = useState<FilterParams>({});
  const [selectedCostCenter, setSelectedCostCenter] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Data states
  const [kpiData, setKpiData] = useState<KPISummary | null>(null);
  const [trendData, setTrendData] = useState<TrendPoint[]>([]);
  const [costCenterData, setCostCenterData] = useState<CostCenterVariance[]>([]);
  const [vendorData, setVendorData] = useState<VendorVariance[]>([]);
  const [drilldownData, setDrilldownData] = useState<DrilldownData | null>(null);
  const [priceVolumeData, setPriceVolumeData] = useState<PriceVolumeVariance | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, [filters]);

  useEffect(() => {
    if (selectedCostCenter) {
      fetchDrilldownData(selectedCostCenter);
    } else {
      setDrilldownData(null);
    }
  }, [selectedCostCenter, filters]);

  const buildQueryString = (additionalParams?: Record<string, string>) => {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });
    
    if (additionalParams) {
      Object.entries(additionalParams).forEach(([key, value]) => {
        params.append(key, value);
      });
    }
    
    return params.toString();
  };

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const queryString = buildQueryString();
      
      // Fetch all data in parallel
      const [summaryRes, trendRes, costCenterRes, vendorRes] = await Promise.all([
        fetch(`/api/summary?${queryString}`),
        fetch(`/api/trend?${queryString}&group_by=day`),
        fetch(`/api/by-cost-center?${queryString}&limit=15`),
        fetch(`/api/top-vendors?${queryString}&limit=20`)
      ]);

      const [summaryData, trendResData, costCenterResData, vendorResData] = await Promise.all([
        summaryRes.json(),
        trendRes.json(),
        costCenterRes.json(),
        vendorRes.json()
      ]);

      setKpiData(summaryData.data);
      setTrendData(trendResData.data);
      setCostCenterData(costCenterResData.data);
      setVendorData(vendorResData.data);

      // Calculate price/volume variance from KPI data
      if (summaryData.data) {
        setPriceVolumeData({
          price_variance: summaryData.data.price_variance,
          volume_variance: summaryData.data.volume_variance,
          total_variance: summaryData.data.variance_eur
        });
      }

    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDrilldownData = async (costCenter: string) => {
    try {
      const queryString = buildQueryString({ cost_center: costCenter });
      const response = await fetch(`/api/drilldown?${queryString}`);
      const data = await response.json();
      setDrilldownData(data.data);
    } catch (error) {
      console.error('Failed to fetch drilldown data:', error);
    }
  };

  const handleCostCenterClick = (costCenter: string) => {
    setSelectedCostCenter(selectedCostCenter === costCenter ? null : costCenter);
  };

  const dataMode = process.env.NEXT_PUBLIC_DATA_MODE || 'mock';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                SAP HANA Controlling Dashboard
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Cost variance analysis and spend insights
              </p>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-500">
                Data Mode: <span className="font-medium text-gray-700">{dataMode.toUpperCase()}</span>
              </div>
              {selectedCostCenter && (
                <div className="text-sm text-blue-600 mt-1">
                  Drilling down: {selectedCostCenter}
                  <button 
                    onClick={() => setSelectedCostCenter(null)}
                    className="ml-2 text-blue-800 hover:text-blue-900"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Filters */}
        <FilterControls filters={filters} onFiltersChange={setFilters} />

        {/* KPI Row */}
        {kpiData && !isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <KPICard
              title="Actual Total"
              value={kpiData.actual_total}
              format="currency"
              trend="neutral"
            />
            <KPICard
              title="Plan Total"
              value={kpiData.plan_total}
              format="currency"
              trend="neutral"
            />
            <KPICard
              title="Variance (€)"
              value={kpiData.variance_eur}
              format="currency"
              trend="up"
              subtitle={kpiData.variance_eur > 0 ? "Over budget" : "Under budget"}
            />
            <KPICard
              title="Variance (%)"
              value={kpiData.variance_percent}
              format="percentage"
              trend="up"
            />
            <KPICard
              title="Price Impact"
              value={kpiData.price_variance}
              format="currency"
              trend="up"
              subtitle="Price change effect"
            />
          </div>
        )}

        {/* Loading state for KPIs */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg shadow p-6 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        )}

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Trend Chart */}
          <div className="lg:col-span-2">
            {trendData.length > 0 && !isLoading ? (
              <TrendChart
                data={trendData}
                title="Daily Trend: Actual vs Plan"
              />
            ) : isLoading ? (
              <div className="bg-white rounded-lg shadow p-6 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/3 mb-4"></div>
                <div className="h-80 bg-gray-200 rounded"></div>
              </div>
            ) : null}
          </div>

          {/* Price/Volume Chart */}
          {priceVolumeData && !isLoading && (
            <PriceVolumeChart
              data={priceVolumeData}
              title="Price vs Volume Impact"
            />
          )}
        </div>

        {/* Analysis Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cost Center Variance Chart */}
          {costCenterData.length > 0 && !isLoading ? (
            <VarianceChart
              data={costCenterData}
              title="Variance by Cost Center"
              onBarClick={handleCostCenterClick}
            />
          ) : isLoading ? (
            <div className="bg-white rounded-lg shadow p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-4"></div>
              <div className="h-80 bg-gray-200 rounded"></div>
            </div>
          ) : null}

          {/* Vendor Table */}
          <VendorTable
            data={selectedCostCenter && drilldownData ? drilldownData.vendors : vendorData}
            title={selectedCostCenter ? `Top Vendors - ${selectedCostCenter}` : "Top Vendors by Variance"}
            isLoading={isLoading}
          />
        </div>

        {/* Drilldown Data */}
        {selectedCostCenter && drilldownData && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Cost Center Analysis: {selectedCostCenter}
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Category breakdown */}
              <div>
                <h4 className="text-md font-medium text-gray-800 mb-3">Variance by Category</h4>
                <div className="space-y-2">
                  {drilldownData.categories.map((category, index) => (
                    <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                      <span className="font-medium">{category.category}</span>
                      <div className="text-right">
                        <div className={`font-medium ${category.variance_eur >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {new Intl.NumberFormat('de-DE', {
                            style: 'currency',
                            currency: 'EUR',
                            minimumFractionDigits: 0,
                          }).format(category.variance_eur)}
                        </div>
                        <div className="text-sm text-gray-500">
                          {category.variance_percent.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Summary stats */}
              <div>
                <h4 className="text-md font-medium text-gray-800 mb-3">Summary</h4>
                <div className="space-y-3">
                  <div className="p-3 bg-blue-50 rounded">
                    <div className="text-sm text-gray-600">Total Vendors</div>
                    <div className="text-lg font-semibold">{drilldownData.vendors.length}</div>
                  </div>
                  <div className="p-3 bg-green-50 rounded">
                    <div className="text-sm text-gray-600">Categories</div>
                    <div className="text-lg font-semibold">{drilldownData.categories.length}</div>
                  </div>
                  <div className="p-3 bg-orange-50 rounded">
                    <div className="text-sm text-gray-600">Largest Category Variance</div>
                    <div className="text-lg font-semibold">
                      {drilldownData.categories.length > 0 
                        ? drilldownData.categories[0].category
                        : 'N/A'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="bg-gray-100 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="text-center text-sm text-gray-600">
            <p>SAP HANA Controlling Dashboard • Demo Environment</p>
            <p className="mt-1">
              💡 <strong>Demo Features:</strong> Ad-hoc filtering • Cost center drilldown • Price vs volume analysis • Real-time variance tracking
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
