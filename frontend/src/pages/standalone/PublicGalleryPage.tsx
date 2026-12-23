import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaChevronLeft,
  FaChevronRight,
  FaTimes,
  FaExpand,
  FaCalendarAlt,
} from 'react-icons/fa';
import {
  galleryApi,
  GalleryItem,
  DEFAULT_GALLERY_ITEMS,
  resolveGalleryImageUrl,
} from '../../services/galleryService';

const HERO_FALLBACK =
  'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1600&q=80';

const PublicGalleryPage: React.FC = () => {
  const [items, setItems] = useState<GalleryItem[]>(DEFAULT_GALLERY_ITEMS);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    document.title = 'Gallery | Salon Management System';
    let mounted = true;
    galleryApi
      .getPublic()
      .then((res) => {
        if (mounted && res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setItems(res.data);
        }
      })
      .catch(() => {
        // Keep default sample items on network error
      });
    return () => {
      mounted = false;
    };
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((i) => i.category).filter(Boolean)));
    return ['All', ...unique];
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return items;
    return items.filter((i) => i.category === selectedCategory);
  }, [items, selectedCategory]);

  const heroImage = items[0]?.image_url
    ? resolveGalleryImageUrl(items[0].image_url)
    : HERO_FALLBACK;

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIdx === null) return;
    setLightboxIdx((lightboxIdx - 1 + filteredItems.length) % filteredItems.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIdx === null) return;
    setLightboxIdx((lightboxIdx + 1) % filteredItems.length);
  };

  return (
    <div className="space-y-10 sm:space-y-12 pb-10">
      {/* 1. HERO BANNER (matching reference screenshot) */}
      <section className="relative overflow-hidden rounded-3xl min-h-[260px] sm:min-h-[340px] flex flex-col justify-between p-6 sm:p-10 text-white shadow-2xl border border-[#047857]/30">
        <motion.img
          src={heroImage}
          alt="Salon Gallery"
          initial={{ scale: 1.06 }}
          animate={{ scale: 1 }}
          transition={{ duration: 5, ease: 'easeOut' }}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#022C22]/85 via-[#064E3B]/65 to-black/45" />

        {/* Top Row: GALLERY label + BOOK NOW button */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <span className="text-xs sm:text-sm font-black uppercase tracking-[0.22em] text-emerald-100">
            GALLERY
          </span>
          <Link
            to="/services"
            className="px-5 py-2.5 rounded-full bg-white hover:bg-[#F5E6B3] text-[#022C22] font-extrabold text-xs uppercase tracking-wider shadow-lg inline-flex items-center gap-2 decoration-none transition-all"
          >
            <FaCalendarAlt className="text-[11px]" /> BOOK NOW
          </Link>
        </div>

        {/* Bottom Quote */}
        <div className="relative z-10 max-w-xl pt-12">
          <h1 className="text-2xl sm:text-4xl font-heading font-black tracking-tight mb-2">
            Crafted Beauty &amp; Spa Moments
          </h1>
          <p className="text-sm sm:text-base italic text-emerald-100/90 m-0">
            “Precision, artistry &amp; confidence in every strand.”
          </p>
        </div>
      </section>

      {/* 2. CATEGORY FILTER PILLS */}
      {categories.length > 2 && (
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                  active
                    ? 'bg-[#047857] text-white shadow-md shadow-[#047857]/25'
                    : 'bg-white dark:bg-[#14251D] text-slate-600 dark:text-slate-300 border border-[#E5E7EB] dark:border-[#1E3A2F] hover:border-[#047857]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {/* 3. BENTO + EDITORIAL GALLERY GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 auto-rows-[250px] sm:auto-rows-[270px]">
        {filteredItems.map((item, idx) => {
          const isTall = item.layout_size === 'featured_tall';
          const isWide = item.layout_size === 'trend_wide';
          const spanClasses = isTall
            ? 'md:col-span-2 md:row-span-2'
            : isWide
            ? 'md:col-span-2'
            : '';

          return (
            <motion.div
              key={item.id || idx}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              whileHover={{ y: -4 }}
              onClick={() => setLightboxIdx(idx)}
              className={`group relative rounded-3xl overflow-hidden shadow-md hover:shadow-2xl border border-slate-200/80 dark:border-[#1E3A2F] bg-slate-100 dark:bg-slate-900 cursor-pointer ${spanClasses}`}
            >
              <img
                src={resolveGalleryImageUrl(item.image_url)}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

              {/* Top Left Badge (e.g. TREND pill or Category) */}
              {item.badge_label ? (
                <span className="absolute top-4 left-4 px-3.5 py-1 rounded-full bg-white/25 backdrop-blur-md border border-white/40 text-white text-[10px] font-extrabold uppercase tracking-widest shadow-sm">
                  {item.badge_label}
                </span>
              ) : (
                <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/90 dark:bg-slate-900/90 text-[#064E3B] dark:text-emerald-300 text-[10px] font-bold uppercase tracking-wider shadow-sm">
                  {item.category}
                </span>
              )}

              {/* Expand Icon */}
              <span className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
                <FaExpand className="text-xs" />
              </span>

              {/* Bottom Title & Explore CTA */}
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 text-white">
                {item.badge_label && (
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-200 mb-1">
                    <span className="w-4 h-[1px] bg-emerald-300 inline-block" />
                    <span>{item.badge_label}</span>
                  </div>
                )}
                <h3 className="text-lg sm:text-xl font-heading font-bold leading-snug mb-1">
                  {item.title}
                </h3>
                {item.badge_label ? (
                  <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-white/90 border-b border-white/50 pb-0.5 mt-1 group-hover:text-[#F5E6B3] group-hover:border-[#F5E6B3] transition-colors">
                    EXPLORE &rarr;
                  </span>
                ) : (
                  item.caption && (
                    <p className="text-xs text-slate-200/90 line-clamp-2 m-0">
                      {item.caption}
                    </p>
                  )
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* 4. INTERACTIVE LIGHTBOX MODAL */}
      <AnimatePresence>
        {lightboxIdx !== null && filteredItems[lightboxIdx] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-white dark:bg-[#14251D] rounded-3xl overflow-hidden shadow-2xl border border-white/10"
            >
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                aria-label="Close preview"
                className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors"
              >
                <FaTimes />
              </button>

              {filteredItems.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous photo"
                    className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-[#047857] text-white flex items-center justify-center transition-colors"
                  >
                    <FaChevronLeft />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next photo"
                    className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-[#047857] text-white flex items-center justify-center transition-colors"
                  >
                    <FaChevronRight />
                  </button>
                </>
              )}

              <div className="max-h-[70vh] bg-black flex items-center justify-center overflow-hidden">
                <img
                  src={resolveGalleryImageUrl(filteredItems[lightboxIdx].image_url)}
                  alt={filteredItems[lightboxIdx].title}
                  className="max-h-[70vh] w-auto object-contain"
                />
              </div>

              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#047857] dark:text-emerald-400">
                    {filteredItems[lightboxIdx].category}
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white m-0">
                    {filteredItems[lightboxIdx].title}
                  </h3>
                  {filteredItems[lightboxIdx].caption && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">
                      {filteredItems[lightboxIdx].caption}
                    </p>
                  )}
                </div>
                <Link
                  to="/services"
                  className="px-5 py-2.5 rounded-xl bg-[#047857] hover:bg-[#064E3B] text-white text-xs font-bold uppercase tracking-wider decoration-none shrink-0 text-center"
                >
                  Book This Look
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PublicGalleryPage;
