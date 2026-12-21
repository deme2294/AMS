import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BookOpenIcon,
  SparklesIcon,
  CalendarIcon,
  UserIcon,
  TagIcon,
  ArrowRightIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';
import { getPublicBlogPosts, BlogPost } from '../../services/apiService';

const PublicBlogPage: React.FC = () => {
  const { t } = useTranslation();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // SEO Meta Title update
    document.title = t('blog_page.document_title');
    loadPosts();
  }, [selectedCategory, t]);

  const loadPosts = async () => {
    try {
      setLoading(true);
      const res = await getPublicBlogPosts({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchQuery || undefined
      });
      if (res.success && res.posts) {
        setPosts(res.posts);
      }
    } catch (err) {
      console.warn('[BLOG] Error loading public posts:', err);
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { value: 'all', label: t('blog_page.all_articles') },
    { value: 'Hair Care & Styling', label: t('blog_page.categories.hair_care_styling') },
    { value: 'Trends & Grooming', label: t('blog_page.categories.trends_grooming') },
    { value: 'Hair & Scalp Health', label: t('blog_page.categories.hair_scalp_health') },
    { value: 'Beard Care', label: t('blog_page.categories.beard_care') },
  ];

  const getCategoryLabel = (category?: string) => {
    if (!category) return t('blog_page.categories.default');
    const match = categories.find((c) => c.value === category);
    return match ? match.label : category;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-200">
      {/* Hero Banner */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-[#ECFDF5] dark:bg-violet-950/70 text-[#047857] dark:text-violet-300 border border-[#A7F3D0] dark:border-violet-800/60 inline-block shadow-sm">
          {t('blog_page.badge')}
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
          {t('blog_page.title')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {t('blog_page.subtitle')}
        </p>
      </div>

      {/* Category Pills & Search */}
      <div className="section-violet flex flex-col sm:flex-row items-center justify-between gap-4 p-3 rounded-2xl">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto p-1">
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setSelectedCategory(cat.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize whitespace-nowrap transition-all ${
                selectedCategory === cat.value
                  ? 'bg-gradient-to-r from-[#047857] to-[#059669] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder={t('blog_page.search_placeholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadPosts()}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#10B981]/40"
          />
          <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div className="text-center py-16 text-xs text-slate-400">{t('blog_page.loading')}</div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16 text-xs text-slate-400">{t('blog_page.empty')}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((post) => (
            <article
              key={post.id}
              className="section-violet rounded-3xl shadow-md hover:shadow-xl hover:border-[#10B981] dark:hover:border-[#047857] transition-all flex flex-col justify-between overflow-hidden group"
            >
              <div className="p-6 space-y-3">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-bold text-[#047857] dark:text-[#10B981] uppercase tracking-wider">
                    {getCategoryLabel(post.category)}
                  </span>
                  <span>{new Date(post.created_at).toLocaleDateString()}</span>
                </div>

                <Link to={`/blog/${post.slug}`}>
                  <h2 className="text-lg font-black text-slate-900 dark:text-white group-hover:text-[#047857] dark:group-hover:text-[#10B981] transition-colors line-clamp-2">
                    {post.title}
                  </h2>
                </Link>

                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                  {post.summary}
                </p>
              </div>

              <div className="p-6 pt-0 border-t border-slate-100 dark:border-slate-800 mt-4 flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400">
                  {t('blog_page.by_author', { author: post.author_name })}
                </span>
                <Link
                  to={`/blog/${post.slug}`}
                  className="text-xs font-black text-[#047857] dark:text-[#10B981] flex items-center gap-1 group-hover:translate-x-1 transition-transform"
                >
                  <span>{t('blog_page.read_article')}</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Booking CTA Banner */}
      <div className="p-8 rounded-3xl bg-gradient-to-r from-emerald-800 via-emerald-900 to-teal-900 text-white shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-6 border border-emerald-500/20">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">{t('blog_page.cta_badge')}</span>
          <h3 className="text-2xl font-black mt-1">{t('blog_page.cta_title')}</h3>
          <p className="text-xs text-emerald-100/90 mt-1">
            {t('blog_page.cta_subtitle')}
          </p>
        </div>
        <Link
          to="/services"
          className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/30 whitespace-nowrap active:scale-95 transition-all"
        >
          {t('blog_page.cta_button')}
        </Link>
      </div>
    </div>
  );
};

export default PublicBlogPage;
