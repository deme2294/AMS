import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  FaChevronLeft,
  FaChevronRight,
  FaTrophy,
  FaCalendarAlt,
  FaCut,
  FaPause,
  FaPlay,
} from 'react-icons/fa';
import { HiSparkles } from 'react-icons/hi2';
import {
  aboutUsApi,
  AboutUsContent,
  DEFAULT_ABOUT_US,
  resolveAboutImageUrl,
} from '../../services/aboutUsService';

const PublicAboutUsPage: React.FC = () => {
  const [content, setContent] = useState<AboutUsContent>(DEFAULT_ABOUT_US);
  const [loading, setLoading] = useState(false);
  const [spaceIndex, setSpaceIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    document.title = 'About Us | Salon Management System';
    let mounted = true;
    aboutUsApi
      .getPublic()
      .then((res) => {
        if (mounted && res?.success && res.data) {
          setContent(res.data);
        }
      })
      .catch((err) => {
        console.warn('Using default About Us content:', err);
        if (mounted) setContent(DEFAULT_ABOUT_US);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const spaceImages = content?.our_space?.images?.filter(Boolean) || [];

  // Auto-advance animated carousel for "Our Space"
  useEffect(() => {
    if (!isAutoPlaying || isHovered || spaceImages.length <= 1) return;
    const timer = setInterval(() => {
      setSpaceIndex((prev) => (prev + 1) % spaceImages.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [isAutoPlaying, isHovered, spaceImages.length]);

  const handlePrevSpace = () => {
    if (spaceImages.length === 0) return;
    setSpaceIndex((prev) => (prev - 1 + spaceImages.length) % spaceImages.length);
  };

  const handleNextSpace = () => {
    if (spaceImages.length === 0) return;
    setSpaceIndex((prev) => (prev + 1) % spaceImages.length);
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-[#047857] border-t-transparent animate-spin mb-4" />
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          Loading our story...
        </p>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="py-20 text-center">
        <FaCut className="text-4xl text-[#047857] mx-auto mb-3" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          About Us content is currently unavailable
        </h2>
      </div>
    );
  }

  return (
    <div className="space-y-16 sm:space-y-20 pb-8">
        {/* 1. HERO SECTION: Excellence as a New Standard */}
        <section className="relative overflow-hidden rounded-3xl bg-[#FAFBF9] dark:bg-[#0B1713] border border-[#E5E7EB] dark:border-[#1E3A2F] p-6 sm:p-10 lg:p-12 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mb-8 sm:mb-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-7"
            >
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-heading font-black text-[#064E3B] dark:text-white leading-tight tracking-tight">
                {content.hero.title_prefix}
                <br />
                <span className="italic font-semibold text-[#047857] dark:text-[#10B981]">
                  {content.hero.title_accent}
                </span>
              </h1>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-5 lg:pl-6 border-l-2 border-[#D4AF37]/60"
            >
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed m-0">
                {content.hero.intro_note}
              </p>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-6"
            >
              <div className="relative rounded-3xl overflow-hidden shadow-xl border border-slate-200/80 dark:border-[#1E3A2F] group aspect-[4/3] bg-slate-100 dark:bg-slate-900">
                <img
                  src={resolveAboutImageUrl(content.hero.hero_image)}
                  alt="Salon Management System Sanctuary"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#022C22]/40 via-transparent to-transparent pointer-events-none" />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, delay: 0.15 }}
              className="lg:col-span-6 space-y-5"
            >
              <p className="text-lg sm:text-xl font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                {content.hero.lead_paragraph}
              </p>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {content.hero.body_paragraph}
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to="/services"
                  className="px-6 py-3 rounded-xl bg-[#047857] hover:bg-[#064E3B] text-white font-bold text-sm shadow-md shadow-[#047857]/20 inline-flex items-center gap-2 decoration-none transition-all"
                >
                  <FaCalendarAlt /> Explore Services & Book
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 2. OUR CORE VALUES */}
        <section className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-4xl font-heading font-black text-[#064E3B] dark:text-white">
              Our Core Values
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              At Salon Management System, our philosophy is that beauty & self-care are crafted with intention. We are guided by these foundational beliefs:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {content.core_values.map((val, idx) => (
              <motion.div
                key={val.id || idx}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: idx * 0.06 }}
                className="bg-white dark:bg-[#14251D] rounded-2xl p-6 border border-[#E5E7EB] dark:border-[#1E3A2F] shadow-sm hover:shadow-md hover:border-[#047857]/40 transition-all"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${
                    val.highlighted
                      ? 'bg-[#064E3B] text-white shadow-sm'
                      : 'bg-[#ECFDF5] dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-300'
                  }`}
                >
                  <HiSparkles className="text-lg" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                  {val.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed m-0">
                  {val.description}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* 3. OUR JOURNEY TIMELINE */}
        <section className="space-y-10">
          <div>
            <h2 className="text-2xl sm:text-4xl font-heading font-black text-[#064E3B] dark:text-white">
              Our Journey
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Milestones that shaped our story
            </p>
          </div>

          <div className="relative space-y-12 pl-6 sm:pl-10 border-l-2 border-[#D1FAE5] dark:border-[#1E3A2F]">
            {content.journey_milestones.map((ms, idx) => (
              <motion.div
                key={ms.id || idx}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45 }}
                className="relative grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start"
              >
                {/* Timeline dot */}
                <span className="absolute -left-[31px] sm:-left-[47px] top-2 w-3.5 h-3.5 rounded-full bg-[#047857] ring-4 ring-[#ECFDF5] dark:ring-[#0B1713]" />

                <div className="lg:col-span-3">
                  <span className="text-3xl sm:text-4xl font-heading font-black text-slate-400 dark:text-slate-500">
                    {ms.year}
                  </span>
                </div>

                <div className="lg:col-span-9 space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-[#047857] dark:text-emerald-400">
                      {ms.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {ms.description}
                    </p>
                  </div>

                  {ms.images && ms.images.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {ms.images.filter(Boolean).map((imgUrl, imgIdx) => (
                        <motion.div
                          key={imgIdx}
                          whileHover={{ y: -4, scale: 1.01 }}
                          transition={{ duration: 0.25 }}
                          className="rounded-2xl overflow-hidden shadow-md border border-slate-200/80 dark:border-[#1E3A2F] aspect-[16/10] bg-slate-100 dark:bg-slate-900"
                        >
                          <img
                            src={resolveAboutImageUrl(imgUrl)}
                            alt={`${ms.title} ${imgIdx + 1}`}
                            className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                          />
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* 4. OUR SPACE (ANIMATED / MOVABLE IMAGE CAROUSEL) */}
        <section className="bg-white dark:bg-[#14251D] rounded-3xl p-6 sm:p-10 border border-[#E5E7EB] dark:border-[#1E3A2F] shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-2xl sm:text-4xl font-heading font-black text-[#064E3B] dark:text-white">
                {content.our_space.title}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {content.our_space.paragraph_1}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                {content.our_space.paragraph_2}
              </p>

              {spaceImages.length > 1 && (
                <div className="flex items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handlePrevSpace}
                    aria-label="Previous space photo"
                    className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-[#047857] hover:text-white hover:border-[#047857] flex items-center justify-center transition-colors"
                  >
                    <FaChevronLeft className="text-xs" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSpace}
                    aria-label="Next space photo"
                    className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-[#047857] hover:text-white hover:border-[#047857] flex items-center justify-center transition-colors"
                  >
                    <FaChevronRight className="text-xs" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAutoPlaying((p) => !p)}
                    aria-label={isAutoPlaying ? 'Pause slideshow' : 'Play slideshow'}
                    className="px-3 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#047857] inline-flex items-center gap-1.5 transition-colors"
                  >
                    {isAutoPlaying ? <FaPause className="text-[10px]" /> : <FaPlay className="text-[10px]" />}
                    <span>{isAutoPlaying ? 'Auto' : 'Paused'}</span>
                  </button>
                </div>
              )}
            </div>

            <div
              className="lg:col-span-7"
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
            >
              <div className="relative rounded-3xl overflow-hidden shadow-xl border border-slate-200/80 dark:border-[#1E3A2F] aspect-[4/3] bg-slate-100 dark:bg-slate-900">
                {spaceImages.length > 0 && (
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={spaceImages[spaceIndex]}
                      src={resolveAboutImageUrl(spaceImages[spaceIndex])}
                      alt={`Salon Space ${spaceIndex + 1}`}
                      initial={{ opacity: 0, x: 40, scale: 1.03 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -40 }}
                      transition={{ duration: 0.45, ease: 'easeInOut' }}
                      className="w-full h-full object-cover"
                    />
                  </AnimatePresence>
                )}

                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />

                {/* Interactive Dot Indicators */}
                {spaceImages.length > 1 && (
                  <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-2 z-10">
                    {spaceImages.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSpaceIndex(i)}
                        aria-label={`View slide ${i + 1}`}
                        className={`h-2 rounded-full transition-all duration-300 ${
                          i === spaceIndex
                            ? 'w-7 bg-white shadow-sm'
                            : 'w-2 bg-white/50 hover:bg-white/80'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 5. AWARDS & RECOGNITION */}
        <section className="rounded-3xl bg-[#FAFBF9] dark:bg-[#0B1713] border border-[#E5E7EB] dark:border-[#1E3A2F] py-12 px-6 sm:px-10 text-center space-y-10">
          <h2 className="text-2xl sm:text-4xl font-heading font-black text-[#064E3B] dark:text-white">
            Awards &amp; Recognition
          </h2>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 max-w-5xl mx-auto">
            {content.awards.map((award, idx) => (
              <motion.div
                key={award.id || idx}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: idx * 0.08 }}
                className="flex flex-col items-center space-y-3"
              >
                <div className="w-16 h-16 rounded-full bg-white dark:bg-[#14251D] border border-slate-200 dark:border-[#1E3A2F] shadow-sm flex items-center justify-center text-[#D4AF37]">
                  <FaTrophy className="text-2xl" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white m-0">
                    {award.title}
                  </h4>
                  <p className="text-xs font-semibold text-slate-400 mt-1 mb-0">
                    {award.year}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      </div>
  );
};

export default PublicAboutUsPage;
