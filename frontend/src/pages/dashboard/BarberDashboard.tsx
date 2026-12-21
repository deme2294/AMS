import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FaCalendarDay, FaUsers, FaCheckCircle, FaSpinner, FaCut, FaStar, FaClock } from 'react-icons/fa';
import { queueApi, bookingApi } from '../../services/serviceService';
import { useAuth } from '../../components/Auth/AuthContext';
import { getRolePrefix } from '../../utils/roles';
import { Link } from 'react-router-dom';

interface Stats {
  todayBookings: number;
  completedToday: number;
  inQueue: number;
  avgRating: number;
}

const BarberDashboard: React.FC = () => {
  const { user } = useAuth();
  const rolePrefix = getRolePrefix(user);

  const [stats, setStats] = useState<Stats>({
    todayBookings: 0,
    completedToday: 0,
    inQueue: 0,
    avgRating: 0
  });
  const [myQueue, setMyQueue] = useState<any[]>([]);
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
      
      const bookingsRes = await bookingApi.getBookings({ 
        date: today, 
        barber_id: user?.user_id ? Number(user.user_id) : undefined 
      });
      
      const queueRes = await queueApi.getQueues({ 
        barber_id: user?.user_id ? Number(user.user_id) : undefined,
        queue_status: 'queued'
      });

      if (bookingsRes.success) {
        const bookings = bookingsRes.data;
        setStats({
          todayBookings: bookings.length,
          completedToday: bookings.filter((b: any) => b.status === 'completed').length,
          inQueue: bookings.filter((b: any) => b.queue_status === 'queued').length,
          avgRating: 4.9
        });
      }

      if (queueRes.success) {
        setMyQueue(queueRes.data);
      }
    } catch (error) {
      console.error('Failed to load barber dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <FaSpinner className="animate-spin text-4xl text-blue-500" />
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading barber station...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-fade-in">
      {/* Header */}
      <div className="section-green rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-700 to-teal-600 dark:from-emerald-400 dark:to-teal-300 bg-clip-text text-transparent">
            Barber Station
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            Track your queued clients, appointments, and service completions in real-time.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to={`/${rolePrefix}/services/queue`}
            className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs sm:text-sm font-semibold rounded-xl shadow transition-all"
          >
            Live Queue Board
          </Link>
          <button
            onClick={loadData}
            className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs sm:text-sm font-semibold rounded-xl transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-5 shadow-sm"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
              <FaCalendarDay className="text-2xl text-blue-500 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold">Today's Bookings</p>
              <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{stats.todayBookings}</p>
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
            <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center">
              <FaCheckCircle className="text-2xl text-emerald-500 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold">Completed</p>
              <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{stats.completedToday}</p>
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
            <div className="w-12 h-12 bg-amber-500/10 rounded-xl flex items-center justify-center">
              <FaUsers className="text-2xl text-amber-500 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold">In Queue</p>
              <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{stats.inQueue}</p>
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
              <FaStar className="text-2xl text-purple-500 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold">Avg Rating</p>
              <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{stats.avgRating.toFixed(1)} ★</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* My Queue Card */}
      <div className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FaCut className="text-blue-500" />
            My Active Waiting Queue
          </h2>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300">
            {myQueue.length} waiting
          </span>
        </div>

        {myQueue.length === 0 ? (
          <div className="text-center py-12 text-slate-500 dark:text-slate-400">
            <FaUsers className="text-4xl mx-auto mb-2 text-slate-300 dark:text-slate-600" />
            <p className="text-sm">No customers in your queue right now.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {myQueue.map((entry, index) => (
              <div
                key={entry.id}
                className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/60 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-lg flex items-center justify-center font-black text-sm">
                    #{index + 1}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-slate-200 text-sm">{entry.customer_name}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{entry.service_name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 self-start sm:self-center">
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Est. wait</p>
                    <p className="font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <FaClock className="text-slate-400 text-xs" />
                      {entry.estimated_wait_time || 0} min
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BarberDashboard;
