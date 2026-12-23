import React, { useState, useEffect, useCallback } from 'react';
import {
  ArchiveBoxIcon,
  PlusIcon,
  ArrowPathIcon,
  ArrowsRightLeftIcon,
  ExclamationTriangleIcon,
  TagIcon,
  ClockIcon,
  CheckCircleIcon,
  XMarkIcon,
  AdjustmentsHorizontalIcon,
  CubeIcon
} from '@heroicons/react/24/outline';
import {
  InventoryItem,
  InventoryCategory,
  BranchInventoryStock,
  getInventoryCategories,
  getInventoryItems,
  createInventoryItem,
  getBranchInventory,
  adjustInventoryStock,
  transferInventoryStock,
  getInventoryTransactions
} from '../../services/apiService';
import { useBranch } from '../../context/BranchContext';

const InventoryManagementPage: React.FC = () => {
  const { branches, selectedBranchId } = useBranch();
  const [activeTab, setActiveTab] = useState<'stock' | 'catalog' | 'transfers' | 'history'>('stock');

  const [categories, setCategories] = useState<InventoryCategory[]>([]);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [stockList, setStockList] = useState<BranchInventoryStock[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Modals state
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

  const [selectedStockForAdjust, setSelectedStockForAdjust] = useState<BranchInventoryStock | null>(null);

  // Forms
  const [newItemData, setNewItemData] = useState({
    item_name: '',
    sku: `SKU-${Math.floor(100 + Math.random() * 900)}`,
    category_id: '',
    unit_of_measure: 'piece',
    minimum_stock_alert: 5,
    cost_per_unit: 0,
    supplier_name: ''
  });

  const [adjustData, setAdjustData] = useState({
    quantity_change: 0,
    transaction_type: 'purchase',
    notes: ''
  });

  const [transferData, setTransferData] = useState({
    from_branch_id: selectedBranchId !== 'all' ? selectedBranchId : 1,
    to_branch_id: 2,
    item_id: 1,
    quantity: 5,
    notes: ''
  });

  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [catsRes, itemsRes, stockRes, txRes] = await Promise.all([
        getInventoryCategories(),
        getInventoryItems(),
        getBranchInventory({ branch_id: selectedBranchId }),
        getInventoryTransactions({ branch_id: selectedBranchId })
      ]);

      setCategories(catsRes.data || []);
      setItems(itemsRes.data || []);
      setStockList(stockRes.data || []);
      setTransactions(txRes.data || []);
    } catch (err: any) {
      showNotification(err.message || 'Failed to load inventory data', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedBranchId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Add Item
  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemData.item_name || !newItemData.sku) {
      showNotification('Item name and SKU required', 'error');
      return;
    }

    try {
      await createInventoryItem({
        ...newItemData,
        category_id: newItemData.category_id ? parseInt(newItemData.category_id, 10) : undefined,
        cost_per_unit: parseFloat(String(newItemData.cost_per_unit)) || 0,
        minimum_stock_alert: parseInt(String(newItemData.minimum_stock_alert), 10) || 5
      });
      showNotification('Catalog item registered successfully');
      setIsAddItemModalOpen(false);
      loadData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to add item', 'error');
    }
  };

  // Handle Stock Adjust
  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStockForAdjust) return;

    try {
      await adjustInventoryStock({
        branch_id: selectedStockForAdjust.branch_id,
        item_id: selectedStockForAdjust.item_id,
        quantity_change: parseFloat(String(adjustData.quantity_change)),
        transaction_type: adjustData.transaction_type,
        notes: adjustData.notes
      });
      showNotification('Stock level adjusted successfully');
      setIsAdjustModalOpen(false);
      loadData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to adjust stock', 'error');
    }
  };

  // Handle Transfer Stock
  const handleTransferStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (transferData.from_branch_id === transferData.to_branch_id) {
      showNotification('Source and destination branches cannot be the same', 'error');
      return;
    }

    try {
      await transferInventoryStock({
        from_branch_id: Number(transferData.from_branch_id),
        to_branch_id: Number(transferData.to_branch_id),
        item_id: Number(transferData.item_id),
        quantity: parseFloat(String(transferData.quantity)),
        notes: transferData.notes
      });
      showNotification('Stock transfer recorded successfully');
      setIsTransferModalOpen(false);
      loadData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to transfer stock', 'error');
    }
  };

  const lowStockCount = stockList.filter(s => Boolean(s.is_low_stock)).length;

  return (
    <div className="space-y-6">
      {/* Toast */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 border text-sm font-semibold transition-all ${
          notification.type === 'success'
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-200 dark:border-emerald-800'
            : 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/80 dark:text-rose-200 dark:border-rose-800'
        }`}>
          <span>{notification.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-teal-900 via-slate-900 to-indigo-950 text-white p-6 sm:p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-teal-200 text-xs font-bold uppercase tracking-wider mb-3">
              <ArchiveBoxIcon className="w-4 h-4 text-teal-300" />
              <span>Multi-Branch Stock & Supplies</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              Salon Material & Inventory Management
            </h1>
            <p className="text-sm sm:text-base text-teal-100/90 mt-1 max-w-2xl">
              Track salon products, manage branch stock transfers, restock supplies, and monitor automated service consumption.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsTransferModalOpen(true)}
              className="px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-bold transition-all active:scale-95 flex items-center gap-2 text-sm shadow-sm"
            >
              <ArrowsRightLeftIcon className="w-5 h-5 text-teal-300" />
              <span>Transfer Stock</span>
            </button>
            <button
              onClick={() => setIsAddItemModalOpen(true)}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black shadow-lg shadow-teal-500/25 transition-all active:scale-95 flex items-center gap-2 text-sm"
            >
              <PlusIcon className="w-5 h-5 stroke-[2.5]" />
              <span>Add Catalog Item</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Catalog SKUs</span>
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
              <CubeIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
            {items.length}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-300 mt-1 inline-block font-medium">Registered Products</span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Total Units In Stock</span>
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <ArchiveBoxIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
            {stockList.reduce((acc, s) => acc + parseFloat(String(s.quantity)), 0)}
          </div>
          <span className="text-xs text-indigo-600 dark:text-indigo-300 font-bold mt-1 inline-block">
            {selectedBranchId === 'all' ? 'Across All Branches' : 'In Selected Branch'}
          </span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Low Stock Alerts</span>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
              <ExclamationTriangleIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 mt-2">
            {lowStockCount}
          </div>
          <span className="text-xs text-amber-600 dark:text-amber-400 font-bold mt-1 inline-block">
            {lowStockCount > 0 ? 'Requires Restocking' : 'All Stock Healthy'}
          </span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Recent Movements</span>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
              <ClockIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
            {transactions.length}
          </div>
          <span className="text-xs text-blue-600 dark:text-blue-300 font-bold mt-1 inline-block">Logged Transactions</span>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('stock')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
            activeTab === 'stock'
              ? 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Branch Stock Balances ({stockList.length})
        </button>
        <button
          onClick={() => setActiveTab('catalog')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
            activeTab === 'catalog'
              ? 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Product Catalog ({items.length})
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
            activeTab === 'history'
              ? 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Transaction History ({transactions.length})
        </button>
      </div>

      {/* Tab: Branch Stock Balances */}
      {activeTab === 'stock' && (
        <div className="glass-card rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase font-black text-[10px] tracking-wider border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Item & SKU</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Available Quantity</th>
                  <th className="py-3 px-4">Reorder Level</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {stockList.map((st) => (
                  <tr key={st.branch_inventory_id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                      {st.branch_name}
                      <div className="text-[10px] font-mono text-slate-400">{st.branch_code}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-slate-900 dark:text-white">{st.item_name}</div>
                      <div className="text-[10px] font-mono text-indigo-500">{st.sku}</div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-500">
                      {st.category_name || 'General Supplies'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-sm font-black text-slate-900 dark:text-white">{st.quantity}</span>{' '}
                      <span className="text-[10px] text-slate-400">{st.unit_of_measure}s</span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-500">
                      {st.reorder_level} {st.unit_of_measure}s
                    </td>
                    <td className="py-3.5 px-4">
                      {st.is_low_stock ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                          <ExclamationTriangleIcon className="w-3 h-3" /> Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                          <CheckCircleIcon className="w-3 h-3" /> Healthy
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedStockForAdjust(st);
                          setAdjustData({ quantity_change: 10, transaction_type: 'purchase', notes: 'Restock' });
                          setIsAdjustModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/40 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 font-extrabold text-xs transition-all active:scale-95"
                      >
                        Adjust / Restock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Product Catalog */}
      {activeTab === 'catalog' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <div key={item.id} className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                    {item.sku}
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mt-1">
                    {item.item_name}
                  </h3>
                </div>
                <TagIcon className="w-5 h-5 text-teal-500 flex-shrink-0" />
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                <div>Category: <span className="font-semibold text-slate-700 dark:text-slate-300">{item.category_name || 'Standard'}</span></div>
                <div>Supplier: <span className="font-semibold text-slate-700 dark:text-slate-300">{item.supplier_name || 'General Supplier'}</span></div>
                <div>Unit Cost: <span className="font-semibold text-slate-700 dark:text-slate-300">{item.cost_per_unit} ETB</span></div>
                <div>Minimum Alert: <span className="font-semibold text-amber-500">{item.minimum_stock_alert} {item.unit_of_measure}s</span></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab: Transaction History */}
      {activeTab === 'history' && (
        <div className="glass-card rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase font-black text-[10px] tracking-wider border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">From / To Branch</th>
                  <th className="py-3 px-4">Quantity</th>
                  <th className="py-3 px-4">Balance After</th>
                  <th className="py-3 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                      {new Date(tx.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                        tx.transaction_type === 'purchase' || tx.transaction_type === 'transfer_in'
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : tx.transaction_type === 'consumption'
                            ? 'bg-blue-500/15 text-blue-600'
                            : 'bg-amber-500/15 text-amber-600'
                      }`}>
                        {tx.transaction_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                      {tx.item_name}
                      <div className="text-[10px] font-mono text-slate-400">{tx.sku}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {tx.from_branch_name ? `From: ${tx.from_branch_name}` : ''}
                      {tx.to_branch_name ? ` → To: ${tx.to_branch_name}` : ''}
                    </td>
                    <td className="py-3 px-4 font-bold">
                      {tx.quantity} {tx.unit_of_measure}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                      {tx.new_balance}
                    </td>
                    <td className="py-3 px-4 text-slate-500 truncate max-w-xs">
                      {tx.notes || tx.reference_id || 'System record'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Add Catalog Item */}
      {isAddItemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md glass-card rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">New Catalog Product</h2>
              <button onClick={() => setIsAddItemModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddItem} className="space-y-4 mt-5">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Item Name *</label>
                <input
                  type="text"
                  required
                  value={newItemData.item_name}
                  onChange={(e) => setNewItemData({ ...newItemData, item_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  placeholder="e.g. Keratin Smoothing Serum"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">SKU Code *</label>
                  <input
                    type="text"
                    required
                    value={newItemData.sku}
                    onChange={(e) => setNewItemData({ ...newItemData, sku: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Category</label>
                  <select
                    value={newItemData.category_id}
                    onChange={(e) => setNewItemData({ ...newItemData, category_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Unit of Measure</label>
                  <input
                    type="text"
                    value={newItemData.unit_of_measure}
                    onChange={(e) => setNewItemData({ ...newItemData, unit_of_measure: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                    placeholder="bottle, jar, roll, box"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Cost Per Unit (ETB)</label>
                  <input
                    type="number"
                    value={newItemData.cost_per_unit}
                    onChange={(e) => setNewItemData({ ...newItemData, cost_per_unit: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Supplier Name</label>
                <input
                  type="text"
                  value={newItemData.supplier_name}
                  onChange={(e) => setNewItemData({ ...newItemData, supplier_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  placeholder="e.g. Star Cosmetics Wholesale"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAddItemModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-teal-600 hover:bg-teal-700 text-white shadow-md active:scale-95"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Adjust / Restock */}
      {isAdjustModalOpen && selectedStockForAdjust && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md glass-card rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Adjust Stock Level</h2>
              <button onClick={() => setIsAdjustModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="my-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300">
              <div className="font-bold text-slate-900 dark:text-white">{selectedStockForAdjust.item_name}</div>
              <div>Branch: {selectedStockForAdjust.branch_name}</div>
              <div>Current Balance: <span className="font-bold">{selectedStockForAdjust.quantity}</span> {selectedStockForAdjust.unit_of_measure}s</div>
            </div>

            <form onSubmit={handleAdjustStock} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Adjustment Type</label>
                <select
                  value={adjustData.transaction_type}
                  onChange={(e) => setAdjustData({ ...adjustData, transaction_type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                >
                  <option value="purchase">Purchase Restock (+)</option>
                  <option value="adjustment">Manual Count Adjustment (+ / -)</option>
                  <option value="damaged">Damaged / Discarded (-)</option>
                  <option value="expired">Expired Stock (-)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">
                  Quantity Change (use positive for add, negative for deduct)
                </label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={adjustData.quantity_change}
                  onChange={(e) => setAdjustData({ ...adjustData, quantity_change: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Reason / Notes</label>
                <input
                  type="text"
                  value={adjustData.notes}
                  onChange={(e) => setAdjustData({ ...adjustData, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  placeholder="e.g. Weekly inventory restock from supplier"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAdjustModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-teal-600 hover:bg-teal-700 text-white shadow-md active:scale-95"
                >
                  Apply Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Transfer Stock */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md glass-card rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Inter-Branch Stock Transfer</h2>
              <button onClick={() => setIsTransferModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTransferStock} className="space-y-4 mt-5">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Product to Transfer</label>
                <select
                  value={transferData.item_id}
                  onChange={(e) => setTransferData({ ...transferData, item_id: parseInt(e.target.value, 10) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-bold"
                >
                  {items.map((it) => (
                    <option key={it.id} value={it.id}>{it.item_name} ({it.sku})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">From Branch</label>
                  <select
                    value={transferData.from_branch_id}
                    onChange={(e) => setTransferData({ ...transferData, from_branch_id: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-bold"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.branch_name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">To Branch</label>
                  <select
                    value={transferData.to_branch_id}
                    onChange={(e) => setTransferData({ ...transferData, to_branch_id: parseInt(e.target.value, 10) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-bold"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.branch_name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Transfer Quantity</label>
                <input
                  type="number"
                  step="1"
                  required
                  min="1"
                  value={transferData.quantity}
                  onChange={(e) => setTransferData({ ...transferData, quantity: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Transfer Reason / Reference</label>
                <input
                  type="text"
                  value={transferData.notes}
                  onChange={(e) => setTransferData({ ...transferData, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  placeholder="e.g. Emergency restock for Bole branch weekend rush"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-teal-600 hover:bg-teal-700 text-white shadow-md active:scale-95"
                >
                  Execute Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryManagementPage;
