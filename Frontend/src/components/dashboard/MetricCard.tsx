import { LucideIcon } from "lucide-react";
import { Card } from "../ui/card";

interface MetricCardProps {
  title: string;
  value: string;
  change?: string;
  icon: LucideIcon;
  iconColor?: string;
  trend?: 'up' | 'down' | 'neutral';
}

export function MetricCard({ title, value, change, icon: Icon, iconColor = "#2E7D32", trend = 'neutral' }: MetricCardProps) {
  const getTrendColor = () => {
    if (trend === 'up') return 'text-green-600';
    if (trend === 'down') return 'text-red-600';
    return 'text-gray-600';
  };

  return (
    <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs md:text-sm text-gray-600 mb-1">{title}</p>
          <h3 className="text-gray-900 mb-2 truncate">{value}</h3>
          {change && (
            <p className={`text-xs ${getTrendColor()}`}>
              {change}
            </p>
          )}
        </div>
        <div 
          className="w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center flex-shrink-0 ml-2"
          style={{ backgroundColor: `${iconColor}15` }}
        >
          <Icon className="w-5 h-5 md:w-6 md:h-6" style={{ color: iconColor }} />
        </div>
      </div>
    </Card>
  );
}