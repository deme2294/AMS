import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../Auth/AuthContext';
import { useTranslation } from 'react-i18next';
import { 
  getAllNotifications, 
  getNotificationStats, 
  NotificationItem,
  NotificationStats 
} from '../../services/notificationService';
import { 
  getCurrentTheme, 
  getUserThemeSettings,
  saveUserThemeSettings, 
  applyTheme,
  ThemeSettings 
} from '../../services/themeService';
import { 
  BellAlertIcon, 
  Cog6ToothIcon,
  SunIcon,
  MoonIcon,
  ComputerDesktopIcon,
  XMarkIcon,
  CheckIcon,
  ChatBubbleLeftRightIcon,
  ExclamationTriangleIcon,
  UserGroupIcon,
  ArrowLeftIcon,
  BuildingStorefrontIcon,
  ChevronDownIcon
} from '@heroicons/react/24/outline';
import { createPortal } from 'react-dom';
import { useBranch } from '../../context/BranchContext';
import LanguageSwitcher from '../LanguageSwitcher';

interface EnhancedTopNavbarProps {
  toggleSidebar: () => void;
  isSidebarOpen: boolean;
}

const EnhancedTopNavbar: React.FC<EnhancedTopNavbarProps> = ({ toggleSidebar, isSidebarOpen }) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { branches, selectedBranchId, currentBranch, setSelectedBranchId } = useBranch();
  const translatedRoles: Record<string, string> = {
    admin: t('app_header.roles.admin'),
    barber: t('app_header.roles.barber'),
    customer: t('app_header.roles.customer'),
    manager: t('app_header.roles.manager'),
    receptionist: t('app_header.roles.receptionist'),
  };
  const roleName = user?.role_name
    ? translatedRoles[user.role_name.toLowerCase()] || user.role_name
    : t('app_header.roles.staff');

  // State
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [theme, setTheme] = useState<ThemeSettings>(getCurrentTheme());
  const [openDropdown, setOpenDropdown] = useState<'notifications' | 'theme' | 'profile' | 'branch' | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notificationStats, setNotificationStats] = useState<NotificationStats | null>(null);
  const [showThemeSettings, setShowThemeSettings] = useState(false);
  const [tempThemeSettings, setTempThemeSettings] = useState<ThemeSettings>(theme);

  // Refs
  const notificationsRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const branchRef = useRef<HTMLDivElement>(null);

  // Effects
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setNotificationStats({ total: 0, unread: 0, complaints: 0, contacts: 0, inquiries: 0, system: 0 });
      return;
    }
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 20000); // Refresh every 20 seconds
    const handleRefresh = () => fetchNotifications();
    window.addEventListener('ams-notifications-refresh', handleRefresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener('ams-notifications-refresh', handleRefresh);
    };
  }, [user]);

  // Hydrate persisted user theme preferences from backend when authenticated
  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const remote = await getUserThemeSettings();
        if (active && remote && Object.keys(remote).length > 0) {
          const merged: ThemeSettings = { ...getCurrentTheme(), ...remote };
          setTheme(merged);
          setTempThemeSettings(merged);
          applyTheme(merged);
        }
      } catch {
        // Non-critical
      }
    })();
    return () => { active = false; };
  }, [user]);

  // Sync theme changes across tabs / components
  useEffect(() => {
    const handleThemeSync = () => {
      setTheme(getCurrentTheme());
    };
    window.addEventListener('ams-theme-change', handleThemeSync);
    window.addEventListener('storage', handleThemeSync);
    return () => {
      window.removeEventListener('ams-theme-change', handleThemeSync);
      window.removeEventListener('storage', handleThemeSync);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!openDropdown) return;

      const refs: Record<string, React.RefObject<HTMLDivElement>> = {
        notifications: notificationsRef,
        theme: themeRef,
        profile: profileRef,
        branch: branchRef,
      };

      const currentRef = openDropdown ? refs[openDropdown] : null;
      if (currentRef?.current && !currentRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };

    if (openDropdown) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openDropdown]);

  const fetchNotifications = async () => {
    if (!user) return;
    const roleVal = (user as any).role_id ?? (user as any).role_name ?? (user as any).role;
    const isCustomerRole = Number((user as any).role_id) === 3 || String((user as any).role_name || (user as any).role || '').toLowerCase() === 'customer';
    if (isCustomerRole) {
      setNotifications([]);
      setNotificationStats({ total: 0, unread: 0, complaints: 0, contacts: 0, inquiries: 0, system: 0 });
      return;
    }
    try {
      const notifs = await getAllNotifications(roleVal);
      const stats: NotificationStats = {
        total: notifs.length,
        unread: notifs.filter(n => !n.isRead).length,
        complaints: notifs.filter(n => n.type === 'complaint').length,
        contacts: notifs.filter(n => n.type === 'contact').length,
        inquiries: notifs.filter(n => n.type === 'inquiry').length,
        system: notifs.filter(n => n.type === 'system').length,
      };
      setNotifications(notifs);
      setNotificationStats(stats);
    } catch (error) {
      console.warn('Error fetching notifications:', error);
    }
  };

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullScreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullScreen(false);
      }
    }
  };

  const handleThemeChange = async (newTheme: Partial<ThemeSettings>) => {
    const updatedTheme = { ...theme, ...newTheme };
    setTheme(updatedTheme);
    setTempThemeSettings(updatedTheme);
    applyTheme(updatedTheme);
    
    // Save to backend
    try {
      await saveUserThemeSettings(updatedTheme);
    } catch (error) {
      console.error('Error saving theme settings:', error);
    }
  };

  const handleLogout = async () => {
    setOpenDropdown(null);
    await logout();
    navigate('/', { replace: true });
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'booking':
        return <BellAlertIcon className="w-4 h-4 text-[#047857]" />;
      case 'complaint':
        return <ExclamationTriangleIcon className="w-4 h-4 text-red-500" />;
      case 'contact':
        return <ChatBubbleLeftRightIcon className="w-4 h-4 text-blue-500" />;
      case 'inquiry':
        return <UserGroupIcon className="w-4 h-4 text-green-500" />;
      default:
        return <BellAlertIcon className="w-4 h-4 text-gray-500" />;
    }
  };

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <>
      <div className="w-full min-w-0 flex flex-wrap items-center justify-between gap-2 px-2 sm:px-4 lg:px-6 py-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border-b border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        {/* Left Side: Toggle & Brand */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-shrink-0">
          {/* Professional Sidebar Toggle Button */}
          <button
            onClick={toggleSidebar}
            className="w-9 h-9 rounded-xl text-slate-700 hover:text-[#047857] bg-white hover:bg-slate-100 dark:text-slate-200 dark:hover:text-emerald-300 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 shadow-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 active:scale-95 flex items-center justify-center flex-shrink-0 group"
            title={isSidebarOpen ? t('app_header.collapse_navigation_sidebar') : t('app_header.expand_navigation_sidebar')}
            aria-label={t('app_header.toggle_navigation_sidebar')}
          >
            <div className="flex flex-col gap-1 w-4.5 items-center justify-center">
              <span className={`h-0.5 bg-current rounded-full transition-all duration-300 ${isSidebarOpen ? 'w-2.5 -translate-x-1' : 'w-4.5'}`}></span>
              <span className="h-0.5 bg-current rounded-full w-4.5"></span>
              <span className={`h-0.5 bg-current rounded-full transition-all duration-300 ${isSidebarOpen ? 'w-3.5 -translate-x-0.5' : 'w-4.5'}`}></span>
            </div>
          </button>

          {/* Universal Back Button */}
          <button
            onClick={() => navigate(-1)}
            className="h-9 px-2 sm:px-3 rounded-xl text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 dark:text-slate-200 dark:hover:text-white dark:bg-slate-800 dark:hover:bg-slate-700 transition-all focus:outline-none active:scale-95 border border-slate-300 dark:border-slate-700 shadow-sm flex items-center gap-1.5 text-xs font-semibold flex-shrink-0"
            title={t('app_header.back_previous_page')}
            aria-label={t('app_header.back_previous_page')}
          >
            <ArrowLeftIcon className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden sm:inline">{t('common.back')}</span>
          </button>

          {/* Multi-Branch Switcher */}
          <div className="relative pl-2 sm:pl-3 border-l border-slate-200 dark:border-slate-800" ref={branchRef}>
            <button
              onClick={() => setOpenDropdown(openDropdown === 'branch' ? null : 'branch')}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 shadow-sm transition-all focus:outline-none active:scale-95 group text-left"
              title={t('app_header.switch_active_salon_branch')}
              aria-label={t('app_header.switch_active_branch')}
            >
              <div className="w-6 h-6 rounded-lg bg-emerald-500/10 dark:bg-emerald-400/20 text-[#047857] dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                <BuildingStorefrontIcon className="w-4 h-4" />
              </div>
              <div className="hidden sm:flex flex-col min-w-0 pr-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-800 dark:text-white truncate max-w-[130px] md:max-w-[180px]">
                    {selectedBranchId === 'all' ? t('app_header.all_branches_hq') : (currentBranch?.branch_name || t('app_header.branch'))}
                  </span>
                  {currentBranch?.is_main_branch ? (
                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 bg-amber-500/15 text-amber-600 dark:text-amber-400 rounded">
                      HQ
                    </span>
                  ) : null}
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {selectedBranchId === 'all' ? t('app_header.aggregated_branch_view') : (currentBranch?.city || t('app_header.active_location'))}
                </span>
              </div>
              <ChevronDownIcon className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${openDropdown === 'branch' ? 'rotate-180' : ''}`} />
            </button>

            {openDropdown === 'branch' && (
              <div className="absolute left-0 mt-2 w-72 sm:w-80 max-w-[calc(100vw-16px)] glass-card p-0 shadow-2xl z-50 overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl rounded-2xl animate-in fade-in zoom-in-95 duration-150">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
                  <div>
                    <h3 className="text-xs font-heading font-bold uppercase tracking-wider text-slate-900 dark:text-white">{t('app_header.active_branch')}</h3>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">{t('app_header.switch_operational_scope')}</p>
                  </div>
                  <span className="text-[10px] font-bold text-[#047857] dark:text-emerald-400 bg-[#ECFDF5] dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
                    {t('app_header.location_count', { locationCount: branches.length })}
                  </span>
                </div>

                <div className="p-2 space-y-1 max-h-72 overflow-y-auto">
                  {/* Option: All Branches */}
                  <button
                    onClick={() => {
                      setSelectedBranchId('all');
                      setOpenDropdown(null);
                    }}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-all text-xs font-medium ${
                      selectedBranchId === 'all'
                        ? 'bg-[#ECFDF5] dark:bg-emerald-950/50 text-[#047857] dark:text-emerald-300 border border-[#A7F3D0] dark:border-emerald-800/60 font-semibold'
                        : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-[#047857] dark:text-emerald-400 flex items-center justify-center flex-shrink-0 font-bold text-xs">
                        ALL
                      </div>
                      <div className="truncate">
                        <div className="font-bold text-slate-900 dark:text-white truncate">{t('app_header.all_branches_hq')}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{t('app_header.aggregated_branch_view')}</div>
                      </div>
                    </div>
                    {selectedBranchId === 'all' && (
                      <CheckIcon className="w-4 h-4 text-[#047857] dark:text-emerald-400 flex-shrink-0" />
                    )}
                  </button>

                  <div className="h-px bg-slate-100 dark:bg-slate-800 my-1" />

                  {/* Individual Branches */}
                  {branches.map((b) => {
                    const isSelected = selectedBranchId === b.id;
                    return (
                      <button
                        key={b.id}
                        onClick={() => {
                          setSelectedBranchId(b.id);
                          setOpenDropdown(null);
                        }}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-all text-xs font-medium ${
                          isSelected
                            ? 'bg-[#ECFDF5] dark:bg-emerald-950/50 text-[#047857] dark:text-emerald-300 border border-[#A7F3D0] dark:border-emerald-800/60 font-semibold'
                            : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-[10px] ${
                            b.is_main_branch 
                              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400' 
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}>
                            {b.branch_code?.slice(-3) || 'BR'}
                          </div>
                          <div className="truncate">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-900 dark:text-white truncate">{b.branch_name}</span>
                              {b.is_main_branch ? (
                                <span className="text-[8px] font-black uppercase px-1 py-0.2 bg-amber-500/20 text-amber-700 dark:text-amber-300 rounded">HQ</span>
                              ) : null}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate">
                              <span>{b.city || t('app_header.active_location')}</span>
                              <span>•</span>
                              <span>{b.phone || t('app_header.active')}</span>
                            </div>
                          </div>
                        </div>
                        {isSelected && (
                          <CheckIcon className="w-4 h-4 text-[#047857] dark:text-emerald-400 flex-shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Action Icons, Theme Control & Profile */}
        <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0 ml-auto">
          <LanguageSwitcher />

          {/* Full Screen Toggle (desktop/tablet only) */}
          <button
            onClick={toggleFullScreen}
            className="hidden md:flex w-9 h-9 items-center justify-center rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 hover:text-[#047857] dark:text-slate-200 dark:hover:text-emerald-300 border border-slate-300 dark:border-slate-700 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/20 active:scale-95 group"
            title={isFullScreen ? "Exit Fullscreen" : "Enter Fullscreen"}
            aria-label={isFullScreen ? "Exit Fullscreen" : "Enter Fullscreen"}
          >
            {isFullScreen ? (
              <svg className="w-4.5 h-4.5 text-slate-700 dark:text-slate-200 group-hover:text-[#047857] dark:group-hover:text-emerald-300 transition-transform duration-200 group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 9h6m-6 6h6m3-12v3m0 0h3m-3 0l3-3m-15 15v-3m0 0h-3m3 0l-3 3m15-3v3m0 0h3m-3 0l3 3m-15-15v3m0 0h-3m3 0l-3-3" />
              </svg>
            ) : (
              <svg className="w-4.5 h-4.5 text-slate-700 dark:text-slate-200 group-hover:text-[#047857] dark:group-hover:text-emerald-300 transition-transform duration-200 group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
              </svg>
            )}
          </button>

          {/* Professional Luminous Theme Toggle Switch */}
          <button
            onClick={() => {
              const isCurrentlyDark = document.documentElement.classList.contains('dark') || theme.themeMode === 'dark';
              handleThemeChange({ themeMode: isCurrentlyDark ? 'light' : 'dark' });
            }}
            className="w-9 h-9 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 shadow-sm transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 active:scale-95 flex items-center justify-center group"
            title={document.documentElement.classList.contains('dark') || theme.themeMode === 'dark' ? t('app_header.switch_to_light') : t('app_header.switch_to_dark')}
            aria-label={t('app_header.toggle_theme')}
          >
            {document.documentElement.classList.contains('dark') || theme.themeMode === 'dark' ? (
              <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-amber-500/15 dark:bg-amber-400/20">
                <SunIcon className="w-4.5 h-4.5 text-amber-500 dark:text-amber-300 group-hover:rotate-45 transition-transform duration-300 drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]" />
              </span>
            ) : (
              <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-[#ECFDF5] dark:bg-emerald-950/60">
                <MoonIcon className="w-4.5 h-4.5 text-[#047857] dark:text-emerald-400 group-hover:-rotate-12 transition-transform duration-300 drop-shadow-[0_0_6px_rgba(79,70,229,0.3)]" />
              </span>
            )}
          </button>

          {/* Theme Settings Customizer */}
          <div className="relative hidden sm:block" ref={themeRef}>
            <button
              onClick={() => setOpenDropdown(openDropdown === 'theme' ? null : 'theme')}
              className="w-9 h-9 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 hover:text-[#047857] dark:text-slate-200 dark:hover:text-emerald-300 border border-slate-300 dark:border-slate-700 shadow-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 active:scale-95 flex items-center justify-center relative group"
              title={t('app_header.theme_settings_customization')}
              aria-label={t('app_header.theme_settings')}
            >
              <Cog6ToothIcon className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300 text-slate-700 dark:text-slate-200 group-hover:text-[#047857] dark:group-hover:text-emerald-300" />
              <div className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#ECFDF5]0 ring-2 ring-white dark:ring-slate-900 shadow-sm"></div>
            </button>

            {openDropdown === 'theme' && (
              <div className="absolute right-0 mt-2 w-72 sm:w-80 max-w-[calc(100vw-24px)] glass-card p-0 shadow-2xl z-50 overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <h3 className="text-xs font-heading font-bold uppercase tracking-wider text-slate-800 dark:text-white">{t('app_header.theme_customizer')}</h3>
                  <span className="text-[10px] font-semibold text-slate-400 capitalize">{t(`app_header.theme_modes.${theme.themeMode || 'system'}`)}</span>
                </div>
                
                <div className="p-4 space-y-4">
                  {/* Theme Mode */}
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2 block">{t('app_header.appearance')}</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => handleThemeChange({ themeMode: 'light' })}
                        className={`flex flex-col items-center p-2 rounded-xl border text-xs font-medium transition-all ${
                          theme.themeMode === 'light' 
                            ? 'border-[#047857] bg-[#ECFDF5] text-[#047857] dark:bg-indigo-950/40 dark:text-emerald-300 shadow-sm font-bold' 
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <SunIcon className="w-4 h-4 mb-1 text-amber-500" />
                        <span>{t('app_header.light')}</span>
                      </button>
                      <button
                        onClick={() => handleThemeChange({ themeMode: 'dark' })}
                        className={`flex flex-col items-center p-2 rounded-xl border text-xs font-medium transition-all ${
                          theme.themeMode === 'dark' 
                            ? 'border-[#047857] bg-[#ECFDF5] text-[#047857] dark:bg-indigo-950/40 dark:text-emerald-300 shadow-sm font-bold' 
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <MoonIcon className="w-4 h-4 mb-1 text-[#047857] dark:text-[#D4AF37]" />
                        <span>{t('app_header.dark')}</span>
                      </button>
                      <button
                        onClick={() => handleThemeChange({ themeMode: 'system' })}
                        className={`flex flex-col items-center p-2 rounded-xl border text-xs font-medium transition-all ${
                          theme.themeMode === 'system' 
                            ? 'border-[#047857] bg-[#ECFDF5] text-[#047857] dark:bg-indigo-950/40 dark:text-emerald-300 shadow-sm font-bold' 
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <ComputerDesktopIcon className="w-4 h-4 mb-1 text-[#047857] dark:text-emerald-400" />
                        <span>{t('app_header.auto')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Primary Color */}
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2 block">{t('app_header.brand_accent')}</label>
                    <div className="flex gap-2">
                      {['#047857', '#D4AF37', '#059669', '#064E3B', '#0284C7', '#D97706'].map((color) => (
                        <button
                          key={color}
                          onClick={() => handleThemeChange({ primaryColor: color })}
                          className={`w-7 h-7 rounded-lg transition-all ${
                            (theme.primaryColor || '#047857').toUpperCase() === color.toUpperCase() ? 'ring-2 ring-offset-2 ring-[#047857] scale-110 shadow-md' : 'opacity-80 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setTempThemeSettings(theme);
                      setOpenDropdown(null);
                      setShowThemeSettings(true);
                    }}
                    className="w-full btn-modern-secondary text-xs py-2 font-semibold"
                  >
                    {t('app_header.advanced_preferences')}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Notifications (Admin, Manager, Receptionist, and assigned Barbers only — hidden from Customers) */}
          {Number((user as any)?.role_id) !== 3 &&
            String((user as any)?.role_name || (user as any)?.role || '').toLowerCase() !== 'customer' && (
          <div className="relative" ref={notificationsRef}>
            <button
              onClick={() => setOpenDropdown(openDropdown === 'notifications' ? null : 'notifications')}
              className="w-9 h-9 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 hover:text-[#047857] dark:text-slate-200 dark:hover:text-emerald-300 border border-slate-300 dark:border-slate-700 shadow-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 active:scale-95 flex items-center justify-center relative group"
              title={t('common.notifications')}
              aria-label={t('common.notifications')}
            >
              <BellAlertIcon className="w-5 h-5 group-hover:scale-105 transition-transform duration-200 text-slate-700 dark:text-slate-200 group-hover:text-[#047857] dark:group-hover:text-emerald-300" />
              {notificationStats?.unread && notificationStats.unread > 0 ? (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white dark:border-slate-900 shadow-sm animate-pulse">
                  {notificationStats.unread > 9 ? '9+' : notificationStats.unread}
                </span>
              ) : null}
            </button>

            {openDropdown === 'notifications' && (
              <div className="absolute right-0 mt-2 w-72 sm:w-80 max-w-[calc(100vw-24px)] glass-card p-0 shadow-2xl z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                  <h3 className="text-xs font-heading font-bold uppercase tracking-wider text-slate-800 dark:text-white">{t('app_header.activity_notifications')}</h3>
                  {notificationStats && (
                    <span className="badge-indigo text-[10px] py-0.5 px-2">{t('app_header.new_count', { newCount: notificationStats.unread })}</span>
                  )}
                </div>
                
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length > 0 ? (
                    notifications.map((note) => (
                      <Link
                        key={note.id}
                        to={note.link}
                        onClick={() => setOpenDropdown(null)}
                        className="block px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border-b border-slate-100 dark:border-slate-800/50 last:border-0"
                      >
                        <div className="flex gap-3">
                          <div className="mt-0.5">
                            {getNotificationIcon(note.type)}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight flex-1">
                                {note.title}
                              </p>
                              {note.actionRequired && (
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${getPriorityColor(note.priority)}`}>
                                  {t('app_header.action')}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">{note.message}</p>
                            <p className="text-[10px] text-slate-400 mt-1">{note.time}</p>
                          </div>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="p-8 text-center text-slate-400 text-xs font-medium">
                      {t('app_header.no_new_notifications')}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          )}

          {/* Profile */}
          <div className="relative pl-1.5 sm:pl-2 ml-0.5 sm:ml-1 border-l border-slate-200 dark:border-slate-800" ref={profileRef}>
            <button
              onClick={() => setOpenDropdown(openDropdown === 'profile' ? null : 'profile')}
              className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors focus:outline-none active:scale-95"
            >
              <div className="w-8 h-8 rounded-xl overflow-hidden bg-gradient-to-br from-[#047857] to-[#059669] text-white font-heading font-black text-xs flex items-center justify-center shadow-sm">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-tight">{user?.name || t('app_header.user')}</p>
                <p className="text-[10px] text-[#047857] dark:text-emerald-400 font-semibold leading-tight mt-0.5">{roleName}</p>
              </div>
              <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform ${openDropdown === 'profile' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {openDropdown === 'profile' && (
              <div className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-24px)] glass-card p-0 shadow-2xl z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{user?.name || t('app_header.user')}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{user?.email || 'user@example.com'}</p>
                  <span className="badge-indigo text-[9px] mt-2 inline-block">
                    {roleName}
                  </span>
                </div>

                <div className="p-1.5">
                  <button 
                    onClick={handleLogout} 
                    className="w-full text-left px-3 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg font-semibold flex items-center gap-2 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    {t('app_header.sign_out')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Advanced Theme Settings Modal */}
      {showThemeSettings && createPortal(
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[10000] p-4">
          <div className="absolute inset-0" onClick={() => setShowThemeSettings(false)}></div>
          <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden animate-slide-up">
            <div className="px-6 sm:px-8 py-5 bg-[#064E3B] border-b border-[#D4AF37]/30 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg sm:text-xl font-heading font-black tracking-tight uppercase">{t('app_header.advanced_theme_settings')}</h2>
                  <p className="text-[#D1FAE5] text-xs font-semibold uppercase tracking-wider mt-0.5">{t('app_header.customize_interface')}</p>
                </div>
                <button
                  onClick={() => setShowThemeSettings(false)}
                  className="p-2 rounded-xl hover:bg-white/15 active:scale-95 transition-all text-white/90 hover:text-white"
                  title={t('app_header.close')}
                  aria-label={t('app_header.close')}
                >
                  <XMarkIcon className="w-5 h-5 stroke-[2.5]" />
                </button>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Font Family */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2 block">{t('app_header.font_family')}</label>
                  <select
                    value={tempThemeSettings.fontFamily || 'Plus Jakarta Sans'}
                    onChange={(e) => setTempThemeSettings({ ...tempThemeSettings, fontFamily: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all text-sm"
                  >
                    <option value="Plus Jakarta Sans">{t('app_header.font_default')}</option>
                    <option value="Inter">Inter</option>
                    <option value="Outfit">Outfit</option>
                    <option value="Roboto">Roboto</option>
                    <option value="Open Sans">Open Sans</option>
                    <option value="Poppins">Poppins</option>
                  </select>
                </div>

                {/* Custom Primary Color */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2 block">{t('app_header.custom_brand_accent')}</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={tempThemeSettings.primaryColor || '#047857'}
                      onChange={(e) => setTempThemeSettings({ ...tempThemeSettings, primaryColor: e.target.value })}
                      className="w-11 h-11 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 cursor-pointer shadow-sm"
                    />
                    <input
                      type="text"
                      value={tempThemeSettings.primaryColor || '#047857'}
                      onChange={(e) => setTempThemeSettings({ ...tempThemeSettings, primaryColor: e.target.value })}
                      className="flex-1 px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 font-mono text-sm focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                      placeholder="#047857"
                    />
                  </div>
                </div>

                {/* Interface Density */}
                <div className="md:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2 block">Layout Density</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['compact', 'comfortable', 'spacious'] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setTempThemeSettings({ ...tempThemeSettings, density: d })}
                        className={`py-2 px-3 rounded-xl text-xs font-bold capitalize border transition-all ${
                          (tempThemeSettings.density || 'comfortable') === d
                            ? 'bg-[#047857] text-white border-[#047857] shadow-sm'
                            : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-[#ECFDF5] hover:text-[#047857]'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={async () => {
                    const defaults: ThemeSettings = {
                      themeMode: 'system',
                      primaryColor: '#047857',
                      fontFamily: 'Plus Jakarta Sans',
                      density: 'comfortable',
                    };
                    setTempThemeSettings(defaults);
                    await handleThemeChange(defaults);
                    setShowThemeSettings(false);
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold border border-[#D4AF37]/60 bg-[#F5E6B3]/40 text-[#A88724] hover:bg-[#D4AF37] hover:text-[#022C22] transition-all"
                >
                  Reset Default
                </button>
                <button
                  type="button"
                  onClick={() => setShowThemeSettings(false)}
                  className="flex-1 btn-modern-secondary text-sm py-2.5 font-semibold"
                >
                  {t('app_header.cancel')}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await handleThemeChange(tempThemeSettings);
                    setShowThemeSettings(false);
                  }}
                  className="flex-1 btn-modern-primary text-sm py-2.5 font-semibold"
                >
                  {t('app_header.apply_save')}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default EnhancedTopNavbar;
