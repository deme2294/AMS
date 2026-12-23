import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FaHome, FaCut, FaSignInAlt, FaUserPlus, FaBars, FaTimes, FaUser, FaSignOutAlt, FaArrowLeft, FaExclamationCircle, FaNewspaper,
  FaInstagram, FaTelegramPlane, FaWhatsapp, FaInfoCircle, FaImages
} from 'react-icons/fa';
import { useAuth } from '../components/Auth/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useTranslation } from 'react-i18next';
import { publicServiceApi, ServiceCategory } from '../services/serviceService';

interface PublicLayoutProps {
  children: React.ReactNode;
}

const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, logout } = useAuth();
  const { t } = useTranslation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [footerCategories, setFooterCategories] = useState<ServiceCategory[]>([]);

  useEffect(() => {
    let mounted = true;
    publicServiceApi.getCategories().then((res) => {
      if (mounted && res?.success && Array.isArray(res.data)) {
        setFooterCategories(res.data.slice(0, 4));
      }
    }).catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const navItems = [
    { label: t('public_nav.home'), shortLabel: t('public_nav.home'), path: '/', icon: <FaHome /> },
    { label: t('public_nav.services'), shortLabel: t('public_nav.services'), path: '/services', icon: <FaCut /> },
    { label: t('public_nav.about', 'About Us'), shortLabel: t('public_nav.about', 'About'), path: '/about', icon: <FaInfoCircle /> },
    { label: t('public_nav.gallery', 'Gallery'), shortLabel: t('public_nav.gallery', 'Gallery'), path: '/gallery', icon: <FaImages /> },
    { label: t('public_nav.blog'), shortLabel: t('public_nav.blog'), path: '/blog', icon: <FaNewspaper /> },
    { label: t('public_nav.feedback'), shortLabel: t('public_nav.feedback'), path: '/complaints', icon: <FaExclamationCircle /> },
  ];

  const handleNavClick = (path: string) => {
    navigate(path);
  };

  const handleLogoutClick = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090d16] text-slate-800 dark:text-slate-100 font-sans relative overflow-x-clip flex flex-col transition-colors duration-300">
      
      {/* PROFESSIONAL MOVABLE GRADIENT BACKGROUND */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {/* Animated ambient blob 1 */}
        <motion.div 
          animate={{
            x: [0, 80, -40, 0],
            y: [0, -90, 50, 0],
            scale: [1, 1.2, 0.9, 1]
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-blue-500/10 dark:bg-blue-500/15 blur-[120px]"
        />
        
        {/* Animated ambient blob 2 */}
        <motion.div 
          animate={{
            x: [0, -100, 60, 0],
            y: [0, 80, -90, 0],
            scale: [1, 0.85, 1.15, 1]
          }}
          transition={{
            duration: 30,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute top-1/2 left-1/3 w-[500px] h-[500px] rounded-full bg-purple-500/5 dark:bg-purple-500/10 blur-[150px]"
        />

        {/* Animated ambient blob 3 */}
        <motion.div 
          animate={{
            x: [0, 50, -80, 0],
            y: [0, 100, -50, 0],
            scale: [1, 1.1, 0.9, 1]
          }}
          transition={{
            duration: 22,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-indigo-500/10 dark:bg-indigo-500/15 blur-[120px]"
        />
        
        {/* Ambient Grid overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-40 dark:opacity-30" />
      </div>

      {/* STICKY TOPBAR NAVIGATION */}
      <nav className="sticky top-0 z-50 bg-white/90 dark:bg-slate-950/90 border-b border-slate-200/80 dark:border-slate-800/80 backdrop-blur-2xl shadow-sm dark:shadow-lg transition-colors duration-300">
        <div className="public-nav-container w-full max-w-screen-2xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="public-nav-row flex flex-wrap sm:flex-nowrap justify-between min-h-[4.25rem] sm:min-h-[4.75rem] py-2 items-center gap-2 sm:gap-3 xl:gap-4">
            
            {/* Logo Brand & Back Navigation */}
            <div className="public-nav-brand-group flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1 xl:flex-initial">
              {location.pathname !== '/' && (
                <button
                  onClick={() => navigate(-1)}
                  className="public-nav-back-button flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all shadow-sm active:scale-95 shrink-0 whitespace-nowrap"
                  title={t('public_nav.back')}
                  aria-label={t('public_nav.back')}
                >
                  <FaArrowLeft className="text-xs shrink-0" />
                  <span className="hidden sm:inline whitespace-nowrap">{t('public_nav.back')}</span>
                </button>
              )}

              <Link to="/" className="public-nav-brand-link flex items-center gap-2 sm:gap-2.5 decoration-none group min-w-0">
                <div className="public-nav-brand-mark w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-600 shadow-md shadow-emerald-500/25 text-white flex items-center justify-center text-sm sm:text-lg group-hover:scale-105 transition-transform duration-300 shrink-0">
                  <FaCut className="text-sm sm:text-lg" />
                </div>
                <div className="public-nav-brand-text flex flex-col min-w-0">
                  <span className="public-nav-brand-title font-heading font-black text-xs sm:text-base text-slate-900 dark:text-white tracking-wide sm:tracking-wider leading-none uppercase truncate">
                    Salon <span className="text-emerald-600 dark:text-emerald-400">Management</span>
                  </span>
                  <span className="text-[9px] text-slate-500 dark:text-slate-400 mt-1 hidden 2xl:block uppercase tracking-[0.16em] font-bold whitespace-nowrap">
                    {t('app_header.management_platform')}
                  </span>
                </div>
              </Link>
            </div>

            {/* Desktop Navigation Links - Integrated Unified Pill Bar */}
            <div className="hidden xl:flex items-center p-1 bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl shadow-inner backdrop-blur-md gap-1 min-w-0 mx-auto overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <button
                    key={item.label}
                    onClick={() => handleNavClick(item.path)}
                    className={`
                      relative flex items-center gap-1.5 2xl:gap-2 px-2.5 2xl:px-3.5 py-2 rounded-xl text-xs 2xl:text-sm font-bold whitespace-nowrap transition-all duration-200 shrink-0 select-none
                      ${isActive 
                        ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-sm border border-emerald-200/70 dark:border-emerald-700/70' 
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-800/60 border border-transparent'
                      }
                    `}
                  >
                    <span className="text-sm shrink-0">{item.icon}</span>
                    <span className="whitespace-nowrap">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Desktop Right Side: Language + Theme Toggle + Auth Buttons */}
            <div className="hidden xl:flex items-center gap-2 2xl:gap-2.5 shrink-0 ml-auto">
              <LanguageSwitcher />

              {/* Compact Theme Toggle on xl, icon-only Segmented on 2xl+ */}
              <div className="shrink-0 2xl:hidden">
                <ThemeToggle variant="dropdown" />
              </div>
              <div className="hidden 2xl:block shrink-0">
                <ThemeToggle variant="segmented" showLabels={false} />
              </div>

              <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 shrink-0" />

              {isAuthenticated ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleNavClick('/dashboard/overview')}
                    className="flex items-center gap-1.5 px-3 2xl:px-4 py-2 rounded-xl text-xs 2xl:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 shadow-md shadow-emerald-500/25 active:scale-95 transition-all whitespace-nowrap shrink-0 select-none"
                  >
                    <FaUser className="text-xs shrink-0" />
                    <span className="whitespace-nowrap">{t('public_nav.dashboard')}</span>
                  </button>
                  <button
                    onClick={handleLogoutClick}
                    className="flex items-center gap-1.5 px-3 2xl:px-3.5 py-2 rounded-xl text-xs 2xl:text-sm font-bold text-rose-600 dark:text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-600 border border-rose-500/20 hover:border-transparent transition-all whitespace-nowrap shrink-0 select-none"
                  >
                    <FaSignOutAlt className="text-xs shrink-0" />
                    <span className="whitespace-nowrap">{t('public_nav.sign_out')}</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 2xl:gap-2 shrink-0">
                  <button
                    onClick={() => handleNavClick('/login')}
                    className="flex items-center gap-1.5 px-2.5 2xl:px-3.5 py-2 rounded-xl text-xs 2xl:text-sm font-bold text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-all whitespace-nowrap shrink-0 flex-shrink-0 select-none border border-transparent hover:border-slate-200/60 dark:hover:border-slate-700/60"
                  >
                    <FaSignInAlt className="text-xs shrink-0" />
                    <span className="whitespace-nowrap">{t('public_nav.sign_in')}</span>
                  </button>
                  <button
                    onClick={() => handleNavClick('/register')}
                    className="flex items-center gap-1.5 px-3 2xl:px-4 py-2 bg-gradient-to-r from-emerald-600 via-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl shadow-md shadow-emerald-500/25 hover:shadow-lg hover:shadow-emerald-500/35 hover:scale-[1.02] active:scale-[0.98] transition-all text-xs 2xl:text-sm uppercase tracking-wider whitespace-nowrap shrink-0 flex-shrink-0 select-none"
                  >
                    <FaUserPlus className="text-xs shrink-0" />
                    <span className="whitespace-nowrap">{t('public_nav.register')}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Mobile & Tablet Actions: Language, Theme Toggle & Hamburger */}
            <div className="public-nav-mobile-actions flex items-center gap-1.5 sm:gap-2 xl:hidden shrink-0 ml-auto">
              <LanguageSwitcher />
              <ThemeToggle variant="dropdown" />
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 sm:p-2.5 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/50 rounded-xl transition-all duration-200 shrink-0"
                aria-label={t('app_header.toggle_navigation_menu')}
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? <FaTimes size={18} /> : <FaBars size={18} />}
              </button>
            </div>

          </div>
        </div>

        {/* Mobile & Tablet Dropdown Menu with Framer Motion */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="xl:hidden bg-white/95 dark:bg-slate-950/95 border-b border-slate-200 dark:border-slate-800 backdrop-blur-xl overflow-y-auto max-h-[calc(100dvh-4.5rem)]"
            >
              <div className="px-4 pt-4 pb-6 space-y-3">
                {/* Mobile Appearance Switcher */}
                <div className="pb-3 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{t('common.appearance')}</span>
                  <ThemeToggle variant="dropdown" />
                </div>

                {navItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <button
                      key={item.label}
                      onClick={() => {
                        handleNavClick(item.path);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`
                        w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all
                        ${isActive 
                          ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-md' 
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900/60'
                        }
                      `}
                    >
                      <span className="text-base">{item.icon}</span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800/60 space-y-2.5">
                  {isAuthenticated ? (
                    <>
                      <button
                        onClick={() => {
                          handleNavClick('/dashboard/overview');
                          setIsMobileMenuOpen(false);
                        }}
                        className={`
                          w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all
                          ${location.pathname.startsWith('/dashboard') 
                            ? 'bg-indigo-600 text-white' 
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900/60'
                          }
                        `}
                      >
                        <FaUser className="text-base text-slate-400" />
                        <span>{t('public_nav.my_dashboard')}</span>
                      </button>
                      <button
                        onClick={() => {
                          handleLogoutClick();
                          setIsMobileMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all"
                      >
                        <FaSignOutAlt className="text-base text-rose-500" />
                        <span>{t('public_nav.sign_out')}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          handleNavClick('/login');
                          setIsMobileMenuOpen(false);
                        }}
                        className={`
                          w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all
                          ${location.pathname === '/login' 
                            ? 'bg-indigo-600 text-white' 
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900/60'
                          }
                        `}
                      >
                        <FaSignInAlt className="text-base text-slate-400" />
                        <span>{t('public_nav.sign_in')}</span>
                      </button>
                      <button
                        onClick={() => {
                          handleNavClick('/register');
                          setIsMobileMenuOpen(false);
                        }}
                        className="w-full flex items-center justify-center gap-2.5 py-3.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-bold rounded-xl shadow-md text-sm uppercase tracking-wider"
                      >
                        <FaUserPlus />
                        <span>{t('public_nav.register')}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* SCROLLABLE MAIN CONTENT AREA */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col min-w-0 bg-transparent scrollbar-thin">
        {/* Actual Page Render Component */}
        <div className="min-w-0 flex-1 p-3 sm:p-5 md:p-8 lg:p-10 max-w-7xl w-full mx-auto animate-fade-in relative z-10">
          {children}
        </div>

        {/* 4-COLUMN SALON MANAGEMENT SYSTEM FOOTER */}
        <footer className="bg-[#064E3B] dark:bg-[#022C22] text-emerald-50/90 border-t border-[#D4AF37]/25 w-full mt-auto relative z-10 transition-colors duration-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
              {/* Column 1: Brand & Tagline */}
              <div className="space-y-3.5 min-w-0">
                <Link to="/" className="inline-flex items-center gap-2.5 decoration-none group">
                  <div className="w-9 h-9 rounded-xl bg-white/15 border border-[#D4AF37]/40 text-[#F5E6B3] flex items-center justify-center shrink-0">
                    <FaCut className="text-base" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-heading font-black text-base text-white tracking-wide leading-tight">
                      Salon Management
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#F5E6B3]">
                      {t('app_header.management_platform')}
                    </span>
                  </div>
                </Link>
                <p className="text-xs sm:text-sm text-emerald-100/80 leading-relaxed max-w-xs">
                  {t('public_nav.footer_tagline')}
                </p>
              </div>

              {/* Column 2: Quick Links */}
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-white tracking-wide mb-3.5">
                  {t('public_nav.quick_links')}
                </h4>
                <ul className="space-y-2 text-xs sm:text-sm list-none p-0 m-0">
                  <li>
                    <Link to="/" className="text-emerald-100/80 hover:text-[#F5E6B3] decoration-none transition-colors">
                      {t('public_nav.home')}
                    </Link>
                  </li>
                  <li>
                    <Link to="/services" className="text-emerald-100/80 hover:text-[#F5E6B3] decoration-none transition-colors">
                      {t('public_nav.services')}
                    </Link>
                  </li>
                  <li>
                    <Link to="/about" className="text-emerald-100/80 hover:text-[#F5E6B3] decoration-none transition-colors">
                      {t('public_nav.about', 'About Us')}
                    </Link>
                  </li>
                  <li>
                    <Link to="/gallery" className="text-emerald-100/80 hover:text-[#F5E6B3] decoration-none transition-colors">
                      {t('public_nav.gallery', 'Gallery')}
                    </Link>
                  </li>
                  <li>
                    <Link to="/blog" className="text-emerald-100/80 hover:text-[#F5E6B3] decoration-none transition-colors">
                      {t('public_nav.blog')}
                    </Link>
                  </li>
                  <li>
                    <Link to="/complaints" className="text-emerald-100/80 hover:text-[#F5E6B3] decoration-none transition-colors">
                      {t('public_nav.feedback')}
                    </Link>
                  </li>
                  {!isAuthenticated && (
                    <li>
                      <Link to="/login" className="text-emerald-100/80 hover:text-[#F5E6B3] decoration-none transition-colors">
                        {t('public_nav.sign_in')}
                      </Link>
                    </li>
                  )}
                </ul>
              </div>

              {/* Column 3: Our Services */}
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-white tracking-wide mb-3.5">
                  {t('public_nav.our_services_heading')}
                </h4>
                <ul className="space-y-2 text-xs sm:text-sm list-none p-0 m-0">
                  {footerCategories.length > 0 ? (
                    footerCategories.map((cat) => (
                      <li key={cat.id}>
                        <Link
                          to="/services"
                          className="text-emerald-100/80 hover:text-[#F5E6B3] decoration-none transition-colors"
                        >
                          {cat.category_name}
                        </Link>
                      </li>
                    ))
                  ) : (
                    <>
                      <li>
                        <Link to="/services" className="text-emerald-100/80 hover:text-[#F5E6B3] decoration-none transition-colors">
                          Hair Styling & Care
                        </Link>
                      </li>
                      <li>
                        <Link to="/services" className="text-emerald-100/80 hover:text-[#F5E6B3] decoration-none transition-colors">
                          Luxury Facials & Skincare
                        </Link>
                      </li>
                      <li>
                        <Link to="/services" className="text-emerald-100/80 hover:text-[#F5E6B3] decoration-none transition-colors">
                          Pedicure & Manicure
                        </Link>
                      </li>
                      <li>
                        <Link to="/services" className="text-emerald-100/80 hover:text-[#F5E6B3] decoration-none transition-colors">
                          Spa & Body Treatments
                        </Link>
                      </li>
                    </>
                  )}
                </ul>
              </div>

              {/* Column 4: Contact Us */}
              <div className="min-w-0 space-y-2.5">
                <h4 className="text-sm font-bold text-white tracking-wide mb-3.5">
                  {t('public_nav.contact_us')}
                </h4>
                <p className="text-xs sm:text-sm text-emerald-100/85 m-0">
                  <span className="font-semibold text-white">{t('public_nav.phone_label')}</span>{' '}
                  <a href="tel:+251986591922" className="text-emerald-100/85 hover:text-[#F5E6B3] decoration-none transition-colors">
                    0986591922
                  </a>
                </p>
                <p className="text-xs sm:text-sm text-emerald-100/85 m-0 break-all">
                  <span className="font-semibold text-white">{t('public_nav.email_label')}</span>{' '}
                  <a href="mailto:demshuterefe94@gmail.com" className="text-emerald-100/85 hover:text-[#F5E6B3] decoration-none transition-colors">
                    demshuterefe94@gmail.com
                  </a>
                </p>
                <p className="text-xs sm:text-sm text-emerald-100/85 m-0">
                  <span className="font-semibold text-white">{t('public_nav.address_label')}</span> {t('public_nav.address_value')}
                </p>

                <div className="flex items-center gap-2.5 pt-2">
                  <a
                    href="https://ig.me/m/demshu12"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Chat on Instagram (@demshu12)"
                    title="Chat on Instagram (@demshu12)"
                    className="w-9 h-9 rounded-full bg-white/15 hover:bg-[#D4AF37] text-white hover:text-[#022C22] flex items-center justify-center transition-all"
                  >
                    <FaInstagram className="text-sm" />
                  </a>
                  <a
                    href={`https://t.me/All_isfake?text=${encodeURIComponent('Hello! I would like to inquire about Salon Management System services and appointments.')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Chat on Telegram (@All_isfake)"
                    title="Chat on Telegram (@All_isfake)"
                    className="w-9 h-9 rounded-full bg-white/15 hover:bg-[#D4AF37] text-white hover:text-[#022C22] flex items-center justify-center transition-all"
                  >
                    <FaTelegramPlane className="text-sm" />
                  </a>
                  <a
                    href={`https://wa.me/251986591922?text=${encodeURIComponent('Hello! I would like to inquire about Salon Management System services and appointments.')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Chat on WhatsApp (0986591922)"
                    title="Chat on WhatsApp (0986591922)"
                    className="w-9 h-9 rounded-full bg-white/15 hover:bg-[#D4AF37] text-white hover:text-[#022C22] flex items-center justify-center transition-all"
                  >
                    <FaWhatsapp className="text-sm" />
                  </a>
                </div>
              </div>
            </div>

            {/* Bottom Copyright Bar */}
            <div className="mt-8 pt-6 border-t border-white/15 flex flex-col md:flex-row justify-between items-center gap-3 text-xs text-emerald-100/75">
              <span>{t('public_nav.footer')}</span>
              <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
                <Link to="/" className="text-emerald-100/75 hover:text-[#F5E6B3] decoration-none transition-colors">
                  {t('public_nav.privacy')}
                </Link>
                <Link to="/" className="text-emerald-100/75 hover:text-[#F5E6B3] decoration-none transition-colors">
                  {t('public_nav.terms')}
                </Link>
                <Link to="/complaints" className="text-emerald-100/75 hover:text-[#F5E6B3] decoration-none transition-colors">
                  {t('public_nav.support')}
                </Link>
              </div>
            </div>
          </div>
        </footer>
      </main>

    </div>
  );
};

export default PublicLayout;
