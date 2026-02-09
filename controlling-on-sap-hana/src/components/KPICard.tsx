interface KPICardProps {
  title: string;
  value: number;
  format: 'currency' | 'percentage';
  trend?: 'up' | 'down' | 'neutral';
  subtitle?: string;
  className?: string;
}

export function KPICard({ title, value, format, trend, subtitle, className = '' }: KPICardProps) {
  const formatValue = (val: number) => {
    if (format === 'currency') {
      return new Intl.NumberFormat('de-DE', {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(val);
    } else {
      return `${val.toFixed(1)}%`;
    }
  };

  const getTrendColor = () => {
    if (!trend) return 'text-gray-900';
    if (trend === 'up') return value >= 0 ? 'text-green-600' : 'text-red-600';
    if (trend === 'down') return value <= 0 ? 'text-green-600' : 'text-red-600';
    return 'text-gray-900';
  };

  const getTrendIcon = () => {
    if (!trend || trend === 'neutral') return null;
    if (trend === 'up' && value >= 0) return '↗';
    if (trend === 'up' && value < 0) return '↘';
    if (trend === 'down' && value <= 0) return '↘';
    if (trend === 'down' && value > 0) return '↗';
    return null;
  };

  return (
    <div className={`bg-white rounded-lg shadow p-6 ${className}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className={`text-2xl font-bold ${getTrendColor()}`}>
            {formatValue(value)}
            {getTrendIcon() && <span className="ml-1 text-sm">{getTrendIcon()}</span>}
          </p>
          {subtitle && (
            <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
          )}
        </div>
      </div>
    </div>
  );
}