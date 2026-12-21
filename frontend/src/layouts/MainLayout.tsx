import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import EnhancedTopNavbar from '../components/nav/EnhancedTopNavbar';
import VerticalNavbar from '../components/nav/VerticalNavbar';
import Footer from '../components/Footer';
import { useAuth } from '../components/Auth/AuthContext';
import { initializeTheme } from '../services/themeService';

interface MainLayoutProps {
  children: React.ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Effective state for sidebar expansion
  const isExpanded = isSidebarOpen || (isHovered && !isMobile);

  // Handle responsive sidebar behavior
  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      if (width < 1024) { // lg breakpoint
        setIsMobile(true);
        setIsSidebarOpen(false);
      } else {
        setIsMobile(false);
        setIsSidebarOpen(true);
      }
    };

    // Initial check
    handleResize();

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Auto-close sidebar on mobile whenever the route changes
  useEffect(() => {
    if (isMobile) {
      setIsSidebarOpen(false);
    }
  }, [location.pathname, isMobile]);

  // Initialize theme on mount
  useEffect(() => {
    initializeTheme(isAuthenticated);
  }, [isAuthenticated]);

  const toggleSidebar = () => {
    setIsSidebarOpen(prev => !prev);
  };

  const closeMobileSidebar = () => {
    if (isMobile) {
      setIsSidebarOpen(false);
    }
  };

  return (
    <div className="flex h-[100dvh] min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Mobile Backdrop Overlay */}
      {isMobile && isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[60] transition-opacity duration-300"
          onClick={() => setIsSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Component */}
      <aside
        onMouseEnter={() => !isSidebarOpen && !isMobile && setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`
          flex-shrink-0 transition-all duration-300 ease-in-out
          bg-gradient-to-b from-emerald-900 via-emerald-950 to-teal-950 dark:from-emerald-950 dark:via-[#05241b] dark:to-slate-950 border-r border-emerald-800/60 dark:border-emerald-900/60
          ${isMobile
            ? (isSidebarOpen 
                ? 'fixed inset-y-0 left-0 shadow-2xl w-[280px] max-w-[85vw] z-[70] translate-x-0' 
                : 'fixed inset-y-0 left-0 w-[280px] max-w-[85vw] z-[70] -translate-x-full pointer-events-none')
            : (isExpanded ? 'w-64 z-30' : 'w-20 z-30')
          }
        `}
      >
        <div className="h-full overflow-y-auto overflow-x-hidden [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
          <VerticalNavbar 
            isSidebarOpen={isMobile ? isSidebarOpen : isExpanded} 
            toggleSidebar={toggleSidebar}
            onItemClick={closeMobileSidebar}
          />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 h-full min-w-0 overflow-hidden relative">
        {/* Top Navbar */}
        <header className="flex-shrink-0 sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-sm border-b border-slate-200/80 dark:border-slate-800">
          <EnhancedTopNavbar toggleSidebar={toggleSidebar} isSidebarOpen={isSidebarOpen} />
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-5 md:p-6 lg:p-8 scroll-smooth relative bg-mesh">
          <div className="animate-fade-in min-h-[calc(100%-80px)] w-full min-w-0 max-w-full">
            {children}
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;