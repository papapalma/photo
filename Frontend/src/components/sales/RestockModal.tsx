import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { inventoryAPI } from "../../services/api";

interface RestockModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: number;
  itemName: string;
  currentStock: number;
}

export function RestockModal({ open, onOpenChange, productId, itemName, currentStock }: RestockModalProps) {
  const [formData, setFormData] = useState({
    quantity: '',
    supplier: '',
    cost: '',
    notes: '',
  });

  const newStock = currentStock + (parseInt(formData.quantity) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Call inventory API with the expected `product_id` field.
      await inventoryAPI.restockItem({
        product_id: productId,
        quantity: parseInt(formData.quantity, 10),
        supplier: formData.supplier,
        cost: parseFloat(formData.cost),
        notes: formData.notes,
      });
      console.log('Restock data submitted:', { product_id: productId, itemName, ...formData, newStock });
      onOpenChange(false);
      setFormData({ quantity: '', supplier: '', cost: '', notes: '' });
    } catch (err) {
      console.error('Failed to restock item', err);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] rounded-2xl">
        <DialogHeader>
          <DialogTitle>Restock Item</DialogTitle>
          <DialogDescription>
            Add stock for {itemName}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="p-4 bg-gray-50 rounded-xl space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Current Stock:</span>
              <span>{currentStock}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Add Quantity:</span>
              <span>+{formData.quantity || 0}</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-2 mt-2">
              <span className="text-gray-900">New Stock:</span>
              <span className="text-[#2E7D32]">{newStock}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity to Add</Label>
            <Input
              id="quantity"
              type="number"
              placeholder="0"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              className="rounded-xl"
              required
              min="1"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="supplier">Supplier</Label>
            <Input
              id="supplier"
              placeholder="Enter supplier name"
              value={formData.supplier}
              onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
              className="rounded-xl"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cost">Total Cost (₱)</Label>
            <Input
              id="cost"
              type="number"
              placeholder="0.00"
              value={formData.cost}
              onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
              className="rounded-xl"
              required
              min="0"
              step="0.01"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Additional notes about this restock..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="rounded-xl resize-none"
              rows={2}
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
            >
              Confirm Restock
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
