'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { CostCenterVariance } from '@/lib/types';

interface VarianceChartProps {
  data: CostCenterVariance[];
  title: string;
  onBarClick?: (costCenter: string) => void;
  className?: string;
}

export function VarianceChart({ data, title, onBarClick, className = '' }: VarianceChartProps) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const getBarColor = (variance: number) => {
    if (variance > 0) return '#ef4444'; // Red for negative variance (actual > plan)
    if (variance < 0) return '#10b981'; // Green for positive variance (actual < plan)
    return '#6b7280'; // Gray for neutral
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border rounded shadow-lg">
          <p className="font-medium">{data.cost_center}</p>
          <p className="text-sm">
            <span className="text-gray-600">Variance: </span>
            <span style={{ color: getBarColor(data.variance_eur) }}>
              {formatCurrency(data.variance_eur)} ({data.variance_percent.toFixed(1)}%)
            </span>
          </p>
          <p className="text-sm text-gray-600">
            Actual: {formatCurrency(data.actual_total)}
          </p>
          <p className="text-sm text-gray-600">
            Plan: {formatCurrency(data.plan_total)}
          </p>
        </div>
      );
    }
    return null;
  };

  const handleBarClick = (data: any) => {
    if (onBarClick) {
      onBarClick(data.cost_center);
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow p-6 ${className}`}>
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart 
            data={data.slice(0, 10)} 
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis 
              dataKey="cost_center" 
              stroke="#666"
              fontSize={12}
              angle={-45}
              textAnchor="end"
              height={70}
            />
            <YAxis 
              tickFormatter={(value) => `€${(value / 1000).toFixed(0)}k`}
              stroke="#666"
              fontSize={12}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar 
              dataKey="variance_eur" 
              cursor={onBarClick ? 'pointer' : 'default'}
              onClick={handleBarClick}
            >
              {data.slice(0, 10).map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getBarColor(entry.variance_eur)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      {onBarClick && (
        <p className="text-sm text-gray-600 mt-2">
          💡 Click on a cost center bar to drill down
        </p>
      )}
    </div>
  );
}