import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { transactionsAPI, inventoryAPI } from '../../services/api';
import { toast } from '../../services/toast';

interface NewTransactionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (transaction?: any) => void;
}

interface ProductBrief {
  id: number;
  name: string;
  price: number;
  stock: number;
}

interface LineItem {
  product_id: number | null;
  name?: string;
  quantity: number;
  unit_price: number;
  editable?: boolean;
}

export const NewTransactionModal: React.FC<NewTransactionModalProps> = ({ open, onOpenChange, onSuccess }) => {
  const [products, setProducts] = useState<ProductBrief[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [transactionDate, setTransactionDate] = useState<string>(new Date().toISOString().split('T')[0]);
  // Only a single line item is allowed per transaction
  // Only a single line item is allowed per transaction
  const [items, setItems] = useState<LineItem[]>([{ product_id: null, quantity: 1, unit_price: 0, editable: true }]);
  const [productSearch, setProductSearch] = useState('');
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [serverError, setServerError] = useState<string | null>(null);
  // success message replaced by site toast notifications
  
  const liveValidationErrors = useMemo(() => {
    const errors: string[] = [];
    items.forEach((it, idx) => {
      if (!it.product_id) errors.push(`Line ${idx + 1}: product is required.`);
      if (!it.quantity || it.quantity < 1) errors.push(`Line ${idx + 1}: quantity must be at least 1.`);
      if (it.unit_price == null || isNaN(it.unit_price) || it.unit_price < 0) errors.push(`Line ${idx + 1}: unit price must be 0 or greater.`);
      const prod = products.find(p => p.id === it.product_id);
      if (prod && it.quantity > prod.stock) errors.push(`Line ${idx + 1}: quantity (${it.quantity}) exceeds stock (${prod.stock}).`);
    });
    return errors;
  }, [items, products]);

  const hasClientErrors = liveValidationErrors.length > 0;

  useEffect(() => {
    if (!open) return;
    const load = async () => {
      setLoadingProducts(true);
      try {
        const res = await inventoryAPI.getProducts(1);
        console.log('[NewTransactionModal] raw products response =', res);
        // API responses vary; normalize to an array of products regardless of shape
        const payload: any = res;
        let list: any[] = [];
        // common shapes we've seen:
        // 1) payload = [ ... ]
        // 2) payload = { data: [ ... ] }
        // 3) payload = { data: { inventory: [ ... ] } }
        // 4) payload = { inventory: [ ... ] }
        // 5) payload = { products: [ ... ] }
        // 6) payload = { items: [ ... ] }
        if (Array.isArray(payload)) list = payload;
        else if (payload && Array.isArray(payload.data)) list = payload.data;
        else if (payload && payload.data && Array.isArray(payload.data.inventory)) list = payload.data.inventory;
        else if (payload && payload.data && Array.isArray(payload.data.data)) list = payload.data.data;
        else if (payload && Array.isArray(payload.inventory)) list = payload.inventory;
        else if (payload && Array.isArray(payload.products)) list = payload.products;
        else if (payload && Array.isArray(payload.items)) list = payload.items;
        else list = [];

        setProducts(list.map((p: any) => {
          // attempt multiple possible property names
          const price = p.price ?? p.unit_price ?? p.amount ?? 0;
          const stock = p.stock ?? p.quantity_in_stock ?? p.qty ?? 0;
          return ({ id: p.id, name: p.name || p.title || p.product_name || `#${p.id}`, price: Number(price) || 0, stock: Number(stock) || 0 });
        }));
        console.log('[NewTransactionModal] normalized products count =', list.length, 'sample=', list.slice(0,5));
      } catch (err) {
        console.error('Failed to load products', err);
      } finally {
        setLoadingProducts(false);
      }
    };
    load();
  }, [open]);

  // focus the date field when the modal opens for faster entry
  const dateRef = useRef<HTMLInputElement | null>(null);
  const quantityRef = useRef<HTMLInputElement | null>(null);
  const priceRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (open) {
      setTimeout(() => dateRef.current?.focus(), 80);
    }
  }, [open]);

  // Total amount (no tax/discounts for now)
  const total = useMemo(() => {
    return items.reduce((sum, it) => sum + (it.unit_price || 0) * (it.quantity || 0), 0);
  }, [items]);

  const updateItem = (index: number, patch: Partial<LineItem>) => {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  };

  // No multiple rows allowed — helpers kept for API compatibility but not used in UI
  const addItemRow = () => setItems([{ product_id: null, quantity: 1, unit_price: 0 }]);
  const removeItemRow = (_index: number) => setItems([{ product_id: null, quantity: 1, unit_price: 0 }]);

  const handleSubmit = async (e: React.FormEvent | null, keepOpen: boolean = false) => {
    if (e) e.preventDefault();
    setSubmitting(true);
    setFormErrors([]);
    setServerError(null);

    // Client-side validation
    const errors: string[] = [];
    if (!items || items.length === 0) {
      errors.push('Add at least one line item.');
    }
    items.forEach((it, idx) => {
      if (!it.product_id) errors.push(`Line ${idx + 1}: product is required.`);
      if (!it.quantity || it.quantity < 1) errors.push(`Line ${idx + 1}: quantity must be at least 1.`);
      if (it.unit_price == null || isNaN(it.unit_price) || it.unit_price < 0) errors.push(`Line ${idx + 1}: unit price must be 0 or greater.`);
    });
    if (errors.length) {
      setFormErrors(errors);
      setSubmitting(false);
      return;
    }
    try {
      const payload = {
        customer_name: customerName || 'Walk-in',
        payment_method: paymentMethod,
        // no tax field sent (backend will default to 0 when null)
        transaction_date: transactionDate,
        total_amount: Number(total.toFixed(2)),
        status: 'completed',
        items: items.filter(it => it.product_id).map(it => ({ product_id: it.product_id, quantity: it.quantity, unit_price: it.unit_price }))
      };
      const res: any = await transactionsAPI.createTransaction(payload);
      console.log('[NewTransactionModal] created transaction response =', res);
      // pass created transaction back to parent for optimistic update
      onSuccess?.(res?.data);
      // if keepOpen is false, close modal; otherwise keep it open for the next transaction
      if (!keepOpen) {
        onOpenChange(false);
      } else {
        toast.success('Transaction saved', { description: 'Ready for the next sale.' });
      }
      // reset form fields for next entry
      setCustomerName('');
      setPaymentMethod('cash');
      setItems([{ product_id: null, quantity: 1, unit_price: 0 }]);
    } catch (err) {
      console.error('Failed to create transaction', err);
      // Try to display server validation errors (Laravel format)
      const anyErr: any = err;
      const msg = anyErr?.response?.data?.message || anyErr?.message || 'Failed to create transaction.';
      const validation = anyErr?.response?.data?.errors;
      if (validation && typeof validation === 'object') {
        const flat = Object.values(validation).flat().map((v: any) => String(v));
        setFormErrors(flat);
      } else {
        setServerError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[520px] max-w-[95%] rounded-2xl bg-white shadow-xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-medium">New Transaction</DialogTitle>
            <DialogDescription className="text-sm text-gray-500">Create a new sales transaction with line items.</DialogDescription>
          </DialogHeader>

        <form onSubmit={handleSubmit} onKeyDown={(e) => { if (e.ctrlKey && e.key === 'Enter') { handleSubmit(null, true); } }} className="space-y-4 mt-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Transaction Date</Label>
              <Input ref={dateRef} className="rounded-full px-4 py-3 bg-gray-50 border border-gray-200" type="date" value={transactionDate} onChange={(e) => setTransactionDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Customer Name</Label>
              <Input className="rounded-full px-4 py-3 bg-gray-50 border border-gray-200" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer name (optional)" />
              <div className="text-xs text-gray-500">Leave blank for a Walk-in customer</div>
            </div>
            <div className="space-y-2">
              <Label>Payment Method</Label>
              <Select onValueChange={(val) => setPaymentMethod(val)} defaultValue={paymentMethod}>
                <SelectTrigger className="w-full rounded-full h-12">
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="gcash">GCash</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="rounded-md border p-3">
            <div className="text-sm font-medium mb-2">Items</div>
            <div className="text-xs text-gray-500 mb-2">Select products from inventory. If a product is missing, add it first via Add Item.</div>
            <div className="my-2">
              <div className="text-xs text-gray-500">Tip: start typing to quickly find a product. If a product is missing, add it first via Add Item.</div>
            </div>
            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center mb-3">
                <div className="col-span-5">
                  <Select
                    // key ensures Select re-renders when products list changes (fixes some Radix edge cases)
                    key={`product-select-${idx}-${products.length}`}
                    value={it.product_id ? String(it.product_id) : undefined}
                    onOpenChange={(open) => console.log(`[NewTransactionModal] product select ${idx} open=`, open)}
                      onValueChange={(val) => {
                        console.log('[NewTransactionModal] product selected val=', val);
                        if (!val || val === '__no_products__') return; // ignore sentinel/empty
                        const pid = parseInt(val, 10);
                        const prod = products.find(p => p.id === pid);
                        // update item and then focus quantity for quick entry
                        updateItem(idx, { product_id: pid, unit_price: prod?.price ?? 0, name: prod?.name });
                        setTimeout(() => quantityRef.current?.focus(), 50);
                      }}
                  >
                    <SelectTrigger className="rounded-full h-12">
                      <SelectValue placeholder={loadingProducts ? 'Loading products...' : (products.length === 0 ? 'No products available' : 'Select product')} />
                    </SelectTrigger>
                    <SelectContent>
                      <div className="px-3 pt-2 pb-2">
                        <Input placeholder="Search products..." value={productSearch} onChange={(e) => setProductSearch(e.target.value)} className="w-full" />
                      </div>
                      {products.length === 0 && !loadingProducts ? (
                        <SelectItem value="__no_products__" disabled>No products found</SelectItem>
                      ) : (
                        (() => {
                          const filtered = products.filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()) || String(p.id) === productSearch);
                          if (filtered.length === 0) return <SelectItem value="__no_products__" disabled>No products match "{productSearch}"</SelectItem>;
                          return filtered.map(p => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              <div className="flex justify-between items-center w-full">
                                <div className="truncate">{p.name}</div>
                                <div className="ml-2 text-xs text-gray-500">₱{p.price} • {p.stock} in stock</div>
                              </div>
                            </SelectItem>
                          ));
                        })()
                      )}
                    </SelectContent>
                  </Select>
                </div>
                    <div className="col-span-2">
                          <div className="flex flex-col">
                            <Label className="text-xs mb-1">Quantity</Label>
                            <div className="flex items-center gap-2">
                              <Input
                                ref={quantityRef}
                                type="number"
                                min={1}
                                placeholder="1"
                                value={String(it.quantity)}
                                onChange={(e) => updateItem(idx, { quantity: parseInt(e.target.value || '1', 10) })}
                                className={(() => {
                                  const prod = products.find(p => p.id === it.product_id);
                                  return (prod && it.quantity > prod.stock) ? 'rounded-full px-4 py-3 border-rose-500' : 'rounded-full px-4 py-3 bg-gray-50 border border-gray-200';
                                })()}
                              />
                              {/* show remaining stock */}
                              <div className="text-xs text-neutral-500">
                                {(() => {
                                  const prod = products.find(p => p.id === it.product_id);
                                  return prod ? `${prod.stock} in stock` : '';
                                })()}
                              </div>
                            </div>
                          </div>
                        </div>
                <div className="col-span-3">
                  <div className="flex flex-col">
                    <Label className="text-xs mb-1">Price</Label>
                    <div className="flex items-center">
                      <div className="flex items-center rounded-full bg-gray-50 border border-gray-200 px-3 py-2 w-full">
                        <span className="text-sm mr-2">₱</span>
                        <Input
                          ref={priceRef}
                          className="flex-1 bg-transparent p-0 h-8"
                          type="number"
                          step="0.01"
                          min={0}
                          placeholder="0.00"
                          value={String(it.unit_price)}
                          onChange={(e) => updateItem(idx, { unit_price: parseFloat(e.target.value || '0') })}
                          onBlur={(e) => {
                            const v = parseFloat(e.target.value || '0');
                            updateItem(idx, { unit_price: Number(v.toFixed(2)) });
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                {/* No remove control: only one product can be sold per transaction */}
                <div className="col-span-2" />
                {/* inline per-line validation messages to guide the user */}
                {(() => {
                  const lineErrors: string[] = [];
                  const prod = products.find(p => p.id === it.product_id);
                  if (!it.product_id) lineErrors.push('Please select a product.');
                  if (!it.quantity || it.quantity < 1) lineErrors.push('Quantity must be at least 1.');
                  if (it.unit_price == null || isNaN(it.unit_price) || it.unit_price < 0) lineErrors.push('Unit price must be 0 or greater.');
                  if (prod && it.quantity > prod.stock) lineErrors.push(`Only ${prod.stock} left in stock.`);
                  if (lineErrors.length > 0) {
                    return (
                      <div className="col-span-12 mt-1">
                        {lineErrors.map((le, li) => (
                          <div key={li} className="text-xs text-rose-700">{le}</div>
                        ))}
                      </div>
                    );
                  }
                  return null;
                })()}
              </div>
                ))}

            {formErrors.length > 0 && (
              <div className="mt-2 p-2 rounded bg-rose-50 border border-rose-200 text-rose-800">
                {formErrors.map((f, i) => (
                  <div key={i} className="text-sm">{f}</div>
                ))}
              </div>
            )}
            {serverError && (
              <div className="mt-2 p-2 rounded bg-rose-50 border border-rose-200 text-rose-800 text-sm">{serverError}</div>
            )}

            {/* Add Item removed — only one product allowed per transaction */}
          </div>

            <div className="flex justify-end items-center">
              <div className="text-right">
                <div className="text-sm text-gray-500">Total</div>
                <div className="text-xl font-semibold text-green-800 bg-green-50 inline-block px-4 py-2 rounded-full">₱{total.toFixed(2)}</div>
              </div>
            </div>

          <div className="flex gap-3 pt-4 items-center">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting} className="rounded-full px-6 py-3 bg-white border border-gray-200 text-gray-700">Cancel</Button>
            <Button type="button" disabled={submitting || hasClientErrors} onClick={(e) => handleSubmit(e as any, true)} className="rounded-full px-6 py-3 bg-gray-100 text-gray-800">{submitting ? 'Saving...' : 'Save & New'}</Button>
            <Button type="submit" disabled={submitting || hasClientErrors} className="rounded-full px-6 py-3 bg-[#2E7D32] text-white">{submitting ? 'Saving...' : 'Save Transaction'}</Button>
            {/* Toast notifications will show on save & new */}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default NewTransactionModal;