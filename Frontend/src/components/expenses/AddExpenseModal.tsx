import { useState, useEffect } from "react";
import { expensesAPI } from "../../services/api";
import { toast } from "../../services/toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Textarea } from "../ui/textarea";

interface AddExpenseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: () => void;
}

export function AddExpenseModal({ open, onOpenChange, onCreated }: AddExpenseModalProps) {
  // Get today's date in YYYY-MM-DD format
  const today = new Date().toISOString().split('T')[0];
  
  const [formData, setFormData] = useState({
    date: today,
    category: '',
    customCategory: '',
    description: '',
    vendor: '',
    amount: '',
    notes: '',
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [categories, setCategories] = useState<string[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // basic client-side validation
    if (!formData.category) {
      toast.error('Please select a category');
      return;
    }
    if (formData.category === 'other' && !formData.customCategory.trim()) {
      toast.error('Please enter a custom category name');
      return;
    }
    const amountNum = parseFloat(formData.amount as unknown as string || '0');
    if (isNaN(amountNum) || amountNum <= 0) {
      toast.error('Please enter a valid amount greater than 0');
      return;
    }

    try {
      // clear previous server errors
      setErrors({});
      const finalCategory = formData.category === 'other' ? formData.customCategory : formData.category;
      const fd = new FormData();
      fd.append('date', formData.date);
      fd.append('category', finalCategory);
      fd.append('description', formData.description);
      fd.append('vendor', formData.vendor);
      fd.append('amount', amountNum.toFixed(2));
      fd.append('notes', formData.notes || '');

      // call API
      await expensesAPI.createExpense(fd);
      toast.success('Expense added');
      setErrors({});
      // notify parent
      if (onCreated) onCreated();
      onOpenChange(false);
      setFormData({ date: today, category: '', customCategory: '', description: '', vendor: '', amount: '', notes: '' });
    } catch (err: any) {
      console.error('Failed to create expense', err);
      // If Laravel validation errors are returned, surface them per-field
      const resp = err?.response?.data;
      if (resp && resp.errors && typeof resp.errors === 'object') {
        setErrors(resp.errors as Record<string, string[]>);
        // join all messages for a concise toast
        const all = Object.values(resp.errors).flat().join('\n');
        toast.error(all);
      } else {
        const msg = resp?.message || err?.message || 'Failed to create expense';
        toast.error(msg);
      }
    }
  };

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    const load = async () => {
      setLoadingCategories(true);
      try {
        const res = await expensesAPI.getCategories();
        if (mounted && res && res.data) {
          // ensure "other" is available separately; keep list unique
          setCategories(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.error('Failed to load categories', err);
      } finally {
        if (mounted) setLoadingCategories(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] rounded-2xl">
        <DialogHeader>
          <DialogTitle>Add New Expense</DialogTitle>
          <DialogDescription>
            Record a new expense for the organization.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="rounded-xl"
              required
              max={today}
            />
            {errors.date?.[0] && <p className="text-sm text-red-600">{errors.date[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select 
              value={formData.category} 
              onValueChange={(value) => setFormData({ ...formData, category: value, customCategory: '' })}
              required
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {loadingCategories && <SelectItem value="__loading__" disabled>Loading...</SelectItem>}
                {!loadingCategories && categories.length === 0 && (
                  <SelectItem value="__no_categories__" disabled>No categories found</SelectItem>
                )}
                {!loadingCategories && categories.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
            {errors.category?.[0] && <p className="text-sm text-red-600">{errors.category[0]}</p>}
          </div>

          {formData.category === 'other' && (
            <div className="space-y-2">
              <Label htmlFor="customCategory">Custom Category</Label>
              <Input
                id="customCategory"
                placeholder="Enter custom category name"
                value={formData.customCategory}
                onChange={(e) => setFormData({ ...formData, customCategory: e.target.value })}
                className="rounded-xl"
                required
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              placeholder="Brief description of expense"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="rounded-xl"
              required
            />
            {errors.description?.[0] && <p className="text-sm text-red-600">{errors.description[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="vendor">Vendor/Supplier</Label>
            <Input
              id="vendor"
              placeholder="Enter vendor name"
              value={formData.vendor}
              onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
              className="rounded-xl"
              required
            />
            {errors.vendor?.[0] && <p className="text-sm text-red-600">{errors.vendor[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Amount (₱)</Label>
            <Input
              id="amount"
              type="number"
              placeholder="0.00"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="rounded-xl"
              required
              min="0"
              step="0.01"
            />
            {errors.amount?.[0] && <p className="text-sm text-red-600">{errors.amount[0]}</p>}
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
            >
              Add Expense
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}