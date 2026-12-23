import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import { 
  FaCut, FaCalendarAlt, FaUser, FaClock, FaMoneyBillWave, FaStar, FaSearch,
  FaCalendarCheck, FaArrowRight, FaTicketAlt, FaMagic, FaCheckCircle, FaExclamationTriangle, FaComments
} from 'react-icons/fa';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);
import { Spinner } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../components/Auth/AuthContext';
import PaginationBar from '../../components/ui/PaginationBar';
import { publicServiceApi, bookingApi, Service, ServiceCategory, getLocalizedServiceDescription } from '../../services/serviceService';
import { getMyComplaints, submitComplaint, Complaint } from '../../services/apiService';
import { getRolePrefix } from '../../utils/roles';

interface Booking {
  id: number;
  service_name: string;
  barber_name: string;
  booking_date: string;
  time_slot: string;
  status: string;
  price: number;
  reference_number: string | null;
  approval_status: 'waiting' | 'approved' | 'rejected';
  queue_status: 'not_started' | 'queued' | 'serving' | 'completed';
}

const CustomerDashboard: React.FC = () => {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const rolePrefix = getRolePrefix(user);

  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [myComplaints, setMyComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [submittingIssue, setSubmittingIssue] = useState(false);
  const [issueError, setIssueError] = useState<string | null>(null);
  const [issueSuccess, setIssueSuccess] = useState<string | null>(null);
  const [issueForm, setIssueForm] = useState({
    service_id: '',
    title: '',
    description: '',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'services' | 'appointments' | 'profile'>('overview');
  const [servicesPage, setServicesPage] = useState(1);
  const [bookingsPage, setBookingsPage] = useState(1);
  const SERVICES_PER_PAGE = 6;
  const BOOKINGS_PER_PAGE = 5;

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/${rolePrefix}/dashboard` } });
      return;
    }
    fetchDashboardData();
  }, [isAuthenticated]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [servicesRes, categoriesRes, bookingsRes, complaintsRes] = await Promise.all([
        publicServiceApi.getAll(),
        publicServiceApi.getCategories(),
        bookingApi.getCustomerBookings(),
        getMyComplaints().catch(() => [])
      ]);
      
      if (servicesRes.success) setServices(servicesRes.data);
      if (categoriesRes.success) setCategories(categoriesRes.data);
      if (bookingsRes.success) setBookings(bookingsRes.data);
      setMyComplaints(Array.isArray(complaintsRes) ? complaintsRes : []);
      
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueForm.title.trim() || !issueForm.description.trim()) {
      setIssueError('Please provide both an issue title and description.');
      return;
    }
    setSubmittingIssue(true);
    setIssueError(null);
    setIssueSuccess(null);
    try {
      await submitComplaint({
        name: user?.name || (user as any)?.fname || 'Customer',
        email: user?.email || undefined,
        phone_number: (user as any)?.phone || undefined,
        complaint_type: 'services',
        service_id: issueForm.service_id ? Number(issueForm.service_id) : undefined,
        title: issueForm.title.trim(),
        description: issueForm.description.trim(),
        priority: issueForm.priority,
      });
      setIssueSuccess('Your service issue has been submitted! Our team will respond shortly.');
      setIssueForm({ service_id: '', title: '', description: '', priority: 'medium' });
      const updated = await getMyComplaints().catch(() => []);
      setMyComplaints(Array.isArray(updated) ? updated : []);
      setTimeout(() => {
        setShowIssueModal(false);
        setIssueSuccess(null);
      }, 1500);
    } catch (err: any) {
      setIssueError(err?.message || 'Failed to submit service issue.');
    } finally {
      setSubmittingIssue(false);
    }
  };

  const handleBookService = (serviceId: number) => {
    navigate(`/${rolePrefix}/services/book/${serviceId}`);
  };

  const filteredServices = services.filter(service => 
    service.service_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (service.description && service.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const formatDuration = (minutes: number) => {
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  };

  const activeBookings = bookings.filter(b => b.status === 'pending' || b.status === 'confirmed' || b.status === 'approved');

  const customerAnalytics = useMemo(() => {
    const statusCounts = {
      completed: 0,
      approved: 0,
      pending: 0,
      serving: 0,
      cancelled: 0,
    };
    let totalValue = 0;
    let completedValue = 0;
    const byService: Record<string, { total: number; completed: number; spend: number }> = {};

    bookings.forEach((b) => {
      const st = String(b.status || '').toLowerCase();
      const qSt = String(b.queue_status || '').toLowerCase();
      const price = Number(b.price || 0);
      totalValue += price;

      if (st === 'completed' || qSt === 'completed') {
        statusCounts.completed += 1;
        completedValue += price;
      } else if (qSt === 'serving') {
        statusCounts.serving += 1;
      } else if (st === 'approved' || st === 'confirmed') {
        statusCounts.approved += 1;
      } else if (st === 'cancelled' || st === 'rejected' || st === 'no_show') {
        statusCounts.cancelled += 1;
      } else {
        statusCounts.pending += 1;
      }

      const svcName = b.service_name || 'Salon Service';
      if (!byService[svcName]) byService[svcName] = { total: 0, completed: 0, spend: 0 };
      byService[svcName].total += 1;
      if (st === 'completed' || qSt === 'completed') byService[svcName].completed += 1;
      byService[svcName].spend += price;
    });

    const topServices = Object.entries(byService)
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 6);

    return {
      statusCounts,
      totalValue,
      completedValue,
      completionRate: bookings.length > 0 ? Math.round((statusCounts.completed / bookings.length) * 100) : 0,
      topServices,
    };
  }, [bookings]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Spinner animation="border" variant="primary" />
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading your salon dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto animate-fade-in">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-emerald-800 via-emerald-900 to-teal-900 text-white p-6 sm:p-8 shadow-xl border border-emerald-500/25">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold uppercase tracking-wider mb-3">
              <FaMagic className="text-amber-300" /> Customer Portal
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Welcome, {user?.name || 'Valued Customer'}!
            </h1>
            <p className="text-emerald-100 text-sm sm:text-base mt-2 max-w-xl">
              Book hair & grooming services, track live barber queues, and manage your appointments all in one place.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setActiveTab('services')}
              className="px-5 py-2.5 bg-white text-emerald-800 hover:bg-emerald-50 font-bold text-sm rounded-xl shadow-md transition-all active:scale-95 inline-flex items-center gap-2"
            >
              <FaCut /> Book a Service
            </button>
            <button
              onClick={() => setActiveTab('appointments')}
              className="px-5 py-2.5 bg-white/20 hover:bg-white/30 text-white font-semibold text-sm rounded-xl backdrop-blur-md border border-white/20 transition-all active:scale-95 inline-flex items-center gap-2"
            >
              <FaCalendarAlt /> My Bookings ({bookings.length})
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        {[
          { id: 'overview', label: 'Overview', icon: FaCalendarCheck },
          { id: 'services', label: 'Browse Services', icon: FaCut },
          { id: 'appointments', label: 'My Appointments', icon: FaCalendarAlt, badge: activeBookings.length },
          { id: 'profile', label: 'My Profile', icon: FaUser },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm whitespace-nowrap shrink-0 transition-all ${
                isActive
                  ? 'bg-[#7C3AED] text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-[#F5F3FF] dark:hover:bg-emerald-950/40'
              }`}
            >
              <Icon className="text-base shrink-0" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className={`px-2 py-0.5 text-xs rounded-full shrink-0 ${isActive ? 'bg-white/20 text-white' : 'bg-[#EDE9FE] text-[#4C1D95] dark:bg-emerald-900/50 dark:text-emerald-300'}`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Quick Stats Grid (Booked Services & Support Overview) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-[#1E293B] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#334155] border-t-2 border-t-sky-600 shadow-sm min-w-0"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Booked Services</p>
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">{bookings.length}</p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <FaCalendarAlt className="text-xl" />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06 }}
              className="bg-white dark:bg-[#1E293B] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#334155] border-t-2 border-t-[#A78BFA] shadow-sm min-w-0"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Active / Upcoming</p>
                  <p className="text-3xl font-extrabold text-[#5B21B6] dark:text-[#EDE9FE] mt-1">{activeBookings.length}</p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#EDE9FE]/50 dark:bg-[#A78BFA]/15 text-[#5B21B6] dark:text-[#EDE9FE] flex items-center justify-center shrink-0">
                  <FaClock className="text-xl" />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
              className="bg-white dark:bg-[#1E293B] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#334155] border-t-2 border-t-emerald-500 shadow-sm min-w-0"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Completed</p>
                  <p className="text-3xl font-extrabold text-[#7C3AED] dark:text-emerald-400 mt-1">
                    {bookings.filter((b) => String(b.status).toLowerCase() === 'completed').length}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <FaCheckCircle className="text-xl" />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 }}
              className="bg-white dark:bg-[#1E293B] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#334155] border-t-2 border-t-indigo-600 shadow-sm min-w-0"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Total Spent / Value</p>
                  <p className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1 whitespace-nowrap">
                    {customerAnalytics.totalValue.toLocaleString()} <span className="text-xs font-bold">ETB</span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {customerAnalytics.completionRate}% completed ({myComplaints.length} issues)
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <FaMoneyBillWave className="text-xl" />
                </div>
              </div>
            </motion.div>
          </div>

          {/* Visual Overview Charts: My Booking Status Breakdown & Top Booked Services */}
          {bookings.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="bg-white dark:bg-[#1E293B] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#334155] shadow-sm">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-1">Booking Status Breakdown</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Your {bookings.length} booked services by status</p>
                <div className="h-56">
                  <Doughnut
                    data={{
                      labels: ['Completed', 'Approved', 'Pending', 'Serving', 'Cancelled'],
                      datasets: [
                        {
                          data: [
                            customerAnalytics.statusCounts.completed,
                            customerAnalytics.statusCounts.approved,
                            customerAnalytics.statusCounts.pending,
                            customerAnalytics.statusCounts.serving,
                            customerAnalytics.statusCounts.cancelled,
                          ],
                          backgroundColor: ['#7C3AED', '#6366F1', '#F59E0B', '#06B6D4', '#E11D48'],
                          borderWidth: 2,
                          borderColor: '#ffffff',
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } },
                      },
                    }}
                  />
                </div>
              </div>

              <div className="lg:col-span-2 bg-white dark:bg-[#1E293B] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#334155] shadow-sm">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-1">My Booked vs Completed Services</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Frequency of services you have booked and completed</p>
                <div className="h-56">
                  <Bar
                    data={{
                      labels: customerAnalytics.topServices.map(([name]) => (name.length > 18 ? `${name.slice(0, 18)}…` : name)),
                      datasets: [
                        {
                          label: 'Booked',
                          data: customerAnalytics.topServices.map(([, v]) => v.total),
                          backgroundColor: '#0284C7',
                          borderRadius: 6,
                        },
                        {
                          label: 'Completed',
                          data: customerAnalytics.topServices.map(([, v]) => v.completed),
                          backgroundColor: '#7C3AED',
                          borderRadius: 6,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { position: 'top', align: 'end', labels: { boxWidth: 10, font: { size: 11 } } },
                      },
                      scales: {
                        y: { beginAtZero: true, ticks: { stepSize: 1 } },
                      },
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Booked Services Status Breakdown */}
          <div className="bg-white dark:bg-[#1E293B] rounded-2xl p-5 sm:p-6 border border-[#E5E7EB] dark:border-[#334155] shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2">
                  <FaTicketAlt className="text-[#7C3AED] dark:text-emerald-400" /> Booked Services & Live Status
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Real-time overview of your appointment approvals, live queue stage, and completions
                </p>
              </div>
              <button
                onClick={() => setActiveTab('appointments')}
                className="text-xs font-semibold text-[#7C3AED] dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                All Bookings ({bookings.length}) <FaArrowRight />
              </button>
            </div>

            {/* Status Summary Chips */}
            <div className="flex flex-wrap gap-2 mb-5">
              {[
                { label: 'Pending / Waiting', count: bookings.filter((b) => ['pending', 'waiting'].includes(String(b.status).toLowerCase())).length, cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50' },
                { label: 'Approved / Confirmed', count: bookings.filter((b) => ['approved', 'confirmed'].includes(String(b.status).toLowerCase())).length, cls: 'bg-[#F5F3FF] text-[#7C3AED] border-[#DDD6FE] dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50' },
                { label: 'Serving Now', count: bookings.filter((b) => String(b.queue_status).toLowerCase() === 'serving').length, cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/50' },
                { label: 'Completed', count: bookings.filter((b) => String(b.status).toLowerCase() === 'completed').length, cls: 'bg-[#EDE9FE]/70 text-[#4C1D95] border-[#DDD6FE] dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-700/50' },
              ].map((st) => (
                <span key={st.label} className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${st.cls}`}>
                  <span>{st.label}:</span>
                  <strong>{st.count}</strong>
                </span>
              ))}
            </div>

            {bookings.length === 0 ? (
              <div className="text-center py-8 bg-slate-50 dark:bg-[#0F172A] rounded-xl border border-dashed border-slate-200 dark:border-[#334155]">
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">You have not booked any services yet.</p>
                <button
                  onClick={() => navigate(`/${rolePrefix}/services/book`)}
                  className="mt-3 px-4 py-2 bg-[#7C3AED] hover:bg-[#4C1D95] text-white text-xs font-bold rounded-xl transition-all"
                >
                  Browse & Book a Service
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {bookings.slice(0, 4).map((booking) => {
                  const st = String(booking.status || '').toLowerCase();
                  const qSt = String(booking.queue_status || 'not_started').replace('_', ' ');
                  const isActive = !['completed', 'cancelled', 'no_show', 'rejected'].includes(st);
                  return (
                    <div key={booking.id} className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F172A]/80 border border-slate-200 dark:border-[#334155] flex flex-col justify-between gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-sm">{booking.service_name}</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {booking.barber_name || 'Assigned Barber'} • {new Date(booking.booking_date).toLocaleDateString()} at {booking.time_slot}
                          </p>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          st === 'completed' ? 'bg-emerald-100 text-[#7C3AED] dark:bg-emerald-900/40 dark:text-emerald-300' :
                          st === 'approved' || st === 'confirmed' ? 'bg-[#EDE9FE] text-[#4C1D95] dark:bg-emerald-950/60 dark:text-emerald-300' :
                          st === 'pending' || st === 'waiting' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' :
                          'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                        }`}>
                          {booking.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-[#334155]">
                        <div className="flex items-center gap-2 flex-wrap">
                          {booking.reference_number && (
                            <span className="px-2 py-0.5 bg-[#F5F3FF] dark:bg-emerald-950/50 text-[#7C3AED] dark:text-emerald-300 font-mono text-[11px] font-bold rounded border border-[#EDE9FE] dark:border-emerald-800/50">
                              {booking.reference_number}
                            </span>
                          )}
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 capitalize">
                            Queue: <strong className="text-slate-700 dark:text-slate-200">{qSt}</strong>
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {isActive && (
                            <button
                              onClick={() => navigate(`/${rolePrefix}/services/book/${(booking as any).service_id || 0}?editBookingId=${booking.id}`)}
                              className="px-2.5 py-1.5 bg-[#EDE9FE]/60 hover:bg-[#A78BFA] text-[#5B21B6] hover:text-[#4C1D95] border border-[#A78BFA]/50 text-[11px] font-bold rounded-lg transition-colors"
                            >
                              Edit
                            </button>
                          )}
                          {booking.reference_number && (
                            <button
                              onClick={() => navigate(`/${rolePrefix}/queues/track/${booking.reference_number}`)}
                              className="px-3 py-1.5 bg-[#7C3AED] hover:bg-[#4C1D95] text-white text-[11px] font-semibold rounded-lg shadow-sm transition-colors"
                            >
                              Live Queue
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Customer Service Issues & Feedback Section */}
          <div className="bg-white dark:bg-[#1E293B] rounded-2xl p-5 sm:p-6 border border-[#E5E7EB] dark:border-[#334155] shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2">
                  <FaExclamationTriangle className="text-[#A78BFA]" /> Service Issues & Support
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Report an issue related to a salon service and track Admin responses & resolution status
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setIssueError(null);
                    setIssueSuccess(null);
                    setShowIssueModal(true);
                  }}
                  className="px-3.5 py-2 bg-[#7C3AED] hover:bg-[#4C1D95] text-white text-xs font-bold rounded-xl shadow-sm transition-all"
                >
                  + Report Service Issue
                </button>
                <button
                  onClick={() => navigate(`/${rolePrefix}/complaints`)}
                  className="px-3.5 py-2 bg-[#F5F3FF] dark:bg-emerald-950/50 text-[#7C3AED] dark:text-emerald-300 border border-[#DDD6FE] dark:border-emerald-800/60 hover:bg-[#EDE9FE] text-xs font-bold rounded-xl transition-all"
                >
                  Track All ({myComplaints.length})
                </button>
              </div>
            </div>

            {myComplaints.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] text-xs text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span>No service issues reported yet. Need help with a booking or service quality?</span>
                <button
                  onClick={() => setShowIssueModal(true)}
                  className="text-[#7C3AED] dark:text-emerald-400 font-bold hover:underline self-start sm:self-center"
                >
                  Submit Feedback / Issue &rarr;
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myComplaints.slice(0, 4).map((c) => {
                  const cStatus = String(c.status || 'Pending').toLowerCase();
                  return (
                  <div key={c.complaint_id || c.reference_number} className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F172A]/80 border border-slate-200 dark:border-[#334155] space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono font-bold text-slate-400 block">{c.reference_number}</span>
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm">{c.title}</h4>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        cStatus === 'resolved' || cStatus === 'closed'
                          ? 'bg-emerald-100 text-[#7C3AED] dark:bg-emerald-900/40 dark:text-emerald-300'
                          : cStatus === 'in progress' || cStatus === 'in_progress'
                          ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                      }`}>
                        {String(c.status || 'Pending').replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{c.description}</p>
                    {c.admin_response && (
                      <div className="p-2.5 rounded-lg bg-[#F5F3FF] dark:bg-emerald-950/40 border border-[#DDD6FE] dark:border-emerald-800/50 text-xs text-[#4C1D95] dark:text-emerald-200">
                        <strong className="block text-[10px] uppercase tracking-wider mb-0.5">Admin Response:</strong>
                        {c.admin_response}
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Popular Services Quick Peek */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">Featured Services</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Explore top salon services and book an appointment online</p>
              </div>
              <button
                onClick={() => setActiveTab('services')}
                className="text-xs font-semibold text-[#7C3AED] dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                Browse Catalog <FaArrowRight />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {services.slice(0, 3).map((service) => (
                <div key={service.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#7C3AED] dark:hover:border-emerald-500 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-slate-800 dark:text-white text-sm">{service.service_name}</h4>
                      <span className="font-extrabold text-[#7C3AED] dark:text-[#A78BFA] text-sm">${service.price}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {getLocalizedServiceDescription(service, i18n.language, 'Professional styling & grooming service.')}
                    </p>
                  </div>
                  <button
                    onClick={() => handleBookService(service.id)}
                    className="mt-4 w-full py-2 bg-[#F5F3FF] dark:bg-emerald-950/50 text-[#7C3AED] dark:text-emerald-400 hover:bg-[#7C3AED] hover:text-white dark:hover:bg-[#7C3AED] dark:hover:text-white rounded-lg text-xs font-bold transition-all text-center"
                  >
                    Book Appointment
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BROWSE SERVICES */}
      {activeTab === 'services' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">Salon Services</h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Choose a service to schedule with our master barbers</p>
            </div>
            <div className="w-full sm:w-72 relative">
              <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
              <input
                type="text"
                placeholder="Search services..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#7C3AED] focus:outline-none dark:text-white placeholder-slate-400"
              />
            </div>
          </div>

          {filteredServices.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
              <FaCut className="text-5xl text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <h3 className="font-bold text-slate-700 dark:text-slate-300">No services found</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Try adjusting your search criteria</p>
            </div>
          ) : (
            <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
              {filteredServices
                .slice((servicesPage - 1) * SERVICES_PER_PAGE, servicesPage * SERVICES_PER_PAGE)
                .map((service) => (
                <motion.div
                  key={service.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col"
                >
                  {service.service_image && (
                    <img
                      src={service.service_image}
                      alt={service.service_name}
                      className="w-full h-44 object-cover"
                    />
                  )}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-bold text-slate-900 dark:text-white text-base">{service.service_name}</h3>
                        {service.is_featured && <FaStar className="text-amber-400 text-sm mt-0.5" />}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mb-4">
                        {getLocalizedServiceDescription(service, i18n.language, 'No description available')}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-4 pt-3 border-t border-slate-100 dark:border-slate-700/60">
                        <span className="flex items-center gap-1.5">
                          <FaClock className="text-slate-400" />
                          {formatDuration(service.duration_minutes)}
                        </span>
                        <span className="font-extrabold text-base text-slate-900 dark:text-white">
                          ${service.price}
                        </span>
                      </div>

                      <button
                        onClick={() => handleBookService(service.id)}
                        disabled={!service.is_available}
                        className={`w-full py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm ${
                          service.is_available
                            ? 'bg-[#7C3AED] hover:bg-[#4C1D95] text-white active:scale-98'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {service.is_available ? 'Book Appointment' : 'Currently Unavailable'}
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
            <PaginationBar
              currentPage={servicesPage}
              totalPages={Math.max(1, Math.ceil(filteredServices.length / SERVICES_PER_PAGE))}
              totalItems={filteredServices.length}
              itemsPerPage={SERVICES_PER_PAGE}
              onPageChange={(page) => {
                setServicesPage(page);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
            </>
          )}
        </div>
      )}

      {/* TAB 3: MY APPOINTMENTS */}
      {activeTab === 'appointments' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">My Appointments</h2>
            <button
              onClick={() => setActiveTab('services')}
              className="px-4 py-2 bg-[#7C3AED] hover:bg-[#4C1D95] text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
            >
              + New Booking
            </button>
          </div>

          {bookings.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-[#1E293B] rounded-2xl border border-slate-200 dark:border-[#334155]">
              <FaCalendarAlt className="text-5xl text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <h3 className="font-bold text-slate-700 dark:text-slate-300">No Appointments Yet</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">Book your first salon service to get started</p>
              <button
                onClick={() => setActiveTab('services')}
                className="px-5 py-2.5 bg-[#7C3AED] text-white rounded-xl text-xs font-bold hover:bg-[#4C1D95] transition-all"
              >
                Browse Services
              </button>
            </div>
          ) : (
            <>
            <div className="space-y-4">
              {bookings
                .slice((bookingsPage - 1) * BOOKINGS_PER_PAGE, bookingsPage * BOOKINGS_PER_PAGE)
                .map((booking) => (
                <div
                  key={booking.id}
                  className="bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 flex-wrap mb-1">
                      <h3 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg">{booking.service_name}</h3>
                      {booking.reference_number && (
                        <span className="px-2.5 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-mono font-bold rounded-md border border-blue-200 dark:border-blue-800">
                          {booking.reference_number}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium">
                      Barber: <span className="text-slate-900 dark:text-slate-200">{booking.barber_name || 'Standard Assignment'}</span>
                    </p>
                    <div className="flex items-center gap-4 mt-3 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                      <span className="flex items-center gap-1.5">
                        <FaCalendarAlt className="text-slate-400" />
                        {new Date(booking.booking_date).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <FaClock className="text-slate-400" />
                        {booking.time_slot}
                      </span>
                      <span className="font-extrabold text-slate-800 dark:text-slate-200">
                        ${booking.price}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-700/60">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                      booking.status === 'confirmed' || booking.status === 'approved' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' :
                      booking.status === 'pending' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' :
                      booking.status === 'completed' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                      'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                    }`}>
                      {booking.status}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {!['completed', 'cancelled', 'no_show', 'rejected'].includes(String(booking.status || (booking as any).booking_status || '').toLowerCase()) && (
                        <button
                          onClick={() => navigate(`/${rolePrefix}/services/book/${(booking as any).service_id || 0}?editBookingId=${booking.id}`)}
                          className="px-3.5 py-2 bg-[#EDE9FE]/60 hover:bg-[#A78BFA] text-[#5B21B6] hover:text-[#4C1D95] border border-[#A78BFA]/50 text-xs font-bold rounded-xl shadow-sm transition-all"
                        >
                          Edit Booking
                        </button>
                      )}
                      {booking.reference_number && (
                        <button
                          onClick={() => navigate(`/${rolePrefix}/queues/track/${booking.reference_number}`)}
                          className="px-4 py-2 bg-[#7C3AED] hover:bg-[#4C1D95] text-white text-xs font-bold rounded-xl shadow-sm transition-all"
                        >
                          Track Live Queue
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <PaginationBar
              currentPage={bookingsPage}
              totalPages={Math.max(1, Math.ceil(bookings.length / BOOKINGS_PER_PAGE))}
              totalItems={bookings.length}
              itemsPerPage={BOOKINGS_PER_PAGE}
              onPageChange={(page) => {
                setBookingsPage(page);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
            </>
          )}
        </div>
      )}

      {/* TAB 4: MY PROFILE */}
      {activeTab === 'profile' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm max-w-2xl">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 bg-[#4C1D95] border-2 border-[#A78BFA]/60 rounded-2xl flex items-center justify-center text-white text-2xl font-extrabold shadow-md">
              {user?.name ? user.name.charAt(0).toUpperCase() : <FaUser />}
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">{user?.name || 'Customer'}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email || 'N/A'}</p>
            </div>
          </div>

          <div className="space-y-4 text-sm">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl">
              <span className="text-xs font-semibold text-slate-400 uppercase block">Account Role</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{user?.role_name || 'Customer'}</span>
            </div>
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl">
              <span className="text-xs font-semibold text-slate-400 uppercase block">User ID</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">#{user?.user_id || 'N/A'}</span>
            </div>
          </div>
        </div>
      )}
      {/* Compact Modal: Report Service Issue */}
      {showIssueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-[#E5E7EB] dark:border-[#334155] bg-white dark:bg-[#1E293B] shadow-2xl p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#334155] mb-4">
              <div>
                <h3 className="font-heading font-bold text-base text-slate-900 dark:text-white">Report Service Issue</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Submit a complaint or feedback linked to a service</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIssueModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-sm font-bold px-2 py-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {issueSuccess ? (
              <div className="py-6 text-center">
                <FaCheckCircle className="text-3xl text-[#7C3AED] mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-900 dark:text-white">{issueSuccess}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmitIssue} className="space-y-3.5">
                {issueError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs font-semibold text-rose-600 dark:text-rose-300">
                    {issueError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Related Service</label>
                  <select
                    value={issueForm.service_id}
                    onChange={(e) => setIssueForm({ ...issueForm, service_id: e.target.value })}
                    className="input-modern text-xs"
                  >
                    <option value="">General Salon Service</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.service_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Issue Subject *</label>
                  <input
                    type="text"
                    required
                    value={issueForm.title}
                    onChange={(e) => setIssueForm({ ...issueForm, title: e.target.value })}
                    placeholder="e.g. Waiting time delay or service quality"
                    className="input-modern text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Priority</label>
                  <select
                    value={issueForm.priority}
                    onChange={(e) => setIssueForm({ ...issueForm, priority: e.target.value as any })}
                    className="input-modern text-xs"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Details *</label>
                  <textarea
                    rows={3}
                    required
                    value={issueForm.description}
                    onChange={(e) => setIssueForm({ ...issueForm, description: e.target.value })}
                    placeholder="Describe your issue so our Admin team can resolve it..."
                    className="input-modern text-xs resize-none"
                  />
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowIssueModal(false)}
                    className="flex-1 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingIssue}
                    className="flex-1 py-2 rounded-xl text-xs font-bold bg-[#7C3AED] hover:bg-[#4C1D95] text-white shadow-md transition-all disabled:opacity-50"
                  >
                    {submittingIssue ? 'Submitting...' : 'Submit Issue'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerDashboard;
