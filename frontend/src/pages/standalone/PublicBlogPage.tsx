import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // SEO Meta Title update
    document.title = 'Hair & Grooming Journal | Barbershop Pro Editorial';
    loadPosts();
  }, [selectedCategory]);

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
    'all',
    'Hair Care & Styling',
    'Trends & Grooming',
    'Hair & Scalp Health',
    'Beard Care'
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-200">
      {/* Hero Banner */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60 inline-block">
          Editorial & Style Journal
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
          Master Grooming Insights & Trends
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Curated guides from our master barbers on haircut techniques, beard sculpting, scalp vitality, and classic grooming.
        </p>
      </div>

      {/* Category Pills & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto p-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat === 'all' ? 'All Articles' : cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder="Search articles..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadPosts()}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
          <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div className="text-center py-16 text-xs text-slate-400">Loading articles...</div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16 text-xs text-slate-400">No articles found matching your query.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((post) => (
            <article
              key={post.id}
              className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md hover:shadow-xl hover:border-indigo-400 transition-all flex flex-col justify-between overflow-hidden group"
            >
              <div className="p-6 space-y-3">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                    {post.category || 'Grooming Guide'}
                  </span>
                  <span>{new Date(post.created_at).toLocaleDateString()}</span>
                </div>

                <Link to={`/blog/${post.slug}`}>
                  <h2 className="text-lg font-black text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2">
                    {post.title}
                  </h2>
                </Link>

                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                  {post.summary}
                </p>
              </div>

              <div className="p-6 pt-0 border-t border-slate-100 dark:border-slate-800 mt-4 flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400">
                  By {post.author_name}
                </span>
                <Link
                  to={`/blog/${post.slug}`}
                  className="text-xs font-black text-indigo-600 dark:text-indigo-400 flex items-center gap-1 group-hover:translate-x-1 transition-transform"
                >
                  <span>Read Article</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Booking CTA Banner */}
      <div className="p-8 rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 text-white shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">Experience Excellence</span>
          <h3 className="text-2xl font-black mt-1">Ready for your signature transformation?</h3>
          <p className="text-xs text-slate-300 mt-1">
            Book an appointment online with any of our master stylists across our salon branches.
          </p>
        </div>
        <Link
          to="/services"
          className="px-6 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-500/30 whitespace-nowrap active:scale-95 transition-all"
        >
          Book Your Appointment
        </Link>
      </div>
    </div>
  );
};

export default PublicBlogPage;
