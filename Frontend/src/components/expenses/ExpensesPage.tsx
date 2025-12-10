import { useState, useMemo, useEffect } from "react";
import { Receipt, TrendingDown, Calendar, Plus, Search } from "lucide-react";
import { MetricCard } from "../dashboard/MetricCard";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { AddExpenseModal } from "./AddExpenseModal";
import { expensesAPI } from "../../services/api";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../ui/pagination";

// We'll fetch expenses from the API instead of using static sample data

export function ExpensesPage() {
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  
  const itemsPerPage = 10;
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loadingExpenses, setLoadingExpenses] = useState(false);
  const [expensesError, setExpensesError] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [categories, setCategories] = useState<string[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);

  useEffect(() => {
    const fetchExpenses = async () => {
      setLoadingExpenses(true);
      setExpensesError(null);
      try {
        // translate dateFilter to start_date/end_date
        let start_date: string | undefined = undefined;
        let end_date: string | undefined = undefined;
        const today = new Date();
        if (dateFilter === 'today') {
          start_date = end_date = today.toISOString().split('T')[0];
        } else if (dateFilter === 'week') {
          const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
          start_date = weekAgo.toISOString().split('T')[0];
          end_date = today.toISOString().split('T')[0];
        } else if (dateFilter === 'month') {
          const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
          start_date = firstOfMonth.toISOString().split('T')[0];
          end_date = today.toISOString().split('T')[0];
        }

        const res = await expensesAPI.getExpenses(
          currentPage,
          itemsPerPage,
          categoryFilter === 'all' ? undefined : categoryFilter,
          undefined,
          searchQuery || undefined,
          start_date,
          end_date
        );
        console.log('Fetching expenses with params:', {
          currentPage,
          itemsPerPage,
          categoryFilter,
          searchQuery,
          start_date,
          end_date,
        });
        console.log('Raw API response:', res);
        const list = res?.data?.data ?? res?.data ?? [];
        setExpenses(Array.isArray(list) ? list : []);

        const total = res?.data?.total ?? (Array.isArray(res) ? res.length : 0);
        setTotalCount(typeof total === 'number' ? total : parseInt(total) || 0);

        const lastPage = res?.data?.last_page ?? Math.max(1, Math.ceil((total || 0) / itemsPerPage));
        setTotalPages(lastPage);
      } catch (err) {
        console.error('Failed to load expenses', err);
        setExpensesError('Failed to load expenses');
        setExpenses([]);
        setTotalPages(1);
        setTotalCount(0);
      } finally {
        setLoadingExpenses(false);
      }
    };

    fetchExpenses();
    // load categories from backend so the filter stays in sync with AddExpenseModal
    const loadCategories = async () => {
      setLoadingCategories(true);
      try {
        const res = await expensesAPI.getCategories();
        // support both shapes: { success: true, data: [...] } or raw array
        const list = (res && (res as any).data) ? (res as any).data : res;
        setCategories(Array.isArray(list) ? list : []);
      } catch (err) {
        console.error('Failed to load expense categories', err);
        setCategories([]);
      } finally {
        setLoadingCategories(false);
      }
    };

    loadCategories();
  }, [currentPage, categoryFilter, dateFilter, searchQuery, refreshKey]);
  
  // Filter expenses based on search and filters (client-side filters on fetched page)
  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter(expense => {
      const desc = (expense.description || expense.title || '').toString().toLowerCase();
      const vendor = (expense.vendor || '').toString().toLowerCase();
      const idStr = (expense.id || '').toString().toLowerCase();
      const matchesSearch = q === '' || desc.includes(q) || vendor.includes(q) || idStr.includes(q);

      const matchesCategory = categoryFilter === 'all' || (expense.category && expense.category.toLowerCase() === categoryFilter.toLowerCase());
      
      let matchesDate = true;
      if (dateFilter !== 'all') {
        // backend uses `expense_date` or `created_at` — prefer expense_date
        const rawDate = expense.expense_date || expense.created_at || expense.date;
        const expenseDate = rawDate ? new Date(rawDate) : null;
        const today = new Date();
        if (!expenseDate || isNaN(expenseDate.getTime())) {
          matchesDate = false;
        } else if (dateFilter === 'today') {
          matchesDate = expenseDate.toDateString() === today.toDateString();
        } else if (dateFilter === 'week') {
          const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
          matchesDate = expenseDate >= weekAgo;
        } else if (dateFilter === 'month') {
          matchesDate = expenseDate.getMonth() === today.getMonth() && 
                       expenseDate.getFullYear() === today.getFullYear();
        }
      }
      
      return matchesSearch && matchesCategory && matchesDate;
    });
  }, [expenses, searchQuery, categoryFilter, dateFilter]);
  
  // totalPages is driven by server, paginated list comes from server; here we just show filtered view of current page
  const paginatedExpenses = filteredExpenses.slice(
    0,
    itemsPerPage
  );

  // Compute simple metrics from the fetched expenses (page-level approximation)
  const metrics = useMemo(() => {
    const today = new Date();
    let todaysTotal = 0;
    let monthTotal = 0;
    let suppliesTotal = 0;
    let todaysCount = 0;
    let monthCount = 0;
    const month = today.getMonth();
    const year = today.getFullYear();

    expenses.forEach((e) => {
      const amt = Number(e.amount) || 0;
      const dateStr = e.expense_date || e.created_at;
      const d = dateStr ? new Date(dateStr) : null;
      if (d) {
        if (d.getFullYear() === year && d.getMonth() === month) {
          monthTotal += amt;
          monthCount += 1;
        }
        if (d.toDateString() === today.toDateString()) {
          todaysTotal += amt;
          todaysCount += 1;
        }
      }
      if ((e.category || '').toLowerCase() === 'supplies') suppliesTotal += amt;
    });

    // average daily for current month based on available page data (approx)
    const daysSoFar = today.getDate();
    const avgDaily = daysSoFar > 0 ? Math.round(monthTotal / daysSoFar) : 0;

    return {
      todaysTotal,
      monthTotal,
      suppliesTotal,
      avgDaily,
      todaysCount,
      monthCount,
    };
  }, [expenses]);

  // helper to format date as 'January 1, 2025'
  const formatDateLong = (dateStr?: string | null) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-6 bg-[#F5F5F5] min-h-full">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <MetricCard
          title="Today's Expenses"
          value={`₱${metrics.todaysTotal.toLocaleString()}`}
          change={`${metrics.todaysCount} transaction${metrics.todaysCount !== 1 ? 's' : ''}`}
          icon={Receipt}
          iconColor="#FF7043"
          trend="neutral"
        />
        <MetricCard
          title="This Month"
          value={`₱${metrics.monthTotal.toLocaleString()}`}
          change={`${metrics.monthCount} transactions`}
          icon={TrendingDown}
          iconColor="#2E7D32"
          trend="down"
        />
        <MetricCard
          title="Supplies Cost"
          value={`₱${metrics.suppliesTotal.toLocaleString()}`}
          change={`${Math.round((metrics.suppliesTotal / (metrics.monthTotal || 1)) * 100)}% of total`}
          icon={Receipt}
          iconColor="#FFB300"
          trend="neutral"
        />
        <MetricCard
          title="Average Daily"
          value={`₱${metrics.avgDaily.toLocaleString()}`}
          change="This month"
          icon={Calendar}
          iconColor="#9E9E9E"
          trend="neutral"
        />
      </div>

      <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 md:mb-6 gap-3">
          <h4 className="text-gray-900">Expense Records</h4>
          <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:flex-initial">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input 
                placeholder="Search expenses..." 
                className="w-full md:w-64 rounded-xl pl-10"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
            <Select value={categoryFilter} onValueChange={(value) => {
              setCategoryFilter(value);
              setCurrentPage(1);
            }}>
                <SelectTrigger className="w-full md:w-40 rounded-xl">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {loadingCategories && <SelectItem value="__loading__" disabled>Loading...</SelectItem>}
                  {!loadingCategories && categories.length === 0 && (
                    <SelectItem value="__no_categories__" disabled>No categories found</SelectItem>
                  )}
                  {!loadingCategories && categories.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
            </Select>
            <Select value={dateFilter} onValueChange={(value) => {
              setDateFilter(value);
              setCurrentPage(1);
            }}>
              <SelectTrigger className="w-full md:w-40 rounded-xl">
                <SelectValue placeholder="All Time" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              className="w-full md:w-auto rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] gap-2"
              onClick={() => setIsAddExpenseOpen(true)}
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Expense</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {loadingExpenses ? (
            <div className="text-center py-8">Loading expenses...</div>
          ) : expensesError ? (
            <div className="text-center py-8 text-red-600">{expensesError}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Expense ID</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedExpenses.length > 0 ? paginatedExpenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell>{expense.id}</TableCell>
                    <TableCell>{formatDateLong(expense.expense_date || expense.created_at)}</TableCell>
                    <TableCell>
                      <span className={`px-3 py-1 rounded-full text-xs ${
                        expense.category === 'supplies' 
                          ? 'bg-blue-100 text-blue-700'
                          : expense.category === 'equipment'
                          ? 'bg-purple-100 text-purple-700'
                          : expense.category === 'utilities'
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-green-100 text-green-700'
                      }`}>
                        {expense.category}
                      </span>
                    </TableCell>
                    <TableCell>{expense.description || expense.title || 'No description'}</TableCell>
                    <TableCell className="text-sm text-gray-600">{expense.vendor || '—'}</TableCell>
                    <TableCell>₱{Number(expense.amount || 0).toLocaleString()}</TableCell>
                  </TableRow>
                )) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                      No expenses found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </div>

        <div className="mt-4 flex justify-center">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                />
              </PaginationItem>
              {[...Array(totalPages)].map((_, i) => (
                <PaginationItem key={i}>
                  <PaginationLink 
                    onClick={() => setCurrentPage(i + 1)}
                    isActive={currentPage === i + 1}
                    className="cursor-pointer"
                  >
                    {i + 1}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </Card>

      <AddExpenseModal 
        open={isAddExpenseOpen} 
        onOpenChange={setIsAddExpenseOpen}
        onCreated={() => setRefreshKey(k => k + 1)}
      />
    </div>
  );
}