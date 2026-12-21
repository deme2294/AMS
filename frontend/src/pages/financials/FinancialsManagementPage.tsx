import React, { useState, useEffect, useCallback } from 'react';
import {
  CurrencyDollarIcon,
  BanknotesIcon,
  DevicePhoneMobileIcon,
  CreditCardIcon,
  BuildingLibraryIcon,
  PlusIcon,
  ArrowPathIcon,
  CheckBadgeIcon,
  ClockIcon,
  XMarkIcon,
  ArrowTrendingUpIcon
} from '@heroicons/react/24/outline';
import {
  PaymentRecord,
  BarberCommission,
  FinancialSummary,
  getPayments,
  recordPayment,
  getCommissions,
  updateCommissionStatus,
  getFinancialSummary
} from '../../services/apiService';
import { useBranch } from '../../context/BranchContext';
import PaginationBar from '../../components/ui/PaginationBar';

const FinancialsManagementPage: React.FC = () => {
  const { branches, selectedBranchId } = useBranch();
  const [activeTab, setActiveTab] = useState<'payments' | 'commissions'>('payments');

  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [commissions, setCommissions] = useState<BarberCommission[]>([]);
  const [loading, setLoading] = useState(false);
  const [paymentsPage, setPaymentsPage] = useState(1);
  const [commissionsPage, setCommissionsPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // Modals
  const [isRecordPaymentModalOpen, setIsRecordPaymentModalOpen] = useState(false);

  // Form for recording payment
  const [paymentForm, setPaymentForm] = useState({
    branch_id: selectedBranchId !== 'all' ? selectedBranchId : 1,
    booking_id: '',
    amount_paid: '',
    payment_method: 'telebirr',
    transaction_reference: '',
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
      const [sumRes, payRes, comRes] = await Promise.all([
        getFinancialSummary({ branch_id: selectedBranchId }),
        getPayments({ branch_id: selectedBranchId }),
        getCommissions({ branch_id: selectedBranchId })
      ]);

      setSummary(sumRes.data || null);
      setPayments(payRes.data || []);
      setCommissions(comRes.data || []);
    } catch (err: any) {
      showNotification(err.message || 'Failed to load financial records', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedBranchId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(paymentForm.amount_paid);
    if (isNaN(amount) || amount <= 0) {
      showNotification('Valid positive amount is required', 'error');
      return;
    }

    try {
      await recordPayment({
        branch_id: Number(paymentForm.branch_id),
        booking_id: paymentForm.booking_id ? parseInt(paymentForm.booking_id, 10) : undefined,
        amount_paid: amount,
        payment_method: paymentForm.payment_method,
        transaction_reference: paymentForm.transaction_reference,
        notes: paymentForm.notes
      });
      showNotification('Payment registered successfully');
      setIsRecordPaymentModalOpen(false);
      setPaymentForm({
        branch_id: selectedBranchId !== 'all' ? selectedBranchId : 1,
        booking_id: '',
        amount_paid: '',
        payment_method: 'telebirr',
        transaction_reference: '',
        notes: ''
      });
      loadData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to record payment', 'error');
    }
  };

  const handleUpdateCommission = async (id: number, status: 'approved' | 'paid') => {
    try {
      await updateCommissionStatus(id, { status });
      showNotification(`Commission marked as ${status}`);
      loadData();
    } catch (err: any) {
      showNotification(err.message || 'Failed to update commission', 'error');
    }
  };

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
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-900 via-slate-900 to-indigo-950 text-white p-6 sm:p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-emerald-200 text-xs font-bold uppercase tracking-wider mb-3">
              <CurrencyDollarIcon className="w-4 h-4 text-emerald-300" />
              <span>Multi-Branch Financial Center</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              Payments, Revenue & Barber Commissions
            </h1>
            <p className="text-sm sm:text-base text-emerald-100/90 mt-1 max-w-2xl">
              Track revenue across Telebirr, CBE Birr, bank transfers, and cash, calculate barber earnings, and analyze branch profitability.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadData}
              className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-all active:scale-95 shadow-sm"
              title="Refresh Records"
            >
              <ArrowPathIcon className="w-5 h-5" />
            </button>
            <button
              onClick={() => setIsRecordPaymentModalOpen(true)}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black shadow-lg shadow-emerald-500/25 transition-all active:scale-95 flex items-center gap-2 text-sm"
            >
              <PlusIcon className="w-5 h-5 stroke-[2.5]" />
              <span>Record Payment</span>
            </button>
          </div>
        </div>
      </div>

      {/* Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Total Revenue</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <CurrencyDollarIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
            {(summary?.total_revenue || 0).toLocaleString()} <span className="text-xs font-bold text-slate-400">ETB</span>
          </div>
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-1 inline-block">
            Gross Salon Receipts
          </span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Digital / Telebirr</span>
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
              <DevicePhoneMobileIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-teal-600 dark:text-teal-400 mt-2">
            {((summary?.telebirr_revenue || 0) + (summary?.cbe_revenue || 0)).toLocaleString()}{' '}
            <span className="text-xs font-bold text-slate-400">ETB</span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-300 mt-1 inline-block font-medium">
            Cashless Mobile Payments
          </span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Barber Commissions</span>
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <BanknotesIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-2">
            {(summary?.total_commissions || 0).toLocaleString()} <span className="text-xs font-bold text-slate-400">ETB</span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-300 mt-1 inline-block font-medium">
            Paid: {(summary?.paid_commissions || 0).toLocaleString()} • Pending: {(summary?.pending_commissions || 0).toLocaleString()}
          </span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Net Salon Profit</span>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
              <ArrowTrendingUpIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 mt-2">
            {(summary?.net_profit || 0).toLocaleString()} <span className="text-xs font-bold text-slate-400">ETB</span>
          </div>
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-1 inline-block">
            Revenue minus staff commissions
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('payments')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
            activeTab === 'payments'
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Customer Payments ({payments.length})
        </button>
        <button
          onClick={() => setActiveTab('commissions')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
            activeTab === 'commissions'
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Barber Commissions ({commissions.length})
        </button>
      </div>

      {/* Tab: Customer Payments */}
      {activeTab === 'payments' && (
        <>
        <div className="glass-card rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase font-black text-[10px] tracking-wider border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Customer / Booking</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {payments
                  .slice((paymentsPage - 1) * ITEMS_PER_PAGE, paymentsPage * ITEMS_PER_PAGE)
                  .map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                      {new Date(p.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                      {p.branch_name}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {p.booking_customer_name || `${p.customer_fname || 'Walk-in'} ${p.customer_lname || ''}`}
                      </div>
                      {p.reference_number ? (
                        <div className="text-[10px] font-mono text-indigo-500">{p.reference_number}</div>
                      ) : null}
                    </td>
                    <td className="py-3 px-4 font-black text-sm text-slate-900 dark:text-white">
                      {p.amount_paid} ETB
                    </td>
                    <td className="py-3 px-4">
                      <span className="capitalize font-semibold text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {p.payment_method.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                      {p.transaction_reference || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600">
                        {p.payment_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <PaginationBar
          currentPage={paymentsPage}
          totalPages={Math.max(1, Math.ceil(payments.length / ITEMS_PER_PAGE))}
          totalItems={payments.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setPaymentsPage}
        />
        </>
      )}

      {/* Tab: Barber Commissions */}
      {activeTab === 'commissions' && (
        <>
        <div className="glass-card rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase font-black text-[10px] tracking-wider border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Barber</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Service Amount</th>
                  <th className="py-3 px-4">Commission %</th>
                  <th className="py-3 px-4">Payable Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {commissions
                  .slice((commissionsPage - 1) * ITEMS_PER_PAGE, commissionsPage * ITEMS_PER_PAGE)
                  .map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                      {new Date(c.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-extrabold text-slate-900 dark:text-white">{c.barber_name}</div>
                      <div className="text-[10px] text-slate-400">{c.position || 'Stylist'}</div>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-300">
                      {c.branch_name}
                    </td>
                    <td className="py-3 px-4 font-bold">
                      {c.service_amount} ETB
                    </td>
                    <td className="py-3 px-4 font-bold text-indigo-600">
                      {c.commission_rate}%
                    </td>
                    <td className="py-3 px-4 font-black text-sm text-emerald-600 dark:text-emerald-400">
                      {c.commission_amount} ETB
                    </td>
                    <td className="py-3 px-4">
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                        c.status === 'paid'
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : c.status === 'approved'
                            ? 'bg-blue-500/15 text-blue-600'
                            : 'bg-amber-500/15 text-amber-600'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {c.status === 'pending' && (
                        <button
                          onClick={() => handleUpdateCommission(c.id, 'approved')}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 text-blue-600 font-bold text-[11px]"
                        >
                          Approve
                        </button>
                      )}
                      {c.status !== 'paid' && (
                        <button
                          onClick={() => handleUpdateCommission(c.id, 'paid')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 font-bold text-[11px]"
                        >
                          Mark Paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <PaginationBar
          currentPage={commissionsPage}
          totalPages={Math.max(1, Math.ceil(commissions.length / ITEMS_PER_PAGE))}
          totalItems={commissions.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setCommissionsPage}
        />
        </>
      )}

      {/* Modal: Record Payment */}
      {isRecordPaymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md glass-card rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Record Service Payment</h2>
              <button onClick={() => setIsRecordPaymentModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-4 mt-5">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Salon Branch</label>
                <select
                  value={paymentForm.branch_id}
                  onChange={(e) => setPaymentForm({ ...paymentForm, branch_id: parseInt(e.target.value, 10) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-bold"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.branch_name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Amount Paid (ETB) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={paymentForm.amount_paid}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount_paid: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-black text-slate-900 dark:text-white"
                  placeholder="e.g. 450"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Payment Method *</label>
                <select
                  value={paymentForm.payment_method}
                  onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-bold"
                >
                  <option value="telebirr">Telebirr (Mobile Money)</option>
                  <option value="cbe_birr">CBE Birr (Commercial Bank)</option>
                  <option value="cash">Cash Tender</option>
                  <option value="bank_transfer">Direct Bank Transfer</option>
                  <option value="card">Debit / Credit Card</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Transaction Reference / Slip No.</label>
                <input
                  type="text"
                  value={paymentForm.transaction_reference}
                  onChange={(e) => setPaymentForm({ ...paymentForm, transaction_reference: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white"
                  placeholder="e.g. TXN-TLB-8938291"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">Notes / Customer</label>
                <input
                  type="text"
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  placeholder="e.g. Paid in full after styling"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsRecordPaymentModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-md active:scale-95"
                >
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinancialsManagementPage;
