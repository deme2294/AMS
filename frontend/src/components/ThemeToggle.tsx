import React, { useEffect, useState } from 'react';
import { 
  SunIcon, 
  MoonIcon, 
  ComputerDesktopIcon,
  CheckIcon 
} from '@heroicons/react/24/outline';
import { 
  getCurrentTheme, 
  applyTheme, 
  saveUserThemeSettings, 
  ThemeSettings 
} from '../services/themeService';
import { useAuth } from './Auth/AuthContext';
import { useTranslation } from 'react-i18next';

interface ThemeToggleProps {
  variant?: 'segmented' | 'dropdown' | 'icon-button';
  className?: string;
  showLabels?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ 
  variant = 'segmented', 
  className = '',
  showLabels = false
}) => {
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();
  const [theme, setTheme] = useState<ThemeSettings>(getCurrentTheme());
  const [isOpen, setIsOpen] = useState(false);
  const [effectiveTheme, setEffectiveTheme] = useState<'light' | 'dark'>('dark');

  // Sync state on mount and on external theme updates
  useEffect(() => {
    const syncTheme = () => {
      const current = getCurrentTheme();
      setTheme(current);
      const isDark = current.themeMode === 'dark' || 
        (current.themeMode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      setEffectiveTheme(isDark ? 'dark' : 'light');
    };

    syncTheme();

    window.addEventListener('ams-theme-change', syncTheme);
    window.addEventListener('storage', syncTheme);

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      const current = getCurrentTheme();
      if (current.themeMode === 'system') {
        applyTheme(current);
        syncTheme();
      }
    };
    mediaQuery.addEventListener('change', handleSystemChange);

    return () => {
      window.removeEventListener('ams-theme-change', syncTheme);
      window.removeEventListener('storage', syncTheme);
      mediaQuery.removeEventListener('change', handleSystemChange);
    };
  }, []);

  const handleSelectMode = async (mode: 'light' | 'dark' | 'system') => {
    const updated: ThemeSettings = { ...theme, themeMode: mode };
    setTheme(updated);
    applyTheme(updated);
    setIsOpen(false);
    // Only attempt backend sync if user is logged in
    if (isAuthenticated) {
      try {
        await saveUserThemeSettings(updated);
      } catch {
        // Non-critical background sync
      }
    }
  };

  const currentMode = theme.themeMode || 'system';

  // Single-button Light <-> Dark toggle
  if (variant === 'segmented') {
    const isDark = effectiveTheme === 'dark';
    const nextMode = isDark ? 'light' : 'dark';
    return (
      <button
        type="button"
        onClick={() => handleSelectMode(nextMode)}
        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border border-[#E5E7EB] dark:border-[#1E3A2F] bg-white dark:bg-[#14251D] text-[#1F2937] dark:text-[#F8FAFC] hover:bg-[#ECFDF5] dark:hover:bg-emerald-950/50 hover:border-[#047857] dark:hover:border-[#D4AF37]/50 shadow-sm transition-all duration-200 active:scale-95 shrink-0 whitespace-nowrap ${className}`}
        title={isDark ? t('app_header.switch_to_light') : t('app_header.switch_to_dark')}
        aria-label={isDark ? t('app_header.switch_to_light') : t('app_header.switch_to_dark')}
        aria-pressed={isDark}
      >
        {isDark ? (
          <SunIcon className="w-4 h-4 text-[#D4AF37] shrink-0" />
        ) : (
          <MoonIcon className="w-4 h-4 text-[#047857] shrink-0" />
        )}
        {showLabels ? (
          <span className="whitespace-nowrap">
            {isDark ? t('app_header.light') : t('app_header.dark')}
          </span>
        ) : (
          <span className="hidden xl:inline whitespace-nowrap">
            {isDark ? t('app_header.light') : t('app_header.dark')}
          </span>
        )}
      </button>
    );
  }

  // Dropdown or Icon Button variant
  return (
    <div className={`relative inline-block text-left ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="p-2.5 rounded-2xl text-slate-700 dark:text-slate-300 bg-white/95 dark:bg-slate-900/90 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300/80 dark:border-slate-800 shadow-sm backdrop-blur-xl transition-all duration-200 active:scale-95 flex items-center gap-2"
        title={t('app_header.theme_mode_switcher')}
        aria-label={t('app_header.theme_mode_switcher')}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        {effectiveTheme === 'dark' ? (
          <MoonIcon className="w-4 h-4 text-indigo-400 filter drop-shadow-[0_0_4px_rgba(129,140,248,0.5)]" />
        ) : (
          <SunIcon className="w-4 h-4 text-amber-500 filter drop-shadow-[0_0_4px_rgba(245,158,11,0.4)]" />
        )}
        {showLabels && (
          <span className="text-xs font-bold capitalize">{t(`app_header.theme_modes.${currentMode}`)}</span>
        )}
      </button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)} 
          />
          <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xl z-50 p-2 animate-fade-in text-slate-800 dark:text-slate-200">
            <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800/80 mb-1.5">
              {t('common.appearance')}
            </div>

            <button
              onClick={() => handleSelectMode('light')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                currentMode === 'light'
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/40 shadow-sm'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-500">
                  <SunIcon className="w-4 h-4" />
                </div>
                <span>{t('app_header.light')}</span>
              </div>
              {currentMode === 'light' && <CheckIcon className="w-4 h-4 text-amber-600" />}
            </button>

            <button
              onClick={() => handleSelectMode('dark')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                currentMode === 'dark'
                  ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/40 shadow-sm'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <MoonIcon className="w-4 h-4" />
                </div>
                <span>{t('app_header.dark')}</span>
              </div>
              {currentMode === 'dark' && <CheckIcon className="w-4 h-4 text-indigo-400" />}
            </button>

            <button
              onClick={() => handleSelectMode('system')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                currentMode === 'system'
                  ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/40 shadow-sm'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-500 dark:text-blue-400">
                  <ComputerDesktopIcon className="w-4 h-4" />
                </div>
                <span>{t('app_header.theme_modes.system')}</span>
              </div>
              {currentMode === 'system' && <CheckIcon className="w-4 h-4 text-blue-500" />}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default ThemeToggle;
