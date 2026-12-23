import React, { useEffect, useState } from 'react';
import {
  FaSave,
  FaPlus,
  FaTrash,
  FaUpload,
  FaEye,
  FaTrophy,
  FaImages,
  FaHistory,
  FaStar,
  FaCheckCircle,
  FaExclamationTriangle,
  FaEdit,
  FaGlobe,
} from 'react-icons/fa';
import {
  aboutUsApi,
  AboutUsContent,
  AboutUsRecord,
  DEFAULT_ABOUT_US,
  resolveAboutImageUrl,
} from '../../services/aboutUsService';

type SectionTab = 'hero' | 'values' | 'journey' | 'space' | 'awards';

const cloneSampleContent = (): AboutUsContent => JSON.parse(JSON.stringify(DEFAULT_ABOUT_US));

const AdminAboutUsPage: React.FC = () => {
  const [profiles, setProfiles] = useState<AboutUsRecord[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [profileTitle, setProfileTitle] = useState('Salon Management System — Main Profile');
  const [profileActive, setProfileActive] = useState(true);
  const [content, setContent] = useState<AboutUsContent>(cloneSampleContent());

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<SectionTab>('hero');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadProfiles();
  }, []);

  const loadProfiles = async () => {
    try {
      setLoading(true);
      const res = await aboutUsApi.listAll();
      if (res?.success && Array.isArray(res.data)) {
        setProfiles(res.data);
        if (res.data.length > 0 && editingId === null && !isCreatingNew) {
          const active = res.data.find((p) => p.is_active) || res.data[0];
          selectProfileForEdit(active);
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load About Us profiles');
    } finally {
      setLoading(false);
    }
  };

  const selectProfileForEdit = (record: AboutUsRecord) => {
    setIsCreatingNew(false);
    setEditingId(record.id);
    setProfileTitle(record.title);
    setProfileActive(Boolean(record.is_active));
    setContent(record.content || cloneSampleContent());
    setErrorMsg(null);
  };

  const handleStartCreateNew = () => {
    setIsCreatingNew(true);
    setEditingId(null);
    setProfileTitle(`New Salon About Us (${profiles.length + 1})`);
    setProfileActive(false);
    setContent(cloneSampleContent());
    setActiveTab('hero');
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const handleSave = async () => {
    if (!profileTitle.trim()) {
      setErrorMsg('Please enter a profile title.');
      return;
    }
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      if (isCreatingNew || editingId === null) {
        const res = await aboutUsApi.create({
          title: profileTitle.trim(),
          is_active: profileActive,
          content,
        });
        if (res?.success) {
          setSuccessMsg('New About Us profile created successfully!');
          setIsCreatingNew(false);
          setEditingId(res.data?.id || null);
          await loadProfiles();
        }
      } else {
        const res = await aboutUsApi.updateById(editingId, {
          title: profileTitle.trim(),
          is_active: profileActive,
          content,
        });
        if (res?.success) {
          setSuccessMsg('About Us profile updated successfully!');
          await loadProfiles();
        }
      }
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save About Us profile');
    } finally {
      setSaving(false);
    }
  };

  const handleActivate = async (id: number) => {
    setErrorMsg(null);
    try {
      const res = await aboutUsApi.activate(id);
      if (res?.success) {
        setSuccessMsg('Published selected About Us profile to the public page!');
        await loadProfiles();
        if (editingId === id) setProfileActive(true);
        setTimeout(() => setSuccessMsg(null), 4000);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to publish profile');
    }
  };

  const handleDelete = async (record: AboutUsRecord) => {
    if (!window.confirm(`Are you sure you want to delete "${record.title}"?`)) return;
    setErrorMsg(null);
    try {
      const res = await aboutUsApi.remove(record.id);
      if (res?.success) {
        setSuccessMsg(`Deleted "${record.title}".`);
        if (editingId === record.id) {
          setEditingId(null);
        }
        await loadProfiles();
        setTimeout(() => setSuccessMsg(null), 4000);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to delete About Us profile');
    }
  };

  const handleFileUpload = async (
    key: string,
    file: File | undefined,
    onSuccess: (url: string) => void
  ) => {
    if (!file) return;
    setUploadingKey(key);
    setErrorMsg(null);
    try {
      const res = await aboutUsApi.uploadImage(file);
      if (res?.success && res.url) {
        onSuccess(res.url);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to upload image');
    } finally {
      setUploadingKey(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="w-10 h-10 border-4 border-[#047857] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Loading About Us CMS...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-black text-slate-900 dark:text-white">
            Manage About Us Pages
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Create, update, publish, or delete About Us profiles with Hero, Core Values, Journey milestones, Our Space slideshow, and Awards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleStartCreateNew}
            className="px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#A88724] text-[#022C22] hover:text-white font-bold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shadow-sm"
          >
            <FaPlus /> Create New About Us
          </button>
          <a
            href="/about"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-xl border border-[#A7F3D0] dark:border-emerald-800/60 bg-[#ECFDF5] dark:bg-emerald-950/40 text-[#047857] dark:text-emerald-300 font-semibold text-sm inline-flex items-center gap-2 decoration-none hover:bg-[#D1FAE5] transition-colors whitespace-nowrap"
          >
            <FaEye /> Preview Public Page
          </a>
        </div>
      </div>

      {/* Feedback Banners */}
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

      {/* Saved About Us Profiles List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Saved About Us Profiles ({profiles.length})
          </h2>
        </div>

        {profiles.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-sm text-slate-500">
            No About Us profiles found. Use the form below to create your first About Us page.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {profiles.map((prof) => {
              const isSelected = !isCreatingNew && editingId === prof.id;
              return (
                <div
                  key={prof.id}
                  className={`rounded-2xl p-4 border transition-all bg-white dark:bg-[#14251D] flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-[#047857] ring-2 ring-[#047857]/20 shadow-md'
                      : 'border-[#E5E7EB] dark:border-[#1E3A2F] shadow-sm'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                        {prof.title}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                          prof.is_active
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-300 border border-[#A7F3D0] dark:border-emerald-800/60'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {prof.is_active ? 'Published' : 'Draft'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {prof.content?.core_values?.length || 0} Values •{' '}
                      {prof.content?.journey_milestones?.length || 0} Milestones •{' '}
                      {prof.content?.awards?.length || 0} Awards
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => selectProfileForEdit(prof)}
                      className="px-3 py-1.5 rounded-lg bg-[#ECFDF5] dark:bg-emerald-950/50 text-[#047857] dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1 hover:bg-[#D1FAE5] transition-colors"
                    >
                      <FaEdit /> Edit
                    </button>
                    {!prof.is_active && (
                      <button
                        type="button"
                        onClick={() => handleActivate(prof.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#F5E6B3]/60 dark:bg-[#D4AF37]/20 text-[#A88724] dark:text-[#F5E6B3] text-xs font-bold inline-flex items-center gap-1 hover:bg-[#F5E6B3] transition-colors"
                      >
                        <FaGlobe /> Publish
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(prof)}
                      className="ml-auto px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-bold inline-flex items-center gap-1 hover:bg-rose-100 transition-colors"
                      title="Delete profile"
                    >
                      <FaTrash /> Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Editor Form Header Card */}
      <div className="bg-white dark:bg-[#14251D] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#1E3A2F] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {isCreatingNew || editingId === null
              ? 'Create New About Us Form (Pre-filled from Sample)'
              : `Editing: ${profileTitle}`}
          </h2>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-[#047857] hover:bg-[#064E3B] text-white font-bold text-sm shadow-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <FaSave /> {saving ? 'Saving...' : isCreatingNew || editingId === null ? 'Create About Us' : 'Update About Us'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-8">
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
              Profile Title (Admin Reference)
            </label>
            <input
              type="text"
              value={profileTitle}
              onChange={(e) => setProfileTitle(e.target.value)}
              placeholder="e.g., Salon Management System — Holiday Edition"
              className="input-modern font-semibold"
            />
          </div>
          <div className="md:col-span-4 pt-2 md:pt-5">
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={profileActive}
                onChange={(e) => setProfileActive(e.target.checked)}
                className="w-4 h-4 accent-[#047857]"
              />
              Publish on Public About Us Page
            </label>
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'hero', label: 'Hero & Story', icon: FaStar },
          { id: 'values', label: `Core Values (${content.core_values.length})`, icon: FaCheckCircle },
          { id: 'journey', label: `Our Journey (${content.journey_milestones.length})`, icon: FaHistory },
          { id: 'space', label: `Our Space (${content.our_space.images.length})`, icon: FaImages },
          { id: 'awards', label: `Awards & Recognition (${content.awards.length})`, icon: FaTrophy },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as SectionTab)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-all whitespace-nowrap ${
                active
                  ? 'bg-[#047857] text-white shadow-sm'
                  : 'bg-white dark:bg-[#14251D] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#1E3A2F] hover:bg-[#ECFDF5] dark:hover:bg-emerald-950/40'
              }`}
            >
              <Icon /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: HERO & STORY */}
      {activeTab === 'hero' && (
        <div className="bg-white dark:bg-[#14251D] rounded-2xl p-6 border border-[#E5E7EB] dark:border-[#1E3A2F] shadow-sm space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                Hero Title Line 1
              </label>
              <input
                type="text"
                value={content.hero.title_prefix}
                onChange={(e) =>
                  setContent({ ...content, hero: { ...content.hero, title_prefix: e.target.value } })
                }
                className="input-modern"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                Hero Title Accent (Italic)
              </label>
              <input
                type="text"
                value={content.hero.title_accent}
                onChange={(e) =>
                  setContent({ ...content, hero: { ...content.hero, title_accent: e.target.value } })
                }
                className="input-modern"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
              Top Right Intro Note
            </label>
            <textarea
              rows={2}
              value={content.hero.intro_note}
              onChange={(e) =>
                setContent({ ...content, hero: { ...content.hero, intro_note: e.target.value } })
              }
              className="input-modern"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
              Lead Story Paragraph
            </label>
            <textarea
              rows={2}
              value={content.hero.lead_paragraph}
              onChange={(e) =>
                setContent({ ...content, hero: { ...content.hero, lead_paragraph: e.target.value } })
              }
              className="input-modern"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
              Body Story Paragraph
            </label>
            <textarea
              rows={3}
              value={content.hero.body_paragraph}
              onChange={(e) =>
                setContent({ ...content, hero: { ...content.hero, body_paragraph: e.target.value } })
              }
              className="input-modern"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-2">
            <div className="md:col-span-8 space-y-2">
              <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                Hero Image URL or Upload
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={content.hero.hero_image}
                  onChange={(e) =>
                    setContent({ ...content, hero: { ...content.hero, hero_image: e.target.value } })
                  }
                  className="input-modern flex-1"
                />
                <label className="px-4 py-2 rounded-xl bg-[#047857] hover:bg-[#064E3B] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-2">
                  <FaUpload /> {uploadingKey === 'hero' ? 'Uploading...' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleFileUpload('hero', e.target.files?.[0], (url) =>
                        setContent((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, hero_image: url },
                        }))
                      )
                    }
                  />
                </label>
              </div>
            </div>
            <div className="md:col-span-4">
              {content.hero.hero_image && (
                <img
                  src={resolveAboutImageUrl(content.hero.hero_image)}
                  alt="Hero preview"
                  className="w-full h-32 object-cover rounded-2xl border border-slate-200 dark:border-slate-700"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CORE VALUES */}
      {activeTab === 'values' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                setContent({
                  ...content,
                  core_values: [
                    ...content.core_values,
                    {
                      id: `val-${Date.now()}`,
                      title: 'New Core Value',
                      description: 'Describe this guiding principle...',
                      highlighted: false,
                    },
                  ],
                })
              }
              className="px-4 py-2 rounded-xl bg-[#047857] hover:bg-[#064E3B] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <FaPlus /> Add Core Value
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {content.core_values.map((val, idx) => (
              <div
                key={val.id}
                className="bg-white dark:bg-[#14251D] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#1E3A2F] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-[#047857] dark:text-emerald-400">
                    Value #{idx + 1}
                  </span>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!val.highlighted}
                        onChange={(e) => {
                          const updated = [...content.core_values];
                          updated[idx] = { ...val, highlighted: e.target.checked };
                          setContent({ ...content, core_values: updated });
                        }}
                      />
                      Highlight Icon
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setContent({
                          ...content,
                          core_values: content.core_values.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-rose-500 hover:text-rose-700 p-1"
                      title="Remove value"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={val.title}
                  onChange={(e) => {
                    const updated = [...content.core_values];
                    updated[idx] = { ...val, title: e.target.value };
                    setContent({ ...content, core_values: updated });
                  }}
                  className="input-modern font-semibold"
                  placeholder="Value Title"
                />
                <textarea
                  rows={2}
                  value={val.description}
                  onChange={(e) => {
                    const updated = [...content.core_values];
                    updated[idx] = { ...val, description: e.target.value };
                    setContent({ ...content, core_values: updated });
                  }}
                  className="input-modern text-sm"
                  placeholder="Description"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: OUR JOURNEY */}
      {activeTab === 'journey' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                setContent({
                  ...content,
                  journey_milestones: [
                    ...content.journey_milestones,
                    {
                      id: `ms-${Date.now()}`,
                      year: String(new Date().getFullYear()),
                      title: 'New Milestone',
                      description: 'Describe this milestone...',
                      images: [],
                    },
                  ],
                })
              }
              className="px-4 py-2 rounded-xl bg-[#047857] hover:bg-[#064E3B] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <FaPlus /> Add Milestone
            </button>
          </div>

          <div className="space-y-4">
            {content.journey_milestones.map((ms, idx) => (
              <div
                key={ms.id}
                className="bg-white dark:bg-[#14251D] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#1E3A2F] space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-[#047857] dark:text-emerald-400">
                    Milestone #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setContent({
                        ...content,
                        journey_milestones: content.journey_milestones.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-rose-500 hover:text-rose-700 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <FaTrash /> Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Year</label>
                    <input
                      type="text"
                      value={ms.year}
                      onChange={(e) => {
                        const updated = [...content.journey_milestones];
                        updated[idx] = { ...ms, year: e.target.value };
                        setContent({ ...content, journey_milestones: updated });
                      }}
                      className="input-modern font-bold"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Title</label>
                    <input
                      type="text"
                      value={ms.title}
                      onChange={(e) => {
                        const updated = [...content.journey_milestones];
                        updated[idx] = { ...ms, title: e.target.value };
                        setContent({ ...content, journey_milestones: updated });
                      }}
                      className="input-modern font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={ms.description}
                    onChange={(e) => {
                      const updated = [...content.journey_milestones];
                      updated[idx] = { ...ms, description: e.target.value };
                      setContent({ ...content, journey_milestones: updated });
                    }}
                    className="input-modern text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-500">Milestone Photos</label>
                    <label className="px-3 py-1.5 rounded-lg bg-[#ECFDF5] dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-300 border border-[#A7F3D0] dark:border-emerald-800/60 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">
                      <FaUpload /> {uploadingKey === `ms-${idx}` ? 'Uploading...' : 'Upload Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleFileUpload(`ms-${idx}`, e.target.files?.[0], (url) => {
                            const updated = [...content.journey_milestones];
                            updated[idx] = { ...ms, images: [...(ms.images || []), url] };
                            setContent({ ...content, journey_milestones: updated });
                          })
                        }
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(ms.images || []).map((imgUrl, imgIdx) => (
                      <div key={imgIdx} className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700">
                        <img
                          src={resolveAboutImageUrl(imgUrl)}
                          alt=""
                          className="w-16 h-12 object-cover rounded-lg shrink-0"
                        />
                        <input
                          type="text"
                          value={imgUrl}
                          onChange={(e) => {
                            const updated = [...content.journey_milestones];
                            const imgs = [...ms.images];
                            imgs[imgIdx] = e.target.value;
                            updated[idx] = { ...ms, images: imgs };
                            setContent({ ...content, journey_milestones: updated });
                          }}
                          className="input-modern text-xs flex-1"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...content.journey_milestones];
                            updated[idx] = {
                              ...ms,
                              images: ms.images.filter((_, i) => i !== imgIdx),
                            };
                            setContent({ ...content, journey_milestones: updated });
                          }}
                          className="text-rose-500 p-1"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: OUR SPACE CAROUSEL */}
      {activeTab === 'space' && (
        <div className="bg-white dark:bg-[#14251D] rounded-2xl p-6 border border-[#E5E7EB] dark:border-[#1E3A2F] space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">Section Title</label>
            <input
              type="text"
              value={content.our_space.title}
              onChange={(e) =>
                setContent({ ...content, our_space: { ...content.our_space, title: e.target.value } })
              }
              className="input-modern"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">Paragraph 1</label>
            <textarea
              rows={3}
              value={content.our_space.paragraph_1}
              onChange={(e) =>
                setContent({ ...content, our_space: { ...content.our_space, paragraph_1: e.target.value } })
              }
              className="input-modern"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">Paragraph 2</label>
            <textarea
              rows={2}
              value={content.our_space.paragraph_2}
              onChange={(e) =>
                setContent({ ...content, our_space: { ...content.our_space, paragraph_2: e.target.value } })
              }
              className="input-modern"
            />
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="text-xs font-bold uppercase text-slate-500">
                Slideshow Photos (Animated Carousel)
              </label>
              <div className="flex items-center gap-2">
                <label className="px-3.5 py-2 rounded-xl bg-[#047857] hover:bg-[#064E3B] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">
                  <FaUpload /> {uploadingKey === 'space' ? 'Uploading...' : 'Upload Slide Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleFileUpload('space', e.target.files?.[0], (url) =>
                        setContent((prev) => ({
                          ...prev,
                          our_space: {
                            ...prev.our_space,
                            images: [...prev.our_space.images, url],
                          },
                        }))
                      )
                    }
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setContent({
                      ...content,
                      our_space: {
                        ...content.our_space,
                        images: [...content.our_space.images, ''],
                      },
                    })
                  }
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <FaPlus /> Add Image URL
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {content.our_space.images.map((imgUrl, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700"
                >
                  {imgUrl && (
                    <img
                      src={resolveAboutImageUrl(imgUrl)}
                      alt=""
                      className="w-20 h-14 object-cover rounded-lg shrink-0"
                    />
                  )}
                  <input
                    type="text"
                    value={imgUrl}
                    placeholder="https://... or /uploads/about/..."
                    onChange={(e) => {
                      const imgs = [...content.our_space.images];
                      imgs[idx] = e.target.value;
                      setContent({
                        ...content,
                        our_space: { ...content.our_space, images: imgs },
                      });
                    }}
                    className="input-modern text-xs flex-1"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setContent({
                        ...content,
                        our_space: {
                          ...content.our_space,
                          images: content.our_space.images.filter((_, i) => i !== idx),
                        },
                      })
                    }
                    className="text-rose-500 p-1.5"
                  >
                    <FaTrash />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: AWARDS & RECOGNITION */}
      {activeTab === 'awards' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                setContent({
                  ...content,
                  awards: [
                    ...content.awards,
                    {
                      id: `aw-${Date.now()}`,
                      title: 'New Recognition',
                      year: String(new Date().getFullYear()),
                    },
                  ],
                })
              }
              className="px-4 py-2 rounded-xl bg-[#047857] hover:bg-[#064E3B] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <FaPlus /> Add Award / Recognition
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {content.awards.map((award, idx) => (
              <div
                key={award.id}
                className="bg-white dark:bg-[#14251D] rounded-2xl p-4 border border-[#E5E7EB] dark:border-[#1E3A2F] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <FaTrophy className="text-[#D4AF37]" />
                  <button
                    type="button"
                    onClick={() =>
                      setContent({
                        ...content,
                        awards: content.awards.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-rose-500 hover:text-rose-700 p-1"
                  >
                    <FaTrash />
                  </button>
                </div>
                <input
                  type="text"
                  value={award.title}
                  onChange={(e) => {
                    const updated = [...content.awards];
                    updated[idx] = { ...award, title: e.target.value };
                    setContent({ ...content, awards: updated });
                  }}
                  className="input-modern text-sm font-semibold"
                  placeholder="Award Title"
                />
                <input
                  type="text"
                  value={award.year}
                  onChange={(e) => {
                    const updated = [...content.awards];
                    updated[idx] = { ...award, year: e.target.value };
                    setContent({ ...content, awards: updated });
                  }}
                  className="input-modern text-xs"
                  placeholder="Year"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAboutUsPage;
