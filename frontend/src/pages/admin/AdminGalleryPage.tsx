import React, { useEffect, useState } from 'react';
import {
  FaPlus,
  FaTrash,
  FaEdit,
  FaUpload,
  FaEye,
  FaImages,
  FaCheckCircle,
  FaExclamationTriangle,
  FaSave,
  FaTimes,
} from 'react-icons/fa';
import {
  galleryApi,
  GalleryItem,
  GalleryLayoutSize,
  resolveGalleryImageUrl,
} from '../../services/galleryService';

const GALLERY_CATEGORIES = [
  'Hair Styling',
  'Braids & Texture',
  'Spa & Facials',
  'Pedicure & Manicure',
  'Bridal & Makeup',
  'Gentlemen Grooming',
  'Our Studio',
];

const AdminGalleryPage: React.FC = () => {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Hair Styling');
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [layoutSize, setLayoutSize] = useState<GalleryLayoutSize>('standard');
  const [badgeLabel, setBadgeLabel] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadGallery();
  }, []);

  const loadGallery = async () => {
    try {
      setLoading(true);
      const res = await galleryApi.listAll();
      if (res?.success && Array.isArray(res.data)) {
        setItems(res.data);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load gallery items');
    } finally {
      setLoading(false);
    }
  };

  const openCreateForm = () => {
    setEditingItem(null);
    setTitle('');
    setCategory('Hair Styling');
    setCaption('');
    setImageUrl('');
    setLayoutSize('standard');
    setBadgeLabel('');
    setSortOrder(items.length + 1);
    setIsActive(true);
    setShowForm(true);
    setErrorMsg(null);
  };

  const openEditForm = (item: GalleryItem) => {
    setEditingItem(item);
    setTitle(item.title || '');
    setCategory(item.category || 'Hair Styling');
    setCaption(item.caption || '');
    setImageUrl(item.image_url || '');
    setLayoutSize(item.layout_size || 'standard');
    setBadgeLabel(item.badge_label || '');
    setSortOrder(item.sort_order || 1);
    setIsActive(item.is_active !== false);
    setShowForm(true);
    setErrorMsg(null);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      const res = await galleryApi.uploadImage(file);
      if (res?.success && res.url) {
        setImageUrl(res.url);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) {
      setErrorMsg('Please enter a title and provide or upload a photo.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const payload = {
        title: title.trim(),
        category: category.trim() || 'Salon & Spa',
        caption: caption.trim() || undefined,
        image_url: imageUrl.trim(),
        layout_size: layoutSize,
        badge_label: badgeLabel.trim() || undefined,
        is_active: isActive,
        sort_order: Number(sortOrder) || 1,
      };
      if (editingItem?.id) {
        await galleryApi.update(editingItem.id, payload);
        setSuccessMsg('Gallery post updated successfully!');
      } else {
        await galleryApi.create(payload);
        setSuccessMsg('New gallery photo posted to public Gallery!');
      }
      setShowForm(false);
      await loadGallery();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save gallery post');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: GalleryItem) => {
    if (!item.id) return;
    if (!window.confirm(`Delete "${item.title}" from the Gallery?`)) return;
    try {
      await galleryApi.remove(item.id);
      setSuccessMsg(`Deleted "${item.title}".`);
      await loadGallery();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to delete gallery post');
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-black text-slate-900 dark:text-white">
            Manage Salon Gallery
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Post, edit, organize, and publish salon &amp; spa photos to the public Gallery page.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openCreateForm}
            className="px-4 py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#4C1D95] text-white font-bold text-sm inline-flex items-center gap-2 shadow-sm transition-colors whitespace-nowrap"
          >
            <FaPlus /> Post Gallery Photo
          </button>
          <a
            href="/gallery"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-xl border border-[#DDD6FE] dark:border-emerald-800/60 bg-[#F5F3FF] dark:bg-emerald-950/40 text-[#7C3AED] dark:text-emerald-300 font-semibold text-sm inline-flex items-center gap-2 decoration-none hover:bg-[#EDE9FE] transition-colors whitespace-nowrap"
          >
            <FaEye /> Preview Public Gallery
          </a>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-sm font-semibold flex items-center gap-2">
          <FaCheckCircle className="shrink-0" /> {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-sm font-semibold flex items-center gap-2">
          <FaExclamationTriangle className="shrink-0" /> {errorMsg}
        </div>
      )}

      {/* Create / Edit Gallery Post Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-[#1E293B] rounded-2xl p-6 border border-[#DDD6FE] dark:border-[#334155] shadow-md space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {editingItem ? `Edit Gallery Post: ${editingItem.title}` : 'Post New Gallery Photo'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <FaTimes />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-5">
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Sharp, Clean Cut"
                className="input-modern"
                required
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-modern"
              >
                {GALLERY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                Display Order
              </label>
              <input
                type="number"
                min={1}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="input-modern"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6">
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                Card Layout Style
              </label>
              <select
                value={layoutSize}
                onChange={(e) => setLayoutSize(e.target.value as GalleryLayoutSize)}
                className="input-modern"
              >
                <option value="standard">Standard Card</option>
                <option value="featured_tall">Large Feature (Left Tall)</option>
                <option value="trend_wide">Trend Wide Banner (2 Columns)</option>
              </select>
            </div>
            <div className="md:col-span-6">
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                Badge Label (Optional, e.g. TREND)
              </label>
              <input
                type="text"
                value={badgeLabel}
                onChange={(e) => setBadgeLabel(e.target.value)}
                placeholder="e.g., TREND, SIGNATURE, NEW"
                className="input-modern"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
              Caption (Optional)
            </label>
            <textarea
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Short description of this style or treatment..."
              className="input-modern"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-8 space-y-2">
              <label className="block text-xs font-bold uppercase text-slate-500">
                Photo URL or Upload *
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... or /uploads/gallery/..."
                  className="input-modern flex-1"
                  required
                />
                <label className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#4C1D95] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-2">
                  <FaUpload /> {uploading ? 'Uploading...' : 'Upload Photo'}
                  <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
                </label>
              </div>
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-[#7C3AED]"
                />
                Visible on Public Gallery
              </label>
            </div>
            <div className="md:col-span-4">
              {imageUrl && (
                <img
                  src={resolveGalleryImageUrl(imageUrl)}
                  alt="Preview"
                  className="w-full h-28 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                />
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#4C1D95] text-white text-xs font-bold inline-flex items-center gap-2 disabled:opacity-60"
            >
              <FaSave /> {saving ? 'Saving...' : editingItem ? 'Update Post' : 'Publish Photo'}
            </button>
          </div>
        </form>
      )}

      {/* Gallery Items Grid */}
      {loading ? (
        <div className="p-12 text-center">
          <div className="w-10 h-10 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : items.length === 0 ? (
        <div className="p-12 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
          <FaImages className="text-3xl text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            No gallery photos posted yet. Click "Post Gallery Photo" to add your first item.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-[#1E293B] rounded-2xl overflow-hidden border border-[#E5E7EB] dark:border-[#334155] shadow-sm flex flex-col justify-between"
            >
              <div className="relative h-52 bg-slate-100 dark:bg-slate-900">
                <img
                  src={resolveGalleryImageUrl(item.image_url)}
                  alt={item.title}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/90 text-[#4C1D95] text-[10px] font-bold uppercase">
                  {item.category}
                </span>
                <span
                  className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    item.is_active
                      ? 'bg-[#7C3AED] text-white'
                      : 'bg-slate-800/80 text-slate-200'
                  }`}
                >
                  {item.is_active ? 'Public' : 'Hidden'}
                </span>
              </div>

              <div className="p-4 space-y-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {item.title}
                </h3>
                {item.caption && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 m-0">
                    {item.caption}
                  </p>
                )}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    className="px-3 py-1.5 rounded-lg bg-[#F5F3FF] dark:bg-emerald-950/50 text-[#7C3AED] dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1 hover:bg-[#EDE9FE]"
                  >
                    <FaEdit /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-bold inline-flex items-center gap-1 hover:bg-rose-100"
                  >
                    <FaTrash /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminGalleryPage;
