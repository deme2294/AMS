import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FaGlobe, FaCheck } from 'react-icons/fa';

const languages = [
  { code: 'en', shortName: 'EN', name: 'English' },
  { code: 'am', shortName: 'አማ', name: 'አማርኛ' },
  { code: 'om', shortName: 'OM', name: 'Afaan Oromoo' },
  { code: 'ti', shortName: 'ትግ', name: 'ትግርኛ' },
] as const;

const LanguageSwitcher: React.FC = () => {
  const { i18n, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeLanguage = (i18n.resolvedLanguage || i18n.language).split('-')[0];
  const selectedLanguage = languages.find(({ code }) => code === activeLanguage) || languages[0];

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-700 shadow-sm transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        aria-label={t('common.language', 'Language')}
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <FaGlobe aria-hidden="true" />
        <span>{selectedLanguage.shortName}</span>
      </button>
      {isOpen && (
        <div
          className="absolute right-0 z-[100] mt-2 w-44 max-w-[calc(100vw-16px)] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-slate-800"
          role="menu"
          aria-label={t('common.language', 'Language')}
        >
          {languages.map(({ code, name }) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                void i18n.changeLanguage(code);
                setIsOpen(false);
              }}
              className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
              role="menuitemradio"
              aria-checked={activeLanguage === code}
            >
              <span>{name}</span>
              {activeLanguage === code && <FaCheck className="text-indigo-600 dark:text-indigo-400" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
