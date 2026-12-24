import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaClock, FaStar, FaSearch, FaTimes, FaChevronRight,
  FaTag, FaGem, FaSpa, FaCheck, FaComments, FaEye, FaEdit
} from 'react-icons/fa';
import { Spinner, Modal } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../components/Auth/AuthContext';
import PaginationBar from '../../components/ui/PaginationBar';
import { publicServiceApi, ratingsApi, bookingApi, Service, ServiceCategory, getLocalizedServiceDescription } from '../../services/serviceService';
import { BACKEND_URL } from '../../services/apiService';

const CustomerServicesPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [showFeaturedOnly, setShowFeaturedOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 6;

  // Rating Modal state & existing user ratings/bookings
  const [ratingModalService, setRatingModalService] = useState<Service | null>(null);
  const [userRating, setUserRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [submittingRating, setSubmittingRating] = useState(false);
  const [ratingSuccessMsg, setRatingSuccessMsg] = useState<string | null>(null);
  const [ratingErrorMsg, setRatingErrorMsg] = useState<string | null>(null);
  const [myRatingsMap, setMyRatingsMap] = useState<Record<number, { rating: number; review_text?: string }>>({});
  const [activeBookingsByService, setActiveBookingsByService] = useState<Record<number, any>>({});

  useEffect(() => {
    fetchData();
  }, [isAuthenticated]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [servicesRes, categoriesRes] = await Promise.all([
        publicServiceApi.getAll(),
        publicServiceApi.getCategories()
      ]);
      if (servicesRes.success) setServices(servicesRes.data);
      if (categoriesRes.success) setCategories(categoriesRes.data);

      if (isAuthenticated) {
        const [myRatingsRes, myBookingsRes] = await Promise.allSettled([
          ratingsApi.getAllMyRatings(),
          bookingApi.getCustomerBookings()
        ]);

        if (myRatingsRes.status === 'fulfilled' && myRatingsRes.value?.success) {
          const map: Record<number, { rating: number; review_text?: string }> = {};
          (myRatingsRes.value.data || []).forEach((r) => {
            map[Number(r.service_id)] = { rating: Number(r.rating), review_text: r.review_text || '' };
          });
          setMyRatingsMap(map);
        }

        if (myBookingsRes.status === 'fulfilled' && myBookingsRes.value?.success) {
          const bookingMap: Record<number, any> = {};
          (myBookingsRes.value.data || []).forEach((b: any) => {
            const st = String(b.booking_status || b.status || '').toLowerCase();
            const ap = String(b.approval_status || '').toLowerCase();
            if (!['completed', 'cancelled', 'no_show', 'rejected'].includes(st) && ap !== 'rejected') {
              if (!bookingMap[Number(b.service_id)]) {
                bookingMap[Number(b.service_id)] = b;
              }
            }
          });
          setActiveBookingsByService(bookingMap);
        }
      }
    } catch (error) {
      console.error('Failed to fetch services:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBookService = (serviceId: number) => {
    const existingBooking = activeBookingsByService[serviceId];
    if (existingBooking) {
      navigate(`/customer/services/book/${serviceId}?editBookingId=${existingBooking.id}`);
    } else {
      navigate(`/customer/services/book/${serviceId}`);
    }
  };

  const handleViewService = (serviceId: number) => {
    navigate(`/customer/services/${serviceId}`);
  };

  const handleOpenRatingModal = async (service: Service) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/services' } });
      return;
    }
    const existing = myRatingsMap[service.id];
    setRatingModalService(service);
    setUserRating(existing ? existing.rating : 5);
    setHoverRating(0);
    setReviewComment(existing?.review_text || '');
    setRatingSuccessMsg(null);
    setRatingErrorMsg(null);

    if (!existing) {
      try {
        const res = await ratingsApi.getMyRating(service.id);
        if (res.success && res.data) {
          const loaded = {
            rating: Number(res.data.rating),
            review_text: res.data.review_text || res.data.review || '',
          };
          setMyRatingsMap((prev) => ({ ...prev, [service.id]: loaded }));
          setUserRating(loaded.rating);
          setReviewComment(loaded.review_text);
        }
      } catch {
        // ignore
      }
    }
  };

  const handleCloseRatingModal = () => {
    setRatingModalService(null);
  };

  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingModalService) return;

    setSubmittingRating(true);
    setRatingErrorMsg(null);
    setRatingSuccessMsg(null);

    try {
      const res = await ratingsApi.rateService(
        ratingModalService.id,
        userRating,
        reviewComment.trim() || undefined
      );

      if (res.success) {
        const isEdit = !!myRatingsMap[ratingModalService.id];
        setMyRatingsMap((prev) => ({
          ...prev,
          [ratingModalService.id]: {
            rating: userRating,
            review_text: reviewComment.trim(),
          },
        }));
        setRatingSuccessMsg(
          isEdit
            ? t('customer_services.rating_updated')
            : t('customer_services.rating_submitted')
        );
        setTimeout(async () => {
          handleCloseRatingModal();
          // Refresh list to update ratings count & average
          await fetchData();
        }, 1500);
      } else {
        setRatingErrorMsg(res.message || t('customer_services.rating_submit_failed'));
      }
    } catch (err: any) {
      setRatingErrorMsg(err?.message || t('customer_services.rating_error'));
    } finally {
      setSubmittingRating(false);
    }
  };

  const filteredServices = services.filter(service => {
    const matchesSearch =
      service.service_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (service.description && service.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (service.short_description && service.short_description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = !selectedCategory || service.category_id === selectedCategory;
    const matchesFeatured = !showFeaturedOnly || service.is_featured;
    return matchesSearch && matchesCategory && matchesFeatured;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory, showFeaturedOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredServices.length / ITEMS_PER_PAGE));
  const paginatedServices = filteredServices.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const formatDuration = (minutes: number) => {
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner animation="border" variant="primary" />
          <p className="mt-4 text-gray-500 dark:text-gray-400">{t('customer_services.loading_catalog')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Luxury Salon & Spa Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#4C1D95] via-[#4C1D95] to-[#7C3AED] p-8 md:p-10 text-white border border-[#A78BFA]/30 shadow-2xl"
      >
        <div className="absolute -right-16 -top-16 w-80 h-80 bg-[#A78BFA]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 w-80 h-80 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#A78BFA]/15 border border-[#A78BFA]/40 text-[#EDE9FE] text-xs font-semibold uppercase tracking-wider mb-4">
            <FaGem className="text-[#A78BFA] text-xs" /> {t('customer_services.hero_badge')}
          </div>
          <h1 className="text-3xl md:text-5xl font-heading font-black tracking-tight mb-4 leading-tight">
            {t('customer_services.hero_title_1')} <span className="text-[#EDE9FE]">{t('customer_services.hero_title_2')}</span>
          </h1>
          <p className="text-emerald-100/90 text-sm md:text-base leading-relaxed mb-6 max-w-2xl">
            {t('customer_services.hero_desc')}
          </p>

          <div className="flex flex-wrap gap-4 text-xs font-medium text-emerald-50">
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/15">
              <span className="w-2 h-2 rounded-full bg-emerald-300"></span>
              {t('customer_services.pill_stylists')}
            </div>
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/15">
              <span className="w-2 h-2 rounded-full bg-[#A78BFA]"></span>
              {t('customer_services.pill_queue')}
            </div>
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/15">
              <span className="w-2 h-2 rounded-full bg-[#EDE9FE]"></span>
              {t('customer_services.pill_reviews')}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Search & Category Filter Navigation */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-5 space-y-4"
      >
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center">
          {/* Search Input */}
          <div className="relative flex-1">
            <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={t('customer_services.search_placeholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-10 py-3 text-sm bg-slate-50/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#7C3AED]/30 focus:border-[#7C3AED] outline-none transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <FaTimes />
              </button>
            )}
          </div>

          {/* Featured Toggle */}
          <button
            onClick={() => setShowFeaturedOnly(!showFeaturedOnly)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 shrink-0 ${
              showFeaturedOnly
                ? 'bg-[#A78BFA] text-[#4C1D95] shadow-lg shadow-[#A78BFA]/25 ring-2 ring-[#EDE9FE]'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] hover:text-[#7C3AED] dark:hover:bg-slate-700'
            }`}
          >
            <FaStar className="text-xs" /> {t('customer_services.featured_only')}
          </button>
        </div>

        {/* Category Pills Bar */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200 ${
              !selectedCategory
                ? 'bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/25'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-[#F5F3FF] hover:text-[#7C3AED] dark:hover:bg-slate-700'
            }`}
          >
            {t('customer_services.all_services', { count: services.length })}
          </button>

          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const count = services.filter(s => s.category_id === cat.id).length;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(isSelected ? null : cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200 flex items-center gap-2 ${
                  isSelected
                    ? 'text-white shadow-md'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
                style={isSelected ? { backgroundColor: cat.color || '#7C3AED' } : {}}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: cat.color || '#7C3AED' }}
                />
                {cat.category_name}
                <span className="text-[10px] opacity-75 font-normal">({count})</span>
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Results Count Header */}
      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          {t('customer_services.showing_count', { count: filteredServices.length })}
        </p>
      </div>

      {/* Services Grid */}
      {filteredServices.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16 glass-card"
        >
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#F5F3FF] dark:bg-emerald-950/60 text-[#7C3AED] dark:text-emerald-400 flex items-center justify-center mb-4">
            <FaSpa className="text-2xl" />
          </div>
          <h3 className="text-lg font-heading font-bold text-slate-800 dark:text-slate-200 mb-1">{t('customer_services.no_services')}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('customer_services.no_services_hint')}</p>
        </motion.div>
      ) : (
        <>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
          <AnimatePresence>
            {paginatedServices.map((service, index) => {
              const ratingAvg = Number(service.rating_avg || 0);
              const ratingCount = Number(service.rating_count || 0);

              return (
                <motion.div
                  key={service.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ delay: index * 0.04 }}
                  className="group glass-card-hover overflow-hidden flex flex-col border border-slate-200/80 dark:border-slate-800 rounded-3xl"
                >
                  {/* Service Visual Header */}
                  <div className="relative h-52 overflow-hidden bg-slate-100 dark:bg-slate-800">
                    {/* Background Banner or Service Image */}
                    {service.banner_image || service.service_image ? (
                      <img
                        src={
                          service.banner_image
                            ? (service.banner_image.startsWith('http') ? service.banner_image : `${BACKEND_URL}/${service.banner_image}`)
                            : (service.service_image?.startsWith('http') ? service.service_image : `${BACKEND_URL}/${service.service_image}`)
                        }
                        alt={service.service_name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#F5F3FF] via-[#EDE9FE]/40 to-[#EDE9FE]/30 dark:from-[#4C1D95]/40 dark:to-[#4C1D95]/60">
                        <FaSpa className="text-5xl text-[#7C3AED]/40 dark:text-emerald-400/40" />
                      </div>
                    )}

                    {/* Dark gradient overlay at bottom */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/20" />

                    {/* Top Row: Featured Ribbon + Price Tag (non-overlapping flex) */}
                    <div className="absolute top-3 inset-x-3 flex items-start justify-between gap-2 z-10">
                      <div className="min-w-0">
                        {service.is_featured && (
                          <div className="px-2.5 py-1 bg-[#A78BFA] text-[#4C1D95] text-[10px] font-extrabold uppercase tracking-wider rounded-full inline-flex items-center gap-1 shadow-md shadow-[#A78BFA]/30 whitespace-nowrap">
                            <FaStar className="shrink-0" /> <span>{t('customer_services.featured')}</span>
                          </div>
                        )}
                      </div>

                      <div className="px-3 py-1 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-xl shadow-lg border border-white/20 text-right shrink-0">
                        {service.discount_price ? (
                          <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <span className="text-[11px] text-slate-400 line-through">{service.price} ETB</span>
                            <span className="text-xs sm:text-sm font-heading font-black text-[#7C3AED] dark:text-emerald-400">{service.discount_price} ETB</span>
                          </div>
                        ) : (
                          <span className="text-xs sm:text-sm font-heading font-black text-[#7C3AED] dark:text-emerald-400 whitespace-nowrap">{service.price} ETB</span>
                        )}
                      </div>
                    </div>

                    {/* Category Tag */}
                    {service.category_name && (
                      <div className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] px-3 py-1 bg-[#4C1D95]/75 backdrop-blur-md text-white text-xs font-bold rounded-xl border border-white/20 flex items-center gap-1.5">
                        <FaTag className="text-[10px] text-[#A78BFA] shrink-0" />
                        <span className="truncate">{service.category_name}</span>
                      </div>
                    )}
                  </div>

                  {/* Service Body */}
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      {/* Rating Line */}
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <div className="flex text-amber-400 text-xs shrink-0">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <FaStar
                                key={star}
                                className={star <= Math.round(ratingAvg) ? 'text-amber-400' : 'text-slate-300 dark:text-slate-700'}
                              />
                            ))}
                          </div>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {ratingAvg > 0 ? ratingAvg.toFixed(1) : t('customer_services.new_label')}
                          </span>
                          <span className="text-[11px] text-slate-400 whitespace-nowrap">
                            {t('customer_services.reviews_count', { count: ratingCount })}
                          </span>
                        </div>

                        {service.service_type && (
                          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0">
                            {service.service_type.replace('_', ' ')}
                          </span>
                        )}
                      </div>

                      <h3 className="font-heading font-bold text-slate-900 dark:text-white text-lg leading-snug group-hover:text-[#7C3AED] dark:group-hover:text-emerald-400 transition-colors mb-1">
                        {service.service_name}
                      </h3>

                      {service.short_description && (
                        <p className="text-xs font-semibold text-[#7C3AED] dark:text-[#EDE9FE] mb-2">
                          {service.short_description}
                        </p>
                      )}

                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {getLocalizedServiceDescription(service, i18n.language, t('customer_services.default_desc'))}
                      </p>
                    </div>

                    <div>
                      {/* Meta duration info */}
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <span className="flex items-center gap-1.5 font-medium whitespace-nowrap">
                          <FaClock className="text-[#7C3AED] dark:text-emerald-400 shrink-0" />
                          <span>{t('customer_services.duration_label')}</span>
                          <strong className="text-slate-800 dark:text-slate-200">{formatDuration(service.duration_minutes)}</strong>
                        </span>
                      </div>

                      {/* Action Buttons: View, Rate/Edit Rating, and Book/Edit Booking */}
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => handleViewService(service.id)}
                            className="flex-1 min-w-[115px] py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap bg-[#F5F3FF] dark:bg-emerald-950/50 hover:bg-[#EDE9FE] dark:hover:bg-emerald-900/60 text-[#7C3AED] dark:text-emerald-300 border border-[#DDD6FE] dark:border-emerald-800/60 transition-all active:scale-95"
                            title={t('customer_services.view_details_tooltip')}
                          >
                            <FaEye className="text-xs shrink-0" /> {t('customer_services.view_details')}
                          </button>

                          <button
                            onClick={() => handleOpenRatingModal(service)}
                            className={`flex-1 min-w-[115px] py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap border transition-all active:scale-95 ${
                              myRatingsMap[service.id]
                                ? 'bg-[#EDE9FE]/50 dark:bg-[#A78BFA]/15 text-[#5B21B6] dark:text-[#EDE9FE] border-[#A78BFA]/50 hover:bg-[#EDE9FE]/80'
                                : 'bg-slate-50 dark:bg-slate-800 hover:bg-[#F5F3FF] dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-200 hover:text-[#7C3AED] dark:hover:text-emerald-300 border-slate-200 dark:border-slate-700'
                            }`}
                            title={myRatingsMap[service.id] ? t('customer_services.update_rating_tooltip') : t('customer_services.rate_service_tooltip')}
                          >
                            <FaComments className={`text-xs shrink-0 ${myRatingsMap[service.id] ? 'text-[#5B21B6] dark:text-[#A78BFA]' : 'text-[#7C3AED] dark:text-emerald-400'}`} />
                            {myRatingsMap[service.id] ? t('customer_services.update_rating') : t('customer_services.rate_service')}
                          </button>
                        </div>

                        <button
                          onClick={() => handleBookService(service.id)}
                          disabled={!service.is_available}
                          className={`w-full py-2.5 px-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all duration-200 shadow-md ${
                            !service.is_available
                              ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                              : activeBookingsByService[service.id]
                              ? 'bg-[#A78BFA] hover:bg-[#5B21B6] text-[#4C1D95] hover:text-white shadow-[#A78BFA]/25 active:scale-95'
                              : 'bg-[#7C3AED] hover:bg-[#4C1D95] text-white shadow-[#7C3AED]/25 active:scale-95'
                          }`}
                        >
                          {!service.is_available ? (
                            t('customer_services.unavailable')
                          ) : activeBookingsByService[service.id] ? (
                            <><FaEdit className="text-xs" /> {t('customer_services.edit_booking')}</>
                          ) : (
                            <>{t('customer_services.book_now')} <FaChevronRight className="text-[10px]" /></>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredServices.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={(page) => {
            setCurrentPage(page);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
        </>
      )}

      {/* Customer Rating & Review Modal */}
      <Modal
        show={!!ratingModalService}
        onHide={handleCloseRatingModal}
        centered
        backdrop="static"
        dialogClassName="modal-modern"
      >
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#F5F3FF] dark:bg-emerald-950/60 text-[#7C3AED] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <FaStar className="text-sm" />
              </div>
              <div>
                <h3 className="font-heading font-bold text-base text-slate-900 dark:text-white leading-tight">
                  {ratingModalService && myRatingsMap[ratingModalService.id] ? t('customer_services.modal_update_title') : t('customer_services.modal_rate_title')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {ratingModalService?.service_name}
                </p>
              </div>
            </div>
            <button
              onClick={handleCloseRatingModal}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm p-1 rounded-lg"
            >
              <FaTimes />
            </button>
          </div>

          {ratingSuccessMsg ? (
            <div className="text-center py-8">
              <div className="w-14 h-14 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-3">
                <FaCheck className="text-xl" />
              </div>
              <h4 className="font-heading font-bold text-slate-900 dark:text-white text-base mb-1">{t('customer_services.review_submitted_title')}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">{ratingSuccessMsg}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmitRating} className="space-y-4">
              {ratingErrorMsg && (
                <div className="p-2.5 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 rounded-xl text-rose-600 dark:text-rose-400 text-xs font-semibold">
                  {ratingErrorMsg}
                </div>
              )}

              {/* Star Rating Picker */}
              <div className="text-center py-1">
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                  {t('customer_services.select_rating')}
                </label>
                <div className="flex items-center justify-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setUserRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-1 text-xl transition-transform hover:scale-125 focus:outline-none"
                    >
                      <FaStar
                        className={
                          star <= (hoverRating || userRating)
                            ? 'text-amber-400 drop-shadow-sm'
                            : 'text-slate-200 dark:text-slate-700'
                        }
                      />
                    </button>
                  ))}
                </div>
                <p className="text-xs font-bold text-amber-500 mt-2">
                  {t('customer_services.stars_out_of_5', { rating: hoverRating || userRating })}
                </p>
              </div>

              {/* Review Comment */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('customer_services.feedback_label')}
                </label>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={t('customer_services.feedback_placeholder')}
                  className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#7C3AED]/25 focus:border-[#7C3AED] outline-none transition-all resize-none"
                />
              </div>

              {/* Buttons */}
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleCloseRatingModal}
                  className="flex-1 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  {t('customer_services.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submittingRating}
                  className="flex-1 py-2 rounded-xl text-xs font-bold text-white bg-[#7C3AED] hover:bg-[#4C1D95] shadow-md shadow-[#7C3AED]/25 flex items-center justify-center gap-2 transition-all"
                >
                  {submittingRating ? (
                    <>
                      <Spinner animation="border" size="sm" /> {t('customer_services.saving')}
                    </>
                  ) : ratingModalService && myRatingsMap[ratingModalService.id] ? (
                    t('customer_services.update_review')
                  ) : (
                    t('customer_services.submit_review')
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default CustomerServicesPage;
