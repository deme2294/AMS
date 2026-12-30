import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getMyNavigation, deleteMenu, Menu } from '../../services/apiService';
import { useAuth } from '../Auth/AuthContext';
import { getRolePrefix } from '../../utils/roles';

interface VerticalNavbarProps {
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  onItemClick?: () => void;
}

interface NavSectionItem {
  id?: number | string;
  title: string;
  path: string;
  icon?: string;
  color?: string;
  badge?: string;
}

interface NavSectionGroup {
  id: string;
  title: string;
  icon: string;
  basePath: string;
  color: string;
  items: NavSectionItem[];
}

type NavEntry = 
  | { type: 'divider'; title: string }
  | { type: 'item'; item: NavSectionItem }
  | { type: 'group'; group: NavSectionGroup };

const renderNavIcon = (icon?: string) => {
  if (!icon) {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    );
  }
  const isSvg = icon.trim().startsWith('<svg');
  return isSvg ? (
    <div className="w-4 h-4 flex items-center justify-center icon-svg-container" dangerouslySetInnerHTML={{ __html: icon }} />
  ) : (
    <i className={`${icon} text-sm`}></i>
  );
};

const SectionDivider: React.FC<{ title: string; isSidebarOpen: boolean }> = ({ title, isSidebarOpen }) => (
  <div className={`px-5 mt-3 mb-1 first:mt-0.5 transition-opacity duration-300 ${!isSidebarOpen ? 'hidden' : 'block'}`}>
    <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-heading">{title}</p>
  </div>
);

