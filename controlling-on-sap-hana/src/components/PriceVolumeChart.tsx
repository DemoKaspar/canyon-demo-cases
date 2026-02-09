'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { PriceVolumeVariance } from '@/lib/types';

interface PriceVolumeChartProps {
  data: PriceVolumeVariance;
  title: string;
  className?: string;
}

export function PriceVolumeChart({ data, title, className = '' }: PriceVolumeChartProps) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const chartData = [
    {
      name: 'Price Impact',
      value: data.price_variance,
      type: 'price'
    },
    {
      name: 'Volume Impact',
      value: data.volume_variance,
      type: 'volume'
    }
  ];

  const getBarColor = (value: number, type: string) => {
    if (type === 'price') {
      return value >= 0 ? '#ef4444' : '#10b981'; // Red for price increases, green for decreases
    } else {
      return value >= 0 ? '#3b82f6' : '#f59e0b'; // Blue for volume increases, orange for decreases
    }
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border rounded shadow-lg">
          <p className="font-medium">{data.name}</p>
          <p className="text-sm">
            Impact: <span style={{ color: getBarColor(data.value, data.type) }}>
              {formatCurrency(data.value)}
            </span>
          </p>
          <p className="text-xs text-gray-600 mt-1">
            {data.type === 'price' 
              ? 'Change in unit prices × actual quantities'
              : 'Change in quantities × planned unit prices'
            }
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className={`bg-white rounded-lg shadow p-6 ${className}`}>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <div className="mb-4 text-sm text-gray-600">
        <p className="mb-1">
          <span className="font-medium">Total Variance:</span> {formatCurrency(data.total_variance)}
        </p>
        <p className="text-xs">
          Price variance: (Actual Price - Plan Price) × Actual Qty<br />
          Volume variance: (Actual Qty - Plan Qty) × Plan Price
        </p>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis 
              dataKey="name" 
              stroke="#666"
              fontSize={12}
            />
            <YAxis 
              tickFormatter={(value) => `€${(value / 1000).toFixed(0)}k`}
              stroke="#666"
              fontSize={12}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="value">
              {chartData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={getBarColor(entry.value, entry.type)} 
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
        <div className="text-center">
          <div className="text-xs text-gray-500">Price Impact</div>
          <div className={`font-medium ${data.price_variance >= 0 ? 'text-red-600' : 'text-green-600'}`}>
            {formatCurrency(data.price_variance)}
          </div>
        </div>
        <div className="text-center">
          <div className="text-xs text-gray-500">Volume Impact</div>
          <div className={`font-medium ${data.volume_variance >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
            {formatCurrency(data.volume_variance)}
          </div>
        </div>
      </div>
    </div>
  );
}