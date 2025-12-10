import React, { useState, useEffect, Suspense } from "react";
import { DollarSign, TrendingDown, Users, Image, Camera, Activity, Printer, PackageSearch, UserSquare2 } from "lucide-react";
import { MetricCard } from "./MetricCard";
import api from "../../services/api";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
// Chart is heavy; lazy-load it as a separate chunk
const DashboardChart = React.lazy(() => import('./DashboardChart'));
import { useDashboard } from "../../hooks/useApi";

interface DashboardMetrics {
  totalRevenue: number;
  totalExpenses: number;
  totalMembers: number;
  totalPhotos: number;
  recentTransactions: any[];
  recentSessions: any[];
}

const DashboardPage: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalRevenue: 0,
    totalExpenses: 0,
    totalMembers: 0,
    totalPhotos: 0,
    recentTransactions: [],
    recentSessions: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shortcutsExpanded, setShortcutsExpanded] = useState(false);

  // Dashboard hook for consolidated data (includes monthly series)
  const { dashboardData, loading: dashboardLoading } = useDashboard();
  const [monthlySeries, setMonthlySeries] = useState<any[]>([]);

  useEffect(() => {
    if (!dashboardData) return;

    const rev = Array.isArray(dashboardData.monthlyRevenue) ? dashboardData.monthlyRevenue : [];
    const exp = Array.isArray(dashboardData.monthlyExpenses) ? dashboardData.monthlyExpenses : [];

    const revMap: Record<string, number> = {};
    rev.forEach((r: any) => { revMap[`${r.year}-${r.month}`] = Number(r.revenue ?? r.total ?? 0); });
    const expMap: Record<string, number> = {};
    exp.forEach((e: any) => { expMap[`${e.year}-${e.month}`] = Number(e.expenses ?? e.total ?? 0); });

    const keys = Object.keys({...revMap, ...expMap}).sort();
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

    const combined = keys.map(k => {
      const [year, month] = k.split('-');
      const monthIndex = Number(month) - 1;
      const revenue = revMap[k] ?? 0;
      const expenses = expMap[k] ?? 0;
      return {
        key: k,
        month: `${monthNames[monthIndex] ?? month} ${year}`,
        revenue,
        expenses,
        net: revenue - expenses,
      };
    });

    setMonthlySeries(combined.reverse());
  }, [dashboardData]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        const responses = await Promise.allSettled([
          api.get("/dashboard/revenue"),
          api.get("/dashboard/expenses"),
          api.get("/users/count?role=member"),
          api.get("/dashboard/photos-count"),
          api.get("/transactions?limit=5"),
          api.get("/photobooth-sessions?limit=5"),
        ]);

        console.log("API Responses:", responses); // Log all API responses
        console.log("Raw API Response:", responses[4]); // Replace `4` with the index of the failing API call

          // The frontend `api` client returns `response.data` (see services/api.ts interceptor),
          // so `response.value` in Promise.allSettled is already the payload body, not an AxiosResponse.
          // Normalize the different possible shapes we may receive from the backend.
          const values = responses.map((r) => (r.status === "fulfilled" ? r.value : null));

          const revenueVal = values[0];
          const expensesVal = values[1];
          const membersVal = values[2];
          const photosVal = values[3];
          const transactionsVal = values[4];
          const sessionsVal = values[5];

          const toNumber = (v: any) => {
            if (v == null) return 0;
            if (typeof v === "number") return v;
            if (typeof v === "string") {
              const n = parseFloat(v);
              return Number.isFinite(n) ? n : 0;
            }
            if (v.total !== undefined) return parseFloat(String(v.total)) || 0;
            if (v.data && v.data.total !== undefined) return parseFloat(String(v.data.total)) || 0;
            return 0;
          };

          const totalRevenue = toNumber(revenueVal);
          const totalExpenses = toNumber(expensesVal);

          const getCount = (v: any) => {
            if (v == null) return 0;
            if (typeof v === "number") return v;
            if (v.count !== undefined) return v.count;
            if (v.total !== undefined && typeof v.total === "number") return v.total; // fallback
            if (v.data && v.data.count !== undefined) return v.data.count;
            return 0;
          };

          const totalMembers = getCount(membersVal);
          const totalPhotos = getCount(photosVal);

          const getItemsArray = (v: any) => {
            if (!v) return [];
            if (Array.isArray(v)) return v;
            // paginated shapes: { data: { data: [...] } } or { data: [...] }
            if (v.data && Array.isArray(v.data)) return v.data;
            if (v.data && v.data.data && Array.isArray(v.data.data)) return v.data.data;
            // sometimes backend returns { success: true, data: { data: [...] } }
            if (v.data && v.data.data && Array.isArray(v.data.data)) return v.data.data;
            return [];
          };

          const recentTransactions = getItemsArray(transactionsVal);
          const recentSessions = getItemsArray(sessionsVal);

          setMetrics({
            totalRevenue,
            totalExpenses,
            totalMembers,
            totalPhotos,
            recentTransactions,
            recentSessions,
          });
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
        setError("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Dashboard</h1>

        {/* Metrics skeletons */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {[...Array(4)].map((_, index) => (
            <div key={index} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
              <div className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-3"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/3 mt-3"></div>
              </div>
            </div>
          ))}
        </div>

        {/* Chart skeleton */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm mb-6">
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <div className="h-5 w-40 bg-gray-200 rounded animate-pulse mb-2"></div>
                <div className="h-3 w-64 bg-gray-200 rounded animate-pulse"></div>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-24 bg-gray-200 rounded animate-pulse"></div>
                <div className="w-3 h-3 rounded-full bg-gray-200 animate-pulse"></div>
              </div>
            </div>
          </div>
          <div className="p-6">
            <div style={{ width: '100%', height: 400 }}>
              <div className="w-full h-full bg-gradient-to-b from-gray-100 to-gray-50 rounded-lg animate-pulse flex items-center justify-center">
                <div className="text-gray-400">Loading chart...</div>
              </div>
            </div>
          </div>
        </div>

        {/* Two column skeletons for Recent Transactions and Sessions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(2)].map((_, colIdx) => (
            <div key={colIdx} className="bg-white rounded-2xl border border-gray-200 shadow-sm">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="h-5 w-44 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-4 w-10 bg-gray-200 rounded animate-pulse"></div>
                </div>
              </div>
              <div className="p-6 space-y-4">
                {[...Array(4)].map((__, i) => (
                  <div key={i} className="flex items-center justify-between py-3 px-4 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-200 rounded-xl animate-pulse" />
                      <div className="space-y-2">
                        <div className="h-4 w-40 bg-gray-200 rounded animate-pulse" />
                        <div className="h-3 w-28 bg-gray-200 rounded animate-pulse" />
                      </div>
                    </div>
                    <div className="text-right space-y-2">
                      <div className="h-4 w-20 bg-gray-200 rounded animate-pulse ml-auto" />
                      <div className="h-3 w-16 bg-gray-200 rounded animate-pulse ml-auto" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Dashboard</h1>
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-[#F5F5F5] overflow-auto">
      <div className="p-4 md:p-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div>

          {/* Floating quick shortcuts */}
          <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-3">
            <a
              href="/printing"
              className="w-12 h-12 rounded-full shadow-lg bg-white border border-gray-200 flex items-center justify-center hover:shadow-xl transition-all"
              title="Printing"
            >
              <Printer className="w-5 h-5 text-gray-700" />
            </a>
            <a
              href="/photobooth"
              className="w-12 h-12 rounded-full shadow-lg bg-white border border-gray-200 flex items-center justify-center hover:shadow-xl transition-all"
              title="Photobooth"
            >
              <Camera className="w-5 h-5 text-gray-700" />
            </a>
            <a
              href="/items"
              className="w-12 h-12 rounded-full shadow-lg bg-white border border-gray-200 flex items-center justify-center hover:shadow-xl transition-all"
              title="Items / Customers"
            >
              <UserSquare2 className="w-5 h-5 text-gray-700" />
            </a>
          </div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-sm text-gray-600 mt-1">Welcome back! Here's what's happening with your organization.</p>
          </div>
          <div className="text-sm text-gray-500 bg-white px-4 py-2 rounded-xl border border-gray-200">
            Last updated: {new Date().toLocaleDateString()}
          </div>
        </div>

      {/* Metrics Grid with enhanced styling */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        <div className="bg-white p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Revenue</p>
              <h3 className="text-xl md:text-2xl font-bold text-gray-900">₱{metrics.totalRevenue.toLocaleString()}</h3>
              <p className="text-xs text-green-600 mt-2">+12.5% from last month</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#2E7D32]/10 flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-[#2E7D32]" />
            </div>
          </div>
        </div>

        <div className="bg-white p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Expenses</p>
              <h3 className="text-xl md:text-2xl font-bold text-gray-900">₱{metrics.totalExpenses.toLocaleString()}</h3>
              <p className="text-xs text-red-600 mt-2">+8.2% from last month</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#FF7043]/10 flex items-center justify-center">
              <TrendingDown className="w-6 h-6 text-[#FF7043]" />
            </div>
          </div>
        </div>

        <div className="bg-white p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Active Users</p>
              <h3 className="text-xl md:text-2xl font-bold text-gray-900">{metrics.totalMembers.toString()}</h3>
              <p className="text-xs text-blue-600 mt-2">+15.3% growth</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#2563eb]/10 flex items-center justify-center">
              <Users className="w-6 h-6 text-[#2563eb]" />
            </div>
          </div>
        </div>

        <div className="bg-white p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Photos Captured</p>
              <h3 className="text-xl md:text-2xl font-bold text-gray-900">{metrics.totalPhotos.toLocaleString()}</h3>
              <p className="text-xs text-purple-600 mt-2">+23.1% this week</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#9333ea]/10 flex items-center justify-center">
              <Image className="w-6 h-6 text-[#9333ea]" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid - Enhanced Layout */}
      <div className="space-y-6">
        {/* Revenue vs Expenses chart - Full width */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Revenue vs Expenses</h2>
                <p className="text-sm text-gray-600 mt-1">Financial performance over time</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-sm text-gray-500">{dashboardLoading ? 'Loading...' : 'Last 6 months'}</div>
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
              </div>
            </div>
          </div>
          <div className="p-6">
            <Suspense fallback={
              <div style={{ width: '100%', height: 400 }}>
                <div className="w-full h-full bg-gradient-to-b from-gray-100 to-gray-50 rounded-lg flex items-center justify-center">
                  <div className="text-gray-400">Loading chart...</div>
                </div>
              </div>
            }>
              <DashboardChart monthlySeries={monthlySeries} />
            </Suspense>
          </div>
        </div>

        {/* Secondary Cards Grid - Below the chart */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Transactions */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">Recent Transactions</h2>
                <button className="text-sm text-[#2E7D32] hover:text-[#1B5E20] font-medium">
                  View all
                </button>
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {metrics.recentTransactions.length > 0 ? (
                  metrics.recentTransactions.slice(0, 5).map((transaction, index) => (
                    <div
                      key={transaction.id || index}
                      className="flex items-center justify-between py-3 px-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                          <DollarSign className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 text-sm">
                            {transaction.customer_name || "Unknown Customer"}
                          </p>
                          <p className="text-xs text-gray-500">
                            {transaction.transaction_date
                              ? new Date(transaction.transaction_date).toLocaleDateString()
                              : "No date"}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-green-600 text-sm">
                          ₱{(transaction.total_amount || 0).toLocaleString()}
                        </p>
                        <p className="text-xs text-gray-500 capitalize">
                          {transaction.payment_method || "cash"}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <DollarSign className="w-8 h-8 text-gray-400" />
                    </div>
                    <p className="text-gray-500 text-sm">No recent transactions</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Recent Photobooth Sessions */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">Recent Photobooth Sessions</h2>
                <Camera className="w-5 h-5 text-gray-400" />
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {metrics.recentSessions.length > 0 ? (
                  metrics.recentSessions.map((session, index) => (
                    <div
                      key={session.id || index}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <Camera className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {session.customer_name || "Unknown Customer"}
                          </p>
                          <p className="text-sm text-gray-500">
                            {session.session_date
                              ? new Date(session.session_date).toLocaleDateString()
                              : "No date"}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            session.status === "completed"
                              ? "bg-green-100 text-green-800"
                              : session.status === "active"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {session.status || "pending"}
                        </span>
                        <p className="text-sm text-gray-500 mt-1">
                          {session.photo_count || 0} photos
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Camera className="w-8 h-8 text-gray-400" />
                    </div>
                    <p className="text-gray-500 text-sm">No recent sessions</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating quick shortcuts - Circular menu with labels */}
      <div className="fixed bottom-8 right-8 z-40">
        {/* Background overlay when expanded */}
        {shortcutsExpanded && (
          <div
            className="fixed inset-0 z-30"
            onClick={() => setShortcutsExpanded(false)}
          />
        )}

        {/* Expanded shortcuts - positioned in a circle */}
        {shortcutsExpanded && (
          <>
            {/* Printing - top (0° = 12 o'clock) */}
            <div
              className="absolute bottom-40 right-6 w-20 flex flex-col items-center gap-2 animate-in zoom-in duration-300"
              style={{
                animation: `slideUp 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)`,
              }}
            >
              <a
                href="/printing"
                className="w-14 h-14 rounded-full shadow-xl bg-blue-500 hover:bg-blue-600 flex items-center justify-center transition-transform transform hover:scale-110"
                title="Printing"
              >
                <Printer className="w-6 h-6 text-white" />
              </a>
              <span className="text-xs font-medium text-gray-700 text-center whitespace-nowrap">Printing</span>
            </div>
            
            {/* Photobooth - right (90° = 3 o'clock) */}
            <div
              className="absolute bottom-14 right-40 w-20 flex flex-col items-center gap-2 animate-in zoom-in duration-300"
              style={{
                animation: `slideRight 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)`,
              }}
            >
              <a
                href="/photobooth"
                className="w-14 h-14 rounded-full shadow-xl bg-purple-500 hover:bg-purple-600 flex items-center justify-center transition-transform transform hover:scale-110"
                title="Photobooth"
              >
                <Camera className="w-6 h-6 text-white" />
              </a>
              <span className="text-xs font-medium text-gray-700 text-center whitespace-nowrap">Photobooth</span>
            </div>
            
            {/* Items - bottom-left (225° = 7:30) */}
            <div
              className="absolute bottom-8 right-40 w-20 flex flex-col items-center gap-2 animate-in zoom-in duration-300"
              style={{
                animation: `slideDownLeft 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)`,
              }}
            >
              <a
                href="/items"
                className="w-14 h-14 rounded-full shadow-xl bg-green-500 hover:bg-green-600 flex items-center justify-center transition-transform transform hover:scale-110"
                title="Items / Customers"
              >
                <UserSquare2 className="w-6 h-6 text-white" />
              </a>
              <span className="text-xs font-medium text-gray-700 text-center whitespace-nowrap">Items</span>
            </div>
          </>
        )}
        
        {/* Main FAB toggle button */}
        <button
          onClick={() => setShortcutsExpanded(!shortcutsExpanded)}
          className="relative w-16 h-16 rounded-full shadow-2xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center hover:shadow-3xl transition-all transform hover:scale-110 active:scale-95"
          title="Quick Actions"
        >
          <Activity className={`w-7 h-7 text-white transition-transform duration-500 ${shortcutsExpanded ? 'rotate-45' : 'rotate-0'}`} />
        </button>
      </div>

      <style>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translate(0, 40px);
          }
          to {
            opacity: 1;
            transform: translate(0, 0);
          }
        }

        @keyframes slideRight {
          from {
            opacity: 0;
            transform: translate(-40px, 0);
          }
          to {
            opacity: 1;
            transform: translate(0, 0);
          }
        }

        @keyframes slideDownLeft {
          from {
            opacity: 0;
            transform: translate(-28px, -28px);
          }
          to {
            opacity: 1;
            transform: translate(0, 0);
          }
        }
      `}</style>
      </div>
    </div>
  );
};

export default DashboardPage;
