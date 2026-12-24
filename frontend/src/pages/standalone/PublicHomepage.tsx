import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { publicServiceApi, Service, ServiceCategory, getLocalizedServiceDescription } from '../../services/serviceService';
import { BACKEND_URL } from '../../services/apiService';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaSearch,
  FaCut,
  FaClock,
  FaStar,
  FaCalendarAlt,
  FaUserPlus,
  FaCheckCircle,
  FaMagic,
  FaShieldAlt,
  FaPhoneAlt,
  FaEye,
  FaTimes,
  FaInfoCircle,
  FaTag,
  FaExpand,
  FaCompress,
  FaShareAlt,
  FaCheck,
  FaExternalLinkAlt,
  FaBolt,
  FaBuilding,
  FaChevronLeft,
  FaChevronRight,
  FaTelegramPlane,
  FaWhatsapp,
  FaInstagram,
  FaCopy
} from 'react-icons/fa';
import { useAuth } from '../../components/Auth/AuthContext';
import { getRolePrefix } from '../../utils/roles';
import { useTranslation } from 'react-i18next';
import StarRatingSummary from '../../components/StarRatingSummary';
import {
  homepageHeroApi,
  HeroBannerSlide,
  DEFAULT_HERO_SLIDES,
  resolveHeroImageUrl,
} from '../../services/homepageHeroService';

const PAGE_SIZE_OPTIONS = [3, 6, 9, 12];

