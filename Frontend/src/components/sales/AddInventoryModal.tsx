import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { inventoryAPI } from "../../services/api";

interface AddInventoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (product?: any) => void;
}

export function AddInventoryModal({ open, onOpenChange, onSuccess }: AddInventoryModalProps) {
  const [formData, setFormData] = useState({ name: '', price: '', stock: '' });
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [serverErrors, setServerErrors] = useState<string[]>([]);

  const validate = () => {
    const errors: string[] = [];
    if (!formData.name.trim()) errors.push('Product name is required.');
    const price = parseFloat(formData.price);
    if (Number.isNaN(price) || price < 0) errors.push('Price must be a number >= 0.');
    const stock = parseInt(formData.stock, 10);
    if (Number.isNaN(stock) || stock < 0) errors.push('Stock must be an integer >= 0.');
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors([]);
    setServerErrors([]);

    const errors = validate();
    if (errors.length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const res: any = await inventoryAPI.addItem({
        name: formData.name.trim(),
        price: parseFloat(formData.price) || 0,
        stock: parseInt(formData.stock, 10) || 0,
      });

      onSuccess?.(res?.data);

      setFormData({ name: '', price: '', stock: '' });
      onOpenChange(false);
    } catch (err: any) {
      console.error('Failed to add inventory item', err);
      const validation = err?.response?.data?.errors;
      if (validation && typeof validation === 'object') {
        const flat = Object.values(validation).flat().map((v: any) => String(v));
        setServerErrors(flat);
      } else {
        const msg = err?.response?.data?.message || err?.message || 'Failed to add inventory item.';
        setServerErrors([String(msg)]);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[520px] max-w-[95%] rounded-2xl">
        <DialogHeader>
          <DialogTitle>Add Product</DialogTitle>
          <DialogDescription>Add a new product to the inventory.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="name">Product Name</Label>
            <Input
              id="name"
              placeholder="e.g., Photo Paper A4"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="rounded-xl"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">Price (₱)</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="rounded-xl"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock">Initial Stock</Label>
              <Input
                id="stock"
                type="number"
                placeholder="0"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                className="rounded-xl"
                required
                min="0"
              />
            </div>
          </div>

          {formErrors.length > 0 && (
            <div className="p-2 rounded bg-rose-50 border border-rose-200 text-rose-800">
              {formErrors.map((f, i) => (
                <div key={i} className="text-sm">{f}</div>
              ))}
            </div>
          )}

          {serverErrors.length > 0 && (
            <div className="p-2 rounded bg-rose-50 border border-rose-200 text-rose-800">
              {serverErrors.map((f, i) => (
                <div key={i} className="text-sm">{f}</div>
              ))}
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1 rounded-xl"
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20]"
              disabled={submitting}
            >
              {submitting ? 'Adding...' : 'Add Product'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
