import React, { useState, useEffect } from 'react';
import {
  BuildingStorefrontIcon,
  PlusIcon,
  PencilSquareIcon,
  UserGroupIcon,
  CurrencyDollarIcon,
  ClockIcon,
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  CheckBadgeIcon,
  ArrowPathIcon,
  SparklesIcon,
  TrashIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import {
  Branch,
  Salon,
  getSalons,
  getBranches,
  createBranch,
  updateBranch,
  getBranchEmployees,
  assignBranchEmployee,
  removeBranchEmployee,
  getBranchServices,
  updateBranchService
} from '../../services/apiService';
import { useBranch } from '../../context/BranchContext';
import PaginationBar from '../../components/ui/PaginationBar';

const BranchManagementPage: React.FC = () => {
  const { branches, refreshBranches, selectedBranchId, setSelectedBranchId } = useBranch();
  const [salons, setSalons] = useState<Salon[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getSalons().then((res) => setSalons(res?.data || [])).catch(() => {});
  }, []);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 6;

  // Modals state
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);

  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [activeBranchForStaff, setActiveBranchForStaff] = useState<Branch | null>(null);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [staffLoading, setStaffLoading] = useState(false);

  // New staff assignment state
  const [newEmployeeId, setNewEmployeeId] = useState('');
  const [newCommissionRate, setNewCommissionRate] = useState('15');
  const [newIsPrimary, setNewIsPrimary] = useState(false);

  // Services pricing modal state
  const [isServicesModalOpen, setIsServicesModalOpen] = useState(false);
  const [activeBranchForServices, setActiveBranchForServices] = useState<Branch | null>(null);
  const [branchServicesList, setBranchServicesList] = useState<any[]>([]);
  const [servicesLoading, setServicesLoading] = useState(false);

  // Form state for branch creation / edit
  const [formData, setFormData] = useState({
    salon_id: '' as string | number,
    branch_name: '',
    branch_code: '',
    phone: '',
    email: '',
    address: '',
    city: 'Addis Ababa',
    opening_time: '08:00',
    closing_time: '20:00',
    is_main_branch: false,
    status: 'active' as 'active' | 'inactive'
  });

  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleOpenCreateModal = () => {
    setEditingBranch(null);
    setFormData({
      salon_id: '',
      branch_name: '',
      branch_code: `BR-${Math.floor(100 + Math.random() * 900)}`,
      phone: '+251 ',
      email: '',
      address: '',
      city: 'Addis Ababa',
      opening_time: '08:00',
      closing_time: '20:00',
      is_main_branch: false,
      status: 'active'
    });
    setIsBranchModalOpen(true);
  };

  const handleOpenEditModal = (branch: Branch) => {
    setEditingBranch(branch);
    setFormData({
      salon_id: branch.salon_id || '',
      branch_name: branch.branch_name,
      branch_code: branch.branch_code,
      phone: branch.phone || '',
      email: branch.email || '',
      address: branch.address || '',
      city: branch.city || 'Addis Ababa',
      opening_time: (branch.opening_time || '08:00:00').substring(0, 5),
      closing_time: (branch.closing_time || '20:00:00').substring(0, 5),
      is_main_branch: Boolean(branch.is_main_branch),
      status: branch.status
    });
    setIsBranchModalOpen(true);
  };

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.branch_name || !formData.branch_code) {
      showNotification('Branch Name and Code are required', 'error');
      return;
    }

    try {
      setLoading(true);
      if (editingBranch) {
        await updateBranch(editingBranch.id, {
          ...formData,
          salon_id: formData.salon_id ? Number(formData.salon_id) : null,
          is_main_branch: formData.is_main_branch ? 1 : 0
        });
        showNotification('Branch updated successfully');
      } else {
        await createBranch({
          ...formData,
          salon_id: formData.salon_id ? Number(formData.salon_id) : null,
          is_main_branch: formData.is_main_branch ? 1 : 0
        });
        showNotification('New branch registered successfully');
      }
      setIsBranchModalOpen(false);
      await refreshBranches();
    } catch (err: any) {
      showNotification(err.message || 'Failed to save branch', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Staff Modal handler
  const handleOpenStaffModal = async (branch: Branch) => {
    setActiveBranchForStaff(branch);
    setIsStaffModalOpen(true);
    try {
      setStaffLoading(true);
      const res = await getBranchEmployees(branch.id);
      setStaffList(res.data || []);
    } catch (err: any) {
      showNotification(err.message || 'Failed to load branch staff', 'error');
    } finally {
      setStaffLoading(false);
    }
  };

  const handleAssignStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBranchForStaff || !newEmployeeId) return;

    try {
      await assignBranchEmployee(activeBranchForStaff.id, {
        employee_id: parseInt(newEmployeeId, 10),
        commission_rate: parseFloat(newCommissionRate) || 15.00,
        is_primary: newIsPrimary ? 1 : 0
      });
      showNotification('Staff assigned successfully');
      setNewEmployeeId('');
      const res = await getBranchEmployees(activeBranchForStaff.id);
      setStaffList(res.data || []);
      refreshBranches();
    } catch (err: any) {
      showNotification(err.message || 'Failed to assign staff', 'error');
    }
  };

  const handleRemoveStaff = async (employeeId: number) => {
    if (!activeBranchForStaff) return;
    if (!window.confirm('Remove this employee assignment from this branch?')) return;

    try {
      await removeBranchEmployee(activeBranchForStaff.id, employeeId);
      showNotification('Employee assignment removed');
      const res = await getBranchEmployees(activeBranchForStaff.id);
      setStaffList(res.data || []);
      refreshBranches();
    } catch (err: any) {
      showNotification(err.message || 'Failed to remove staff', 'error');
    }
  };

  // Services Modal handler
  const handleOpenServicesModal = async (branch: Branch) => {
    setActiveBranchForServices(branch);
    setIsServicesModalOpen(true);
    try {
      setServicesLoading(true);
      const res = await getBranchServices(branch.id);
      setBranchServicesList(res.data || []);
    } catch (err: any) {
      showNotification(err.message || 'Failed to load branch services', 'error');
    } finally {
      setServicesLoading(false);
    }
  };

  const handleUpdateServicePrice = async (serviceId: number, customPrice: number | null, isAvailable: boolean) => {
    if (!activeBranchForServices) return;
    try {
      await updateBranchService(activeBranchForServices.id, {
        service_id: serviceId,
        custom_price: customPrice,
        is_available: isAvailable ? 1 : 0
      });
      showNotification('Service settings updated for branch');
      const res = await getBranchServices(activeBranchForServices.id);
      setBranchServicesList(res.data || []);
    } catch (err: any) {
      showNotification(err.message || 'Failed to update service', 'error');
    }
  };

  const filteredBranches = branches.filter(b =>
    b.branch_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.branch_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (b.city && b.city.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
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
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-700 via-emerald-800 to-teal-800 dark:from-emerald-900 dark:via-emerald-950 dark:to-teal-950 text-white p-6 sm:p-8 shadow-2xl border border-emerald-500/25">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-emerald-100 text-xs font-bold uppercase tracking-wider mb-3">
              <SparklesIcon className="w-4 h-4 text-amber-300" />
              <span>Enterprise Control</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              Salon Branch Management
            </h1>
            <p className="text-sm sm:text-base text-emerald-100/90 mt-1 max-w-2xl">
              Centralized administration for all salon locations, branch-specific working hours, staff deployments, and custom service pricing.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refreshBranches()}
              className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-all active:scale-95 shadow-sm"
              title="Refresh Branches"
            >
              <ArrowPathIcon className="w-5 h-5" />
            </button>
            <button
              onClick={handleOpenCreateModal}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black shadow-lg shadow-amber-500/25 transition-all active:scale-95 flex items-center gap-2 text-sm"
            >
              <PlusIcon className="w-5 h-5 stroke-[2.5]" />
              <span>Register New Branch</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Total Branches</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-400/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <BuildingStorefrontIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
            {branches.length}
          </div>
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-1 inline-block">
            {branches.filter(b => b.status === 'active').length} Active Locations
          </span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Main Headquarters</span>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 dark:bg-amber-400/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
              <CheckBadgeIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="text-base font-extrabold text-slate-900 dark:text-white mt-2 truncate">
            {branches.find(b => b.is_main_branch)?.branch_name || 'Not Configured'}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 inline-block font-medium">
            Primary Salon Hub
          </span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Staff Deployments</span>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 dark:bg-blue-400/20 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
              <UserGroupIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
            {branches.reduce((acc, b) => acc + (b.staff_count || 0), 0)}
          </div>
          <span className="text-xs text-blue-600 dark:text-blue-400 font-bold mt-1 inline-block">
            Across All Salons
          </span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-md hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">Active Live Queues</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-400/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <ClockIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
            {branches.reduce((acc, b) => acc + (b.active_queues || 0), 0)}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 inline-block font-medium">
            Customers in queue now
          </span>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-sm">
        <div className="relative w-full sm:w-96">
          <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search branch by name, code, or city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-modern pl-10 pr-9"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
        <div className="text-xs font-bold text-slate-500 dark:text-slate-300">
          Showing {filteredBranches.length} of {branches.length} branches
        </div>
      </div>

      {/* Branches Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredBranches
          .slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)
          .map((branch) => {
          const isSelected = selectedBranchId === branch.id;
          return (
            <div
              key={branch.id}
              className={`rounded-3xl border p-5 sm:p-6 transition-all duration-300 relative flex flex-col justify-between ${
                isSelected
                  ? 'border-emerald-500 ring-2 ring-emerald-500/30 bg-emerald-50/30 dark:bg-slate-800 shadow-xl'
                  : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/90 shadow-md hover:shadow-xl hover:border-emerald-400 dark:hover:border-emerald-500'
              }`}
            >
              <div>
                {/* Branch Card Header - Clean non-overlapping layout */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 dark:bg-emerald-500/25 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0 border border-emerald-200/50 dark:border-emerald-700/50 shadow-sm">
                      <BuildingStorefrontIcon className="w-6 h-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                          {branch.branch_name}
                        </h3>
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 text-[11px] font-mono font-bold shrink-0">
                          {branch.branch_code}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        {branch.is_main_branch ? (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-300/40 dark:border-amber-600/40">
                            HQ Main
                          </span>
                        ) : null}
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          branch.status === 'active'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                        }`}>
                          {branch.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleOpenEditModal(branch)}
                    className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-600 shrink-0"
                    title="Edit Branch Settings"
                  >
                    <PencilSquareIcon className="w-5 h-5" />
                  </button>
                </div>

                {/* Location & Contact Info */}
                <div className="space-y-2 mt-5 text-xs text-slate-600 dark:text-slate-200 font-medium">
                  <div className="flex items-center gap-2">
                    <MapPinIcon className="w-4 h-4 text-indigo-500 dark:text-indigo-400 flex-shrink-0" />
                    <span className="truncate">{branch.address || 'Address not specified'}, {branch.city || 'Addis Ababa'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <PhoneIcon className="w-4 h-4 text-indigo-500 dark:text-indigo-400 flex-shrink-0" />
                    <span>{branch.phone || 'No phone'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <EnvelopeIcon className="w-4 h-4 text-indigo-500 dark:text-indigo-400 flex-shrink-0" />
                    <span>{branch.email || 'No email'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ClockIcon className="w-4 h-4 text-indigo-500 dark:text-indigo-400 flex-shrink-0" />
                    <span>Operating Hours: {branch.opening_time || '08:00'} - {branch.closing_time || '20:00'}</span>
                  </div>
                </div>

                {/* Metrics Pill Grid */}
                <div className="grid grid-cols-3 gap-2 mt-5 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80 text-center">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-300 tracking-wider">Staff</span>
                    <div className="text-base font-black text-slate-900 dark:text-white mt-0.5">{branch.staff_count || 0}</div>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-300 tracking-wider">Bookings</span>
                    <div className="text-base font-black text-slate-900 dark:text-white mt-0.5">{branch.total_bookings || 0}</div>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-300 tracking-wider">Queues</span>
                    <div className="text-base font-black text-indigo-600 dark:text-indigo-400 mt-0.5">{branch.active_queues || 0}</div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 mt-6 pt-4 border-t border-slate-100 dark:border-slate-700/80">
                <button
                  onClick={() => handleOpenStaffModal(branch)}
                  className="px-3 py-2.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-700/80 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-100 border border-slate-200 dark:border-slate-600 transition-all flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <UserGroupIcon className="w-4 h-4 text-blue-500" />
                  <span>Staff ({branch.staff_count || 0})</span>
                </button>

                <button
                  onClick={() => handleOpenServicesModal(branch)}
                  className="px-3 py-2.5 rounded-xl text-xs font-bold bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/70 dark:hover:bg-indigo-900/80 text-indigo-700 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-700/70 transition-all flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <CurrencyDollarIcon className="w-4 h-4 text-emerald-500" />
                  <span>Pricing & Services</span>
                </button>

                <button
                  onClick={() => setSelectedBranchId(branch.id)}
                  className={`col-span-2 mt-1 py-2.5 rounded-xl text-xs font-black transition-all ${
                    isSelected
                      ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/25 ring-2 ring-emerald-400/30'
                      : 'bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 shadow-sm'
                  }`}
                >
                  {isSelected ? '✓ Currently Active Scope' : 'Switch Workspace To This Branch'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <PaginationBar
        currentPage={currentPage}
        totalPages={Math.max(1, Math.ceil(filteredBranches.length / ITEMS_PER_PAGE))}
        totalItems={filteredBranches.length}
        itemsPerPage={ITEMS_PER_PAGE}
        onPageChange={(page) => {
          setCurrentPage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Modal: Create / Edit Branch */}
      {isBranchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md glass-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-5 max-h-[90dvh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {editingBranch ? 'Edit Salon Branch' : 'Register New Salon Branch'}
              </h2>
              <button
                onClick={() => setIsBranchModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBranch} className="space-y-4 mt-5">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">
                  Parent Salon (Optional)
                </label>
                <select
                  value={formData.salon_id}
                  onChange={(e) => setFormData({ ...formData, salon_id: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20"
                >
                  <option value="">Standalone / Main System</option>
                  {salons.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.salon_name} ({s.salon_type})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">
                    Branch Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.branch_name}
                    onChange={(e) => setFormData({ ...formData, branch_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="e.g. Bole Medhanealem Lounge"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">
                    Branch Code (Unique) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.branch_code}
                    onChange={(e) => setFormData({ ...formData, branch_code: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-mono"
                    placeholder="e.g. BR-BL-002"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="+251 911 234567"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="branch@salonams.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">
                    City
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">
                    Address / Building
                  </label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="Cameroon St, Next to Medhanealem Mall"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">
                    Opening Time
                  </label>
                  <input
                    type="time"
                    value={formData.opening_time}
                    onChange={(e) => setFormData({ ...formData, opening_time: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 block">
                    Closing Time
                  </label>
                  <input
                    type="time"
                    value={formData.closing_time}
                    onChange={(e) => setFormData({ ...formData, closing_time: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={formData.is_main_branch}
                    onChange={(e) => setFormData({ ...formData, is_main_branch: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Mark as Main Headquarters (HQ)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={formData.status === 'active'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.checked ? 'active' : 'inactive' })}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Branch Active & Operational</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-5 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsBranchModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-extrabold shadow-md shadow-indigo-600/30 transition-all active:scale-95 disabled:opacity-50"
                >
                  {loading ? 'Saving...' : editingBranch ? 'Update Branch' : 'Register Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Staff Management */}
      {isStaffModalOpen && activeBranchForStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg glass-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-5 max-h-[90dvh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Branch Staff Allocations
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Assigned team members for {activeBranchForStaff.branch_name} ({activeBranchForStaff.branch_code})
                </p>
              </div>
              <button
                onClick={() => setIsStaffModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Add Form */}
            <form onSubmit={handleAssignStaff} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 mt-5 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Deploy Employee To This Branch
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <input
                    type="number"
                    required
                    placeholder="Employee ID"
                    value={newEmployeeId}
                    onChange={(e) => setNewEmployeeId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
                <div>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="Commission Rate % (e.g. 15)"
                    value={newCommissionRate}
                    onChange={(e) => setNewCommissionRate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newIsPrimary}
                      onChange={(e) => setNewIsPrimary(e.target.checked)}
                      className="rounded text-indigo-600"
                    />
                    <span>Primary Branch</span>
                  </label>
                  <button
                    type="submit"
                    className="ml-auto px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 active:scale-95"
                  >
                    Assign
                  </button>
                </div>
              </div>
            </form>

            {/* Current Staff List */}
            <div className="mt-5 space-y-2 max-h-72 overflow-y-auto pr-1">
              {staffLoading ? (
                <div className="text-center py-6 text-xs text-slate-400">Loading staff assignments...</div>
              ) : staffList.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">No staff members currently assigned to this branch.</div>
              ) : (
                staffList.map((st) => (
                  <div
                    key={st.employee_id}
                    className="flex items-center justify-between p-3 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/40 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                        {st.fname?.charAt(0)}{st.lname?.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{st.fname} {st.lname}</span>
                          {st.is_primary ? (
                            <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-600 font-extrabold">Primary</span>
                          ) : null}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {st.position || 'Barber'} • Comm: {st.commission_rate}% • ID: #{st.employee_id}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleRemoveStaff(st.employee_id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all"
                      title="Remove from branch"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Branch Services & Custom Pricing */}
      {isServicesModalOpen && activeBranchForServices && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl glass-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-5 max-h-[90dvh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Branch Services & Custom Pricing
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Configure branch-specific pricing and availability for {activeBranchForServices.branch_name}
                </p>
              </div>
              <button
                onClick={() => setIsServicesModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3 max-h-96 overflow-y-auto pr-1">
              {servicesLoading ? (
                <div className="text-center py-8 text-xs text-slate-400">Loading catalog services...</div>
              ) : branchServicesList.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">No services found.</div>
              ) : (
                branchServicesList.map((srv) => {
                  const isAvailable = Boolean(srv.is_available_in_branch);
                  return (
                    <div
                      key={srv.service_id}
                      className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-extrabold text-slate-900 dark:text-white text-sm truncate">
                          {srv.service_name}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                          <span>Base Price: {srv.base_price} ETB</span>
                          <span>•</span>
                          <span>Duration: {srv.duration_minutes}m</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5">
                          <label className="text-[11px] font-semibold text-slate-500">Custom Price:</label>
                          <input
                            type="number"
                            defaultValue={srv.effective_price}
                            onBlur={(e) => {
                              const val = parseFloat(e.target.value);
                              handleUpdateServicePrice(srv.service_id, isNaN(val) ? null : val, isAvailable);
                            }}
                            className="w-24 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold"
                          />
                          <span className="text-[10px] text-slate-400 font-bold">ETB</span>
                        </div>

                        <button
                          onClick={() => handleUpdateServicePrice(srv.service_id, srv.effective_price, !isAvailable)}
                          className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                            isAvailable
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-500 hover:bg-slate-300'
                          }`}
                        >
                          {isAvailable ? '✓ Offered Here' : '✕ Disabled Here'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BranchManagementPage;