const PublicHomepage: React.FC = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { isAuthenticated, user } = useAuth();
  const [heroSlides, setHeroSlides] = useState<HeroBannerSlide[]>(DEFAULT_HERO_SLIDES);
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(PAGE_SIZE_OPTIONS[0]);
  const [viewingService, setViewingService] = useState<Service | null>(null);
  const [modalSize, setModalSize] = useState<'standard' | 'expanded' | 'fullscreen'>('standard');
  const [copiedLink, setCopiedLink] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [instagramNotice, setInstagramNotice] = useState(false);

  useEffect(() => {
    fetchServices();
    fetchCategories();
  }, []);

  // Keyboard shortcut to close service preview
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setViewingService(null);
      }
    };
    if (viewingService) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewingService]);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const response = await publicServiceApi.getAll({
        category: selectedCategory || undefined,
        featured: onlyFeatured ? true : undefined,
        search: searchTerm || undefined,
      });
      if (response.success) {
        setServices(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch services:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await publicServiceApi.getCategories();
      if (response.success) {
        setCategories(response.data);
      }
    } catch (e) {
      console.error('Failed to fetch categories:', e);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchServices();
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timeout);
  }, [searchTerm, selectedCategory, onlyFeatured]);

  const totalPages = Math.ceil(services.length / itemsPerPage);
  const firstServiceNumber = services.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const lastServiceNumber = Math.min(currentPage * itemsPerPage, services.length);
  const paginatedServices = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return services.slice(start, start + itemsPerPage);
  }, [services, currentPage, itemsPerPage]);

  const formatDuration = (minutes: number) => {
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  };

  const handleBookNow = (serviceId: number) => {
    localStorage.setItem('selectedServiceId', serviceId.toString());
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/services/book/${serviceId}` } });
      return;
    }
    const rolePrefix = getRolePrefix(user);
    navigate(`/${rolePrefix}/services/book/${serviceId}`);
  };

  const getServiceShareUrl = (serviceId: number) =>
    `${window.location.origin}/services/book/${serviceId}`;

  const handleCopyShareUrl = (serviceId: number) => {
    const url = getServiceShareUrl(serviceId);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleShare = (_serviceId: number) => {
    setInstagramNotice(false);
    setShowShareMenu(prev => !prev);
  };

  const handleSocialShare = (
    platform: 'telegram' | 'whatsapp' | 'instagram',
    service: Service
  ) => {
    const url = getServiceShareUrl(service.id);
    const price = service.discount_price || service.price;
    const text = `${service.service_name} (${price} ETB)`;

    if (platform === 'telegram') {
      const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
      window.open(tgUrl, '_blank', 'noopener,noreferrer');
      setShowShareMenu(false);
      return;
    }

    if (platform === 'whatsapp') {
      const waUrl = `https://wa.me/?text=${encodeURIComponent(`${text} - ${url}`)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      setShowShareMenu(false);
      return;
    }

    // Instagram has no public web URL share endpoint: copy link & open Instagram
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
    }
    setCopiedLink(true);
    setInstagramNotice(true);
    setTimeout(() => setCopiedLink(false), 3000);
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  };

  const handleRegister = () => {
    navigate('/register');
  };

  // Star Rating helpers
  const renderStars = (rating: number): JSX.Element[] => {
    return Array.from({ length: 5 }, (_, i) => {
      const filled = rating >= i + 1;
      const half = !filled && rating >= i + 0.5;
      return (
        <FaStar
          key={i}
          className={filled ? 'text-amber-400' : half ? 'text-amber-400' : 'text-slate-300 dark:text-slate-700'}
          style={half ? { clipPath: 'inset(0 50% 0 0)' } : undefined}
        />
      );
    });
  };

  const formatRating = (rating: number | null | undefined): string => {
    if (rating == null || isNaN(rating)) return '0.0';
    return rating.toFixed(1);
  };

  const handleRateService = (serviceId: number) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/rate-service/${serviceId}` } });
      return;
    }
    const rolePrefix = getRolePrefix(user);
    navigate(`/${rolePrefix}/rate-service/${serviceId}`);
  };

  useEffect(() => {
    homepageHeroApi
      .getPublic()
      .then((res) => {
        if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setHeroSlides(res.data);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  return (
    <div className="min-w-0 bg-transparent text-slate-800 dark:text-slate-100 min-h-screen transition-colors duration-300">

      {/* HERO SECTION - Animated Modern Salon Background Photos */}
      <section className="relative min-w-0 overflow-hidden bg-[#4C1D95] border border-emerald-400/30 dark:border-emerald-800/70 rounded-3xl md:rounded-[2.5rem] p-4 sm:p-6 md:p-14 mb-8 md:mb-12 shadow-2xl shadow-[#7C3AED]/20 dark:shadow-emerald-950/40 text-white transition-all duration-300">
        {/* Animated Salon Photo Slideshow with Ken Burns Motion */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <AnimatePresence mode="sync">
            {heroSlides[heroSlideIdx] && (
              <motion.img
                key={heroSlides[heroSlideIdx].image_url}
                src={resolveHeroImageUrl(heroSlides[heroSlideIdx].image_url)}
                alt={heroSlides[heroSlideIdx].title || 'Modern Salon'}
                initial={{ opacity: 0, scale: 1.08 }}
                animate={{ opacity: 1, scale: 1.0 }}
                exit={{ opacity: 0 }}
                transition={{ opacity: { duration: 1.1 }, scale: { duration: 6, ease: 'easeOut' } }}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
          </AnimatePresence>
          {/* Rich Emerald & Dark Gradient Overlay for Crisp Text Legibility */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#4C1D95]/85 via-[#4C1D95]/75 to-[#7C3AED]/70 dark:from-[#4C1D95]/90 dark:via-[#062c22]/85 dark:to-slate-950/85" />
        </div>

        {/* Atmospheric Lighting Blobs */}
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-96 h-96 bg-white/10 dark:bg-emerald-500/20 rounded-full blur-3xl pointer-events-none z-0" />
        <div className="absolute bottom-0 left-0 -mb-16 -ml-16 w-96 h-96 bg-teal-400/15 dark:bg-teal-600/15 rounded-full blur-3xl pointer-events-none z-0" />

        <div className="relative z-10 max-w-4xl mx-auto text-center py-4 md:py-6">
          {/* Top Pill Badge */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex max-w-full flex-wrap items-center justify-center gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-white/15 dark:bg-[#4C1D95]/70 border border-white/25 dark:border-[#7C3AED]/30 backdrop-blur-md text-center text-white dark:text-indigo-200 text-[10px] sm:text-xs font-black uppercase tracking-wider mb-6 shadow-sm"
          >
            <FaCut className="text-amber-300 dark:text-amber-400" />
            <span>{t('public_homepage.hero_badge')}</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl sm:text-5xl md:text-6xl font-heading font-black tracking-tight mb-5 leading-[1.15]"
          >
            {t('public_homepage.hero_title_prefix')} <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-white via-blue-100 to-amber-200 dark:from-blue-300 dark:via-indigo-200 dark:to-amber-300 bg-clip-text text-transparent drop-shadow-sm">
              {t('public_homepage.hero_title_accent')}
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-base sm:text-lg md:text-xl text-indigo-50 dark:text-slate-300 mb-8 max-w-2xl mx-auto font-normal leading-relaxed"
          >
            {t('public_homepage.hero_description')}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            {!isAuthenticated && (
              <button
                onClick={handleRegister}
                className="w-full sm:w-auto px-8 py-3.5 bg-white text-[#7C3AED] hover:bg-slate-50 font-bold rounded-xl shadow-xl shadow-black/15 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 text-sm uppercase tracking-wider"
              >
                <FaUserPlus />
                <span>{t('public_homepage.create_account')}</span>
              </button>
            )}
            <button
              onClick={() => document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth' })}
              className="w-full sm:w-auto px-8 py-3.5 border border-white/40 dark:border-slate-700/60 text-white font-bold rounded-xl hover:bg-white/15 dark:hover:bg-white/10 backdrop-blur-sm transition-all flex items-center justify-center gap-2.5 text-sm uppercase tracking-wider"
            >
              <span>{t('public_homepage.explore_services')}</span>
            </button>
          </motion.div>

          {/* Feature Highlights Banner */}
          <div className="mt-12 pt-8 border-t border-white/20 dark:border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-semibold text-white dark:text-slate-300">
            <div className="flex min-w-0 items-center justify-center gap-2 bg-white/10 dark:bg-transparent py-2 px-3 rounded-xl backdrop-blur-sm">
              <FaCheckCircle className="text-emerald-300 dark:text-emerald-400 text-sm" />
              <span>{t('public_homepage.professional_barbers')}</span>
            </div>
            <div className="flex min-w-0 items-center justify-center gap-2 bg-white/10 dark:bg-transparent py-2 px-3 rounded-xl backdrop-blur-sm">
              <FaCheckCircle className="text-emerald-300 dark:text-emerald-400 text-sm" />
              <span>{t('public_homepage.instant_tracking')}</span>
            </div>
            <div className="flex min-w-0 items-center justify-center gap-2 bg-white/10 dark:bg-transparent py-2 px-3 rounded-xl backdrop-blur-sm">
              <FaCheckCircle className="text-emerald-300 dark:text-emerald-400 text-sm" />
              <span>{t('public_homepage.modern_studio')}</span>
            </div>
          </div>

          {heroSlides.length > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              {heroSlides.map((s, idx) => (
                <button
                  key={s.id || idx}
                  type="button"
                  onClick={() => setHeroSlideIdx(idx)}
                  aria-label={`View salon background ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === heroSlideIdx ? 'w-7 bg-[#EDE9FE]' : 'w-2 bg-white/40 hover:bg-white/75'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SERVICES SECTION */}
      <section id="services-section" className="py-4">
        <div className="w-full">

          {/* Section Header */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F3FF] dark:bg-[#4C1D95]/60 text-[#7C3AED] dark:text-[#10B981] border border-[#DDD6FE]/80 dark:border-[#7C3AED]/30 text-xs font-bold uppercase tracking-wider mb-2">
              <FaMagic className="text-amber-500 text-[11px]" />
              <span>{t('public_homepage.curated_treatments')}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-heading font-black text-slate-900 dark:text-white tracking-tight mb-2">
              {t('public_homepage.services_title')}
            </h2>
            <p className="text-slate-600 dark:text-slate-400 max-w-xl mx-auto text-sm sm:text-base font-normal">
              {t('public_homepage.services_subtitle')}
            </p>
          </div>

          {/* Filters Bar - Beautiful in Both Themes */}
          <div className="section-indigo backdrop-blur-xl p-4 sm:p-5 rounded-2xl mb-8 shadow-sm dark:shadow-xl transition-colors">
            <div className="flex flex-col md:flex-row gap-3 sm:gap-4">
              {/* Search Bar */}
              <div className="min-w-0 flex-1 relative">
                <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input
                  type="text"
                  placeholder={t('public_homepage.search_placeholder')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full min-w-0 pl-11 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-[#10B981]/30 focus:border-[#7C3AED] dark:focus:border-[#10B981] transition-all text-sm font-medium"
                />
              </div>

              {/* Category Select */}
              <select
                value={selectedCategory || ''}
                onChange={(e) => setSelectedCategory(e.target.value ? Number(e.target.value) : null)}
                className="min-w-0 w-full md:flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-[#10B981]/30 focus:border-[#7C3AED] transition-all cursor-pointer text-sm font-semibold"
              >
                <option value="">{t('service_catalog.all_categories')}</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.category_name}</option>
                ))}
              </select>

              {/* Featured Only Toggle */}
              <button
                onClick={() => setOnlyFeatured(!onlyFeatured)}
                className={`w-full md:w-auto md:shrink-0 px-5 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all font-bold text-sm border ${onlyFeatured
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-950/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
              >
                <FaStar className={onlyFeatured ? 'text-amber-500' : 'text-slate-400'} />
                <span>{onlyFeatured ? t('service_catalog.featured_only') : t('public_homepage.show_featured')}</span>
              </button>
            </div>
          </div>

          {/* Loading Indicator */}
          {loading && (
            <div className="text-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 dark:border-[#10B981] mx-auto"></div>
              <p className="mt-4 text-slate-500 dark:text-slate-400 text-sm font-semibold">{t('public_homepage.loading_services')}</p>
            </div>
          )}

          {/* Services Grid - Pristine Cards in Both Themes */}
          {!loading && (
            <>
              {services.length > 0 && (
                <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-400" aria-live="polite">
                    {t('public_homepage.showing_services', { from: firstServiceNumber, to: lastServiceNumber, total: services.length })}
                  </p>
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
                    <span>{t('public_homepage.services_per_page')}</span>
                    <select
                      value={itemsPerPage}
                      onChange={(event) => {
                        setItemsPerPage(Number(event.target.value));
                        setCurrentPage(1);
                      }}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-800 outline-none transition focus:border-[#7C3AED] focus:ring-2 focus:ring-[#10B981]/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      {PAGE_SIZE_OPTIONS.map(pageSize => (
                        <option key={pageSize} value={pageSize}>{pageSize}</option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
              {services.length === 0 ? (
                <div className="text-center py-16 bg-white/80 dark:bg-slate-900/40 backdrop-blur-md rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <FaCut className="text-6xl text-slate-400 dark:text-slate-600 mx-auto mb-4" />
                  <h3 className="text-xl font-bold font-heading text-slate-800 dark:text-slate-200 mb-2">{t('public_homepage.no_services')}</h3>
                  <p className="text-slate-500 dark:text-slate-400 text-sm">{t('public_homepage.no_services_hint')}</p>
                </div>
              ) : (
                <div id="services-grid" className="grid min-w-0 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                  {paginatedServices.map((service, idx) => (
                    <motion.div
                      key={service.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.04 }}
                      className="group bg-white dark:bg-slate-900/60 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/90 rounded-2xl overflow-hidden hover:border-[#10B981]/60 dark:hover:border-[#7C3AED]/50 hover:shadow-xl hover:shadow-[#6D28D9]/10 hover:-translate-y-1 transition-all duration-300 flex flex-col h-full"
                    >
                      {/* Service Image Section */}
                      <div
                        onClick={() => setViewingService(service)}
                        className="relative h-48 sm:h-52 bg-slate-100 dark:bg-slate-950/80 overflow-hidden cursor-pointer group/img"
                        title="Click to view full service details"
                      >
                        {service.service_image ? (
                          <img
                            src={service.service_image.startsWith('http') ? service.service_image : `${BACKEND_URL}/${service.service_image}`}
                            alt={service.service_name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            onError={(e) => {
                              e.currentTarget.src = '';
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-indigo-50 to-slate-100 dark:from-slate-900 dark:to-slate-950">
                            <FaCut className="text-5xl text-slate-300 dark:text-slate-700 mb-2" />
                            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-600 uppercase tracking-widest">{t('public_homepage.service_label')}</span>
                          </div>
                        )}

                        {/* Quick View Overlay on Image Hover */}
                        <div className="absolute inset-0 bg-slate-950/30 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="px-3.5 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-900 dark:text-white text-xs font-bold flex items-center gap-1.5 shadow-lg backdrop-blur-sm">
                            <FaEye className="text-[#7C3AED] dark:text-[#10B981]" /> {t('public_homepage.quick_view')}
                          </span>
                        </div>

                        {/* Featured Badge */}
                        {service.is_featured && (
                          <span className="absolute top-3 right-3 bg-gradient-to-r from-amber-500 to-amber-600 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-md shadow-amber-500/25 z-10">
                            <FaStar className="text-[10px]" /> {t('service_catalog.featured_badge')}
                          </span>
                        )}

                        {/* Availability Pill */}
                        <div className="absolute bottom-3 left-3 z-10">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-md shadow-sm ${service.is_available
                              ? 'bg-[#7C3AED] text-white'
                              : 'bg-rose-600 text-white'
                            }`}>
                            {service.is_available ? t('service_catalog.available') : t('public_homepage.booked_out')}
                          </span>
                        </div>
                      </div>

                      {/* Service Details */}
                      <div className="min-w-0 p-4 sm:p-6 flex flex-col flex-1">
                        <div className="flex min-w-0 justify-between items-start mb-2.5 gap-2">
                          <h3
                            onClick={() => setViewingService(service)}
                            className="min-w-0 break-words text-lg font-heading font-black text-slate-900 dark:text-white tracking-tight group-hover:text-[#7C3AED] dark:group-hover:text-[#10B981] transition-colors cursor-pointer"
                            title="Click to view full service details"
                          >
                            {service.service_name}
                          </h3>
                          <span className="max-w-[45%] whitespace-normal break-words text-right text-[11px] font-bold text-[#7C3AED] dark:text-[#DDD6FE] bg-[#F5F3FF] dark:bg-[#4C1D95]/60 border border-indigo-100 dark:border-[#7C3AED]/30 px-2.5 py-1 rounded-lg flex-shrink-0">
                            {service.category_name || t('public_homepage.general')}
                          </span>
                        </div>

                        <p className="text-slate-600 dark:text-slate-400 text-sm mb-6 flex-grow font-normal leading-relaxed line-clamp-2">
                          {getLocalizedServiceDescription(service, i18n.language, 'Professional grooming and barbering service.')}
                        </p>

                        {/* Pricing, Rating & Duration */}
                        <div className="flex flex-wrap items-end justify-between gap-3 mb-6 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                          <div className="flex flex-col">
                            {service.discount_price ? (
                              <div className="flex flex-col">
                                <span className="text-xs text-slate-400 line-through font-medium">{service.price} ETB</span>
                                <span className="text-2xl font-heading font-black text-emerald-600 dark:text-emerald-400">
                                  {service.discount_price} <span className="text-xs font-bold text-slate-500">ETB</span>
                                </span>
                              </div>
                            ) : (
                              <span className="text-2xl font-heading font-black text-[#7C3AED] dark:text-[#10B981]">
                                {service.price} <span className="text-xs font-bold text-slate-500">ETB</span>
                              </span>
                            )}

                            {/* Star Rating Row */}
                            <StarRatingSummary
                              rating={service.avg_rating}
                              totalRatings={service.total_ratings}
                              size="sm"
                              className="mt-1.5"
                            />
                          </div>

                          <div className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 px-2.5 py-1.5 rounded-lg font-semibold">
                            <FaClock className="text-[#7C3AED] dark:text-[#10B981]" />
                            <span>{formatDuration(service.duration_minutes)}</span>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-col gap-2.5">
                          {/* View Details & Rate Buttons */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <button
                              onClick={() => setViewingService(service)}
                              className="w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all duration-200 border border-emerald-200/90 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-[#7C3AED] hover:text-white dark:hover:bg-[#7C3AED] dark:hover:text-white hover:border-emerald-600 shadow-sm active:scale-95"
                              title="View complete details, duration & features of this service"
                            >
                              <FaEye className="text-sm" />
                              <span>{t('public_homepage.view_details')}</span>
                            </button>

                            <button
                              onClick={() => handleRateService(service.id)}
                              className="w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all duration-200 border border-slate-200 dark:border-slate-700/60 bg-slate-50 dark:bg-slate-950/60 text-slate-700 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 hover:border-amber-400/50 hover:bg-amber-50 dark:hover:bg-amber-950/20 shadow-sm active:scale-95"
                              title="Rate and review this service"
                            >
                              <FaStar className="text-amber-400 text-xs" />
                              <span>{t('public_homepage.rate_service')}</span>
                            </button>
                          </div>

                          {/* Primary Book Appointment Button */}
                          <button
                            onClick={() => handleBookNow(service.id)}
                            disabled={!service.is_available}
                            className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-md text-sm uppercase tracking-wider ${service.is_available
                                ? 'bg-gradient-to-r from-[#7C3AED] via-[#7C3AED] to-[#6D28D9] hover:from-[#8B5CF6] hover:to-[#7C3AED] text-white shadow-[#7C3AED]/20 hover:shadow-[#7C3AED]/30 hover:scale-[1.01] active:scale-[0.98]'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed border border-transparent'
                              }`}
                          >
                            <FaCalendarAlt />
                            <span>{service.is_available ? t('public_homepage.book_appointment') : t('service_catalog.unavailable')}</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
              {totalPages > 1 && (
                <nav
                  aria-label={t('public_homepage.pagination')}
                  aria-controls="services-grid"
                  className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-5 rounded-2xl border border-slate-200/80 bg-white/80 p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 sm:mt-10 sm:p-4"
                >
                  <button
                    type="button"
                    onClick={() => setCurrentPage(page => page - 1)}
                    disabled={currentPage === 1}
                    aria-label={t('public_homepage.previous')}
                    className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-[#7C3AED] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-[#7C3AED] dark:hover:text-white sm:gap-2 sm:px-5 sm:py-3 sm:text-sm"
                  >
                    <FaChevronLeft aria-hidden="true" />
                    {t('public_homepage.previous')}
                  </button>
                  <span className="px-2 text-center text-xs font-bold text-slate-700 dark:text-slate-200 sm:text-sm" aria-live="polite">
                    {t('public_homepage.page_of', { current: currentPage, total: totalPages })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentPage(page => page + 1)}
                    disabled={currentPage === totalPages}
                    aria-label={t('public_homepage.next')}
                    className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] px-3.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-[#7C3AED]/20 transition hover:from-[#8B5CF6] hover:to-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-40 sm:gap-2 sm:px-6 sm:py-3 sm:text-sm"
                  >
                    {t('public_homepage.next')}
                    <FaChevronRight aria-hidden="true" />
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </section>

      {/* SERVICE DETAILS MODAL (RESPONSIVE, RESIZABLE & DIRECTLY BOOKABLE) */}
      <AnimatePresence>
        {viewingService && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-2 sm:p-4 md:p-6">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowShareMenu(false);
                setViewingService(null);
              }}
              className="fixed inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity"
            />

            {/* Modal Dialog */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className={`relative ${
                modalSize === 'fullscreen'
                  ? 'w-full h-[calc(100dvh-1rem)] max-w-none'
                  : modalSize === 'expanded'
                  ? 'w-full max-w-5xl h-[88dvh] max-h-[calc(100dvh-2rem)]'
                  : 'w-full max-w-2xl max-h-[calc(100dvh-2rem)]'
              } bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col z-10 transition-all duration-300`}
            >
              {/* Image & Header Banner (Adaptive Height & Screen-Responsive) */}
              <div className="relative flex min-h-32 flex-col justify-end sm:min-h-40 md:min-h-48 w-full bg-slate-950 overflow-hidden flex-shrink-0 transition-all duration-300">
                {viewingService.banner_image || viewingService.service_image ? (
                  <img
                    src={
                      viewingService.banner_image
                        ? (viewingService.banner_image.startsWith('http') ? viewingService.banner_image : `${BACKEND_URL}/${viewingService.banner_image}`)
                        : (viewingService.service_image?.startsWith('http') ? viewingService.service_image : `${BACKEND_URL}/${viewingService.service_image}`)
                    }
                    alt={viewingService.service_name}
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-indigo-900/60 via-purple-900/40 to-slate-950">
                    <FaCut className="text-4xl sm:text-5xl text-[#10B981]/50 mb-1" />
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#DDD6FE]/70">Salon Service Profile</span>
                  </div>
                )}

                {/* Dark Gradient Overlay for Maximum Legibility */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-black/40" />

                {/* Top Left Badges */}
                <div className="absolute top-2.5 left-3 right-28 z-20 flex flex-wrap items-center gap-1.5 sm:top-3 sm:left-4 sm:right-auto sm:gap-2">
                  {viewingService.category_name && (
                    <span className="max-w-full break-words px-2.5 py-0.5 sm:px-3 sm:py-1 bg-[#7C3AED]/95 backdrop-blur-md text-white text-[10px] sm:text-xs font-bold rounded-full shadow-md">
                      {viewingService.category_name}
                    </span>
                  )}
                  {viewingService.is_featured && (
                    <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 bg-gradient-to-r from-amber-500 to-yellow-500 text-white text-[10px] sm:text-xs font-bold rounded-full flex items-center gap-1 shadow-md shadow-amber-500/30">
                      <FaStar className="text-[9px] sm:text-[10px]" /> Featured
                    </span>
                  )}
                </div>

                {/* Top Right Controls: Share, Screen-Size Toggle & Close */}
                <div className="absolute top-2.5 sm:top-3 right-3 sm:right-4 flex items-center gap-1.5 sm:gap-2 z-20">
                  {/* Share Link Button */}
                  <button
                    onClick={() => handleShare(viewingService.id)}
                    className="h-7 sm:h-8 px-2 sm:px-2.5 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md flex items-center gap-1 text-[11px] font-semibold transition-all shadow-md hover:scale-105 active:scale-95 border border-white/20"
                    title={t('public_homepage.share_service')}
                    aria-label={t('public_homepage.share_service')}
                  >
                    {copiedLink ? (
                      <>
                        <FaCheck className="text-emerald-400 text-xs" />
                        <span className="text-[10px] text-emerald-300 font-bold">{t('public_homepage.copied_link')}</span>
                      </>
                    ) : (
                      <>
                        <FaShareAlt className="text-xs" />
                        <span className="hidden sm:inline text-[10px]">{t('public_homepage.share')}</span>
                      </>
                    )}
                  </button>

                  {/* Adaptive Screen-Size / Resize Cycle Button */}
                  <button
                    onClick={() => {
                      setModalSize(prev => {
                        if (prev === 'standard') return 'expanded';
                        if (prev === 'expanded') return 'fullscreen';
                        return 'standard';
                      });
                    }}
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md flex items-center justify-center transition-all shadow-md hover:scale-105 active:scale-95 border border-white/20"
                    title={
                      modalSize === 'standard' 
                        ? "Switch to Wide / Expanded View" 
                        : modalSize === 'expanded' 
                        ? "Switch to Fullscreen View" 
                        : "Switch to Standard View"
                    }
                    aria-label="Toggle modal size"
                  >
                    {modalSize === 'fullscreen' ? (
                      <FaCompress className="text-[11px] sm:text-xs text-amber-300" />
                    ) : modalSize === 'expanded' ? (
                      <FaExpand className="text-[11px] sm:text-xs text-[#DDD6FE]" />
                    ) : (
                      <FaExpand className="text-[11px] sm:text-xs" />
                    )}
                  </button>

                  {/* Close Button */}
                  <button
                    onClick={() => setViewingService(null)}
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/60 hover:bg-rose-600 text-white backdrop-blur-md flex items-center justify-center transition-all shadow-md hover:scale-105 active:scale-95 border border-white/20"
                    title="Close"
                    aria-label="Close dialog"
                  >
                    <FaTimes className="text-[11px] sm:text-xs" />
                  </button>
                </div>

                {/* Bottom Title & Service Info in Banner */}
                <div className="relative z-10 mx-3 mb-2.5 mt-12 flex items-end justify-between gap-2 sm:mx-4 sm:mb-3 sm:mt-14 sm:gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5 sm:mb-1 flex-wrap">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider ${
                        viewingService.is_available 
                          ? 'bg-emerald-500 text-white shadow-sm' 
                          : 'bg-rose-500 text-white'
                      }`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        {viewingService.is_available ? 'Available for Booking' : 'Currently Unavailable'}
                      </span>
                      <span className="text-white/80 text-xs hidden sm:inline-flex items-center gap-1 font-medium bg-black/40 backdrop-blur-sm px-2 py-0.5 rounded-full border border-white/10">
                        <FaClock className="text-[#DDD6FE] text-[11px]" />
                        {formatDuration(viewingService.duration_minutes)}
                      </span>
                    </div>
                    <h2 className="break-words text-base sm:text-2xl md:text-3xl font-heading font-black text-white leading-tight drop-shadow-md">
                      {viewingService.service_name}
                    </h2>
                  </div>

                  {/* Price Tag in Banner */}
                  <div className="max-w-[45%] flex-shrink-0 bg-black/60 backdrop-blur-md border border-white/20 px-2 sm:px-3 py-1.5 rounded-xl text-white text-right shadow-lg">
                    <span className="text-[9px] text-slate-300 block uppercase tracking-wider font-semibold">Service Fee</span>
                    <span className="text-sm sm:text-base font-black text-emerald-400">
                      {viewingService.discount_price || viewingService.price} ETB
                    </span>
                  </div>
                </div>
              </div>

              {/* Scrollable Content (Non-overlapping, 100% responsive across all screen sizes) */}
              <div className="min-w-0 p-3 sm:p-6 overflow-y-auto overscroll-contain min-h-0 flex-1 space-y-4 sm:space-y-6 text-slate-700 dark:text-slate-200">
                {modalSize === 'expanded' || modalSize === 'fullscreen' ? (
                  /* Expanded / Fullscreen 2-Column Responsive Layout for Wide Screens */
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 items-start">
                    {/* Left Column: Pricing & Quick Highlights */}
                    <div className="md:col-span-5 space-y-4">
                      {/* Price Card */}
                      <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/90 dark:border-slate-800 shadow-sm">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Pricing Overview</span>
                        <div className="flex items-baseline gap-2 mb-2">
                          {viewingService.discount_price ? (
                            <>
                              <span className="text-2xl sm:text-3xl font-heading font-black text-emerald-600 dark:text-emerald-400">
                                {viewingService.discount_price} <span className="text-xs font-bold text-slate-400">ETB</span>
                              </span>
                              <span className="text-sm line-through text-slate-400 font-semibold">
                                {viewingService.price} ETB
                              </span>
                            </>
                          ) : (
                            <span className="text-2xl sm:text-3xl font-heading font-black text-[#7C3AED] dark:text-[#10B981]">
                              {viewingService.price} <span className="text-xs font-bold text-slate-400">ETB</span>
                            </span>
                          )}
                        </div>

                        {viewingService.discount_price && (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold text-xs mb-3">
                            <FaBolt className="text-[10px]" />
                            <span>Save {viewingService.price - viewingService.discount_price} ETB Promo</span>
                          </div>
                        )}

                        <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs space-y-2 text-slate-500 dark:text-slate-400">
                          <p className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                            <span>Estimated Duration:</span>
                            <strong className="break-words text-right text-slate-800 dark:text-slate-200">{formatDuration(viewingService.duration_minutes)}</strong>
                          </p>
                          <p className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                            <span>Assigned Specialist:</span>
                            <strong className="max-w-[55%] break-words text-right text-slate-800 dark:text-slate-200">{viewingService.barber_name || 'Assigned Stylist'}</strong>
                          </p>
                          <p className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                            <span>Service Category:</span>
                            <strong className="max-w-[55%] break-words text-right text-slate-800 dark:text-slate-200">{viewingService.category_name || 'General'}</strong>
                          </p>
                        </div>
                      </div>

                      {/* Satisfaction Score Mini Card */}
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Rating Score</span>
                          <span className="text-xl font-heading font-black text-slate-900 dark:text-white mt-0.5 block">
                            {formatRating(viewingService.avg_rating)} <span className="text-xs text-slate-400 font-normal">/ 5.0</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          {renderStars(viewingService.avg_rating || 0)}
                        </div>
                      </div>

                      {/* Multi-Branch Availability Card */}
                      <div className="p-3.5 rounded-2xl bg-[#F5F3FF]/60 dark:bg-[#4C1D95]/30 border border-[#DDD6FE]/70 dark:border-[#4C1D95]/60 flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#7C3AED]/10 dark:bg-indigo-400/20 text-[#7C3AED] dark:text-[#10B981] flex items-center justify-center shrink-0">
                          <FaBuilding className="text-sm" />
                        </div>
                        <div className="text-xs min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white">Multi-Branch Salon Access</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">Available across all active branches</div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Full Specifications & Description */}
                    <div className="md:col-span-7 space-y-4">
                      {/* Specs Grid - No Truncation, Full Responsiveness */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
                          <div className="flex items-center gap-1.5 text-xs text-[#7C3AED] dark:text-[#10B981] font-bold mb-1">
                            <FaClock /> Duration
                          </div>
                          <div className="text-sm font-black text-slate-800 dark:text-white">
                            {formatDuration(viewingService.duration_minutes)}
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
                          <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold mb-1">
                            <FaShieldAlt /> Service Type
                          </div>
                          <div className="text-sm font-black text-slate-800 dark:text-white uppercase break-words">
                            {viewingService.service_type ? viewingService.service_type.replace('_', ' ') : 'Standard'}
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
                          <div className="flex items-center gap-1.5 text-xs text-purple-600 dark:text-purple-400 font-bold mb-1">
                            <FaMagic /> Buffer
                          </div>
                          <div className="text-sm font-black text-slate-800 dark:text-white">
                            {viewingService.booking_buffer_time || 0}m buffer
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
                          <div className="flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 font-bold mb-1">
                            <FaCut /> Specialist
                          </div>
                          <div className="text-xs sm:text-sm font-black text-slate-800 dark:text-white break-words line-clamp-2" title={viewingService.barber_name || 'Assigned'}>
                            {viewingService.barber_name || 'Assigned'}
                          </div>
                        </div>
                      </div>

                      {/* Short Description Quote */}
                      {viewingService.short_description && (
                        <div className="p-3.5 rounded-xl bg-[#F5F3FF]/70 dark:bg-[#4C1D95]/40 border-l-4 border-[#7C3AED] text-xs sm:text-sm font-medium text-indigo-950 dark:text-indigo-200 italic">
                          "{viewingService.short_description}"
                        </div>
                      )}

                      {/* Full Description */}
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-heading">
                          Detailed Service Description
                        </h4>
                        <p className="break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/30 border border-slate-200/70 dark:border-slate-800/80">
                          {getLocalizedServiceDescription(viewingService, i18n.language, 'Our professional grooming specialists deliver an impeccable experience using premium tools and skin-friendly products. Every appointment is personalized to match your unique style and comfort.')}
                        </p>
                      </div>

                      {/* Client Reassurance Strip */}
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3">
                        <FaCheckCircle className="text-emerald-500 text-base shrink-0" />
                        <span>Instant confirmation upon booking. Real-time updates and live queue monitoring provided.</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Standard Stacked Responsive Layout (Zero Overlap across all devices) */
                  <>
                    {/* Pricing & Ratings Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">Service Price</span>
                        <div className="flex items-baseline gap-2 flex-wrap">
                          {viewingService.discount_price ? (
                            <>
                              <span className="text-2xl sm:text-3xl font-heading font-black text-emerald-600 dark:text-emerald-400">
                                {viewingService.discount_price} <span className="text-xs font-bold text-slate-400">ETB</span>
                              </span>
                              <span className="text-sm line-through text-slate-400 font-semibold">
                                {viewingService.price} ETB
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                                Save {viewingService.price - viewingService.discount_price} ETB Promo
                              </span>
                            </>
                          ) : (
                            <span className="text-2xl sm:text-3xl font-heading font-black text-[#7C3AED] dark:text-[#10B981]">
                              {viewingService.price} <span className="text-xs font-bold text-slate-400">ETB</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="sm:text-right pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/80 dark:border-slate-800">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Customer Rating</span>
                        <StarRatingSummary
                          rating={viewingService.avg_rating}
                          totalRatings={viewingService.total_ratings}
                          size="md"
                          className="sm:justify-end"
                        />
                      </div>
                    </div>

                    {/* Specs Grid - No Truncation, Clean Responsive Columns */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
                        <div className="flex items-center gap-1.5 text-xs text-[#7C3AED] dark:text-[#10B981] font-bold mb-1">
                          <FaClock /> Duration
                        </div>
                        <div className="text-sm font-black text-slate-800 dark:text-white">
                          {formatDuration(viewingService.duration_minutes)}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
                        <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold mb-1">
                          <FaShieldAlt /> Service Type
                        </div>
                        <div className="text-sm font-black text-slate-800 dark:text-white uppercase break-words">
                          {viewingService.service_type ? viewingService.service_type.replace('_', ' ') : 'Standard'}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
                        <div className="flex items-center gap-1.5 text-xs text-purple-600 dark:text-purple-400 font-bold mb-1">
                          <FaMagic /> Buffer
                        </div>
                        <div className="text-sm font-black text-slate-800 dark:text-white">
                          {viewingService.preparation_time ? `${viewingService.preparation_time}m prep` : `${viewingService.booking_buffer_time || 0}m buffer`}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
                        <div className="flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 font-bold mb-1">
                          <FaCut /> Specialist
                        </div>
                        <div className="text-xs sm:text-sm font-black text-slate-800 dark:text-white break-words line-clamp-2" title={viewingService.barber_name || 'Assigned Barber'}>
                          {viewingService.barber_name || 'Assigned Barber'}
                        </div>
                      </div>
                    </div>

                    {/* Multi-Branch Salon Availability Info */}
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200/80 dark:border-slate-800 flex flex-col gap-1 text-xs sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2">
                        <FaBuilding className="text-[#6D28D9]" />
                        <span className="font-semibold text-slate-600 dark:text-slate-300">Multi-Branch Access:</span>
                      </div>
                      <span className="font-bold text-[#7C3AED] dark:text-[#10B981]">Available across all active branches</span>
                    </div>

                    {/* Short Description Quote if available */}
                    {viewingService.short_description && (
                      <div className="p-3.5 rounded-xl bg-[#F5F3FF]/70 dark:bg-[#4C1D95]/40 border-l-4 border-[#7C3AED] text-xs sm:text-sm font-medium text-indigo-950 dark:text-indigo-200 italic">
                        "{viewingService.short_description}"
                      </div>
                    )}

                    {/* Full Description */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-heading">
                        Detailed Description
                      </h4>
                      <p className="break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/30 border border-slate-200/70 dark:border-slate-800/80">
                        {getLocalizedServiceDescription(viewingService, i18n.language, 'Our professional grooming specialists deliver an impeccable experience using premium tools and skin-friendly products. Every appointment is personalized to match your unique style and comfort.')}
                      </p>
                    </div>

                    {/* Highlights & Guarantees Strip */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                      <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                        <FaCheckCircle className="text-emerald-500 shrink-0" />
                        <span>Instant Confirmation</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-2 text-xs text-blue-700 dark:text-blue-300 font-medium">
                        <FaShieldAlt className="text-blue-500 shrink-0" />
                        <span>Sanitized Equipment</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center gap-2 text-xs text-purple-700 dark:text-purple-300 font-medium">
                        <FaMagic className="text-purple-500 shrink-0" />
                        <span>Live Queue Tracking</span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Modal Sticky Footer Actions - Guaranteed Visibility across All Viewports */}
              <div className="grid grid-cols-2 gap-2 p-3 sm:flex sm:items-center sm:justify-between sm:gap-2 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md flex-shrink-0 sticky bottom-0 z-20">
                <button
                  onClick={() => setViewingService(null)}
                  className="w-full sm:w-auto px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all text-center"
                >
                  Close
                </button>

                <div className="flex items-center justify-end gap-1.5 sm:gap-2">
                  {/* Share button in footer */}
                  <button
                    onClick={() => handleShare(viewingService.id)}
                    className="px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all flex items-center justify-center gap-1 shadow-sm"
                    title={t('public_homepage.share_service')}
                    aria-label={t('public_homepage.share_service')}
                  >
                    {copiedLink ? <FaCheck className="text-emerald-500 text-xs" /> : <FaShareAlt className="text-xs" />}
                    <span className="hidden md:inline">{copiedLink ? t('public_homepage.copied_link') : t('public_homepage.share')}</span>
                  </button>

                  {/* Rate Service button */}
                  <button
                    onClick={() => {
                      const id = viewingService.id;
                      setViewingService(null);
                      handleRateService(id);
                    }}
                    className="px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-amber-500 hover:border-amber-400/50 transition-all flex items-center justify-center gap-1 shadow-sm"
                    title="Leave a rating"
                    aria-label="Rate service"
                  >
                    <FaStar className="text-amber-400 text-xs" />
                    <span className="hidden md:inline">Rate</span>
                  </button>
                </div>

                {/* Primary Book Appointment button - Guaranteed Clickable and Prominent */}
                <button
                    onClick={() => {
                      const id = viewingService.id;
                      setViewingService(null);
                      handleBookNow(id);
                    }}
                    disabled={!viewingService.is_available}
                    className={`col-span-2 w-full sm:col-span-1 sm:w-auto sm:ml-auto px-4 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 sm:gap-2 shadow-lg transition-all ${
                      viewingService.is_available
                        ? 'bg-gradient-to-r from-[#7C3AED] via-[#7C3AED] to-[#6D28D9] hover:from-[#8B5CF6] hover:to-[#7C3AED] text-white shadow-[#7C3AED]/30 active:scale-95 cursor-pointer ring-2 ring-[#A78BFA]/25'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <FaCalendarAlt />
                    <span>{viewingService.is_available ? 'Book Appointment' : 'Unavailable'}</span>
                </button>
              </div>

              {/* Social Share Overlay */}
              {showShareMenu && (
                <div
                  className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
                  onClick={() => setShowShareMenu(false)}
                >
                  <div
                    className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                          <FaShareAlt className="text-[#6D28D9]" />
                          <span>{t('public_homepage.share_service')}</span>
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {t('public_homepage.share_via')}
                        </p>
                      </div>
                      <button
                        onClick={() => setShowShareMenu(false)}
                        className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center justify-center transition-colors"
                        aria-label="Close share menu"
                      >
                        <FaTimes className="text-xs" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleSocialShare('telegram', viewingService)}
                        className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold shadow-sm transition-all active:scale-95"
                      >
                        <FaTelegramPlane className="text-base" />
                        <span>{t('public_homepage.share_telegram')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSocialShare('whatsapp', viewingService)}
                        className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-500 hover:bg-[#7C3AED] text-white text-xs font-bold shadow-sm transition-all active:scale-95"
                      >
                        <FaWhatsapp className="text-base" />
                        <span>{t('public_homepage.share_whatsapp')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSocialShare('instagram', viewingService)}
                        className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 hover:opacity-95 text-white text-xs font-bold shadow-sm transition-all active:scale-95"
                      >
                        <FaInstagram className="text-base" />
                        <span>{t('public_homepage.share_instagram')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyShareUrl(viewingService.id)}
                        className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold shadow-sm transition-all active:scale-95"
                      >
                        {copiedLink ? (
                          <>
                            <FaCheck className="text-emerald-500 text-sm" />
                            <span>{t('public_homepage.copied_link')}</span>
                          </>
                        ) : (
                          <>
                            <FaCopy className="text-slate-500 dark:text-slate-400 text-sm" />
                            <span>{t('public_homepage.copy_link')}</span>
                          </>
                        )}
                      </button>
                    </div>

                    {instagramNotice && (
                      <p className="text-[11px] font-medium text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-pink-950/40 border border-pink-200 dark:border-pink-800/60 rounded-lg px-3 py-2">
                        {t('public_homepage.share_instagram_hint')}
                      </p>
                    )}

                    <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono">
                      {getServiceShareUrl(viewingService.id)}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PublicHomepage;
