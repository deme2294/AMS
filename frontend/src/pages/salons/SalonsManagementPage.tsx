import React, { useEffect, useState, useMemo } from 'react';
import {
  BuildingStorefrontIcon,
  PlusIcon,
  PencilSquareIcon,
  TrashIcon,
  UserGroupIcon,
  CalendarDaysIcon,
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  SparklesIcon,
  XMarkIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import {
  Salon,
  Branch,
  getSalons,
  createSalon,
  updateSalon,
  deleteSalon,
  assignSalonBarber,
  getSalonBookings,
  createBranch,
  getBranches,
  request,
} from '../../services/apiService';
import { useAuth } from '../../components/Auth/AuthContext';
import { useBranch } from '../../context/BranchContext';
import { ROLES } from '../../utils/roles';
import PaginationBar from '../../components/ui/PaginationBar';

const SALON_TYPES = [
  'Beauty & Barber Salon',
  'Barber Shop',
  'Beauty Salon',
  'Spa & Wellness',
  'Unisex Salon',
  'Nail & Makeup Studio',
  'Hair & Grooming Lounge',
];

const SalonsManagementPage: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const { refreshBranches } = useBranch();
  const isSalonOwner = Number(user?.role_id) === ROLES.SALON_OWNER;

  const [salons, setSalons] = useState<Salon[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 6;

  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Create / Edit Salon Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSalon, setEditingSalon] = useState<Salon | null>(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    salon_name: '',
    salon_code: '',
    salon_type: 'Beauty & Barber Salon',
    description: '',
    owner_name: '',
    phone: '+251 ',
    email: '',
    address: '',
    city: 'Addis Ababa',
    logo_url: '',
    has_branches: true,
    initial_branch_name: '',
    status: 'active' as 'active' | 'inactive',
  });

  // Branches Modal for a Salon
  const [branchModalSalon, setBranchModalSalon] = useState<Salon | null>(null);
  const [salonBranches, setSalonBranches] = useState<Branch[]>([]);
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchCity, setNewBranchCity] = useState('Addis Ababa');
  const [newBranchAddress, setNewBranchAddress] = useState('');
  const [newBranchPhone, setNewBranchPhone] = useState('');

  // Assign Barber Modal
  const [barberModalSalon, setBarberModalSalon] = useState<Salon | null>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedBarberBranchId, setSelectedBarberBranchId] = useState('');
  const [commissionRate, setCommissionRate] = useState('15');

  // Bookings Modal
  const [bookingsModalSalon, setBookingsModalSalon] = useState<Salon | null>(null);
  const [salonBookings, setSalonBookings] = useState<any[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  const loadSalons = async () => {
    try {
      setLoading(true);
      const res = await getSalons(isSalonOwner && !isAdmin ? { mine: true } : undefined);
      setSalons(res?.data || []);
    } catch (err: any) {
      showNotification(err.message || 'Failed to load salons', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSalons();
  }, [isSalonOwner, isAdmin]);

  const filteredSalons = useMemo(() => {
    return salons.filter((s) => {
      const matchesSearch =
        !searchTerm ||
        s.salon_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.salon_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.city || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.salon_type || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = typeFilter === 'all' || s.salon_type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [salons, searchTerm, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSalons.length / ITEMS_PER_PAGE));
  const paginatedSalons = filteredSalons.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const openCreateModal = () => {
    setEditingSalon(null);
    setFormData({
      salon_name: '',
      salon_code: `SLN-${Math.floor(100 + Math.random() * 900)}`,
      salon_type: 'Beauty & Barber Salon',
      description: '',
      owner_name: user?.full_name || user?.user_name || '',
      phone: '+251 ',
      email: user?.email || '',
      address: '',
      city: 'Addis Ababa',
      logo_url: '',
      has_branches: true,
      initial_branch_name: '',
      status: 'active',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (salon: Salon) => {
    setEditingSalon(salon);
    setFormData({
      salon_name: salon.salon_name,
      salon_code: salon.salon_code || '',
      salon_type: salon.salon_type || 'Beauty & Barber Salon',
      description: salon.description || '',
      owner_name: salon.owner_name || '',
      phone: salon.phone || '',
      email: salon.email || '',
      address: salon.address || '',
      city: salon.city || 'Addis Ababa',
      logo_url: salon.logo_url || '',
      has_branches: Boolean(salon.has_branches),
      initial_branch_name: '',
      status: salon.status || 'active',
    });
    setIsModalOpen(true);
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormData((prev) => ({ ...prev, logo_url: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSalon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.salon_name.trim()) {
      showNotification('Salon name is required', 'error');
      return;
    }
    try {
      setSaving(true);
      if (editingSalon) {
        await updateSalon(editingSalon.id, formData);
        showNotification('Salon updated successfully');
      } else {
        await createSalon(formData);
        showNotification('Salon added successfully');
      }
      setIsModalOpen(false);
      await loadSalons();
      await refreshBranches();
    } catch (err: any) {
      showNotification(err.message || 'Failed to save salon', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSalon = async (salon: Salon) => {
    if (!window.confirm(`Delete "${salon.salon_name}"? Linked branches will remain unassigned.`)) return;
    try {
      await deleteSalon(salon.id);
      showNotification('Salon deleted');
      await loadSalons();
    } catch (err: any) {
      showNotification(err.message || 'Failed to delete salon', 'error');
    }
  };

  const openBranchesModal = async (salon: Salon) => {
    setBranchModalSalon(salon);
    setNewBranchName('');
    setNewBranchAddress(salon.address || '');
    setNewBranchCity(salon.city || 'Addis Ababa');
    setNewBranchPhone(salon.phone || '');
    try {
      const res = await getBranches({ salon_id: salon.id });
      setSalonBranches(res?.data || []);
    } catch {
      setSalonBranches(salon.branches || []);
    }
  };

  const handleAddBranchToSalon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchModalSalon || !newBranchName.trim()) return;
    try {
      await createBranch({
        salon_id: branchModalSalon.id,
        branch_name: newBranchName.trim(),
        branch_code: `BR-${branchModalSalon.id}-${Math.floor(100 + Math.random() * 900)}`,
        city: newBranchCity || branchModalSalon.city,
        address: newBranchAddress || branchModalSalon.address || '',
        phone: newBranchPhone || branchModalSalon.phone || '',
        status: 'active',
      });
      setNewBranchName('');
      const res = await getBranches({ salon_id: branchModalSalon.id });
      setSalonBranches(res?.data || []);
      await loadSalons();
      await refreshBranches();
      showNotification('Branch added to salon');
    } catch (err: any) {
      showNotification(err.message || 'Failed to add branch', 'error');
    }
  };

  const openBarberModal = async (salon: Salon) => {
    setBarberModalSalon(salon);
    setSelectedEmployeeId('');
    setSelectedBarberBranchId('');
    try {
      const empRes = await request<{ success: boolean; data: any[] }>('/employees', { method: 'GET' });
      setEmployees(empRes?.data || []);
    } catch {
      setEmployees([]);
    }
  };

  const handleAssignBarber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barberModalSalon || !selectedEmployeeId) return;
    try {
      await assignSalonBarber(barberModalSalon.id, {
        employee_id: Number(selectedEmployeeId),
        branch_id: selectedBarberBranchId ? Number(selectedBarberBranchId) : undefined,
        commission_rate: Number(commissionRate) || 15,
      });
      showNotification('Barber assigned to salon successfully');
      setBarberModalSalon(null);
      await loadSalons();
    } catch (err: any) {
      showNotification(err.message || 'Failed to assign barber', 'error');
    }
  };

  const openBookingsModal = async (salon: Salon) => {
    setBookingsModalSalon(salon);
    setBookingsLoading(true);
    try {
      const res = await getSalonBookings(salon.id);
      setSalonBookings(res?.data || []);
    } catch {
      setSalonBookings([]);
    } finally {
      setBookingsLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {notification && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl shadow-xl border text-sm font-semibold flex items-center gap-2 ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/90 dark:border-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/90 dark:border-rose-800 dark:text-rose-200'
          }`}
        >
          <CheckCircleIcon className="w-5 h-5 shrink-0" />
          <span>{notification.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#7C3AED] text-white flex items-center justify-center shadow-lg shadow-[#7C3AED]/25 shrink-0">
            <BuildingStorefrontIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {isSalonOwner && !isAdmin ? 'My Salons & Branches' : 'Multi-Salon Management'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Add and manage salons (Salon A, Salon B, Salon C), salon types, branches, barbers, and customer bookings.
            </p>
          </div>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-bold shadow-md shadow-[#7C3AED]/25 transition-all"
        >
          <PlusIcon className="w-5 h-5" />
          <span>Add New Salon</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search salon name, code, type, or city..."
          className="w-full sm:max-w-sm px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#7C3AED]"
        />
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#7C3AED]"
        >
          <option value="all">All Salon Types</option>
          {SALON_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Salons Grid */}
      {loading ? (
        <div className="text-center py-16 text-slate-500">Loading salons...</div>
      ) : paginatedSalons.length === 0 ? (
        <div className="bg-white dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 rounded-2xl p-12 text-center">
          <BuildingStorefrontIcon className="w-12 h-12 text-[#7C3AED]/50 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-800 dark:text-white">No salons found</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-5">
            Click &ldquo;Add New Salon&rdquo; to register Salon A, Salon B, or your own salon brand.
          </p>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-bold"
          >
            <PlusIcon className="w-4 h-4" />
            Add First Salon
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {paginatedSalons.map((salon) => (
            <div
              key={salon.id}
              className="bg-white dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {salon.logo_url ? (
                      <img
                        src={salon.logo_url}
                        alt={salon.salon_name}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#F5F3FF] dark:bg-[#7C3AED]/20 text-[#7C3AED] dark:text-[#A78BFA] flex items-center justify-center font-black text-lg shrink-0">
                        {salon.salon_name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 dark:text-white truncate">{salon.salon_name}</h3>
                      <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EDE9FE] text-[#6D28D9] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD]">
                        {salon.salon_type}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                      salon.status === 'active'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {salon.status}
                  </span>
                </div>

                {salon.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 line-clamp-2">{salon.description}</p>
                )}

                <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {salon.owner_name && (
                    <div className="flex items-center gap-2">
                      <SparklesIcon className="w-4 h-4 text-[#7C3AED] shrink-0" />
                      <span className="truncate">Owner: {salon.owner_name}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <MapPinIcon className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">{salon.address ? `${salon.address}, ${salon.city}` : salon.city}</span>
                  </div>
                  {salon.phone && (
                    <div className="flex items-center gap-2">
                      <PhoneIcon className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>{salon.phone}</span>
                    </div>
                  )}
                  {salon.email && (
                    <div className="flex items-center gap-2">
                      <EnvelopeIcon className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate">{salon.email}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center bg-slate-50 dark:bg-slate-900/70 rounded-xl p-2.5 border border-slate-100 dark:border-slate-700/60">
                  <div>
                    <div className="text-sm font-black text-[#7C3AED] dark:text-[#A78BFA]">{salon.branch_count || 0}</div>
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">Branches</div>
                  </div>
                  <div>
                    <div className="text-sm font-black text-slate-800 dark:text-white">{salon.staff_count || 0}</div>
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">Barbers</div>
                  </div>
                  <div>
                    <div className="text-sm font-black text-emerald-600 dark:text-emerald-400">{salon.total_bookings || 0}</div>
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">Bookings</div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-700/70 flex flex-wrap gap-2">
                <button
                  onClick={() => openBranchesModal(salon)}
                  className="flex-1 min-w-[90px] px-2.5 py-2 rounded-lg bg-[#F5F3FF] hover:bg-[#EDE9FE] text-[#6D28D9] dark:bg-[#7C3AED]/20 dark:text-[#C4B5FD] text-xs font-bold flex items-center justify-center gap-1"
                >
                  <BuildingStorefrontIcon className="w-3.5 h-3.5" />
                  Branches
                </button>
                <button
                  onClick={() => openBarberModal(salon)}
                  className="flex-1 min-w-[90px] px-2.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1"
                >
                  <UserGroupIcon className="w-3.5 h-3.5" />
                  Barbers
                </button>
                <button
                  onClick={() => openBookingsModal(salon)}
                  className="flex-1 min-w-[90px] px-2.5 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1"
                >
                  <CalendarDaysIcon className="w-3.5 h-3.5" />
                  Bookings
                </button>
                <button
                  onClick={() => openEditModal(salon)}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                  title="Edit Salon"
                >
                  <PencilSquareIcon className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDeleteSalon(salon)}
                  className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400"
                  title="Delete Salon"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {filteredSalons.length > ITEMS_PER_PAGE && (
        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredSalons.length}
          pageSize={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      )}

      {/* Create / Edit Salon Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingSalon ? 'Edit Salon' : 'Add New Salon'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSalon} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Salon Name *</label>
                  <input
                    required
                    value={formData.salon_name}
                    onChange={(e) => setFormData({ ...formData, salon_name: e.target.value })}
                    placeholder="e.g. Salon A - Royal Glam"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Salon Type</label>
                  <select
                    value={formData.salon_type}
                    onChange={(e) => setFormData({ ...formData, salon_type: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  >
                    {SALON_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Salon Code</label>
                  <input
                    value={formData.salon_code}
                    onChange={(e) => setFormData({ ...formData, salon_code: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Owner Name</label>
                  <input
                    value={formData.owner_name}
                    onChange={(e) => setFormData({ ...formData, owner_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Phone</label>
                  <input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">City</label>
                  <input
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Address</label>
                <input
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Street / Bole / Area..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Salon Logo</label>
                  <input type="file" accept="image/*" onChange={handleLogoFileChange} className="text-xs" />
                </div>
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.has_branches}
                    onChange={(e) => setFormData({ ...formData, has_branches: e.target.checked })}
                    className="rounded text-[#7C3AED]"
                  />
                  <span>This salon has multiple branches</span>
                </label>
              </div>

              {!editingSalon && formData.has_branches && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Initial Main Branch Name (Optional)
                  </label>
                  <input
                    value={formData.initial_branch_name}
                    onChange={(e) => setFormData({ ...formData, initial_branch_name: e.target.value })}
                    placeholder="e.g. Bole Main Branch"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-bold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingSalon ? 'Update Salon' : 'Create Salon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Salon Branches Modal */}
      {branchModalSalon && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-xl max-h-[85vh] overflow-y-auto shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Branches — {branchModalSalon.salon_name}
              </h3>
              <button onClick={() => setBranchModalSalon(null)} className="text-slate-400 hover:text-slate-600">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              {salonBranches.length === 0 ? (
                <p className="text-sm text-slate-500">No branches linked to this salon yet.</p>
              ) : (
                salonBranches.map((br) => (
                  <div key={br.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-sm text-slate-800 dark:text-white">{br.branch_name}</div>
                      <div className="text-xs text-slate-500">{br.address ? `${br.address}, ${br.city}` : br.city}</div>
                    </div>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                      {br.status}
                    </span>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleAddBranchToSalon} className="pt-4 border-t border-slate-200 dark:border-slate-700 space-y-3">
              <h4 className="text-xs font-bold uppercase text-slate-500">Add Branch to {branchModalSalon.salon_name}</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  placeholder="Branch Name"
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
                <input
                  value={newBranchCity}
                  onChange={(e) => setNewBranchCity(e.target.value)}
                  placeholder="City"
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
              </div>
              <input
                value={newBranchAddress}
                onChange={(e) => setNewBranchAddress(e.target.value)}
                placeholder="Branch Address"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-bold"
              >
                Add Branch
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Assign Barber Modal */}
      {barberModalSalon && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Assign Barber — {barberModalSalon.salon_name}
              </h3>
              <button onClick={() => setBarberModalSalon(null)} className="text-slate-400 hover:text-slate-600">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAssignBarber} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Select Barber / Staff *</label>
                <select
                  required
                  value={selectedEmployeeId}
                  onChange={(e) => setSelectedEmployeeId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                >
                  <option value="">Choose staff member...</option>
                  {employees.map((emp) => (
                    <option key={emp.employee_id} value={emp.employee_id}>
                      {emp.name || `${emp.fname || ''} ${emp.lname || ''}`.trim()} ({emp.role_name || emp.specialization || 'Barber'})
                    </option>
                  ))}
                </select>
              </div>
              {barberModalSalon.branches && barberModalSalon.branches.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Assign to Branch (Optional)</label>
                  <select
                    value={selectedBarberBranchId}
                    onChange={(e) => setSelectedBarberBranchId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  >
                    <option value="">All / Salon-wide</option>
                    {barberModalSalon.branches.map((br) => (
                      <option key={br.id} value={br.id}>{br.branch_name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Commission Rate (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={commissionRate}
                  onChange={(e) => setCommissionRate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-bold">
                Assign Barber
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Bookings Modal */}
      {bookingsModalSalon && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Customer Bookings — {bookingsModalSalon.salon_name}
              </h3>
              <button onClick={() => setBookingsModalSalon(null)} className="text-slate-400 hover:text-slate-600">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
            {bookingsLoading ? (
              <p className="text-sm text-slate-500">Loading bookings...</p>
            ) : salonBookings.length === 0 ? (
              <p className="text-sm text-slate-500">No bookings recorded for this salon yet.</p>
            ) : (
              <div className="space-y-2">
                {salonBookings.map((b) => (
                  <div key={b.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-slate-800 dark:text-white">
                        {b.customer_name} — {b.service_name || 'Service'}
                      </div>
                      <div className="text-xs text-slate-500">
                        {b.appointment_date} {b.appointment_time} {b.branch_name ? `• Branch: ${b.branch_name}` : ''} {b.barber_name ? `• Barber: ${b.barber_name}` : ''}
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EDE9FE] text-[#6D28D9]">
                      {b.booking_status || 'pending'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SalonsManagementPage;
