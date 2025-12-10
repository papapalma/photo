import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { membersAPI, Member } from "../../services/api";

interface AddMemberModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (member: Member) => void;
}

export function AddMemberModal({ open, onOpenChange, onCreated }: AddMemberModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    studentId: '',
    role: '',
    year: '',
    course: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // Build payload for API - keep fields simple and let backend map additional fields
      const payload: any = {
        name: formData.name,
        email: formData.email,
        student_id: formData.studentId || undefined,
        year: formData.year || undefined,
        course: formData.course || undefined,
        role: formData.role || 'member',
      };

      const response = await membersAPI.createMember(payload);
      console.log('Create user response:', response);
      if (response && (response as any).success) {
        const created: Member = (response as any).data;
        if (onCreated) onCreated(created);
      }
      // Close modal and reset
      onOpenChange(false);
      setFormData({ name: '', email: '', studentId: '', role: '', year: '', course: '' });
    } catch (err) {
      console.error('Failed to create user:', err);
      // TODO: show UI toast/notification
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] rounded-2xl">
        <DialogHeader>
          <DialogTitle>Add New User</DialogTitle>
          <DialogDescription>
            Add a new user (member) to the ITS organization directory.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              placeholder="Enter full name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="rounded-xl"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="email@its.edu"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="rounded-xl"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="studentId">Student ID</Label>
            <Input
              id="studentId"
              placeholder="Enter student ID"
              value={formData.studentId}
              onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
              className="rounded-xl"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="year">Year Level</Label>
              <Select 
                value={formData.year} 
                onValueChange={(value: string) => setFormData({ ...formData, year: value })}
                required
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1st Year</SelectItem>
                  <SelectItem value="2">2nd Year</SelectItem>
                  <SelectItem value="3">3rd Year</SelectItem>
                  <SelectItem value="4">4th Year</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">User Role</Label>
              <Select 
                value={formData.role} 
                onValueChange={(value: string) => setFormData({ ...formData, role: value })}
                required
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="officer">Officer</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="course">Course/Program</Label>
            <Input
              id="course"
              placeholder="e.g., BS Computer Science"
              value={formData.course}
              onChange={(e) => setFormData({ ...formData, course: e.target.value })}
              className="rounded-xl"
              required
            />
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
              {submitting ? 'Adding...' : 'Add User'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
