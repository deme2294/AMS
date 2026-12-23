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
  homepageHeroApi,
  HeroBannerSlide,
  resolveHeroImageUrl,
} from '../../services/homepageHeroService';

const AdminHomepageHeroPage: React.FC = () => {
  const [slides, setSlides] = useState<HeroBannerSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingSlide, setEditingSlide] = useState<HeroBannerSlide | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadSlides();
  }, []);

  const loadSlides = async () => {
    try {
      setLoading(true);
      const res = await homepageHeroApi.listAll();
      if (res?.success && Array.isArray(res.data)) {
        setSlides(res.data);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load homepage background photos');
    } finally {
      setLoading(false);
    }
  };

  const openCreateForm = () => {
    setEditingSlide(null);
    setTitle('');
    setImageUrl('');
    setSortOrder(slides.length + 1);
    setIsActive(true);
    setShowForm(true);
    setErrorMsg(null);
  };

  const openEditForm = (slide: HeroBannerSlide) => {
    setEditingSlide(slide);
    setTitle(slide.title || '');
    setImageUrl(slide.image_url || '');
    setSortOrder(slide.sort_order || 1);
    setIsActive(slide.is_active !== false);
    setShowForm(true);
    setErrorMsg(null);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      const res = await homepageHeroApi.uploadImage(file);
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
    if (!imageUrl.trim()) {
      setErrorMsg('Please provide an image URL or upload a salon photo.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const payload = {
        title: title.trim() || 'Salon Hero Photo',
        image_url: imageUrl.trim(),
        is_active: isActive,
        sort_order: Number(sortOrder) || 1,
      };
      if (editingSlide?.id) {
        await homepageHeroApi.update(editingSlide.id, payload);
        setSuccessMsg('Homepage background photo updated!');
      } else {
        await homepageHeroApi.create(payload);
        setSuccessMsg('New homepage background photo added!');
      }
      setShowForm(false);
      await loadSlides();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save background photo');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slide: HeroBannerSlide) => {
    if (!slide.id) return;
    if (!window.confirm(`Delete "${slide.title}" from Homepage background photos?`)) return;
    try {
      await homepageHeroApi.remove(slide.id);
      setSuccessMsg(`Deleted "${slide.title}".`);
      await loadSlides();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to delete background photo');
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-black text-slate-900 dark:text-white">
            Homepage Hero Background Photos
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Add, edit, reorder, or remove the animated salon photos displayed behind the public Homepage hero banner.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openCreateForm}
            className="px-4 py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#4C1D95] text-white font-bold text-sm inline-flex items-center gap-2 shadow-sm transition-colors whitespace-nowrap"
          >
            <FaPlus /> Add Background Photo
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-xl border border-[#DDD6FE] dark:border-emerald-800/60 bg-[#F5F3FF] dark:bg-emerald-950/40 text-[#7C3AED] dark:text-emerald-300 font-semibold text-sm inline-flex items-center gap-2 decoration-none hover:bg-[#EDE9FE] transition-colors whitespace-nowrap"
          >
            <FaEye /> Preview Homepage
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

      {/* Create / Edit Form Card */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-[#1E293B] rounded-2xl p-6 border border-[#DDD6FE] dark:border-[#334155] shadow-md space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {editingSlide ? `Edit Background Photo: ${editingSlide.title}` : 'Add New Homepage Background Photo'}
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
            <div className="md:col-span-6">
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                Photo Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Modern Salon & Styling Studio"
                className="input-modern"
                required
              />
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

            <div className="md:col-span-3 flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-[#7C3AED]"
                />
                Active on Homepage
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-8 space-y-2">
              <label className="block text-xs font-bold uppercase text-slate-500">
                Image URL or Upload Salon Photo
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... or /uploads/hero/..."
                  className="input-modern flex-1"
                  required
                />
                <label className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#4C1D95] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-2">
                  <FaUpload /> {uploading ? 'Uploading...' : 'Upload Photo'}
                  <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
                </label>
              </div>
            </div>
            <div className="md:col-span-4">
              {imageUrl && (
                <img
                  src={resolveHeroImageUrl(imageUrl)}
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
              <FaSave /> {saving ? 'Saving...' : editingSlide ? 'Update Photo' : 'Create Photo'}
            </button>
          </div>
        </form>
      )}

      {/* Slides Grid */}
      {loading ? (
        <div className="p-12 text-center">
          <div className="w-10 h-10 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : slides.length === 0 ? (
        <div className="p-12 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
          <FaImages className="text-3xl text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            No custom background photos configured. Default animated salon photos will be used.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {slides.map((slide) => (
            <div
              key={slide.id}
              className="bg-white dark:bg-[#1E293B] rounded-2xl overflow-hidden border border-[#E5E7EB] dark:border-[#334155] shadow-sm flex flex-col justify-between"
            >
              <div className="relative h-44 bg-slate-100 dark:bg-slate-900">
                <img
                  src={resolveHeroImageUrl(slide.image_url)}
                  alt={slide.title}
                  className="w-full h-full object-cover"
                />
                <span
                  className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    slide.is_active
                      ? 'bg-[#7C3AED] text-white'
                      : 'bg-slate-800/80 text-slate-200'
                  }`}
                >
                  {slide.is_active ? 'Active' : 'Hidden'}
                </span>
                <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-lg bg-black/60 text-white text-[10px] font-bold">
                  Order #{slide.sort_order || 1}
                </span>
              </div>

              <div className="p-4 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {slide.title}
                </h3>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => openEditForm(slide)}
                    className="px-3 py-1.5 rounded-lg bg-[#F5F3FF] dark:bg-emerald-950/50 text-[#7C3AED] dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1 hover:bg-[#EDE9FE]"
                  >
                    <FaEdit /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(slide)}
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

export default AdminHomepageHeroPage;
