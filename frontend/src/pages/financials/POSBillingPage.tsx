import React, { useState, useEffect } from 'react';
import {
  CurrencyDollarIcon,
  ShoppingBagIcon,
  ScissorsIcon,
  SparklesIcon,
  TrashIcon,
  PlusIcon,
  MinusIcon,
  PrinterIcon,
  ShareIcon,
  CheckBadgeIcon,
  BuildingStorefrontIcon,
  ArrowPathIcon,
  ReceiptPercentIcon,
  XMarkIcon,
  UserIcon,
  PhoneIcon
} from '@heroicons/react/24/outline';
import {
  createPosOrder,
  getDailyPosSummary,
  getPosOrders,
  getServices,
  getInventoryItems,
  getServicePackages,
  PosOrderItem,
  PosOrder,
  DailyPosSummary
} from '../../services/apiService';
import { useBranch } from '../../context/BranchContext';
import { useAuth } from '../../components/Auth/AuthContext';

const POSBillingPage: React.FC = () => {
  const { currentBranch, selectedBranchId, branches } = useBranch();
  const { user } = useAuth();

  // Catalog items
  const [services, setServices] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'services' | 'products' | 'packages'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  // Cart & Invoice State
  const [cart, setCart] = useState<PosOrderItem[]>([]);
  const [customerName, setCustomerName] = useState('Walk-in Guest');
  const [customerPhone, setCustomerPhone] = useState('+251 ');
  const [discountType, setDiscountType] = useState<'fixed' | 'percentage'>('fixed');
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [taxRate, setTaxRate] = useState<number>(0); // 0% or 15% VAT
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'bank_transfer' | 'telebirr' | 'cbe_birr'>('cash');
  const [amountPaid, setAmountPaid] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [processingOrder, setProcessingOrder] = useState(false);

  // Completed Receipt Modal
  const [completedOrder, setCompletedOrder] = useState<PosOrder | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // Daily Summary State
  const [dailySummary, setDailySummary] = useState<DailyPosSummary | null>(null);

  // Notifications
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const notify = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  useEffect(() => {
    loadCatalog();
    loadDailySummary();
  }, [selectedBranchId]);

  const loadCatalog = async () => {
    try {
      setLoadingCatalog(true);
      const [srvRes, prodRes, pkgRes] = await Promise.allSettled([
        getServices({ branch_id: selectedBranchId !== 'all' ? selectedBranchId : undefined }),
        getInventoryItems({ branch_id: selectedBranchId !== 'all' ? selectedBranchId : undefined }),
        getServicePackages()
      ]);

      if (srvRes.status === 'fulfilled' && srvRes.value?.data) {
        setServices(srvRes.value.data);
      }
      if (prodRes.status === 'fulfilled' && (prodRes.value as any)?.data) {
        setProducts((prodRes.value as any).data);
      }
      if (pkgRes.status === 'fulfilled' && pkgRes.value?.packages) {
        setPackages(pkgRes.value.packages);
      }
    } catch (err: any) {
      console.warn('[POS] Catalog loading warning:', err.message);
    } finally {
      setLoadingCatalog(false);
    }
  };

  const loadDailySummary = async () => {
    try {
      const res = await getDailyPosSummary({ branch_id: selectedBranchId !== 'all' ? selectedBranchId : undefined });
      if (res.success && res.summary) {
        setDailySummary(res.summary);
      }
    } catch (err) {
      console.warn('[POS] Daily summary fetch error:', err);
    }
  };

  // Add Item to Cart
  const handleAddToCart = (type: 'service' | 'product' | 'package', item: any) => {
    const existingIndex = cart.findIndex(c => c.item_type === type && c.item_id === item.id);
    const unitPrice = parseFloat(item.discount_price || item.price || item.selling_price || item.base_price || 0);
    const itemName = item.service_name || item.item_name || item.package_name || 'Catalog Item';

    if (existingIndex > -1) {
      const updated = [...cart];
      updated[existingIndex].quantity += 1;
      updated[existingIndex].subtotal = updated[existingIndex].quantity * updated[existingIndex].unit_price;
      setCart(updated);
    } else {
      setCart([...cart, {
        item_type: type,
        item_id: item.id,
        item_name: itemName,
        quantity: 1,
        unit_price: unitPrice,
        discount: 0,
        subtotal: unitPrice
      }]);
    }
  };

  const handleUpdateQuantity = (index: number, delta: number) => {
    const updated = [...cart];
    const newQty = updated[index].quantity + delta;
    if (newQty <= 0) {
      updated.splice(index, 1);
    } else {
      updated[index].quantity = newQty;
      updated[index].subtotal = (newQty * updated[index].unit_price) - (updated[index].discount || 0);
    }
    setCart(updated);
  };

  const handleRemoveItem = (index: number) => {
    const updated = [...cart];
    updated.splice(index, 1);
    setCart(updated);
  };

  // Calculations
  const subtotal = cart.reduce((acc, item) => acc + item.subtotal, 0);
  const calculatedDiscount = discountType === 'percentage'
    ? (subtotal * (discountAmount / 100))
    : discountAmount;
  const afterDiscount = Math.max(0, subtotal - calculatedDiscount);
  const taxAmount = afterDiscount * (taxRate / 100);
  const grandTotal = afterDiscount + taxAmount;
  const parsedPaid = parseFloat(amountPaid) || grandTotal;
  const changeDue = Math.max(0, parsedPaid - grandTotal);

  // Checkout submission
  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      notify('Cart is empty. Add services or products before completing checkout.', 'error');
      return;
    }

    try {
      setProcessingOrder(true);
      const branchIdToUse = selectedBranchId && selectedBranchId !== 'all' ? selectedBranchId : 1;

      const res = await createPosOrder({
        branch_id: branchIdToUse,
        customer_name: customerName,
        customer_phone: customerPhone.trim() === '+251' ? '' : customerPhone,
        items: cart,
        discount_type: discountType,
        discount_amount: discountAmount,
        tax_rate: taxRate,
        payment_method: paymentMethod,
        amount_paid: parsedPaid,
        notes
      });

      if (res.success && res.order) {
        setCompletedOrder(res.order);
        setIsReceiptModalOpen(true);
        notify('Transaction recorded successfully! Receipt ready.');
        // Reset Cart
        setCart([]);
        setCustomerName('Walk-in Guest');
        setCustomerPhone('+251 ');
        setDiscountAmount(0);
        setAmountPaid('');
        setNotes('');
        loadDailySummary();
      }
    } catch (err: any) {
      notify(err.message || 'Checkout failed', 'error');
    } finally {
      setProcessingOrder(false);
    }
  };

  // Filter Catalog
  const filterCatalog = (list: any[], nameKey: string) => {
    return list.filter(item => {
      const name = (item[nameKey] || '').toLowerCase();
      return name.includes(searchQuery.toLowerCase());
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Notification */}
      {notification && (
        <div className={`p-4 rounded-2xl shadow-xl flex items-center justify-between text-xs font-bold text-white transition-all ${
          notification.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'
        }`}>
          <span>{notification.message}</span>
          <button onClick={() => setNotification(null)} className="ml-4 opacity-80 hover:opacity-100">✕</button>
        </div>
      )}

      {/* Header & Register Stats Bar */}
      <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <CurrencyDollarIcon className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                Salon POS Terminal & Billing
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Front desk express checkout, walk-ins, retail items & digital receipts
              </p>
            </div>
          </div>
        </div>

        {/* Live Branch Scope & Cashier */}
        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
            <BuildingStorefrontIcon className="w-4 h-4 text-indigo-500" />
            <span>{currentBranch?.branch_name || 'All Branches Scope'}</span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 text-xs font-bold text-indigo-700 dark:text-indigo-300">
            Cashier: {user?.name || 'Receptionist'}
          </div>
        </div>
      </div>

      {/* Daily Sales Summary Bar */}
      {dailySummary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-sm">
            <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Today's Revenue</span>
            <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
              {parseFloat(String(dailySummary.total_revenue)).toFixed(2)} <span className="text-xs font-bold text-slate-400">ETB</span>
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5 inline-block">
              {dailySummary.total_orders} Orders Billed
            </span>
          </div>

          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-sm">
            <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Cash Drawer</span>
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {parseFloat(String(dailySummary.cash_total)).toFixed(2)} <span className="text-xs font-bold text-slate-400">ETB</span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium mt-0.5 inline-block">Physical Currency</span>
          </div>

          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-sm">
            <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Card / POS</span>
            <div className="text-xl font-black text-blue-600 dark:text-blue-400 mt-1">
              {parseFloat(String(dailySummary.card_total)).toFixed(2)} <span className="text-xs font-bold text-slate-400">ETB</span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium mt-0.5 inline-block">Electronic POS</span>
          </div>

          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-sm">
            <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">Digital / Mobile</span>
            <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
              {parseFloat(String(dailySummary.digital_total)).toFixed(2)} <span className="text-xs font-bold text-slate-400">ETB</span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium mt-0.5 inline-block">Telebirr / CBE Birr</span>
          </div>
        </div>
      )}

      {/* Main Terminal Grid: Catalog Picker (Left) & Live Cart Checkout (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Side: Catalog Quick Picker (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-3">
            {/* Search & Category Tabs */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <input
                type="text"
                placeholder="Search services, retail items, packages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl overflow-x-auto">
              <button
                onClick={() => setActiveTab('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeTab === 'all'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                All Offerings
              </button>
              <button
                onClick={() => setActiveTab('services')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeTab === 'services'
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                💈 Hair & Beard Services ({services.length})
              </button>
              <button
                onClick={() => setActiveTab('products')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeTab === 'products'
                    ? 'bg-teal-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                🧴 Retail Products ({products.length})
              </button>
              <button
                onClick={() => setActiveTab('packages')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeTab === 'packages'
                    ? 'bg-indigo-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                ✨ Bundled Packages ({packages.length})
              </button>
            </div>
          </div>

          {/* Quick-Tap Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[560px] overflow-y-auto pr-1">
            {/* Services */}
            {(activeTab === 'all' || activeTab === 'services') &&
              filterCatalog(services, 'service_name').map((srv) => (
                <button
                  key={`srv-${srv.id}`}
                  onClick={() => handleAddToCart('service', srv)}
                  className="p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-500 dark:hover:border-emerald-500 hover:shadow-md transition-all text-left flex flex-col justify-between group active:scale-95"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded">
                        Service
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {srv.duration_minutes || srv.duration || 30}m
                      </span>
                    </div>
                    <div className="text-xs font-black text-slate-900 dark:text-white mt-1.5 line-clamp-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {srv.service_name}
                    </div>
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-sm font-black text-slate-900 dark:text-white">
                      {parseFloat(srv.price).toFixed(0)} <span className="text-[10px] text-slate-400">ETB</span>
                    </span>
                    <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 group-hover:bg-emerald-500 group-hover:text-white flex items-center justify-center text-xs font-bold transition-all">
                      +
                    </span>
                  </div>
                </button>
              ))}

            {/* Retail Products */}
            {(activeTab === 'all' || activeTab === 'products') &&
              filterCatalog(products, 'item_name').map((prod) => (
                <button
                  key={`prod-${prod.id}`}
                  onClick={() => handleAddToCart('product', prod)}
                  className="p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-500 dark:hover:border-teal-500 hover:shadow-md transition-all text-left flex flex-col justify-between group active:scale-95"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-1.5 py-0.5 rounded">
                        Retail
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">
                        Stock: {prod.quantity || 0}
                      </span>
                    </div>
                    <div className="text-xs font-black text-slate-900 dark:text-white mt-1.5 line-clamp-2 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                      {prod.item_name}
                    </div>
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-sm font-black text-slate-900 dark:text-white">
                      {parseFloat(prod.selling_price || prod.unit_price || 0).toFixed(0)} <span className="text-[10px] text-slate-400">ETB</span>
                    </span>
                    <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 group-hover:bg-teal-500 group-hover:text-white flex items-center justify-center text-xs font-bold transition-all">
                      +
                    </span>
                  </div>
                </button>
              ))}

            {/* Packages */}
            {(activeTab === 'all' || activeTab === 'packages') &&
              filterCatalog(packages, 'package_name').map((pkg) => (
                <button
                  key={`pkg-${pkg.id}`}
                  onClick={() => handleAddToCart('package', pkg)}
                  className="p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500 dark:hover:border-indigo-500 hover:shadow-md transition-all text-left flex flex-col justify-between group active:scale-95"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.5 rounded">
                        Package
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">VIP Bundle</span>
                    </div>
                    <div className="text-xs font-black text-slate-900 dark:text-white mt-1.5 line-clamp-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {pkg.package_name}
                    </div>
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-sm font-black text-slate-900 dark:text-white">
                      {parseFloat(pkg.price).toFixed(0)} <span className="text-[10px] text-slate-400">ETB</span>
                    </span>
                    <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 group-hover:bg-indigo-500 group-hover:text-white flex items-center justify-center text-xs font-bold transition-all">
                      +
                    </span>
                  </div>
                </button>
              ))}
          </div>
        </div>

        {/* Right Side: Order Cart & Checkout Form (5 cols) */}
        <div className="lg:col-span-5 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">Current Order Bill</h2>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">{cart.length} item(s) selected</span>
            </div>
            {cart.length > 0 && (
              <button
                onClick={() => setCart([])}
                className="text-xs font-bold text-rose-500 hover:text-rose-600"
              >
                Clear Cart
              </button>
            )}
          </div>

          {/* Customer Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Guest Name</label>
              <div className="relative">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">WhatsApp / Phone</label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+251 9..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
              />
            </div>
          </div>

          {/* Cart Items List */}
          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {cart.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400">
                Cart is currently empty.<br />Tap any service or product from the catalog to add.
              </div>
            ) : (
              cart.map((item, idx) => (
                <div
                  key={`${item.item_type}-${item.item_id}-${idx}`}
                  className="p-3 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-slate-900 dark:text-white truncate">{item.item_name}</div>
                    <div className="text-[11px] text-slate-400">
                      {item.unit_price} ETB x {item.quantity}
                    </div>
                  </div>

                  {/* Quantity adjustment buttons */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleUpdateQuantity(idx, -1)}
                      className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center font-bold"
                    >
                      -
                    </button>
                    <span className="w-5 text-center font-black">{item.quantity}</span>
                    <button
                      onClick={() => handleUpdateQuantity(idx, 1)}
                      className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center font-bold"
                    >
                      +
                    </button>
                  </div>

                  <div className="text-right shrink-0 w-16">
                    <div className="font-black text-slate-900 dark:text-white">{item.subtotal.toFixed(0)} ETB</div>
                    <button
                      onClick={() => handleRemoveItem(idx)}
                      className="text-[10px] text-rose-500 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pricing Adjustments: Discount & Tax */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-slate-500">Discount:</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min="0"
                  value={discountAmount || ''}
                  onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-16 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-right font-bold"
                />
                <button
                  type="button"
                  onClick={() => setDiscountType(discountType === 'fixed' ? 'percentage' : 'fixed')}
                  className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 font-bold text-[10px]"
                >
                  {discountType === 'percentage' ? '%' : 'ETB'}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-slate-500">Tax / VAT:</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setTaxRate(taxRate === 0 ? 15 : 0)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    taxRate > 0
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                  }`}
                >
                  {taxRate > 0 ? '15% VAT Applied' : '0% Exempt'}
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal:</span>
                <span className="font-bold">{subtotal.toFixed(2)} ETB</span>
              </div>
              {calculatedDiscount > 0 && (
                <div className="flex justify-between text-rose-500">
                  <span>Discount:</span>
                  <span className="font-bold">-{calculatedDiscount.toFixed(2)} ETB</span>
                </div>
              )}
              {taxAmount > 0 && (
                <div className="flex justify-between text-slate-500">
                  <span>VAT (15%):</span>
                  <span className="font-bold">+{taxAmount.toFixed(2)} ETB</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black text-slate-900 dark:text-white pt-1">
                <span>Grand Total:</span>
                <span className="text-emerald-600 dark:text-emerald-400">{grandTotal.toFixed(2)} ETB</span>
              </div>
            </div>
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">Payment Method</label>
            <div className="grid grid-cols-3 gap-1.5 text-[11px] font-bold">
              {[
                { id: 'cash', label: '💵 Cash' },
                { id: 'card', label: '💳 Card' },
                { id: 'telebirr', label: '📱 Telebirr' },
                { id: 'cbe_birr', label: '🏦 CBE Birr' },
                { id: 'bank_transfer', label: '🏛️ Bank' },
              ].map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id as any)}
                  className={`py-2 px-1 rounded-xl border text-center transition-all ${
                    paymentMethod === m.id
                      ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Amount Paid & Change Calculation */}
          {paymentMethod === 'cash' && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Cash Tendered</label>
                <input
                  type="number"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  placeholder={grandTotal.toFixed(0)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-black text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Change Due</label>
                <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 font-black text-emerald-600 dark:text-emerald-400">
                  {changeDue.toFixed(2)} ETB
                </div>
              </div>
            </div>
          )}

          {/* Checkout Button */}
          <button
            onClick={handleCheckout}
            disabled={processingOrder || cart.length === 0}
            className={`w-full py-3.5 rounded-2xl text-sm font-black transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2 ${
              cart.length === 0 || processingOrder
                ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-500/25'
            }`}
          >
            <CheckBadgeIcon className="w-5 h-5" />
            <span>{processingOrder ? 'Processing Bill...' : `Complete Bill (${grandTotal.toFixed(0)} ETB)`}</span>
          </button>
        </div>
      </div>

      {/* Modal: Printable Receipt with WhatsApp Share */}
      {isReceiptModalOpen && completedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-6 animate-in zoom-in-95 duration-150 text-slate-900 dark:text-white">
            <div className="text-center pb-4 border-b border-dashed border-slate-200 dark:border-slate-700">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center font-black text-xl mb-2">
                ✓
              </div>
              <h3 className="text-lg font-black uppercase tracking-wider">Salon Management System</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Official POS Transaction Receipt</p>
              <div className="text-xs font-mono font-bold mt-1 text-indigo-600 dark:text-indigo-400">
                {completedOrder.invoice_number}
              </div>
            </div>

            <div className="py-4 space-y-2 text-xs border-b border-dashed border-slate-200 dark:border-slate-700 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Date:</span>
                <span>{new Date().toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Guest:</span>
                <span className="font-bold">{completedOrder.customer_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Payment:</span>
                <span className="font-bold uppercase text-emerald-600">{completedOrder.payment_method} (PAID)</span>
              </div>
              <div className="flex justify-between text-sm font-black pt-2 border-t border-slate-100 dark:border-slate-800">
                <span>Total Paid:</span>
                <span className="text-emerald-600">{parseFloat(String(completedOrder.total_amount)).toFixed(2)} ETB</span>
              </div>
            </div>

            <div className="pt-4 flex items-center gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5"
              >
                <PrinterIcon className="w-4 h-4" />
                <span>Print Bill</span>
              </button>

              <button
                onClick={() => {
                  const shareText = `✨ Receipt for ${completedOrder.invoice_number} at Salon Management System.\nTotal: ${completedOrder.total_amount} ETB. Thank you!`;
                  window.open(`https://wa.me/${(completedOrder.customer_phone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(shareText)}`, '_blank');
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20"
              >
                <ShareIcon className="w-4 h-4" />
                <span>WhatsApp</span>
              </button>

              <button
                onClick={() => setIsReceiptModalOpen(false)}
                className="p-2.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default POSBillingPage;
