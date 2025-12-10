import { UserPlus, Search, Download, Edit2 } from "lucide-react";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Badge } from "../ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { useState, useMemo, useEffect } from "react";
import { membersAPI, Member, normalizeUser } from "../../services/api";
import { AddMemberModal } from "./AddMemberModal";
import { EditMemberModal } from "./EditMemberModal";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../ui/pagination";

// users (members) will be fetched from the API (membersAPI wraps /users?role=member)


export function MembersPage() {
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isEditMemberOpen, setIsEditMemberOpen] = useState(false);
    const [selectedMember, setSelectedMember] = useState<Member | null>(null);
    const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(false);
  const [apiTotalPages, setApiTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  
  const itemsPerPage = 10;

  const getDisplayName = (m: Member) => m?.name || '';
  
  // Fetch users (role=member) from API and apply local filters where needed
  useEffect(() => {
    let mounted = true;
    const fetchMembers = async () => {
      setLoading(true);
      try {
        const response = await membersAPI.getMembers(currentPage, itemsPerPage, searchQuery || undefined, statusFilter !== 'all' ? statusFilter : undefined);
        if (response.success && mounted) {
          const raw = response.data.data || [];
          // normalize incoming user shapes
          const normalized = raw.map((r: any) => normalizeUser(r));
          setMembers(normalized);
          setApiTotalPages(response.data.last_page || Math.max(1, Math.ceil((response.data.total || 0) / itemsPerPage)));
        }
      } catch (err) {
  console.error('Failed to fetch users:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchMembers();
    return () => { mounted = false; };
  }, [currentPage, searchQuery, statusFilter]);

  // Apply local filtering for roles (e.g., Officer vs Member) and search fallback if needed
  const filteredMembers = useMemo(() => {
    return members.filter((member) => {
      const matchesSearch =
        searchQuery === '' ||
        (member.name && member.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (member.email && member.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (String(member.id || '').toLowerCase().includes(searchQuery.toLowerCase()));

  const memberStatus = member.is_active ? 'active' : 'inactive';
  const matchesStatus = statusFilter === 'all' || memberStatus === statusFilter;
  const matchesRole = roleFilter === 'all' || (member.role && member.role.toLowerCase() === roleFilter);

      return matchesSearch && matchesStatus && matchesRole;
    });
  }, [members, searchQuery, statusFilter, roleFilter]);

  // API provides pagination info; use that for the pager
  const totalPages = apiTotalPages;

  const paginatedMembers = filteredMembers; // members already come paginated from API

  const handleEditMember = (member: Member) => {
    setSelectedMember(member);
    setIsEditMemberOpen(true);
  };

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-6 bg-[#F5F5F5] min-h-full">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Users</p>
              <h3 className="text-gray-900">248</h3>
              <p className="text-xs text-green-600 mt-2">+12 this month</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#2E7D32]/10 flex items-center justify-center">
              <UserPlus className="w-6 h-6 text-[#2E7D32]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Active Users</p>
              <h3 className="text-gray-900">235</h3>
              <p className="text-xs text-green-600 mt-2">94.8% activity rate</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#FFB300]/10 flex items-center justify-center">
              <UserPlus className="w-6 h-6 text-[#FFB300]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Officers</p>
              <h3 className="text-gray-900">18</h3>
              <p className="text-xs text-gray-600 mt-2">Leadership team</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#FF7043]/10 flex items-center justify-center">
              <UserPlus className="w-6 h-6 text-[#FF7043]" />
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 md:mb-6 gap-3">
          <h4 className="text-gray-900">User Directory</h4>
          <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:flex-initial">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input 
                placeholder="Search users..." 
                className="w-full md:w-64 rounded-xl pl-10"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
            <Select value={statusFilter} onValueChange={(value: string) => {
              setStatusFilter(value);
              setCurrentPage(1);
            }}>
              <SelectTrigger className="w-full md:w-40 rounded-xl">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
            <Select value={roleFilter} onValueChange={(value: string) => {
              setRoleFilter(value);
              setCurrentPage(1);
            }}>
              <SelectTrigger className="w-full md:w-40 rounded-xl">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="member">Member</SelectItem>
                <SelectItem value="officer">Officer</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              className="w-full md:w-auto rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] gap-2"
              onClick={() => setIsAddMemberOpen(true)}
            >
              <UserPlus className="w-4 h-4" />
              <span className="hidden md:inline">Add User</span>
              <span className="md:hidden">Add</span>
            </Button>
            <Button variant="outline" className="hidden md:flex rounded-xl gap-2">
              <Download className="w-4 h-4" />
              Export
            </Button>
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Sessions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedMembers.map((member: Member) => (
                <TableRow key={member.id}>
                  <TableCell>{member.id}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="bg-[#2E7D32] text-white text-xs">
                          {getDisplayName(member).split(' ').map((n: string) => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <span>{getDisplayName(member)}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-gray-600">{member.email}</TableCell>
                  <TableCell>
                    <Badge className={(member.role || '').toLowerCase() === 'officer' ? 'bg-[#FFB300] text-gray-900' : 'bg-gray-200 text-gray-700'}>
                      {member.role ? member.role.charAt(0).toUpperCase() + member.role.slice(1) : '-'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">{member.created_at}</TableCell>
                  <TableCell className="text-sm">{member.sessions ?? '-'}</TableCell>
                  <TableCell>
                    <span className={`px-3 py-1 rounded-full text-xs ${
                      (member.is_active ? 'Active' : 'Inactive') === 'Active' 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {member.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => handleEditMember(member)}
                      className="rounded-lg"
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {paginatedMembers.map((member: Member) => (
            <div key={member.id} className="p-4 bg-white border border-gray-200 rounded-xl">
              <div className="flex items-start gap-3 mb-3">
                <Avatar className="w-12 h-12 flex-shrink-0">
                  <AvatarFallback className="bg-[#2E7D32] text-white">
                    {getDisplayName(member).split(' ').map((n: string) => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-900 truncate">{getDisplayName(member)}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{member.id}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs flex-shrink-0 ${
                      (member.is_active ? 'Active' : 'Inactive') === 'Active' 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {member.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1 truncate">{member.email}</p>
                </div>
              </div>
              <div className="space-y-2 pt-3 border-t border-gray-100">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-600">Role</span>
                  <Badge className={(member.role || '').toLowerCase() === 'officer' ? 'bg-[#FFB300] text-gray-900' : 'bg-gray-200 text-gray-700'}>
                    {member.role ? member.role.charAt(0).toUpperCase() + member.role.slice(1) : '-'}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-gray-600">Joined</span>
                  <span className="text-sm text-gray-900">{member.created_at}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-gray-600">Sessions</span>
                  <span className="text-sm text-gray-900">{member.sessions ?? '-'}</span>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => handleEditMember(member)}
                  className="w-full rounded-lg mt-2"
                >
                  <Edit2 className="w-4 h-4 mr-2" />
                  Edit User
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-center">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                />
              </PaginationItem>
              {[...Array(totalPages)].map((_, i) => (
                <PaginationItem key={i}>
                  <PaginationLink 
                    size="sm"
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
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </Card>

      <AddMemberModal 
        open={isAddMemberOpen} 
        onOpenChange={setIsAddMemberOpen} 
        onCreated={(m: Member) => {
          // Prepend newly created member to list and reset filters/page
          setMembers(prev => [m, ...prev]);
          setCurrentPage(1);
        }}
      />
      
      <EditMemberModal 
        open={isEditMemberOpen} 
        onOpenChange={setIsEditMemberOpen}
        member={selectedMember}
        onUpdated={(m: Member) => {
          setMembers(prev => prev.map(pm => (pm.id === m.id ? m : pm)));
        }}
        onDeleted={(id: number) => {
          setMembers(prev => prev.filter(pm => pm.id !== id));
        }}
      />
    </div>
  );
}