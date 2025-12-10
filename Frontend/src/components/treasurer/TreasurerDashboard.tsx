import { DollarSign, TrendingDown, TrendingUp, Calendar, Filter, Download } from "lucide-react";
import { MetricCard } from "../dashboard/MetricCard";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useEffect, useState } from "react";
import { useDashboard } from "../../hooks/useApi";

const transactions = [
  { id: 'TXN-2025-089', date: '2025-11-05', category: 'Photobooth Revenue', type: 'Income', amount: 1500, method: 'Cash', status: 'Completed', ref: 'Event-123' },
  { id: 'TXN-2025-088', date: '2025-11-05', category: 'Equipment Purchase', type: 'Expense', amount: -3200, method: 'Bank Transfer', status: 'Completed', ref: 'PO-456' },
  { id: 'TXN-2025-087', date: '2025-11-04', category: 'Photobooth Revenue', type: 'Income', amount: 2400, method: 'GCash', status: 'Completed', ref: 'Event-122' },
  { id: 'TXN-2025-086', date: '2025-11-04', category: 'Marketing Materials', type: 'Expense', amount: -850, method: 'Cash', status: 'Completed', ref: 'INV-789' },
  { id: 'TXN-2025-085', date: '2025-11-03', category: 'Member Dues', type: 'Income', amount: 5000, method: 'Bank Transfer', status: 'Completed', ref: 'DUES-Q4' },
  { id: 'TXN-2025-084', date: '2025-11-03', category: 'Supplies', type: 'Expense', amount: -1200, method: 'Credit Card', status: 'Pending', ref: 'PO-457' },
  { id: 'TXN-2025-083', date: '2025-11-02', category: 'Print Services', type: 'Income', amount: 800, method: 'Cash', status: 'Completed', ref: 'Event-121' },
  { id: 'TXN-2025-082', date: '2025-11-02', category: 'Office Supplies', type: 'Expense', amount: -450, method: 'Cash', status: 'Completed', ref: 'INV-790' },
  { id: 'TXN-2025-081', date: '2025-11-01', category: 'Photobooth Revenue', type: 'Income', amount: 1800, method: 'GCash', status: 'Completed', ref: 'Event-120' },
  { id: 'TXN-2025-080', date: '2025-10-31', category: 'Utilities', type: 'Expense', amount: -2100, method: 'Bank Transfer', status: 'Completed', ref: 'UTIL-OCT' },
];

const cashFlowData = [
  { date: 'Nov 1', income: 4500, expenses: 2800 },
  { date: 'Nov 2', income: 3200, expenses: 1900 },
  { date: 'Nov 3', income: 6800, expenses: 3400 },
  { date: 'Nov 4', income: 5200, expenses: 2100 },
  { date: 'Nov 5', income: 4800, expenses: 4200 },
];

const categoryData = [
  { category: 'Photobooth', amount: 24500 },
  { category: 'Print Services', amount: 8900 },
  { category: 'Member Dues', amount: 15000 },
  { category: 'Equipment', amount: 6200 },
];

