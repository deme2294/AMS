import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  FaCut, FaCalendarAlt, FaUser, FaClock, FaMoneyBillWave, FaStar, FaSearch,
  FaCalendarCheck, FaArrowRight, FaTicketAlt, FaMagic
} from 'react-icons/fa';
import { Spinner } from 'react-bootstrap';
import { useAuth } from '../../components/Auth/AuthContext';
import { publicServiceApi, bookingApi, Service, ServiceCategory } from '../../services/serviceService';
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
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const rolePrefix = getRolePrefix(user);

  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'services' | 'appointments' | 'profile'>('overview');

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
      const [servicesRes, categoriesRes, bookingsRes] = await Promise.all([
        publicServiceApi.getAll(),
        publicServiceApi.getCategories(),
        bookingApi.getCustomerBookings()
      ]);
      
      if (servicesRes.success) setServices(servicesRes.data);
      if (categoriesRes.success) setCategories(categoriesRes.data);
      if (bookingsRes.success) setBookings(bookingsRes.data);
      
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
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
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 text-white p-6 sm:p-8 shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold uppercase tracking-wider mb-3">
              <FaMagic className="text-amber-300" /> Customer Portal
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Welcome, {user?.name || 'Valued Customer'}!
            </h1>
            <p className="text-blue-100 text-sm sm:text-base mt-2 max-w-xl">
              Book hair & grooming services, track live barber queues, and manage your appointments all in one place.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setActiveTab('services')}
              className="px-5 py-2.5 bg-white text-blue-700 hover:bg-blue-50 font-bold text-sm rounded-xl shadow-md transition-all active:scale-95 inline-flex items-center gap-2"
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
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800">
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
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="text-base" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className={`px-2 py-0.5 text-xs rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'}`}>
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
          {/* Quick Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-slate-800/80 rounded-2xl p-6 border border-slate-200 dark:border-slate-700/60 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Available Services</p>
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">{services.length}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <FaCut className="text-2xl" />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white dark:bg-slate-800/80 rounded-2xl p-6 border border-slate-200 dark:border-slate-700/60 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Active Bookings</p>
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">{activeBookings.length}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <FaClock className="text-2xl" />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white dark:bg-slate-800/80 rounded-2xl p-6 border border-slate-200 dark:border-slate-700/60 shadow-sm sm:col-span-2 lg:col-span-1"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">Total Bookings History</p>
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">{bookings.length}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <FaCalendarAlt className="text-2xl" />
                </div>
              </div>
            </motion.div>
          </div>

          {/* Active Queue / Appointments Quick Tracker */}
          {activeBookings.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                  <FaTicketAlt className="text-blue-600" /> Active Appointment
                </h3>
                <button
                  onClick={() => setActiveTab('appointments')}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                >
                  View All <FaArrowRight />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeBookings.slice(0, 2).map((booking) => (
                  <div key={booking.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-slate-800 dark:text-white">{booking.service_name}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {booking.barber_name || 'Assigned Barber'} • {new Date(booking.booking_date).toLocaleDateString()} at {booking.time_slot}
                      </p>
                      {booking.reference_number && (
                        <span className="inline-block mt-2 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-mono text-xs font-bold rounded">
                          Ref: {booking.reference_number}
                        </span>
                      )}
                    </div>
                    {booking.reference_number && (
                      <button
                        onClick={() => navigate(`/${rolePrefix}/queues/track/${booking.reference_number}`)}
                        className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow transition-colors whitespace-nowrap self-start sm:self-center"
                      >
                        Live Queue
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Popular Services Quick Peek */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">Featured Services</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Explore top salon services and book an appointment online</p>
              </div>
              <button
                onClick={() => setActiveTab('services')}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
              >
                Browse Catalog <FaArrowRight />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {services.slice(0, 3).map((service) => (
                <div key={service.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-slate-800 dark:text-white text-sm">{service.service_name}</h4>
                      <span className="font-extrabold text-blue-600 dark:text-blue-400 text-sm">${service.price}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {service.description || 'Professional styling & grooming service.'}
                    </p>
                  </div>
                  <button
                    onClick={() => handleBookService(service.id)}
                    className="mt-4 w-full py-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white rounded-lg text-xs font-bold transition-all text-center"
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
                className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none dark:text-white placeholder-slate-400"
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredServices.map((service) => (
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
                        {service.description || 'No description available'}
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
                            ? 'bg-blue-600 hover:bg-blue-700 text-white active:scale-98'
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
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
            >
              + New Booking
            </button>
          </div>

          {bookings.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
              <FaCalendarAlt className="text-5xl text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <h3 className="font-bold text-slate-700 dark:text-slate-300">No Appointments Yet</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">Book your first salon service to get started</p>
              <button
                onClick={() => setActiveTab('services')}
                className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-all"
              >
                Browse Services
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => (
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

                    {booking.reference_number && (
                      <button
                        onClick={() => navigate(`/${rolePrefix}/queues/track/${booking.reference_number}`)}
                        className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all"
                      >
                        Track Live Queue
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MY PROFILE */}
      {activeTab === 'profile' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm max-w-2xl">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center text-white text-2xl font-extrabold shadow-md">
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
    </div>
  );
};

export default CustomerDashboard;