const NavItem: React.FC<{
  to: string;
  title: string;
  icon?: string;
  isSidebarOpen: boolean;
  onItemClick?: () => void;
}> = ({ to, title, icon, isSidebarOpen, onItemClick }) => (
  <li className="mb-0.5 px-2">
    <NavLink
      to={to}
      onClick={onItemClick}
      className={({ isActive }) => {
        const base = `flex items-center ${isSidebarOpen ? 'px-3.5' : 'justify-center px-2'} py-2.5 text-sm font-medium transition-all duration-200 rounded-xl mx-2 my-0.5 group relative`;
        return isActive
          ? `${base} bg-[#F5F3FF] dark:bg-[#7C3AED]/20 text-[#7C3AED] dark:text-white font-semibold shadow-sm border border-[#DDD6FE] dark:border-[#7C3AED]/45`
          : `${base} text-slate-600 dark:text-slate-300 hover:text-[#7C3AED] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70`;
      }}
      title={!isSidebarOpen ? title : ''}
    >
      {({ isActive }) => (
        <>
          <div className={`flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200 ${isActive ? 'bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/30' : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 group-hover:bg-[#7C3AED] group-hover:text-white'}`}>
            {renderNavIcon(icon)}
          </div>
          <span className={`ml-3 transition-all duration-300 ${!isSidebarOpen ? 'hidden w-0 opacity-0' : 'block opacity-100 font-medium whitespace-nowrap overflow-hidden text-sm'}`}>
            {title}
          </span>
          {!isSidebarOpen && (
            <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 px-3 py-1.5 bg-[#0F172A] text-white text-xs font-semibold rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 shadow-xl border border-slate-700/80 transition-opacity">
              {title}
            </div>
          )}
        </>
      )}
    </NavLink>
  </li>
);

const SidebarDropdown: React.FC<{
  id: string;
  title: string;
  icon?: string;
  basePath: string;
  items: NavSectionItem[];
  isSidebarOpen: boolean;
  isOpen: boolean;
  pathname: string;
  onToggle: (id: string, element: HTMLLIElement | null) => void;
  onCollapsedClick: (id: string) => void;
  children: React.ReactNode;
}> = ({ id, title, icon, basePath, items, isSidebarOpen, isOpen, pathname, onToggle, onCollapsedClick, children }) => {
  const isCurrentActive =
    pathname.startsWith(basePath) ||
    items.some((item) => pathname === item.path || pathname.startsWith(`${item.path}/`));

  if (!isSidebarOpen) {
    return (
      <li className="mb-1 px-2 relative group">
        <Link
          to={basePath}
          onClick={() => onCollapsedClick(id)}
          className={`w-full flex justify-center py-2.5 rounded-xl transition-all text-slate-600 dark:text-slate-300 ${isCurrentActive ? 'bg-[#F5F3FF] dark:bg-[#7C3AED]/20' : 'hover:bg-slate-100 dark:hover:bg-slate-800/70'}`}
        >
          <div className={`flex items-center justify-center w-8 h-8 rounded-lg transition-all ${isCurrentActive ? 'bg-[#7C3AED] text-white shadow-lg shadow-[#7C3AED]/30' : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 group-hover:bg-[#7C3AED] group-hover:text-white'}`}>
            {renderNavIcon(icon)}
          </div>
        </Link>
        <div className="absolute left-full top-2 ml-2 px-3 py-1.5 bg-[#0F172A] text-white text-xs font-semibold rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 shadow-xl border border-slate-700/80">
          {title}
        </div>
      </li>
    );
  }

  return (
    <li className="mb-1 px-2">
      <button
        type="button"
        onClick={(e) => onToggle(id, e.currentTarget.closest('li'))}
        aria-expanded={isOpen}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-medium transition-all duration-200 rounded-xl group
          ${isCurrentActive || isOpen ? 'text-[#7C3AED] dark:text-white bg-[#F5F3FF] dark:bg-slate-800/90 border border-[#DDD6FE] dark:border-[#7C3AED]/45 shadow-sm' : 'text-slate-700 dark:text-slate-300 hover:text-[#7C3AED] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 border border-transparent'}`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className={`flex items-center justify-center h-8 w-8 min-w-[32px] rounded-lg transition-all shrink-0 ${isCurrentActive || isOpen ? 'bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/30' : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 group-hover:bg-[#7C3AED] group-hover:text-white'}`}>
            {renderNavIcon(icon)}
          </div>
          <span className="font-semibold whitespace-normal leading-snug text-sm text-left break-words">{title}</span>
        </div>
        <svg
          className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-90 text-[#7C3AED] dark:text-[#A78BFA]' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>
      {isOpen && (
        <div className="mt-1">
          <ul className="pl-3 border-l-2 border-slate-200 dark:border-slate-700/80 ml-6 space-y-0.5 pt-1 pb-1">
            {children}
          </ul>
        </div>
      )}
    </li>
  );
};

const DropdownItem: React.FC<{ title: string; to: string; onItemClick?: () => void }> = ({ title, to, onItemClick }) => (
  <li className="group relative">
    <NavLink
      to={to}
      onClick={onItemClick}
      className={({ isActive }) => `flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-all duration-150
        ${isActive 
          ? 'text-[#7C3AED] dark:text-white font-semibold bg-[#EDE9FE]/80 dark:bg-[#7C3AED]/25 border-l-2 border-[#7C3AED] dark:border-[#A78BFA]' 
          : 'text-slate-600 dark:text-slate-400 hover:text-[#7C3AED] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
        }`}
    >
      {({ isActive }) => (
        <span className="flex items-center gap-2">
          <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-[#7C3AED] dark:bg-[#A78BFA]' : 'bg-slate-300 dark:bg-slate-600 group-hover:bg-[#7C3AED] dark:group-hover:bg-[#A78BFA]'}`}></span>
          {title}
        </span>
      )}
    </NavLink>
  </li>
);

const ROLE_TRANSLATION_KEYS: Record<number, string> = {
  1: 'admin',
  2: 'barber',
  3: 'customer',
  4: 'manager',
  5: 'receptionist',
};

const VerticalNavbar: React.FC<VerticalNavbarProps> = ({ isSidebarOpen, toggleSidebar, onItemClick }) => {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [logo, setLogo] = useState<string | null>(null);
  const [activeColor, setActiveColor] = useState('emerald');
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);
  const hasInitializedGroupRef = useRef(false);

  // Dynamic role prefix (supports standard and custom database roles)
  const roleId = user ? Number(user.role_id) : 0;
  const rolePrefix = getRolePrefix(user);
  const translatedRoles: Record<string, string> = {
    admin: t('app_header.roles.admin'),
    barber: t('app_header.roles.barber'),
    customer: t('app_header.roles.customer'),
    manager: t('app_header.roles.manager'),
    receptionist: t('app_header.roles.receptionist'),
  };
  const roleName = user?.role_name
    ? translatedRoles[user.role_name.toLowerCase()] || user.role_name
    : t(`app_header.roles.${ROLE_TRANSLATION_KEYS[roleId] || 'staff'}`);

  // Helper to translate menu titles if they exist in locales
  const translateTitle = (title: string) => {
    const key = `menu.${title.toLowerCase().replace(/\s+/g, '_')}`;
    return t(key, title);
  };

  useEffect(() => {
    const fetchSettings = () => {
      const savedLogo = localStorage.getItem('lms_logo_preview');
      if (savedLogo) setLogo(savedLogo);
      
      const savedColor = localStorage.getItem('lms_color');
      if (savedColor) setActiveColor(savedColor);
    };
    fetchSettings();
    window.addEventListener('storage', fetchSettings);
    return () => window.removeEventListener('storage', fetchSettings);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchMenus = async () => {
      try {
        const data = await getMyNavigation();
        if (isMounted) {
          // Filter out any legacy non-barber menu items just in case
          const allowedKeywords = [
            'dashboard', 'service', 'booking', 'queue', 'user', 'role', 
            'permission', 'overview', 'analytic', 'rate', 'categor', 'availab', 'complaint',
            'branch', 'inventory', 'financial', 'payment'
          ];
          const filtered = (data || []).filter((m: Menu) => {
            if (!m.is_active) return false;
            const titleLower = (m.title || '').toLowerCase();
            const pathLower = (m.path || '').toLowerCase();
            return allowedKeywords.some(kw => titleLower.includes(kw) || pathLower.includes(kw));
          });
          setMenus(filtered);
        }
      } catch (error: any) {
        if (error?.message?.includes('Session invalidated') || error?.status === 401) {
          return;
        }
        console.error("Failed to fetch menus", error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchMenus();
    return () => { isMounted = false; };
  }, [roleId]);

  const handleToggleGroup = (groupId: string, listItem: HTMLLIElement | null) => {
    const nextOpen = expandedGroupId !== groupId;
    setExpandedGroupId(nextOpen ? groupId : null);
    if (nextOpen && listItem) {
      setTimeout(() => {
        listItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }, 60);
    }
  };

  const handleCollapsedGroupClick = (groupId: string) => {
    setExpandedGroupId(groupId);
    onItemClick?.();
  };

  // Build permitted navigation structure per role
  const getRoleNavigation = (): NavEntry[] => {
    // -------------------------------------------------------------
    // ROLE 1: ADMIN - Full Professional Barber Management
    // -------------------------------------------------------------
    if (roleId === 1) {
      return [
        { type: 'divider', title: 'Main' },
        {
          type: 'group',
          group: {
            id: 'admin-dashboard',
            title: 'Dashboard',
            basePath: '/admin/dashboard',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M0 1.5A1.5 1.5 0 0 1 1.5 0h13A1.5 1.5 0 0 1 16 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 0 14.5v-13zM1.5 1a.5.5 0 0 0-.5.5V5h4V1H1.5zM5 6H1v3h4V6zm1 4h4V6H6v4zm-1 1H1v3.5a.5.5 0 0 0 .5.5H5v-4zm1 0v4h4v-4H6zm5 0v4h3.5a.5.5 0 0 0 .5-.5V11h-4zm0-1h4V6h-4v4zm0-5h4V1.5a.5.5 0 0 0-.5-.5H11v4zm-1 0V1H6v4h4z"/></svg>',
            color: 'indigo',
            items: [
              { title: 'Overview', path: '/admin/dashboard/overview' },
              { title: 'Analytics', path: '/admin/dashboard/analytics' },
            ]
          }
        },
        { type: 'divider', title: 'Barber Services' },
        {
          type: 'group',
          group: {
            id: 'admin-services',
            title: 'Services Management',
            basePath: '/admin/services',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M1 2a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V2zm5 0a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V2zm5 0a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V2zM1 7a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V7zm5 0a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7zm5 0a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V7zM1 12a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1v-2zm5 0a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-2zm5 0a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-2z"/></svg>',
            color: 'blue',
            items: [
              { title: 'All Services', path: '/admin/services' },
              { title: 'Service Categories', path: '/admin/categories' },
              { title: 'Availability Management', path: '/admin/services/availability' },
            ]
          }
        },
        {
          type: 'group',
          group: {
            id: 'admin-appointments',
            title: 'Appointments & Operations',
            basePath: `/${rolePrefix}/services`,
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z"/></svg>',
            color: 'cyan',
            items: [
              { title: 'Book Service', path: `/${rolePrefix}/services/book` },
              { title: 'Master Calendar', path: '/admin/calendar' },
              { title: 'Review Bookings', path: '/admin/services/review' },
              { title: 'Queue Management', path: '/admin/services/queue' },
              { title: 'Track Queue', path: '/admin/queues/track' },
            ]
          }
        },
        { type: 'divider', title: 'Feedback & Quality' },
        {
          type: 'group',
          group: {
            id: 'admin-feedback',
            title: 'Complaints & Ratings',
            basePath: '/admin/complaints',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M14 1a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4.414A2 2 0 0 0 3 11.586l-2 2V2a1 1 0 0 1 1-1h12zM2 0a2 2 0 0 0-2 2v12.793a.5.5 0 0 0 .854.353l2.853-2.853A1 1 0 0 1 4.414 12H14a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2H2z"/><path d="M7.002 11a1 1 0 1 1 2 0 1 1 0 0 1-2 0zM7.1 4.995a.905.905 0 1 1 1.8 0l-.35 3.507a.552.552 0 0 1-1.1 0z"/></svg>',
            color: 'amber',
            items: [
              { title: 'Manage Complaints', path: '/admin/complaints/manage' },
              { title: 'Rate Service', path: `/${rolePrefix}/rate-services` },
              { title: 'Analytics & Reports', path: '/admin/complaints/analytics' },
            ]
          }
        },
        { type: 'divider', title: 'Administration' },
        {
          type: 'group',
          group: {
            id: 'admin-access',
            title: 'Users & Permissions',
            basePath: '/admin/users',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 1a2 2 0 0 1 2 2v4H6V3a2 2 0 0 1 2-2zm3 6V3a3 3 0 0 0-6 0v4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/></svg>',
            color: 'purple',
            items: [
              { title: 'All Users', path: '/admin/users/all' },
              { title: 'Add User', path: '/admin/users/add' },
              { title: 'Roles Management', path: '/admin/users/roles' },
              { title: 'Permission Center', path: '/admin/users/permissions' },
            ]
          }
        },
        { type: 'divider', title: 'Enterprise Salons' },
        {
          type: 'group',
          group: {
            id: 'admin-enterprise',
            title: 'Branches & Operations',
            basePath: '/admin/branches',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M2.5 0a.5.5 0 0 1 .5.5V1h10V.5a.5.5 0 0 1 1 0V1h1a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h1V.5a.5.5 0 0 1 .5-.5zM1 3v12h14V3H1zm3 2h2v2H4V5zm4 0h2v2H8V5zm4 0h2v2h-2V5zm-8 4h2v2H4V9zm4 0h2v2H8V9zm4 0h2v2h-2V9zm-8 4h2v2H4v-2zm4 0h2v2H8v-2zm4 0h2v2h-2v-2z"/></svg>',
            color: 'teal',
            items: [
              { title: 'Salons Management', path: '/admin/salons' },
              { title: 'POS Billing Terminal', path: '/admin/pos' },
              { title: 'Branch Management', path: '/admin/branches' },
              { title: 'Material & Inventory', path: '/admin/inventory' },
              { title: 'Financials & Revenue', path: '/admin/financials' },
              { title: 'Marketing & Retention', path: '/admin/marketing' },
              { title: 'About Us Page', path: '/admin/about-us' },
              { title: 'Homepage Hero', path: '/admin/homepage-hero' },
              { title: 'Gallery', path: '/admin/gallery' },
              { title: 'Telegram Bot', path: '/admin/telegram-bot' },
            ]
          }
        },
      ];
    }

    // ---------------------------------------------------------------
    // ROLE 2: BARBER — Station, Queue, Bookings, Ratings (ROLES.BARBER = 2)
    // ---------------------------------------------------------------
    if (roleId === 2) {
      return [
        { type: 'divider', title: 'Main' },
        {
          type: 'group',
          group: {
            id: 'barber-dashboard',
            title: 'Dashboard',
            basePath: '/barber/dashboard',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M0 1.5A1.5 1.5 0 0 1 1.5 0h13A1.5 1.5 0 0 1 16 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 0 14.5v-13z"/></svg>',
            color: 'indigo',
            items: [
              { title: 'Overview', path: '/barber/dashboard/overview' },
            ]
          }
        },
        { type: 'divider', title: 'Station Operations' },
        {
          type: 'group',
          group: {
            id: 'barber-operations',
            title: 'Queue & Bookings',
            basePath: '/barber/services',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>',
            color: 'cyan',
            items: [
              { title: 'Queue Management', path: '/barber/services/queue' },
              { title: 'Assigned Bookings', path: '/barber/services/review' },
              { title: 'Track Queue', path: '/barber/queues/track' },
            ]
          }
        },
        {
          type: 'group',
          group: {
            id: 'barber-catalog',
            title: 'Services & Booking',
            basePath: '/barber/services',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M4 .5a.5.5 0 0 0-1 0V1H2a2 2 0 0 0-2 2v1h16V3a2 2 0 0 0-2-2h-1V.5a.5.5 0 0 0-1 0V1H4V.5zM16 14V5H0v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2z"/></svg>',
            color: 'blue',
            items: [
              { title: 'Browse Services', path: '/barber/services' },
              { title: 'Book Service', path: `/${rolePrefix}/services/book` },
              { title: 'Availability Schedule', path: '/barber/services/availability' },
            ]
          }
        },
        { type: 'divider', title: 'Feedback & Quality' },
        {
          type: 'group',
          group: {
            id: 'barber-ratings',
            title: 'Client Experience',
            basePath: `/${rolePrefix}/rate-services`,
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M3.612 15.443c-.386.198-.824-.149-.746-.592l.83-4.73L.173 6.765c-.329-.314-.158-.888.283-.95l4.898-.696L7.538.792c.197-.39.73-.39.927 0l2.184 4.327 4.898.696c.441.062.612.636.283.95l-3.522 3.356.83 4.73c.078.443-.36.79-.746.592L8 13.187l-4.389 2.256z"/></svg>',
            color: 'amber',
            items: [
              { title: 'Rate Service', path: `/${rolePrefix}/rate-services` },
            ]
          }
        },
      ];
    }

    // ---------------------------------------------------------------
    // ROLE 3: CUSTOMER — Self-service Experience (ROLES.CUSTOMER = 3)
    // ---------------------------------------------------------------
    if (roleId === 3) {
      return [
        { type: 'divider', title: 'Customer Portal' },
        {
          type: 'group',
          group: {
            id: 'cust-dashboard',
            title: 'My Portal',
            basePath: '/customer/dashboard',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M0 1.5A1.5 1.5 0 0 1 1.5 0h13A1.5 1.5 0 0 1 16 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 0 14.5v-13z"/></svg>',
            color: 'indigo',
            items: [
              { title: 'My Dashboard', path: '/customer/dashboard/overview' },
              { title: 'Track My Booking', path: `/${rolePrefix}/track-booking` },
              { title: 'Live Queue Tracking', path: `/${rolePrefix}/queues/track` },
            ]
          }
        },
        { type: 'divider', title: 'Salon Services' },
        {
          type: 'group',
          group: {
            id: 'cust-services',
            title: 'Appointments & Services',
            basePath: '/customer/services',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M4 .5a.5.5 0 0 0-1 0V1H2a2 2 0 0 0-2 2v1h16V3a2 2 0 0 0-2-2h-1V.5a.5.5 0 0 0-1 0V1H4V.5zM16 14V5H0v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2z"/></svg>',
            color: 'cyan',
            items: [
              { title: 'Browse Services', path: '/customer/services' },
              { title: 'Book Appointment', path: `/${rolePrefix}/services/book` },
            ]
          }
        },
        { type: 'divider', title: 'Experience & Care' },
        {
          type: 'group',
          group: {
            id: 'cust-feedback',
            title: 'Ratings & Support',
            basePath: `/${rolePrefix}/rate-services`,
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M3.612 15.443c-.386.198-.824-.149-.746-.592l.83-4.73L.173 6.765c-.329-.314-.158-.888.283-.95l4.898-.696L7.538.792c.197-.39.73-.39.927 0l2.184 4.327 4.898.696c.441.062.612.636.283.95l-3.522 3.356.83 4.73c.078.443-.36.79-.746.592L8 13.187l-4.389 2.256z"/></svg>',
            color: 'amber',
            items: [
              { title: 'Rate Service', path: `/${rolePrefix}/rate-services` },
              { title: 'Feedback & Complaints', path: `/${rolePrefix}/complaints` },
              { title: 'Telegram Bot', path: '/customer/telegram-bot' },
            ]
          }
        },
      ];
    }

    // ---------------------------------------------------------------
    // ROLE 4: MANAGER — Operations, Services, Staff, Analytics (ROLES.MANAGER = 4)
    // ---------------------------------------------------------------
    if (roleId === 4) {
      return [
        { type: 'divider', title: 'Main' },
        {
          type: 'group',
          group: {
            id: 'mgr-dashboard',
            title: 'Dashboard',
            basePath: '/manager/dashboard',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M0 1.5A1.5 1.5 0 0 1 1.5 0h13A1.5 1.5 0 0 1 16 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 0 14.5v-13z"/></svg>',
            color: 'indigo',
            items: [
              { title: 'Overview', path: '/manager/dashboard/overview' },
              { title: 'Analytics', path: '/manager/dashboard/analytics' },
            ]
          }
        },
        { type: 'divider', title: 'Barber Services' },
        {
          type: 'group',
          group: {
            id: 'mgr-services',
            title: 'Services Management',
            basePath: '/manager/services',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M1 2a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V2z"/></svg>',
            color: 'blue',
            items: [
              { title: 'All Services', path: '/manager/services' },
              { title: 'Service Categories', path: '/manager/categories' },
              { title: 'Availability Management', path: '/manager/services/availability' },
            ]
          }
        },
        {
          type: 'group',
          group: {
            id: 'mgr-appointments',
            title: 'Appointments & Operations',
            basePath: `/${rolePrefix}/services`,
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z"/></svg>',
            color: 'cyan',
            items: [
              { title: 'Book Service', path: `/${rolePrefix}/services/book` },
              { title: 'Master Calendar', path: '/manager/calendar' },
              { title: 'Review Bookings', path: '/manager/services/review' },
              { title: 'Queue Management', path: '/manager/services/queue' },
              { title: 'Track Queue', path: '/manager/queues/track' },
            ]
          }
        },
        { type: 'divider', title: 'Feedback & Quality' },
        {
          type: 'group',
          group: {
            id: 'mgr-feedback',
            title: 'Complaints & Ratings',
            basePath: '/manager/complaints',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M14 1a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4.414A2 2 0 0 0 3 11.586l-2 2V2a1 1 0 0 1 1-1h12z"/></svg>',
            color: 'amber',
            items: [
              { title: 'Manage Complaints', path: '/manager/complaints/manage' },
              { title: 'Rate Service', path: `/${rolePrefix}/rate-services` },
              { title: 'Analytics & Reports', path: '/manager/complaints/analytics' },
            ]
          }
        },
        { type: 'divider', title: 'Enterprise Salons' },
        {
          type: 'group',
          group: {
            id: 'mgr-enterprise',
            title: 'Branches & Operations',
            basePath: '/manager/branches',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M2.5 0a.5.5 0 0 1 .5.5V1h10V.5a.5.5 0 0 1 1 0V1h1a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h1V.5a.5.5 0 0 1 .5-.5zM1 3v12h14V3H1zm3 2h2v2H4V5zm4 0h2v2H8V5zm4 0h2v2h-2V5zm-8 4h2v2H4V9zm4 0h2v2H8V9zm4 0h2v2h-2V9zm-8 4h2v2H4v-2zm4 0h2v2H8v-2zm4 0h2v2h-2v-2z"/></svg>',
            color: 'teal',
            items: [
              { title: 'Salons Management', path: '/manager/salons' },
              { title: 'POS Billing Terminal', path: '/manager/pos' },
              { title: 'Branch Management', path: '/manager/branches' },
              { title: 'Material & Inventory', path: '/manager/inventory' },
              { title: 'Financials & Revenue', path: '/manager/financials' },
              { title: 'Marketing & Retention', path: '/manager/marketing' },
            ]
          }
        },
      ];
    }

    // ---------------------------------------------------------------
    // ROLE 6: SALON OWNER — Multi-Salon, Branches, Barbers & Bookings
    // ---------------------------------------------------------------
    if (roleId === 6) {
      return [
        { type: 'divider', title: 'Salon Owner' },
        {
          type: 'item',
          item: { title: 'Dashboard Overview', path: '/salon-owner/dashboard/overview', icon: 'fas fa-chart-pie' }
        },
        {
          type: 'item',
          item: { title: 'My Salons & Brands', path: '/salon-owner/salons', icon: 'fas fa-store' }
        },
        {
          type: 'item',
          item: { title: 'Branch Management', path: '/salon-owner/branches', icon: 'fas fa-code-branch' }
        },
        { type: 'divider', title: 'Operations' },
        {
          type: 'item',
          item: { title: 'Services Catalogue', path: '/salon-owner/services', icon: 'fas fa-cut' }
        },
        {
          type: 'item',
          item: { title: 'Review Bookings', path: '/salon-owner/services/review', icon: 'fas fa-calendar-check' }
        },
        {
          type: 'item',
          item: { title: 'Queue Management', path: '/salon-owner/services/queue', icon: 'fas fa-list-ol' }
        },
      ];
    }

    // ---------------------------------------------------------------
    // ROLE 5: RECEPTIONIST — Front Desk, Bookings, Queue, Complaints (ROLES.RECEPTIONIST = 5)
    // ---------------------------------------------------------------
    if (roleId === 5) {
      return [
        { type: 'divider', title: 'Main' },
        {
          type: 'group',
          group: {
            id: 'rec-dashboard',
            title: 'Dashboard',
            basePath: '/receptionist/dashboard',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M0 1.5A1.5 1.5 0 0 1 1.5 0h13A1.5 1.5 0 0 1 16 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 0 14.5v-13z"/></svg>',
            color: 'indigo',
            items: [
              { title: 'Overview', path: '/receptionist/dashboard/overview' },
            ]
          }
        },
        { type: 'divider', title: 'Front Desk' },
        {
          type: 'group',
          group: {
            id: 'rec-operations',
            title: 'Queue & Walk-ins',
            basePath: '/receptionist/services',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>',
            color: 'cyan',
            items: [
              { title: 'POS Billing Terminal', path: '/receptionist/pos' },
              { title: 'Master Calendar', path: '/receptionist/calendar' },
              { title: 'Queue Management', path: '/receptionist/services/queue' },
              { title: 'Review Bookings', path: '/receptionist/services/review' },
              { title: 'Track Queue', path: '/receptionist/queues/track' },
            ]
          }
        },
        {
          type: 'group',
          group: {
            id: 'rec-services',
            title: 'Services & Scheduling',
            basePath: '/receptionist/services',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M4 .5a.5.5 0 0 0-1 0V1H2a2 2 0 0 0-2 2v1h16V3a2 2 0 0 0-2-2h-1V.5a.5.5 0 0 0-1 0V1H4V.5zM16 14V5H0v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2z"/></svg>',
            color: 'blue',
            items: [
              { title: 'Browse Services', path: '/receptionist/services' },
              { title: 'Book Appointment', path: `/${rolePrefix}/services/book` },
              { title: 'Availability Schedule', path: '/receptionist/services/availability' },
            ]
          }
        },
        { type: 'divider', title: 'Customer Relations' },
        {
          type: 'group',
          group: {
            id: 'rec-feedback',
            title: 'Feedback & Support',
            basePath: `/${rolePrefix}/complaints`,
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M3.612 15.443c-.386.198-.824-.149-.746-.592l.83-4.73L.173 6.765c-.329-.314-.158-.888.283-.95l4.898-.696L7.538.792c.197-.39.73-.39.927 0l2.184 4.327 4.898.696c.441.062.612.636.283.95l-3.522 3.356.83 4.73c.078.443-.36.79-.746.592L8 13.187l-4.389 2.256z"/></svg>',
            color: 'amber',
            items: [
              { title: 'Rate Service', path: `/${rolePrefix}/rate-services` },
              { title: 'Manage Complaints', path: '/receptionist/complaints' },
            ]
          }
        },
      ];
    }

    // Dynamic Custom Role fallback: If menus are fetched from database for this custom role
    if (![1, 2, 3, 4, 5].includes(roleId) && menus.length > 0) {
      return [
        { type: 'divider', title: user?.role_name || 'Dynamic Role Portal' },
        {
          type: 'group',
          group: {
            id: 'custom-portal',
            title: user?.role_name || 'My Modules',
            basePath: `/${rolePrefix}`,
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M0 1.5A1.5 1.5 0 0 1 1.5 0h13A1.5 1.5 0 0 1 16 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 0 14.5v-13z"/></svg>',
            color: 'indigo',
            items: menus
              .filter((m: Menu) => Boolean(m.path && m.title))
              .map((m: Menu) => {
                const rawPath = m.path || '';
                const itemPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
                const finalPath = itemPath.startsWith(`/${rolePrefix}`)
                  ? itemPath
                  : `/${rolePrefix}${itemPath}`;
                return {
                  id: m.id,
                  title: m.title || 'Module',
                  path: finalPath,
                  icon: m.icon || undefined
                };
              })
          }
        },
        {
          type: 'group',
          group: {
            id: 'custom-ratings',
            title: 'Experience & Ratings',
            basePath: `/${rolePrefix}/rate-services`,
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M3.612 15.443c-.386.198-.824-.149-.746-.592l.83-4.73L.173 6.765c-.329-.314-.158-.888.283-.95l4.898-.696L7.538.792c.197-.39.73-.39.927 0l2.184 4.327 4.898.696c.441.062.612.636.283.95l-3.522 3.356.83 4.73c.078.443-.36.79-.746.592L8 13.187l-4.389 2.256z"/></svg>',
            color: 'amber',
            items: [
              { title: 'Rate Service', path: `/${rolePrefix}/rate-services` },
            ]
          }
        }
      ];
    }

    // Default fallback (unknown role — show generic customer nav)
    return [
      { type: 'divider', title: 'Customer Portal' },
      {
        type: 'group',
        group: {
          id: 'default-dashboard',
          title: 'My Portal',
          basePath: `/${rolePrefix}/dashboard`,
          icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M0 1.5A1.5 1.5 0 0 1 1.5 0h13A1.5 1.5 0 0 1 16 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 0 14.5v-13z"/></svg>',
          color: 'indigo',
          items: [
            { title: 'My Dashboard', path: `/${rolePrefix}/dashboard/overview` },
            { title: 'Book Service', path: `/${rolePrefix}/services/book` },
            { title: 'Rate Service', path: `/${rolePrefix}/rate-services` },
          ]
        }
      }
    ];
  };

  const roleNavItems = getRoleNavigation();

  // Sync expanded sidebar group whenever the route changes (collapses previous group and expands the active one)
  useEffect(() => {
    const matchedGroup = roleNavItems.find(
      (entry): entry is Extract<NavEntry, { type: 'group' }> =>
        entry.type === 'group' &&
        (location.pathname.startsWith(entry.group.basePath) ||
          entry.group.items.some(
            (item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
          ))
    );
    if (matchedGroup) {
      setExpandedGroupId(matchedGroup.group.id);
      hasInitializedGroupRef.current = true;
    }
  }, [location.pathname, roleId, menus.length]);

  // Search filtering logic
  const filteredNavItems: NavEntry[] = searchQuery.trim()
    ? roleNavItems.reduce<NavEntry[]>((acc, entry) => {
        const q = searchQuery.toLowerCase();
        if (entry.type === 'item') {
          if (translateTitle(entry.item.title).toLowerCase().includes(q)) {
            acc.push(entry);
          }
        } else if (entry.type === 'group') {
          const matchedGroup = translateTitle(entry.group.title).toLowerCase().includes(q);
          const matchedItems = entry.group.items.filter(i => translateTitle(i.title).toLowerCase().includes(q));
          if (matchedGroup || matchedItems.length > 0) {
            acc.push({
              type: 'group',
              group: {
                ...entry.group,
                items: matchedItems.length > 0 ? matchedItems : entry.group.items
              }
            });
          }
        }
        return acc;
      }, [])
    : roleNavItems;

  return (
    <nav className="font-sans overscroll-contain flex flex-col h-full bg-white dark:bg-[#0F172A] border-r border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-200 transition-all duration-300">
      {/* Brand Header */}
      <div className={`flex flex-col gap-2.5 px-4 pt-3.5 pb-2 ${!isSidebarOpen ? 'items-center' : ''}`}>
        <Link to="/" className={`flex items-center gap-3 ${!isSidebarOpen ? 'justify-center' : ''} group`}>
          {logo ? (
            <img src={logo} alt={t('app_header.system_logo')} className="h-10 w-auto object-contain rounded-xl shadow-sm" />
          ) : (
            <div className="h-10 w-10 bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-md shadow-[#7C3AED]/30 group-hover:scale-105 transition-transform">
              S
            </div>
          )}
          {isSidebarOpen && (
            <div className="flex flex-col">
              <span className="font-heading font-black text-lg tracking-tight text-[#172033] dark:text-white leading-none">
                SMS <span className="text-[#7C3AED] dark:text-[#A78BFA] font-extrabold text-sm tracking-widest uppercase">{t('app_header.portal')}</span>
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold mt-1">
                {t('app_header.barber_management')}
              </span>
            </div>
          )}
        </Link>

        {/* Search Bar */}
        <div className={`relative w-full transition-all duration-300 ${!isSidebarOpen ? 'px-0 opacity-0 h-0 overflow-hidden' : 'opacity-100 h-9'}`}>
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-9 pr-3 py-2 text-xs border border-[#E2E8F0] dark:border-slate-700/80 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/80 text-[#172033] dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30 focus:border-[#7C3AED] dark:focus:border-[#A78BFA] transition-all"
            placeholder={t('common.search')}
          />
        </div>
      </div>

      {/* Menu List */}
      <ul className="flex flex-col space-y-0.5 pt-1 pb-4 flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-10 gap-3">
            <div className="w-8 h-8 border-4 border-slate-200 dark:border-slate-700 border-t-[#7C3AED] dark:border-t-[#A78BFA] rounded-full animate-spin"></div>
            <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">{t('common.loading')}</span>
          </div>
        ) : (
          filteredNavItems.map((entry, index) => {
            if (entry.type === 'divider') {
              return <SectionDivider key={`divider-${index}`} title={translateTitle(entry.title)} isSidebarOpen={isSidebarOpen} />;
            }
            if (entry.type === 'item') {
              return (
                <NavItem
                  key={entry.item.path}
                  to={entry.item.path}
                  title={translateTitle(entry.item.title)}
                  icon={entry.item.icon}
                  isSidebarOpen={isSidebarOpen}
                  onItemClick={onItemClick}
                />
              );
            }
            if (entry.type === 'group') {
              return (
                <SidebarDropdown
                  key={entry.group.id}
                  id={entry.group.id}
                  title={translateTitle(entry.group.title)}
                  icon={entry.group.icon}
                  basePath={entry.group.basePath}
                  items={entry.group.items}
                  isSidebarOpen={isSidebarOpen}
                  isOpen={expandedGroupId === entry.group.id}
                  pathname={location.pathname}
                  onToggle={handleToggleGroup}
                  onCollapsedClick={handleCollapsedGroupClick}
                >
                  {entry.group.items.map((subItem) => (
                    <DropdownItem
                      key={subItem.path}
                      title={translateTitle(subItem.title)}
                      to={subItem.path}
                      onItemClick={onItemClick}
                    />
                  ))}
                </SidebarDropdown>
              );
            }
            return null;
          })
        )}
      </ul>

      {/* Bottom Footer: User Info & Collapse Toggle */}
      <div className="mt-auto border-t border-[#E2E8F0] dark:border-slate-800/80 p-3 space-y-2">
        <div className={`w-full flex items-center gap-2.5 p-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/80 border border-[#E2E8F0] dark:border-slate-800 ${!isSidebarOpen ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] border border-[#A78BFA]/30 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          {isSidebarOpen && (
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-[#172033] dark:text-slate-100 truncate">
                {user?.name || user?.user_name || 'Staff User'}
              </span>
              <span className="text-[10px] text-[#7C3AED] dark:text-[#A78BFA] font-semibold uppercase tracking-wider truncate">
                {roleName}
              </span>
            </div>
          )}
        </div>

        {/* Sidebar Collapse Toggle */}
        <button
          onClick={toggleSidebar}
          className={`w-full flex items-center gap-2 p-1.5 rounded-xl transition-all duration-300 text-slate-500 dark:text-slate-400 hover:text-[#7C3AED] dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 ${!isSidebarOpen ? 'justify-center' : ''}`}
          title={isSidebarOpen ? t('app_header.collapse_sidebar') : t('app_header.expand_sidebar')}
        >
          <div className="flex items-center justify-center w-6 h-6 rounded-lg text-slate-500 dark:text-slate-400">
            <svg className={`w-4 h-4 transition-transform duration-300 ${!isSidebarOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </div>
          {isSidebarOpen && (
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {t('app_header.collapse_sidebar')}
            </span>
          )}
        </button>
      </div>
    </nav>
  );
};

export default VerticalNavbar;
