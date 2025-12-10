import { useState, useEffect, useMemo } from "react";
import { Activity, Search, Filter, Download, User, Camera, FileText, DollarSign, LogIn, LogOut, Edit, Trash2 } from "lucide-react";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { Badge } from "../ui/badge";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "../ui/pagination";

import { reportsAPI } from "../../services/api";

// logs are loaded from the API

export function UserLogsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // API-driven state
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [logsError, setLogsError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPagesState, setTotalPagesState] = useState(1);

  // fetch logs from API when page changes
  useEffect(() => {
    let mounted = true;
    const fetchLogs = async () => {
      setLoading(true);
      setLogsError(null);
      try {
        const res: any = await reportsAPI.getActivityLogs(currentPage, itemsPerPage);
        console.log('Activity logs raw response:', res); // Log API response
        const list = res?.data?.data ?? res?.data ?? res ?? [];
        if (!mounted) return;
        setLogs(Array.isArray(list) ? list : []);
        const total = res?.data?.total ?? (Array.isArray(res) ? res.length : (Array.isArray(list) ? list.length : 0));
        setTotalCount(Number(total) || 0);
        setTotalPagesState(res?.data?.last_page ?? Math.max(1, Math.ceil((Number(total) || 0) / itemsPerPage)));
      } catch (err) {
        console.error('Failed to load activity logs', err);
        if (!mounted) return;
        setLogsError('Failed to load logs');
        setLogs([]);
        setTotalCount(0);
        setTotalPagesState(1);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchLogs();

    return () => { mounted = false; };
  }, [currentPage]);

  const loginCount = useMemo(() => logs.filter((l) => l.action && String(l.action).toLowerCase().includes('login')).length, [logs]);
  const modificationsCount = useMemo(() => logs.filter((l) => l.action && /update|modified|edit|restock|added|add/i.test(String(l.action))).length, [logs]);
  const photoSessionCount = useMemo(() => logs.filter((l) => l.category && String(l.category).toLowerCase() === 'photobooth').length, [logs]);

  const filteredLogs = logs.filter((log) => {
    const q = searchQuery.trim().toLowerCase();
    const user = (log.user || '').toString().toLowerCase();
    const action = (log.action || '').toString().toLowerCase();
    const details = (typeof log.details === 'object' && log.details !== null 
      ? (log.details.description || Object.entries(log.details).map(([key, value]) => `${key}: ${value}`).join(', '))
      : (log.details || log.description || '')).toString().toLowerCase();
    const id = (log.id || '').toString().toLowerCase();

    const matchesSearch = q === '' || user.includes(q) || action.includes(q) || details.includes(q) || id.includes(q);

    const matchesCategory = categoryFilter === 'all' || ((log.category || '').toString().toLowerCase() === categoryFilter.toString().toLowerCase());
    const matchesRole = roleFilter === 'all' || ((log.role || '').toString().toLowerCase() === roleFilter.toString().toLowerCase());
    const matchesAction = actionFilter === 'all' || action.includes(actionFilter.toString().toLowerCase());

    return matchesSearch && matchesCategory && matchesRole && matchesAction;
  });

  const totalPages = totalPagesState; // driven by server pagination
  // `logs` already contains the server page for `currentPage` (paginated by backend).
  // We only need to apply client-side filters to that page and show the results.
  // Avoid slicing again by `currentPage` because that hides pages > 1 (empty slice).
  const paginatedLogs = filteredLogs.slice(0, itemsPerPage);

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      'Authentication': 'bg-blue-100 text-blue-700',
      'Sales': 'bg-green-100 text-green-700',
      'Files': 'bg-purple-100 text-purple-700',
      'Photobooth': 'bg-pink-100 text-pink-700',
      'Members': 'bg-amber-100 text-amber-700',
      'Users': 'bg-amber-100 text-amber-700',
      'Reports': 'bg-indigo-100 text-indigo-700',
      'Expenses': 'bg-red-100 text-red-700',
      'System': 'bg-gray-100 text-gray-700',
      'Inventory': 'bg-teal-100 text-teal-700',
    };
    return colors[category] || 'bg-gray-100 text-gray-700';
  };

  const getRoleBadgeColor = (role: string) => {
    const colors: { [key: string]: string } = {
      'Admin': 'bg-[#2E7D32] text-white',
      'Treasurer': 'bg-[#FFB300] text-gray-900',
      'Secretary': 'bg-[#FF7043] text-white',
      'User': 'bg-gray-300 text-gray-900',
    };
    return colors[role] || 'bg-gray-300 text-gray-900';
  };

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-6 bg-[#F5F5F5] min-h-full">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 md:gap-0">
        <div>
          <h3 className="text-gray-900">User Activity Logs</h3>
          <p className="text-sm text-gray-600 mt-1">Monitor all user actions and system activities</p>
        </div>
        <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
          <Button variant="outline" className="flex-1 md:flex-initial rounded-xl gap-2">
            <Filter className="w-4 h-4" />
            <span className="hidden sm:inline">Advanced Filter</span>
            <span className="sm:hidden">Filter</span>
          </Button>
          <Button className="flex-1 md:flex-initial rounded-xl gap-2 bg-[#2E7D32] hover:bg-[#1B5E20]">
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export Logs</span>
            <span className="sm:hidden">Export</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 md:gap-4">
        <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
              <Activity className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600">Total Activities</p>
              <p className="text-gray-900 mt-1">{totalCount}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
              <LogIn className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600">Login Events</p>
              <p className="text-gray-900 mt-1">{loginCount}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
              <Edit className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600">Modifications</p>
              <p className="text-gray-900 mt-1">{modificationsCount}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-pink-100 flex items-center justify-center">
              <Camera className="w-6 h-6 text-pink-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600">Photo Sessions</p>
              <p className="text-gray-900 mt-1">{photoSessionCount}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 md:mb-6 gap-3">
          <h4 className="text-gray-900">Activity Timeline</h4>
          <div className="flex flex-col sm:flex-row gap-2 md:gap-3 w-full md:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input 
                placeholder="Search logs..." 
                className="w-full sm:w-64 rounded-xl pl-10"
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
              <SelectTrigger className="w-full sm:w-40 rounded-xl">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="authentication">Authentication</SelectItem>
                <SelectItem value="sales">Sales</SelectItem>
                <SelectItem value="photobooth">Photobooth</SelectItem>
                <SelectItem value="users">Users</SelectItem>
                <SelectItem value="files">Files</SelectItem>
                <SelectItem value="expenses">Expenses</SelectItem>
                <SelectItem value="reports">Reports</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
            <Select value={roleFilter} onValueChange={(value) => {
              setRoleFilter(value);
              setCurrentPage(1);
            }}>
              <SelectTrigger className="w-full sm:w-40 rounded-xl">
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="treasurer">Treasurer</SelectItem>
                <SelectItem value="secretary">Secretary</SelectItem>
                <SelectItem value="user">User</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Log ID</TableHead>
                <TableHead>Timestamp</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Details</TableHead>
                <TableHead>IP Address</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedLogs.map((log) => {
                const IconComponent = log.icon || Activity;
                const userDisplay = typeof log.user === 'object' && log.user !== null
                  ? log.user.name || log.user.email || 'Unknown User'
                  : log.user || 'Unknown User';
                const userInitials = typeof log.user === 'object' && log.user !== null
                  ? (log.user.name || log.user.email || 'NA').split(' ').map(n => n[0]).join('')
                  : (log.user || 'NA').split(' ').map(n => n[0]).join('');

                return (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs text-gray-500">{log.id}</TableCell>
                    <TableCell className="text-sm">{log.timestamp}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className="bg-[#2E7D32] text-white text-xs">
                            {userInitials}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm text-gray-900">{userDisplay}</p>
                          <p className="text-xs text-gray-500">{log.userId}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getRoleBadgeColor(log.role)}>
                        {log.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center">
                          <IconComponent className="w-3 h-3 text-gray-600" />
                        </div>
                        <span className="text-sm">{log.action}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={`px-3 py-1 rounded-full text-xs ${getCategoryColor(log.category)}`}>
                        {log.category}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-gray-600 max-w-xs truncate">
                      {typeof log.details === 'object' && log.details !== null 
                        ? (log.details.description || Object.entries(log.details)
                            .filter(([key]) => !['timestamp', 'ip_address', 'user_agent'].includes(key))
                            .map(([key, value]) => `${key}: ${value}`)
                            .join(', ') || 'No details')
                        : (log.details || 'No details')
                      }
                    </TableCell>
                    <TableCell className="text-xs text-gray-500">{log.ip}</TableCell>
                    <TableCell>{log.created_at ? new Date(log.created_at).toLocaleString() : 'N/A'}</TableCell>
                    <TableCell>{log.ip_address || 'N/A'}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {paginatedLogs.map((log) => {
            const IconComponent = log.icon || Activity;
            const userDisplay = typeof log.user === 'object' && log.user !== null
              ? log.user.name || log.user.email || 'Unknown User'
              : log.user || 'Unknown User';
            const userInitials = typeof log.user === 'object' && log.user !== null
              ? (log.user.name || log.user.email || 'NA').split(' ').map(n => n[0]).join('')
              : (log.user || 'NA').split(' ').map(n => n[0]).join('');

            return (
              <div key={log.id} className="p-4 bg-white border border-gray-200 rounded-xl">
                <div className="flex items-start gap-3 mb-3">
                  <Avatar className="w-10 h-10 flex-shrink-0">
                    <AvatarFallback className="bg-[#2E7D32] text-white text-xs">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900 truncate">{userDisplay}</p>
                        <p className="text-xs text-gray-500">{log.userId}</p>
                      </div>
                      <Badge className={getRoleBadgeColor(log.role) + " text-xs flex-shrink-0"}>
                        {log.role}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                      <IconComponent className="w-3 h-3 text-gray-600" />
                    </div>
                    <span className="text-sm text-gray-900">{log.action}</span>
                    <span className={`px-3 py-1 rounded-full text-xs ml-auto flex-shrink-0 ${getCategoryColor(log.category)}`}>
                      {log.category}
                    </span>
                  </div>
                  
                  <p className="text-sm text-gray-600 pt-2 border-t border-gray-100">
                    {typeof log.details === 'object' && log.details !== null 
                      ? (log.details.description || Object.entries(log.details)
                          .filter(([key]) => !['timestamp', 'ip_address', 'user_agent'].includes(key))
                          .map(([key, value]) => `${key}: ${value}`)
                          .join(', ') || 'No details')
                      : (log.details || 'No details')
                    }
                  </p>
                  
                  <div className="flex justify-between pt-2 border-t border-gray-100">
                    <span className="text-xs text-gray-500">{log.timestamp}</span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-600">IP Address</span>
                    <span className="text-xs text-gray-900">{log.ip}</span>
                  </div>
                  
                  <p className="text-xs text-gray-400 pt-1">{log.id}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex justify-center">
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
    </div>
  );
}