export function TreasurerDashboard() {
  const { dashboardData, loading: dashboardLoading } = useDashboard();

  const [monthlySeries, setMonthlySeries] = useState<any[]>([]);

  useEffect(() => {
    // Build combined monthly series from dashboardData if available
    if (!dashboardData) return;

    const rev = Array.isArray(dashboardData.monthlyRevenue) ? dashboardData.monthlyRevenue : [];
    const exp = Array.isArray(dashboardData.monthlyExpenses) ? dashboardData.monthlyExpenses : [];

    // Create maps keyed by year-month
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
  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-6 bg-[#F5F5F5] min-h-full">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 md:gap-0">
        <div>
          <h3 className="text-gray-900">Financial Dashboard</h3>
          <p className="text-sm text-gray-600 mt-1">Comprehensive financial overview and transaction management</p>
        </div>
        <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
          <Button variant="outline" className="flex-1 md:flex-initial rounded-xl gap-2">
            <Filter className="w-4 h-4" />
            <span className="hidden sm:inline">Filter</span>
          </Button>
          <Button className="flex-1 md:flex-initial rounded-xl gap-2 bg-[#FFB300] hover:bg-[#FF8F00] text-gray-900">
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export Report</span>
            <span className="sm:hidden">Export</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <MetricCard
          title="Total Income (Nov)"
          value="₱24,500"
          change="+18.2% vs Oct"
          icon={TrendingUp}
          iconColor="#2E7D32"
          trend="up"
        />
        <MetricCard
          title="Total Expenses (Nov)"
          value="₱14,400"
          change="+5.4% vs Oct"
          icon={TrendingDown}
          iconColor="#FF7043"
          trend="up"
        />
        <MetricCard
          title="Net Balance"
          value="₱10,100"
          change="41.2% margin"
          icon={DollarSign}
          iconColor="#FFB300"
          trend="up"
        />
        <MetricCard
          title="Transactions"
          value="127"
          change="+23 this week"
          icon={Calendar}
          iconColor="#9E9E9E"
          trend="up"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h4 className="mb-4 text-gray-900">Daily Cash Flow</h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={cashFlowData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="date" stroke="#9E9E9E" />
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
                dataKey="income" 
                stroke="#2E7D32" 
                strokeWidth={3}
                dot={{ fill: '#2E7D32', r: 4 }}
                name="Income"
              />
              <Line 
                type="monotone" 
                dataKey="expenses" 
                stroke="#FF7043" 
                strokeWidth={3}
                dot={{ fill: '#FF7043', r: 4 }}
                name="Expenses"
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h4 className="mb-4 text-gray-900">Income by Category</h4>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="category" stroke="#9E9E9E" />
              <YAxis stroke="#9E9E9E" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e0e0e0',
                  borderRadius: '12px',
                  padding: '12px'
                }}
              />
              <Bar dataKey="amount" fill="#FFB300" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Revenue vs Expenses table (from dashboardData.monthlyRevenue/monthlyExpenses) */}
      <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex items-start justify-between mb-4">
          <h4 className="text-gray-900">Revenue vs Expenses</h4>
          <div className="text-sm text-gray-500">{dashboardLoading ? 'Loading...' : 'Last 6 months'}</div>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Expenses</TableHead>
                <TableHead className="text-right">Net</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {monthlySeries.length === 0 && (
                <TableRow>
                  <TableCell className="text-sm text-gray-600">No data available</TableCell>
                  <TableCell></TableCell>
                  <TableCell></TableCell>
                  <TableCell></TableCell>
                </TableRow>
              )}
              {monthlySeries.map((m) => (
                <TableRow key={m.key}>
                  <TableCell className="text-sm">{m.month}</TableCell>
                  <TableCell className="text-sm text-right text-green-700">₱{Number(m.revenue).toLocaleString()}</TableCell>
                  <TableCell className="text-sm text-right text-red-600">₱{Number(m.expenses).toLocaleString()}</TableCell>
                  <TableCell className={`text-sm text-right ${m.net >= 0 ? 'text-green-700' : 'text-red-600'}`}>₱{Number(m.net).toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 md:mb-6 gap-3">
          <h4 className="text-gray-900">Transaction History</h4>
          <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
            <Input 
              placeholder="Search transactions..." 
              className="flex-1 md:w-64 rounded-xl"
            />
            <Select defaultValue="all">
              <SelectTrigger className="w-full md:w-40 rounded-xl">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
              </SelectContent>
            </Select>
            <Select defaultValue="all-cat">
              <SelectTrigger className="w-full md:w-48 rounded-xl">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-cat">All Categories</SelectItem>
                <SelectItem value="photobooth">Photobooth Revenue</SelectItem>
                <SelectItem value="equipment">Equipment</SelectItem>
                <SelectItem value="supplies">Supplies</SelectItem>
                <SelectItem value="marketing">Marketing</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Tabs defaultValue="all">
          <TabsList className="mb-4 w-full justify-start overflow-x-auto">
            <TabsTrigger value="all">All Transactions</TabsTrigger>
            <TabsTrigger value="income">Income</TabsTrigger>
            <TabsTrigger value="expense">Expenses</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-0">
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Transaction ID</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((txn) => (
                    <TableRow key={txn.id}>
                      <TableCell className="text-xs">{txn.id}</TableCell>
                      <TableCell className="text-sm">{txn.date}</TableCell>
                      <TableCell className="text-sm">{txn.category}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-lg text-xs ${
                          txn.type === 'Income' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {txn.type}
                        </span>
                      </TableCell>
                      <TableCell className={txn.amount > 0 ? 'text-green-600' : 'text-red-600'}>
                        ₱{Math.abs(txn.amount).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">{txn.method}</TableCell>
                      <TableCell className="text-xs text-gray-500">{txn.ref}</TableCell>
                      <TableCell>
                        <span className={`px-3 py-1 rounded-full text-xs ${
                          txn.status === 'Completed' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {txn.status}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-3">
              {transactions.map((txn) => (
                <div key={txn.id} className="p-4 bg-white border border-gray-200 rounded-xl">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="text-xs text-gray-500">{txn.id}</p>
                      <p className="text-xs text-gray-600 mt-1">{txn.date}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs ${
                      txn.status === 'Completed' 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {txn.status}
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-sm text-gray-900">{txn.category}</p>
                      <p className="text-xs text-gray-500 mt-0.5">Ref: {txn.ref}</p>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                      <span className={`px-2 py-1 rounded-lg text-xs flex-shrink-0 ${
                        txn.type === 'Income' 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {txn.type}
                      </span>
                      <span className="text-xs text-gray-600">{txn.method}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                      <span className="text-xs text-gray-600">Amount</span>
                      <span className={txn.amount > 0 ? 'text-green-600' : 'text-red-600'}>
                        ₱{Math.abs(txn.amount).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h5 className="text-gray-900 mb-4">Quick Summary</h5>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-green-50 rounded-xl">
              <span className="text-sm text-gray-700">Cash on Hand</span>
              <span className="text-green-700">₱8,450</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-blue-50 rounded-xl">
              <span className="text-sm text-gray-700">Bank Balance</span>
              <span className="text-blue-700">₱45,200</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-purple-50 rounded-xl">
              <span className="text-sm text-gray-700">Total Assets</span>
              <span className="text-purple-700">₱53,650</span>
            </div>
          </div>
        </Card>

        <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h5 className="text-gray-900 mb-4">Payment Methods</h5>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Cash</span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-[#2E7D32]" style={{ width: '45%' }}></div>
                </div>
                <span className="text-sm text-gray-900">45%</span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">GCash</span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-[#FFB300]" style={{ width: '30%' }}></div>
                </div>
                <span className="text-sm text-gray-900">30%</span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Bank Transfer</span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-[#FF7043]" style={{ width: '25%' }}></div>
                </div>
                <span className="text-sm text-gray-900">25%</span>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
          <h5 className="text-gray-900 mb-4">Pending Actions</h5>
          <div className="space-y-2">
            <div className="p-3 bg-yellow-50 rounded-xl border-l-4 border-yellow-500">
              <p className="text-sm text-gray-900">1 pending approval</p>
              <p className="text-xs text-gray-600">Equipment purchase</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-xl border-l-4 border-blue-500">
              <p className="text-sm text-gray-900">2 pending reconciliation</p>
              <p className="text-xs text-gray-600">Bank statements</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}