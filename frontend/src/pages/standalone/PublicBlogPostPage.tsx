import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeftIcon,
  CalendarIcon,
  UserIcon,
  TagIcon,
  ShareIcon,
  ClockIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';
import { getPublicPostBySlug, BlogPost } from '../../services/apiService';

const PublicBlogPostPage: React.FC = () => {
  const { t } = useTranslation();
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (slug) {
      loadPost(slug);
    }
  }, [slug]);

  const loadPost = async (postSlug: string) => {
    try {
      setLoading(true);
      const res = await getPublicPostBySlug(postSlug);
      if (res.success && res.post) {
        setPost(res.post);
        // SEO Dynamic Headers
        document.title = `${res.post.seo_meta_title || res.post.title} | Salon Management System`;
      }
    } catch (err) {
      console.warn('[BLOG] Error fetching article:', err);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryLabel = (category?: string) => {
    switch (category) {
      case 'Hair Care & Styling':
        return t('blog_page.categories.hair_care_styling');
      case 'Trends & Grooming':
        return t('blog_page.categories.trends_grooming');
      case 'Hair & Scalp Health':
        return t('blog_page.categories.hair_scalp_health');
      case 'Beard Care':
        return t('blog_page.categories.beard_care');
      default:
        return category || t('blog_page.categories.default');
    }
  };

  if (loading) {
    return <div className="max-w-3xl mx-auto py-20 text-center text-xs text-slate-400">{t('blog_page.post.loading')}</div>;
  }

  if (!post) {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t('blog_page.post.not_found_title')}</h2>
        <p className="text-xs text-slate-500">{t('blog_page.post.not_found_description')}</p>
        <Link to="/blog" className="btn-modern-primary text-xs py-2 px-4 inline-block">{t('blog_page.post.return_to_blog')}</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-200">
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-[#7C3AED] dark:hover:text-[#10B981] transition-colors"
      >
        <ArrowLeftIcon className="w-4 h-4" />
        <span>{t('blog_page.post.back_to_articles')}</span>
      </button>

      {/* Article Header */}
      <header className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-[#F5F3FF] dark:bg-[#4C1D95]/70 text-[#7C3AED] dark:text-[#10B981] border border-[#DDD6FE] dark:border-[#4C1D95]/60">
            {getCategoryLabel(post.category)}
          </span>
          <span className="text-xs text-slate-400">•</span>
          <span className="text-xs text-slate-500 font-medium">{new Date(post.created_at).toLocaleDateString()}</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
          {post.title}
        </h1>

        <div className="flex items-center gap-3 pt-2 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold flex items-center justify-center text-xs">
            {post.author_name.charAt(0)}
          </div>
          <div>
            <div className="font-bold text-slate-900 dark:text-white">{t('blog_page.post.written_by', { author: post.author_name })}</div>
            <div className="text-[10px] text-slate-400">{t('blog_page.post.author_meta')}</div>
          </div>
        </div>
      </header>

      {/* Summary Lead */}
      {post.summary && (
        <p className="text-base sm:text-lg text-slate-700 dark:text-slate-200 font-medium italic border-l-4 border-indigo-600 pl-4 py-1 leading-relaxed">
          {post.summary}
        </p>
      )}

      {/* Article Content */}
      <div className="prose dark:prose-invert max-w-none text-slate-800 dark:text-slate-200 text-sm sm:text-base leading-relaxed space-y-4">
        {post.content.split('\n\n').map((paragraph, idx) => (
          <p key={idx}>{paragraph}</p>
        ))}
      </div>

      {/* Tags */}
      {post.tags && (
        <div className="flex items-center gap-2 flex-wrap pt-4 border-t border-slate-100 dark:border-slate-800">
          <TagIcon className="w-4 h-4 text-slate-400" />
          {post.tags.split(',').map(tag => (
            <span
              key={tag}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
            >
              #{tag.trim()}
            </span>
          ))}
        </div>
      )}

      {/* Bottom Booking Banner */}
      <div className="p-8 rounded-3xl bg-slate-900 text-white shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-6 border border-slate-800">
        <div>
          <h3 className="text-xl font-black">{t('blog_page.post.bottom_cta_title')}</h3>
          <p className="text-xs text-slate-400 mt-1">{t('blog_page.post.bottom_cta_subtitle')}</p>
        </div>
        <Link
          to="/services"
          className="px-6 py-3 rounded-2xl bg-[#7C3AED] hover:bg-[#4C1D95] font-bold text-xs uppercase tracking-wider shadow-lg shadow-[#6D28D9]/25 whitespace-nowrap"
        >
          {t('blog_page.post.bottom_cta_button')}
        </Link>
      </div>
    </div>
  );
};

export default PublicBlogPostPage;
