import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  FaClipboardList, FaUserClock, FaCheckCircle, FaExclamationTriangle, 
  FaSpinner, FaCalendarAlt, FaUsers, FaChartLine 
} from 'react-icons/fa';
import { bookingApi, queueApi } from '../../services/serviceService';
import { useAuth } from '../../components/Auth/AuthContext';
import { getRolePrefix } from '../../utils/roles';

interface DashboardStats {
  pendingApprovals: number;
  inQueue: number;
  completedToday: number;
  todayAppointments: number;
}

const ReceptionistDashboard: React.FC = () => {
  const { user } = useAuth();
  const rolePrefix = getRolePrefix(user);

  const [stats, setStats] = useState<DashboardStats>({
    pendingApprovals: 0,
    inQueue: 0,
    completedToday: 0,
    todayAppointments: 0
  });
  const [pendingBookings, setPendingBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];

      const [bookingsRes, queueRes, queueStatsRes] = await Promise.all([
        bookingApi.getBookings({ approval_status: 'waiting' }),
        bookingApi.getBookings({ date: today }),
        queueApi.getStats({ date: today })
      ]);

      if (bookingsRes.success) {
        setPendingBookings(bookingsRes.data.slice(0, 5));
        setStats(prev => ({
          ...prev,
          pendingApprovals: bookingsRes.data.length
        }));
      }

      if (queueRes.success) {
        setStats(prev => ({
          ...prev,
          todayAppointments: queueRes.data.length,
          completedToday: queueRes.data.filter((b: any) => b.status === 'completed').length
        }));
      }

      if (queueStatsRes.success) {
        setStats(prev => ({
          ...prev,
          inQueue: queueStatsRes.data.waiting_count || 0
        }));
      }
    } catch (error) {
      console.error('Failed to load receptionist dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <FaSpinner className="animate-spin text-4xl text-blue-500" />
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading receptionist desk...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-fade-in">
      {/* Header */}
      <div className="section-green rounded-2xl p-5 sm:p-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-700 to-[#6D28D9] dark:from-emerald-400 dark:to-teal-300 bg-clip-text text-transparent">
          Receptionist Desk
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
          Manage live salon queues, verify customer appointments, and coordinate barber schedules.
        </p>
      </div>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Link
          to={`/${rolePrefix}/services/review`}
          className="flex flex-col items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-sky-600 to-[#6D28D9] hover:from-sky-500 hover:to-blue-600 text-white rounded-2xl transition-all shadow-md active:scale-98"
        >
          <FaClipboardList className="text-2xl sm:text-3xl mb-2" />
          <span className="font-bold text-xs sm:text-sm text-center">Review Bookings</span>
        </Link>

        <Link
          to={`/${rolePrefix}/services/queue`}
          className="flex flex-col items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-[#A78BFA] to-[#5B21B6] hover:from-amber-400 hover:to-amber-600 text-[#4C1D95] hover:text-white rounded-2xl transition-all shadow-md active:scale-98"
        >
          <FaUsers className="text-2xl sm:text-3xl mb-2" />
          <span className="font-bold text-xs sm:text-sm text-center">Manage Queue</span>
        </Link>

        <Link
          to={`/${rolePrefix}/services`}
          className="flex flex-col items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-indigo-600 to-violet-700 hover:from-indigo-500 hover:to-violet-600 text-white rounded-2xl transition-all shadow-md active:scale-98"
        >
          <FaCalendarAlt className="text-2xl sm:text-3xl mb-2" />
          <span className="font-bold text-xs sm:text-sm text-center">Services Catalog</span>
        </Link>

        <Link
          to={`/${rolePrefix}/dashboard/analytics`}
          className="flex flex-col items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-[#7C3AED] to-[#4C1D95] hover:from-[#7C3AED] hover:to-[#7C3AED] text-white rounded-2xl transition-all shadow-md active:scale-98"
        >
          <FaChartLine className="text-2xl sm:text-3xl mb-2" />
          <span className="font-bold text-xs sm:text-sm text-center">Analytics</span>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-5 shadow-sm"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-500/10 rounded-xl flex items-center justify-center">
              <FaExclamationTriangle className="text-2xl text-amber-500 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold">Pending Approval</p>
              <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{stats.pendingApprovals}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-5 shadow-sm"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
              <FaUserClock className="text-2xl text-blue-500 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold">In Live Queue</p>
              <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{stats.inQueue}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-5 shadow-sm"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center">
              <FaCheckCircle className="text-2xl text-emerald-500 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold">Completed Today</p>
              <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{stats.completedToday}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-5 shadow-sm"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center">
              <FaCalendarAlt className="text-2xl text-purple-500 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold">Today's Total</p>
              <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{stats.todayAppointments}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Pending Bookings Card */}
      <div className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FaClipboardList className="text-amber-500" />
            Recent Pending Bookings
          </h2>
          <Link
            to={`/${rolePrefix}/services/review`}
            className="px-3.5 py-1.5 bg-[#7C3AED] hover:bg-[#4C1D95] text-white text-xs font-semibold rounded-lg transition-colors"
          >
            Review All
          </Link>
        </div>

        {pendingBookings.length === 0 ? (
          <div className="text-center py-10 text-slate-500 dark:text-slate-400">
            <FaCheckCircle className="text-3xl mx-auto mb-2 text-emerald-500" />
            <p className="text-sm">No pending bookings to review right now.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingBookings.map((booking) => (
              <div
                key={booking.id}
                className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/60 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-slate-200 text-sm">{booking.customer_name}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {booking.service_name} • {new Date(booking.booking_date).toLocaleDateString()} at {booking.time_slot}
                  </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-center">
                  <span className="px-2.5 py-1 bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-bold rounded-full">
                    Needs Approval
                  </span>
                  <Link
                    to={`/${rolePrefix}/services/review`}
                    className="px-3 py-1 bg-[#F5F3FF] dark:bg-emerald-950/50 text-[#7C3AED] dark:text-emerald-400 hover:bg-[#7C3AED] hover:text-white dark:hover:bg-[#7C3AED] dark:hover:text-white text-xs font-bold rounded-lg transition-colors"
                  >
                    Action
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReceptionistDashboard;
