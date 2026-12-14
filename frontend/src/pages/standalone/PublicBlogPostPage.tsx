import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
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
        document.title = `${res.post.seo_meta_title || res.post.title} | Barbershop Pro`;
      }
    } catch (err) {
      console.warn('[BLOG] Error fetching article:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="max-w-3xl mx-auto py-20 text-center text-xs text-slate-400">Loading article...</div>;
  }

  if (!post) {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Article Not Found</h2>
        <p className="text-xs text-slate-500">The article you are looking for may have been moved or unpublished.</p>
        <Link to="/blog" className="btn-modern-primary text-xs py-2 px-4 inline-block">Return to Blog</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-200">
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
      >
        <ArrowLeftIcon className="w-4 h-4" />
        <span>Back to Articles</span>
      </button>

      {/* Article Header */}
      <header className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60">
            {post.category || 'Grooming Guide'}
          </span>
          <span className="text-xs text-slate-400">•</span>
          <span className="text-xs text-slate-500 font-medium">{new Date(post.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
          {post.title}
        </h1>

        <div className="flex items-center gap-3 pt-2 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold flex items-center justify-center text-xs">
            {post.author_name.charAt(0)}
          </div>
          <div>
            <div className="font-bold text-slate-900 dark:text-white">Written by {post.author_name}</div>
            <div className="text-[10px] text-slate-400">Master Grooming Specialist • 4 min read</div>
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
          <h3 className="text-xl font-black">Experience this style in person</h3>
          <p className="text-xs text-slate-400 mt-1">Book your haircut or hot towel treatment with our master barbers today.</p>
        </div>
        <Link
          to="/services"
          className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 font-bold text-xs uppercase tracking-wider shadow-lg shadow-indigo-500/25 whitespace-nowrap"
        >
          Book Appointment
        </Link>
      </div>
    </div>
  );
};

export default PublicBlogPostPage;
