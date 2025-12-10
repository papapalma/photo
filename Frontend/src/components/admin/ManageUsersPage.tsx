import { useEffect, useMemo, useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { toast } from 'sonner';
import { usersAPI } from '../../services/api';
import Spinner from '../ui/Spinner';
import { Trash2, UserCheck, RefreshCcw } from 'lucide-react';

export default function ManageUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [perPage] = useState(20);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [availableRoles, setAvailableRoles] = useState<string[]>([]);
  const [confirmUser, setConfirmUser] = useState<any | null>(null);
  const [restoringUser, setRestoringUser] = useState<any | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const paramsRole = roleFilter !== 'all' ? roleFilter : undefined;
      const resp = await usersAPI.listUsers(page, perPage, search || undefined, paramsRole);
      // Note: usersAPI.listUsers currently supports search only; for role filtering we adjusted backend to accept 'role' param.
      // Axios instance will include query via api.get(`/admin/users?${params}`) — we keep search in function and role via appended param below.
      const payload = (resp as any)?.data ?? resp;
      const list = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
      setUsers(list);
    } catch (e: any) {
      console.error('Failed to load users', e);
      setError('Failed to load users');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, roleFilter, search]);

  useEffect(() => {
    usersAPI.getRoles()
      .then((resp:any) => {
        const payload = resp?.data ?? resp;
        const roles = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];
        setAvailableRoles(roles);
      })
      .catch(() => setAvailableRoles(['admin','treasurer','secretary','member','user']));
  }, []);

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadUsers();
  };

  const handleSoftDelete = async (user: any) => {
    try {
      await usersAPI.softDeleteUser(user.id);
      toast.success(`User ${user.name ?? user.email ?? user.id} has been soft-deleted.`);
      setConfirmUser(null);
      loadUsers();
    } catch (e: any) {
      console.error('Soft delete failed', e);
      toast.error(e?.response?.data?.message || 'Failed to soft delete user');
    }
  };

  const handleRestore = async (user: any) => {
    try {
      await usersAPI.restoreUser(user.id);
      toast.success(`User ${user.name ?? user.email ?? user.id} has been restored.`);
      setRestoringUser(null);
      loadUsers();
    } catch (e: any) {
      console.error('Restore failed', e);
      toast.error(e?.response?.data?.message || 'Failed to restore user');
    }
  };

  const RenderStatus = ({ user }: { user: any }) => {
    const deleted = !!(user.deleted_at || user.is_deleted || user.deleted);
    return (
      <span className={`px-2 py-1 rounded-md text-xs ${deleted ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}> 
        {deleted ? 'Deleted' : 'Active'}
      </span>
    );
  };

  return (
    <div className="p-4 md:p-6 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">Manage Users</h2>
        <Button variant="outline" onClick={loadUsers} className="rounded-xl"><RefreshCcw className="w-4 h-4 mr-2"/>Refresh</Button>
      </div>

      <Card className="p-4 rounded-2xl border border-gray-200 shadow-sm">
        <form onSubmit={onSearchSubmit} className="flex flex-wrap gap-3 items-center">
          <Input placeholder="Search by name or email" value={search} onChange={(e)=>setSearch(e.target.value)} className="rounded-xl"/>
          <Select value={roleFilter} onValueChange={(v)=>setRoleFilter(v)}>
            <SelectTrigger className="w-40 rounded-xl"><SelectValue placeholder="Role" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              {availableRoles.map(r => (
                <SelectItem key={r} value={String(r)}>{String(r)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="submit" className="rounded-xl">Search</Button>
        </form>
      </Card>

      <Card className="p-0 rounded-2xl border border-gray-200 overflow-hidden flex-1 flex">
        <div className="overflow-x-auto w-full">
          <table className="w-full table-fixed">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left text-xs font-semibold text-gray-700 p-3 w-16">ID</th>
                <th className="text-left text-xs font-semibold text-gray-700 p-3 w-1/5">Name</th>
                <th className="text-left text-xs font-semibold text-gray-700 p-3 w-1/5">Email</th>
                <th className="text-left text-xs font-semibold text-gray-700 p-3 w-28">Role</th>
                <th className="text-left text-xs font-semibold text-gray-700 p-3 w-24">Status</th>
                <th className="text-right text-xs font-semibold text-gray-700 p-3 w-40">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="p-6 text-center"><Spinner size={18} label="Loading users..."/></td></tr>
              ) : users.length ? users.map((u) => (
                <tr key={u.id} className="border-t">
                  <td className="p-3 text-sm text-gray-900">{u.id}</td>
                  <td className="p-3 text-sm text-gray-900 break-words">{u.name ?? '—'}</td>
                  <td className="p-3 text-sm text-gray-700 break-words">{u.email ?? '—'}</td>
                  <td className="p-3 text-sm text-gray-700">{u.role ?? u.type ?? 'user'}</td>
                  <td className="p-3"><RenderStatus user={u}/></td>
                  <td className="p-3 text-right">
                    {u.deleted_at || u.is_deleted || u.deleted ? (
                      <Button size="sm" variant="outline" onClick={()=>setRestoringUser(u)} className="rounded-lg"><UserCheck className="w-3 h-3 mr-2"/>Restore</Button>
                    ) : (
                      <Button size="sm" variant="destructive" onClick={()=>setConfirmUser(u)} className="rounded-lg"><Trash2 className="w-3 h-3 mr-2"/>Soft Delete</Button>
                    )}
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={6} className="p-6 text-center text-sm text-gray-500">No users found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Confirm Soft Delete */}
      <Dialog open={!!confirmUser} onOpenChange={(o)=>{ if (!o) setConfirmUser(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Soft Delete User</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-600">Are you sure you want to soft delete <strong>{confirmUser?.name ?? confirmUser?.email ?? 'this user'}</strong>? They can be restored later.</p>
          <DialogFooter>
            <div className="flex gap-2">
              <Button variant="outline" onClick={()=>setConfirmUser(null)}>Cancel</Button>
              <Button variant="destructive" onClick={()=> confirmUser && handleSoftDelete(confirmUser)}>Soft Delete</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Restore */}
      <Dialog open={!!restoringUser} onOpenChange={(o)=>{ if (!o) setRestoringUser(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Restore User</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-600">Restore <strong>{restoringUser?.name ?? restoringUser?.email ?? 'this user'}</strong> to active status?</p>
          <DialogFooter>
            <div className="flex gap-2">
              <Button variant="outline" onClick={()=>setRestoringUser(null)}>Cancel</Button>
              <Button onClick={()=> restoringUser && handleRestore(restoringUser)}>Restore</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
