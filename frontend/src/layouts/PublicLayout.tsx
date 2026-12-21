import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FaHome, FaCut, FaSignInAlt, FaUserPlus, FaBars, FaTimes, FaUser, FaSignOutAlt, FaArrowLeft, FaExclamationCircle, FaNewspaper
} from 'react-icons/fa';
import { useAuth } from '../components/Auth/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useTranslation } from 'react-i18next';

interface PublicLayoutProps {
  children: React.ReactNode;
}

const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, logout } = useAuth();
  const { t } = useTranslation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItems = [
    { label: t('public_nav.home'), shortLabel: t('public_nav.home'), path: '/', icon: <FaHome /> },
    { label: t('public_nav.services'), shortLabel: t('public_nav.services'), path: '/services', icon: <FaCut /> },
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
                    BarberShop <span className="text-emerald-600 dark:text-emerald-400">Pro</span>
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

        {/* SHARED PROFESSIONAL COPYRIGHT FOOTER */}
        <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/60 backdrop-blur-md py-6 text-center text-xs text-slate-500 dark:text-slate-400 w-full mt-auto relative z-10 transition-colors duration-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <FaCut className="text-indigo-600 dark:text-indigo-400" />
              <span>{t('public_nav.footer')}</span>
            </div>
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
              <Link to="/" className="text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-slate-200 decoration-none transition-colors">{t('public_nav.privacy')}</Link>
              <Link to="/" className="text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-slate-200 decoration-none transition-colors">{t('public_nav.terms')}</Link>
              <a
                href="http://192.168.1.130:5005/complaint-form"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-slate-200 decoration-none transition-colors"
              >
                {t('public_nav.support')}
              </a>
            </div>
          </div>
        </footer>
      </main>

    </div>
  );
};

export default PublicLayout;
