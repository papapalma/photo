import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Trash2, AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { membersAPI, Member } from "../../services/api";

interface EditMemberModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: Member | null;
  onUpdated?: (member: Member) => void;
  onDeleted?: (memberId: number) => void;
}

export function EditMemberModal({ open, onOpenChange, member, onUpdated, onDeleted }: EditMemberModalProps) {
  const [formData, setFormData] = useState({
    name: member?.name || '',
    email: member?.email || '',
    role: member?.role || '',
    status: member ? (member.is_active ? 'active' : 'inactive') : '',
  });
  const [showSoftDelete, setShowSoftDelete] = useState(false);
  const [showPermanentDelete, setShowPermanentDelete] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) return;
    setSubmitting(true);
    try {
      const payload: any = {
        name: formData.name,
        email: formData.email,
        role: formData.role || undefined,
        is_active: formData.status === 'active',
      };
      const response = await membersAPI.updateMember(member.id, payload);
      if (response && (response as any).success) {
        const updated: Member = (response as any).data;
        if (onUpdated) onUpdated(updated);
      }
      console.log('Updated user data:', payload);
      onOpenChange(false);
    } catch (err) {
      console.error('Failed to update user:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSoftDelete = async () => {
    if (!member) return
    setSubmitting(true)
    try {
      const response = await membersAPI.updateMember(member.id, { is_active: false } as any)
      if (response && (response as any).success) {
        if (onUpdated) onUpdated((response as any).data as Member);
      }
      setShowSoftDelete(false)
      onOpenChange(false)
    } catch (err) {
      console.error('Failed to deactivate user:', err)
    } finally {
      setSubmitting(false)
    }
  };

  const handlePermanentDelete = async () => {
    if (!member) return
    setSubmitting(true)
    try {
      const response = await membersAPI.deleteMember(member.id)
      if (response && (response as any).success) {
        if (onDeleted) onDeleted(member.id);
      }
      setShowPermanentDelete(false)
      onOpenChange(false)
    } catch (err) {
      console.error('Failed to permanently delete user:', err)
    } finally {
      setSubmitting(false)
    }
  };

  if (!member) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Update user information for {member.name}
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Full Name</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="rounded-xl"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-email">Email Address</Label>
              <Input
                id="edit-email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="rounded-xl"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-role">User Role</Label>
                <Select 
                  value={formData.role} 
                  onValueChange={(value: string) => setFormData({ ...formData, role: value })}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="member">Member</SelectItem>
                    <SelectItem value="officer">Officer</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-status">Status</Label>
                <Select 
                  value={formData.status} 
                  onValueChange={(value: string) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="flex-1 rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20]"
                disabled={submitting}
              >
                {submitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>

            <div className="border-t pt-4 space-y-2">
              <p className="text-sm text-gray-600 mb-3">Danger Zone</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowSoftDelete(true)}
                className="w-full rounded-xl border-orange-300 text-orange-600 hover:bg-orange-50"
              >
                Deactivate User
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowPermanentDelete(true)}
                className="w-full rounded-xl border-red-300 text-red-600 hover:bg-red-50 gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Delete Permanently
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showSoftDelete} onOpenChange={setShowSoftDelete}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-600" />
              Deactivate User?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will set {member.name}'s status to Inactive. They can be reactivated later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleSoftDelete}
              className="rounded-xl bg-orange-600 hover:bg-orange-700"
            >
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showPermanentDelete} onOpenChange={setShowPermanentDelete}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-red-600" />
              Delete Permanently?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete {member.name} and all associated data. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handlePermanentDelete}
              className="rounded-xl bg-red-600 hover:bg-red-700"
            >
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
