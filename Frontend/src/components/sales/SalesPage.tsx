import { DollarSign, TrendingUp, Package, ShoppingCart } from "lucide-react";
import { MetricCard } from "../dashboard/MetricCard";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { useEffect, useState, useMemo } from "react";
import { NewTransactionModal } from "./NewTransactionModal";
import { AddInventoryModal } from "./AddInventoryModal";
import { RestockModal } from "./RestockModal";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../ui/pagination";
import { salesAPI } from "../../services/api";

export function SalesPage() {
  const [isNewTransactionOpen, setIsNewTransactionOpen] = useState(false);
  const [isAddInventoryOpen, setIsAddInventoryOpen] = useState(false);
  const [isRestockOpen, setIsRestockOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<{ id: number; name: string; stock: number } | null>(null);
  const [transactionPage, setTransactionPage] = useState(1);
  const [inventoryPage, setInventoryPage] = useState(1);
  const itemsPerPage = 10;

  const [transactions, setTransactions] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(false);
  const [loadingInventory, setLoadingInventory] = useState(false);
  const [transactionsError, setTransactionsError] = useState<string | null>(null);
  const [inventoryError, setInventoryError] = useState<string | null>(null);
  const [transactionTotalPages, setTransactionTotalPages] = useState(1);
  const [inventoryTotalPages, setInventoryTotalPages] = useState(1);

  // Search and status filter for transactions (client-side)
  const [transactionSearch, setTransactionSearch] = useState("");
  const [transactionStatus, setTransactionStatus] = useState("all");
  // Search and filter for inventory (client-side, applies to current page)
  const [inventorySearch, setInventorySearch] = useState("");
  const [inventoryFilter, setInventoryFilter] = useState("all");

  useEffect(() => {
    //TRANSACTIONS FETCH
    const fetchTransactions = async () => {
      setLoadingTransactions(true);
      setTransactionsError(null);
      try {
        const res = await salesAPI.getTransactions(transactionPage, itemsPerPage);
        // axios response interceptor may already unwrap { success, data } to `data`.
        // Normalize: if `res.data` exists use it, otherwise use `res` directly as paginator.
        const paginator = (res && (res as any).data) ? (res as any).data : res;
        console.log("API Transactions Response:", res);
        console.log("Paginator object:", paginator);

        const txList = Array.isArray(paginator?.data) ? paginator.data : (Array.isArray(paginator) ? paginator : []);
        setTransactions(txList);
        setTransactionTotalPages(
          paginator?.last_page ?? Math.ceil((paginator?.total ?? txList.length) / (paginator?.per_page ?? itemsPerPage))
        );
      } catch (err) {
        console.error("Failed to load transactions", err);
        setTransactionsError("Failed to load transactions");
      } finally {
        setLoadingTransactions(false);
      }
    };

    //INVENTORY FETCH
    const fetchInventory = async () => {
      setLoadingInventory(true);
      setInventoryError(null);
      try {
        const res = await salesAPI.getInventory(inventoryPage, itemsPerPage);
        const paginator = (res && (res as any).data) ? (res as any).data : res;
        console.log("API Inventory Response:", res);
        const invList = paginator?.inventory ?? paginator?.data ?? (Array.isArray(paginator) ? paginator : []);
        setInventory(invList);
        setInventoryTotalPages(paginator?.last_page ?? 1);
      } catch (err) {
        console.error("Failed to load inventory", err);
        setInventoryError("Failed to load inventory");
      } finally {
        setLoadingInventory(false);
      }
    };

    fetchTransactions();
    fetchInventory();
  }, [transactionPage, inventoryPage]);

  // client-side filtered view of the current page's transactions
  const filteredTransactions = useMemo(() => {
    const q = transactionSearch.trim().toLowerCase();
    return transactions.filter((txn) => {
      const matchesSearch =
        q === "" ||
        (txn.transaction_number && txn.transaction_number.toLowerCase().includes(q)) ||
        (txn.user && txn.user.name && txn.user.name.toLowerCase().includes(q));

      const matchesStatus =
        transactionStatus === "all" || (txn.status && txn.status.toLowerCase() === transactionStatus.toLowerCase());

      return matchesSearch && matchesStatus;
    });
  }, [transactions, transactionSearch, transactionStatus]);

  // client-side filtered view of the current page's inventory
  const filteredInventory = useMemo(() => {
    const q = inventorySearch.trim().toLowerCase();
    return inventory.filter((item) => {
      const matchesSearch =
        q === "" || (item.name && item.name.toLowerCase().includes(q));

      const matchesFilter =
        inventoryFilter === "all" ||
        (inventoryFilter === "low" && item.stock <= 10) ||
        (inventoryFilter === "high" && item.stock > 10);

      return matchesSearch && matchesFilter;
    });
  }, [inventory, inventorySearch, inventoryFilter]);

  // transactions and inventory are already the page items returned by the server
  const paginatedTransactions = transactions;
  const paginatedInventory = inventory;

  // Format date to 'January 1, 2025'
  const formatDateLong = (dateStr?: string | null) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  };

  const handleRestockClick = (id: number, itemName: string, currentStock: number) => {
    setSelectedItem({ id, name: itemName, stock: currentStock });
    setIsRestockOpen(true);
  };

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-6 bg-[#F5F5F5] min-h-full">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <MetricCard
          title="Today's Revenue"
          value="₱1,850"
          change="+15% vs yesterday"
          icon={DollarSign}
          iconColor="#2E7D32"
          trend="up"
        />
        <MetricCard
          title="Monthly Revenue"
          value="₱24,500"
          change="+18% vs last month"
          icon={TrendingUp}
          iconColor="#FFB300"
          trend="up"
        />
        <MetricCard
          title="Sessions Today"
          value="12"
          change="+3 from yesterday"
          icon={ShoppingCart}
          iconColor="#FF7043"
          trend="up"
        />
        <MetricCard
          title="Low Stock Items"
          value="1"
          change="Photo Frames"
          icon={Package}
          iconColor="#9E9E9E"
          trend="neutral"
        />
      </div>

      <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 md:mb-6 gap-3">
          <h4 className="text-gray-900">Recent Transactions</h4>
          <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
              <Input
                placeholder="Search transactions..."
                className="flex-1 md:w-64 rounded-xl"
                value={transactionSearch}
                onChange={(e) => setTransactionSearch(e.target.value)}
              />
              <Select value={transactionStatus} onValueChange={(v) => setTransactionStatus(v)}>
                <SelectTrigger className="w-full md:w-40 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            <Button 
              className="w-full md:w-auto rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20]"
              onClick={() => setIsNewTransactionOpen(true)}
            >
              <span className="hidden sm:inline">New Transaction</span>
              <span className="sm:hidden">New</span>
            </Button>
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Transaction Number</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Total Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTransactions.map((txn) => (
                <TableRow key={txn.id}>
                  <TableCell>{txn.transaction_number}</TableCell>
                  <TableCell>{formatDateLong(txn.transaction_date || txn.created_at)}</TableCell>
                    <TableCell className="max-w-xs">
                      {(() => {
                        const items = txn.items ?? txn.items?.data ?? [];
                        if (!items || items.length === 0) return <span className="text-sm text-gray-500">—</span>;
                        const list = items.map((it: any) => {
                          const name = it.product?.name ?? it.product_name ?? it.name ?? `#${it.product_id ?? it.id ?? ''}`;
                          const qty = it.quantity ?? it.qty ?? 1;
                          return `${name} x${qty}`;
                        });
                        const preview = list.slice(0, 2).join(', ');
                        const more = list.length > 2 ? ` +${list.length - 2} more` : '';
                        return <span className="text-sm text-gray-700">{preview}{more}</span>;
                      })()}
                    </TableCell>
                  <TableCell>{txn.user?.name ?? '—'}</TableCell>
                  <TableCell>₱{txn.total_amount}</TableCell>
                  <TableCell>
                    <span className={`px-3 py-1 rounded-full text-xs ${
                      txn.status === 'completed' 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {txn.status}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {filteredTransactions.map((txn) => (
            <div key={txn.id} className="p-4 bg-white border border-gray-200 rounded-xl">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-sm text-gray-900">{txn.transaction_number}</p>
                  <p className="text-xs text-gray-500 mt-1">{formatDateLong(txn.transaction_date || txn.created_at)}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs ${
                  txn.status === 'completed' 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {txn.status}
                </span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-xs text-gray-600">Customer</span>
                  <span className="text-sm text-gray-900">{txn.user?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-gray-600">Items</span>
                  <span className="text-sm text-gray-900 max-w-[60%] truncate">
                    {(() => {
                      const items = txn.items ?? txn.items?.data ?? [];
                      if (!items || items.length === 0) return '—';
                      const list = items.map((it: any) => {
                        const name = it.product?.name ?? it.product_name ?? it.name ?? `#${it.product_id ?? it.id ?? ''}`;
                        const qty = it.quantity ?? it.qty ?? 1;
                        return `${name} x${qty}`;
                      });
                      return list.slice(0, 3).join(', ') + (list.length > 3 ? ` +${list.length - 3} more` : '');
                    })()}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                  <span className="text-xs text-gray-600">Amount</span>
                  <span className="text-gray-900">₱{txn.total_amount}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex justify-center">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  onClick={() => setTransactionPage(p => Math.max(1, p - 1))}
                  className={transactionPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                />
              </PaginationItem>
              {[...Array(transactionTotalPages)].map((_, i) => (
                <PaginationItem key={i}>
                  <PaginationLink 
                    onClick={() => setTransactionPage(i + 1)}
                    isActive={transactionPage === i + 1}
                    className="cursor-pointer"
                  >
                    {i + 1}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext 
                  onClick={() => setTransactionPage(p => Math.min(transactionTotalPages, p + 1))}
                  className={transactionPage === transactionTotalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </Card>

      <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 md:mb-6 gap-3">
          <h4 className="text-gray-900">Inventory Status</h4>
          <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
            <Input
              placeholder="Search inventory..."
              className="flex-1 md:w-64 rounded-xl"
              value={inventorySearch}
              onChange={(e) => setInventorySearch(e.target.value)}
            />
            <Select value={inventoryFilter} onValueChange={(v) => setInventoryFilter(v)}>
              <SelectTrigger className="w-full md:w-40 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="low">{`Low Stock (<=10)`}</SelectItem>
                <SelectItem value="high">{`High Stock (>10)`}</SelectItem>
              </SelectContent>
            </Select>
            <Button
              className="w-full md:w-auto rounded-xl bg-[#FFB300] hover:bg-[#FF8F00] text-gray-900"
              onClick={() => setIsAddInventoryOpen(true)}
            >
              <span className="hidden sm:inline">Add Item</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Stock</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInventory.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.name}</TableCell>
                  <TableCell>{item.price}</TableCell>
                  <TableCell>{item.stock}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {filteredInventory.map((item, index) => (
            <div key={index} className="p-4 bg-white border border-gray-200 rounded-xl">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <p className="text-sm text-gray-900">{item.name}</p>
                  <span className={`inline-block px-3 py-1 rounded-full text-xs mt-2 ${
                    item.stock > 10
                      ? 'bg-green-100 text-green-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {item.stock > 10 ? 'Good' : 'Low'}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-xs text-gray-600">Current Stock</span>
                  <span className="text-sm text-gray-900">{item.stock}</span>
                </div>
                <div className="flex justify-between pb-3 border-b border-gray-100">
                  <span className="text-xs text-gray-600">Price</span>
                  <span className="text-sm text-gray-900">{item.price}</span>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="w-full rounded-lg mt-2"
                  onClick={() => handleRestockClick(item.id, item.name, item.stock)}
                >
                  Restock Item
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex justify-center">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  onClick={() => setInventoryPage(p => Math.max(1, p - 1))}
                  className={inventoryPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                />
              </PaginationItem>
              {[...Array(inventoryTotalPages)].map((_, i) => (
                <PaginationItem key={i}>
                  <PaginationLink 
                    onClick={() => setInventoryPage(i + 1)}
                    isActive={inventoryPage === i + 1}
                    className="cursor-pointer"
                  >
                    {i + 1}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext 
                  onClick={() => setInventoryPage(p => Math.min(inventoryTotalPages, p + 1))}
                  className={inventoryPage === inventoryTotalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </Card>

      <NewTransactionModal
        open={isNewTransactionOpen}
        onOpenChange={setIsNewTransactionOpen}
        onSuccess={(transaction) => {
          if (!transaction) {
            // fallback to full reload
            window.location.reload();
            return;
          }
          // optimistic prepend to transactions list so the table reflects the new transaction immediately
          setTransactions((prev) => [transaction, ...(prev ?? [])]);
        }}
      />
      <AddInventoryModal
        open={isAddInventoryOpen}
        onOpenChange={setIsAddInventoryOpen}
        onSuccess={(product) => {
          if (!product) return;
          // optimistic update: prepend the created product to current page inventory
          setInventory((prev) => [product, ...(prev ?? [])]);
        }}
      />
      {selectedItem && (
        <RestockModal 
          open={isRestockOpen} 
          onOpenChange={setIsRestockOpen}
          productId={selectedItem.id}
          itemName={selectedItem.name}
          currentStock={selectedItem.stock}
        />
      )}
    </div>
  );
}