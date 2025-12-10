import { BarChart3, Download, Calendar, TrendingUp } from "lucide-react";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useEffect, useState } from "react";
import { useDashboard } from "../../hooks/useApi";
import { reportsAPI } from "../../services/api";

const defaultMonthlyData = [
  { month: 'Jan', revenue: 12500, expenses: 8200, sessions: 45 },
  { month: 'Feb', revenue: 15200, expenses: 9100, sessions: 58 },
  { month: 'Mar', revenue: 18900, expenses: 10500, sessions: 72 },
  { month: 'Apr', revenue: 16700, expenses: 9800, sessions: 64 },
  { month: 'May', revenue: 21300, expenses: 11200, sessions: 81 },
  { month: 'Jun', revenue: 24500, expenses: 12400, sessions: 94 },
];

const defaultSessionsByEvent = [
  { event: 'Orientation', sessions: 124 },
  { event: 'Tech Seminar', sessions: 89 },
  { event: 'Workshop', sessions: 156 },
  { event: 'Year-End Party', sessions: 203 },
  { event: 'General', sessions: 342 },
];

export function ReportsPage() {
  const { dashboardData, loading: dashboardLoading, error: dashboardError } = useDashboard();

  const [monthlyData, setMonthlyData] = useState<any[]>(defaultMonthlyData);
  const [sessionsByEvent, setSessionsByEvent] = useState<any[]>(defaultSessionsByEvent);

  useEffect(() => {
    let mounted = true;

    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

    const buildCombined = (rev: any[], exp: any[]) => {
      const revMap: Record<string, number> = {};
      rev.forEach((r: any) => { revMap[`${r.year}-${r.month}`] = Number(r.revenue || r.total || 0); });
      const expMap: Record<string, number> = {};
      exp.forEach((e: any) => { expMap[`${e.year}-${e.month}`] = Number(e.expenses || e.total || 0); });

      const keys = Object.keys({...revMap, ...expMap}).slice(0,6);
      if (keys.length === 0) return [];

      const combined: any[] = [];
      keys.forEach((k) => {
        const [year, month] = k.split('-');
        const monthIndex = Number(month) - 1;
        combined.push({
          month: monthNames[monthIndex] ?? month,
          revenue: revMap[k] ?? 0,
          expenses: expMap[k] ?? 0,
          sessions: 0,
        });
      });

      return combined.reverse();
    };

    // If dashboard already provided monthly series, use it (avoids extra request)
    if (dashboardData && (Array.isArray(dashboardData.monthlyRevenue) || Array.isArray(dashboardData.monthlyExpenses))) {
      const rev = Array.isArray(dashboardData.monthlyRevenue) ? dashboardData.monthlyRevenue : [];
      const exp = Array.isArray(dashboardData.monthlyExpenses) ? dashboardData.monthlyExpenses : [];
      const combined = buildCombined(rev, exp);
      if (mounted && combined.length > 0) {
        setMonthlyData(combined);
      } else if (mounted) {
        setMonthlyData(defaultMonthlyData);
      }
    } else {
      // Fallback: call financial endpoint if dashboard doesn't include series
      const fetchFinancial = async () => {
        try {
          const res: any = await reportsAPI.getFinancialReport();
          const data = res?.data?.data ?? res?.data ?? null;
          if (!mounted || !data) return;

          const rev = Array.isArray(data.monthlyRevenue) ? data.monthlyRevenue : [];
          const exp = Array.isArray(data.monthlyExpenses) ? data.monthlyExpenses : [];
          const combined = buildCombined(rev, exp);
          if (mounted && combined.length > 0) setMonthlyData(combined);
          else if (mounted) setMonthlyData(defaultMonthlyData);
        } catch (err) {
          if (mounted) setMonthlyData(defaultMonthlyData);
        }
      };

      fetchFinancial();
    }

    return () => { mounted = false; };
  }, [dashboardData]);

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-6 bg-[#F5F5F5] min-h-full">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 md:gap-0">
        <div>
          <h3 className="text-gray-900">Reports & Analytics</h3>
          <p className="text-sm text-gray-600 mt-1">Overview of organization performance</p>
        </div>
        <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
          <Select defaultValue="6months">
            <SelectTrigger className="w-full md:w-48 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1month">Last Month</SelectItem>
              <SelectItem value="3months">Last 3 Months</SelectItem>
              <SelectItem value="6months">Last 6 Months</SelectItem>
              <SelectItem value="1year">Last Year</SelectItem>
            </SelectContent>
          </Select>
          <Button className="w-full md:w-auto rounded-xl gap-2 bg-[#2E7D32] hover:bg-[#1B5E20]">
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export Report</span>
            <span className="sm:hidden">Export</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Revenue</p>
              <h3 className="text-gray-900">₱{Number(dashboardData?.totalRevenue ?? 0).toLocaleString()}</h3>
              <p className="text-xs text-green-600 mt-2">{dashboardLoading ? 'Loading...' : '+28% growth'}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#2E7D32]/10 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-[#2E7D32]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Net Income</p>
              <h3 className="text-gray-900">₱{Number((dashboardData?.totalRevenue ?? 0) - (dashboardData?.totalExpenses ?? 0)).toLocaleString()}</h3>
              <p className="text-xs text-green-600 mt-2">{dashboardLoading ? 'Loading...' : '—'}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#FFB300]/10 flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-[#FFB300]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Users</p>
              <h3 className="text-gray-900">{Number(dashboardData?.totalUsers ?? 0)}</h3>
              <p className="text-xs text-green-600 mt-2">{dashboardLoading ? 'Loading...' : '—'}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#FF7043]/10 flex items-center justify-center">
              <Calendar className="w-6 h-6 text-[#FF7043]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Photos</p>
              <h3 className="text-gray-900">{Number(dashboardData?.totalPhotos ?? 0)}</h3>
              <p className="text-xs text-green-600 mt-2">{dashboardLoading ? 'Loading...' : '—'}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#9E9E9E]/10 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-[#9E9E9E]" />
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
        <h4 className="mb-4 md:mb-6 text-gray-900">Revenue vs Expenses</h4>
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
            <XAxis dataKey="month" stroke="#9E9E9E" />
            <YAxis stroke="#9E9E9E" />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'white', 
                border: '1px solid #e0e0e0',
                borderRadius: '12px',
                padding: '12px'
              }}
            />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="revenue" 
              stroke="#2E7D32" 
              strokeWidth={3}
              dot={{ fill: '#2E7D32', r: 5 }}
              name="Revenue"
            />
            <Line 
              type="monotone" 
              dataKey="expenses" 
              stroke="#FF7043" 
              strokeWidth={3}
              dot={{ fill: '#FF7043', r: 5 }}
              name="Expenses"
            />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h4 className="mb-4 md:mb-6 text-gray-900">Sessions by Month</h4>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="month" stroke="#9E9E9E" />
              <YAxis stroke="#9E9E9E" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e0e0e0',
                  borderRadius: '12px',
                  padding: '12px'
                }}
              />
              <Bar dataKey="sessions" fill="#FFB300" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h4 className="mb-4 md:mb-6 text-gray-900">Sessions by Event Type</h4>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={sessionsByEvent} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis type="number" stroke="#9E9E9E" />
              <YAxis dataKey="event" type="category" stroke="#9E9E9E" width={100} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e0e0e0',
                  borderRadius: '12px',
                  padding: '12px'
                }}
              />
              <Bar dataKey="sessions" fill="#2E7D32" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}