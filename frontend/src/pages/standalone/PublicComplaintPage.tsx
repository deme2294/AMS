import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaExclamationCircle,
  FaSearch,
  FaCheckCircle,
  FaClock,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaTag,
  FaCut,
  FaMagic,
  FaMoneyBillWave,
  FaUserTie,
  FaCommentDots,
  FaShieldAlt,
  FaCopy,
  FaCheck,
  FaArrowRight,
  FaInfoCircle,
} from 'react-icons/fa';
import { Alert, Spinner } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../components/Auth/AuthContext';
import {
  submitPublicComplaint,
  getPublicCategories,
  trackPublicComplaint,
  getMyComplaints,
  ComplaintCategory,
  Complaint,
  PublicComplaintData,
} from '../../services/apiService';
import { publicServiceApi, Service } from '../../services/serviceService';

const COMPLAINT_TYPE_OPTIONS = [
  {
    id: 'services',
    icon: <FaCut className="text-[#059669]" />,
    color: 'border-[#047857]/30 bg-[#ECFDF5]/30 dark:bg-[#064E3B]/20'
  },
  {
    id: 'prices',
    icon: <FaMoneyBillWave className="text-emerald-500" />,
    color: 'border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-950/20'
  },
  {
    id: 'availability',
    icon: <FaClock className="text-amber-500" />,
    color: 'border-amber-500/30 bg-amber-50/30 dark:bg-amber-950/20'
  },
  {
    id: 'staff',
    icon: <FaUserTie className="text-purple-500" />,
    color: 'border-purple-500/30 bg-purple-50/30 dark:bg-purple-950/20'
  },
  {
    id: 'hygiene',
    icon: <FaMagic className="text-cyan-500" />,
    color: 'border-cyan-500/30 bg-cyan-50/30 dark:bg-cyan-950/20'
  },
  {
    id: 'other',
    icon: <FaCommentDots className="text-slate-500" />,
    color: 'border-slate-500/30 bg-slate-50/30 dark:bg-slate-900/30'
  },
];

const COMPLAINT_STATUS_KEYS: Record<string, string> = {
  'In Progress': 'in_progress',
  Resolved: 'resolved',
  Closed: 'closed',
  Pending: 'pending',
};

const PublicComplaintPage: React.FC = () => {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<'submit' | 'track'>('submit');

  // Form State
  const [formData, setFormData] = useState<PublicComplaintData>({
    name: '',
    email: '',
    phone_number: '',
    title: '',
    description: '',
    complaint_type: 'services',
    category_id: undefined,
    service_id: undefined,
    priority: 'Medium',
    preferred_resolution: '',
  });

  const [categories, setCategories] = useState<ComplaintCategory[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Tracking State
  const [trackRefNumber, setTrackRefNumber] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackedComplaint, setTrackedComplaint] = useState<Complaint | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [myComplaints, setMyComplaints] = useState<Complaint[]>([]);
  const [loadingMyComplaints, setLoadingMyComplaints] = useState(false);

  useEffect(() => {
    loadCategoriesAndServices();
  }, []);

  useEffect(() => {
    if (isAuthenticated && activeTab === 'track') {
      loadMyComplaints();
    }
  }, [isAuthenticated, activeTab]);

  const loadMyComplaints = async () => {
    try {
      setLoadingMyComplaints(true);
      const list = await getMyComplaints();
      setMyComplaints(list || []);
    } catch (e) {
      console.warn('Could not load my complaints:', e);
    } finally {
      setLoadingMyComplaints(false);
    }
  };

  const loadCategoriesAndServices = async () => {
    try {
      const [cats, svcRes] = await Promise.all([
        getPublicCategories().catch(() => []),
        publicServiceApi.getAll().catch(() => ({ success: false, data: [] }))
      ]);
      setCategories(cats || []);
      if (svcRes.success && Array.isArray(svcRes.data)) {
        setServices(svcRes.data);
      }
    } catch (e) {
      console.warn('Non-blocking init error:', e);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.name.trim() || !formData.email.trim()) {
      setFormError(t('complaint_page.validation_contact'));
      return;
    }
    if (!formData.title.trim() || !formData.description.trim()) {
      setFormError(t('complaint_page.validation_details'));
      return;
    }

    try {
      setSubmitting(true);
      const res = await submitPublicComplaint(formData);
      if (res.success && res.reference_number) {
        setSubmittedRef(res.reference_number);
        setFormData({
          name: '',
          email: '',
          phone_number: '',
          title: '',
          description: '',
          complaint_type: 'services',
          category_id: undefined,
          service_id: undefined,
          priority: 'Medium',
          preferred_resolution: '',
        });
      } else {
        setFormError(res.message || t('complaint_page.submit_failed'));
      }
    } catch (err: any) {
      setFormError(err.response?.data?.message || err.message || t('complaint_page.submit_error'));
    } finally {
      setSubmitting(false);
    }
  };

  const trackByReference = async (refNumber: string, email?: string) => {
    if (!refNumber.trim()) {
      setTrackError(t('complaint_page.reference_required'));
      return;
    }

    try {
      setTrackingLoading(true);
      setTrackError(null);
      setTrackedComplaint(null);
      const res = await trackPublicComplaint(refNumber.trim(), email?.trim() || undefined);
      if (res.success && res.data) {
        setTrackedComplaint(res.data);
      } else {
        setTrackError(res.message || t('complaint_page.no_match'));
      }
    } catch (err: any) {
      setTrackError(err.response?.data?.message || err.message || t('complaint_page.track_error'));
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await trackByReference(trackRefNumber, trackEmail);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      {/* Header Banner */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECFDF5] dark:bg-[#064E3B]/40 border border-[#A7F3D0]/60 dark:border-[#064E3B]/40 text-[#047857] dark:text-[#10B981] text-xs font-semibold uppercase tracking-wider mb-3">
          <FaShieldAlt /> {t('complaint_page.badge')}
        </div>
        <h1 className="text-3xl sm:text-4xl font-black font-heading text-slate-900 dark:text-white tracking-tight">
          {t('complaint_page.title')}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2">
          {t('complaint_page.intro')}
        </p>

        {/* Tab Toggle */}
        <div className="inline-flex flex-wrap justify-center max-w-full gap-1 p-1.5 rounded-2xl bg-slate-200/80 dark:bg-slate-800/80 border border-slate-300/60 dark:border-slate-700/60 mt-6 shadow-inner">
          <button
            onClick={() => {
              setActiveTab('submit');
              setSubmittedRef(null);
            }}
            className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
              activeTab === 'submit'
                ? 'bg-white dark:bg-slate-900 text-[#047857] dark:text-[#10B981] shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FaExclamationCircle /> {t('complaint_page.submit_tab')}
          </button>
          <button
            onClick={() => setActiveTab('track')}
            className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
              activeTab === 'track'
                ? 'bg-white dark:bg-slate-900 text-[#047857] dark:text-[#10B981] shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FaSearch /> {t('complaint_page.track_tab')}
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'submit' ? (
          <motion.div
            key="submit-form"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
          >
            {/* Success Modal / Banner */}
            {submittedRef ? (
              <div className="glass-card p-8 sm:p-12 text-center rounded-3xl border-emerald-500/30 bg-emerald-50/20 dark:bg-emerald-950/20 shadow-xl max-w-2xl mx-auto animate-scale-in">
                <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center text-3xl mx-auto mb-4 shadow-lg shadow-emerald-500/30">
                  <FaCheck />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {t('complaint_page.success_title')}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
                  {t('complaint_page.success_message')}
                </p>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 my-6 max-w-md mx-auto shadow-sm">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    {t('complaint_page.tracking_reference')}
                  </span>
                  <div className="flex items-center justify-center gap-3">
                    <span className="text-2xl font-mono font-black text-[#047857] dark:text-[#10B981]">
                      {submittedRef}
                    </span>
                    <button
                      onClick={() => copyToClipboard(submittedRef)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                      title={t('complaint_page.copy_reference')}
                      aria-label={t('complaint_page.copy_reference')}
                    >
                      {copied ? <FaCheck className="text-emerald-500" /> : <FaCopy />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    onClick={() => {
                      setTrackRefNumber(submittedRef);
                      setActiveTab('track');
                    }}
                    className="btn-modern btn-modern-primary !px-6 !py-2.5 rounded-xl font-bold text-sm"
                  >
                    {t('complaint_page.track_now')}
                  </button>
                  <button
                    onClick={() => setSubmittedRef(null)}
                    className="btn-modern btn-modern-secondary !px-6 !py-2.5 rounded-xl font-bold text-sm"
                  >
                    {t('complaint_page.submit_another')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="section-indigo p-6 sm:p-10 rounded-3xl shadow-xl">
                {formError && (
                  <Alert variant="danger" className="rounded-2xl mb-6">
                    {formError}
                  </Alert>
                )}

                <form onSubmit={handleSubmitComplaint} className="space-y-8">
                  {/* Step 1: Complaint Type Selection */}
                  <div>
                    <label className="block text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-2">
                      {t('complaint_page.category_question')} <span className="text-rose-500">*</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {COMPLAINT_TYPE_OPTIONS.map((type) => {
                        const isSelected = formData.complaint_type === type.id;
                        return (
                          <div
                            key={type.id}
                            onClick={() => setFormData((prev) => ({ ...prev, complaint_type: type.id }))}
                            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
                              isSelected
                                ? 'border-indigo-600 bg-[#ECFDF5]/50 dark:bg-[#064E3B]/40 shadow-md ring-2 ring-indigo-500/20'
                                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900/60'
                            }`}
                          >
                            <div className="text-xl mt-0.5 shrink-0">{type.icon}</div>
                            <div className="flex-1">
                              <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-0.5">
                                {t(`complaint_page.categories.${type.id}`)}
                              </h4>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mb-0 leading-relaxed">
                                {t(`complaint_page.category_descriptions.${type.id}`)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 2: Specific Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Optional Linked Service */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                        {t('complaint_page.specific_service')}
                      </label>
                      <select
                        name="service_id"
                        value={formData.service_id || ''}
                        onChange={handleInputChange}
                        className="input-modern w-full"
                      >
                        <option value="">{t('complaint_page.select_service')}</option>
                        {services.map((svc) => (
                          <option key={svc.id} value={svc.id}>
                            {svc.service_name} ({svc.price} ETB)
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Priority Level */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                        {t('complaint_page.priority')}
                      </label>
                      <select
                        name="priority"
                        value={formData.priority || 'Medium'}
                        onChange={handleInputChange}
                        className="input-modern w-full"
                      >
                        <option value="Low">{t('complaint_page.priorities.low')}</option>
                        <option value="Medium">{t('complaint_page.priorities.medium')}</option>
                        <option value="High">{t('complaint_page.priorities.high')}</option>
                        <option value="Critical">{t('complaint_page.priorities.critical')}</option>
                      </select>
                    </div>
                  </div>

                  {/* Step 3: Complaint Subject & Detailed Description */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                        {t('complaint_page.subject')} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="title"
                        required
                        placeholder={t('complaint_page.subject_placeholder')}
                        value={formData.title}
                        onChange={handleInputChange}
                        className="input-modern w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                        {t('complaint_page.description')} <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        name="description"
                        rows={5}
                        required
                        placeholder={t('complaint_page.description_placeholder')}
                        value={formData.description}
                        onChange={handleInputChange}
                        className="input-modern w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                        {t('complaint_page.desired_resolution')}
                      </label>
                      <input
                        type="text"
                        name="preferred_resolution"
                        placeholder={t('complaint_page.resolution_placeholder')}
                        value={formData.preferred_resolution}
                        onChange={handleInputChange}
                        className="input-modern w-full"
                      />
                    </div>
                  </div>

                  {/* Step 4: Contact Information */}
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <FaUser /> {t('complaint_page.contact_heading')}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {t('complaint_page.full_name')} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          name="name"
                          required
                          placeholder={t('complaint_page.full_name_placeholder')}
                          value={formData.name}
                          onChange={handleInputChange}
                          className="input-modern w-full"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {t('complaint_page.email')} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="email"
                          name="email"
                          required
                          placeholder={t('complaint_page.email_placeholder')}
                          value={formData.email}
                          onChange={handleInputChange}
                          className="input-modern w-full"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          {t('complaint_page.phone')}
                        </label>
                        <input
                          type="tel"
                          name="phone_number"
                          placeholder={t('complaint_page.phone_placeholder')}
                          value={formData.phone_number}
                          onChange={handleInputChange}
                          className="input-modern w-full"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="text-right">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-modern btn-modern-primary !px-8 !py-3 rounded-2xl font-bold text-sm shadow-lg shadow-[#059669]/25 inline-flex items-center gap-2"
                    >
                      {submitting ? (
                        <>
                          <Spinner animation="border" size="sm" /> {t('complaint_page.submitting')}
                        </>
                      ) : (
                        <>
                          {t('complaint_page.submit_button')} <FaArrowRight />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </motion.div>
        ) : (
          /* Tab 2: Track Resolution Status */
          <motion.div
            key="track-form"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <div className="section-cyan p-6 sm:p-8 rounded-3xl shadow-xl max-w-2xl mx-auto">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                <FaSearch className="text-[#059669]" /> {t('complaint_page.track_title')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                {t('complaint_page.track_intro', { example: 'CMP-2026-4892' })}
              </p>

              {trackError && (
                <Alert variant="danger" className="rounded-2xl mb-4 text-xs">
                  {trackError}
                </Alert>
              )}

              <form onSubmit={handleTrackSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    {t('complaint_page.reference_number')} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={t('complaint_page.reference_placeholder')}
                    value={trackRefNumber}
                    onChange={(e) => setTrackRefNumber(e.target.value.toUpperCase())}
                    className="input-modern w-full font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    {t('complaint_page.email_optional')}
                  </label>
                  <input
                    type="email"
                    placeholder={t('complaint_page.associated_email')}
                    value={trackEmail}
                    onChange={(e) => setTrackEmail(e.target.value)}
                    className="input-modern w-full"
                  />
                </div>

                <button
                  type="submit"
                  disabled={trackingLoading}
                  className="btn-modern btn-modern-primary w-full !py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2"
                >
                  {trackingLoading ? (
                    <>
                      <Spinner animation="border" size="sm" /> {t('complaint_page.searching')}
                    </>
                  ) : (
                    <>
                      <FaSearch /> {t('complaint_page.search_status')}
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Authenticated Customer's Submitted Complaints Quick List */}
            {isAuthenticated && (
              <div className="section-indigo p-5 sm:p-6 rounded-3xl shadow-md max-w-2xl mx-auto">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white m-0">
                    {t('complaint_page.my_complaints_title', 'My Submitted Complaints')}
                  </h4>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {myComplaints.length}
                  </span>
                </div>
                {loadingMyComplaints ? (
                  <div className="text-xs text-slate-400 py-3">{t('common.loading')}</div>
                ) : myComplaints.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
                    {t('complaint_page.my_complaints_empty', 'You have not submitted any complaints yet.')}
                  </p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {myComplaints.map((item) => (
                      <button
                        key={item.complaint_id}
                        type="button"
                        onClick={() => {
                          if (item.reference_number) {
                            setTrackRefNumber(item.reference_number);
                            trackByReference(item.reference_number);
                          }
                        }}
                        className="w-full text-left p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-[#10B981] transition-all flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-mono font-bold text-[#047857] dark:text-[#10B981]">
                            {item.reference_number}
                          </div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </div>
                          {item.service_name && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                              <FaCut className="text-[10px] text-[#059669]" />
                              <span>{item.service_name}</span>
                            </div>
                          )}
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                            item.status === 'Resolved'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : item.status === 'In Progress'
                              ? 'bg-[#D1FAE5] text-[#047857] dark:bg-[#064E3B]/50 dark:text-[#A7F3D0]'
                              : item.status === 'Closed'
                              ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                          }`}
                        >
                          {t(`complaint_page.status.${COMPLAINT_STATUS_KEYS[item.status] || 'other'}`, {
                            defaultValue: item.status,
                          })}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Track Result Card */}
            {trackedComplaint && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-card p-6 sm:p-8 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 max-w-2xl mx-auto space-y-6"
              >
                {/* Status Banner */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-slate-400 block">
                      {t('complaint_page.reference_prefix')} {trackedComplaint.reference_number}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mb-0">
                      {trackedComplaint.title}
                    </h3>
                  </div>
                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                        trackedComplaint.status === 'Resolved'
                          ? 'badge-emerald text-emerald-700 dark:text-emerald-300'
                          : trackedComplaint.status === 'In Progress'
                          ? 'badge-indigo text-[#047857] dark:text-[#A7F3D0]'
                          : trackedComplaint.status === 'Closed'
                          ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          : 'badge-amber text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      <FaClock className="text-xs" /> {t(`complaint_page.status.${COMPLAINT_STATUS_KEYS[trackedComplaint.status] || 'other'}`, {
                        defaultValue: trackedComplaint.status,
                      })}
                    </span>
                  </div>
                </div>

                {/* Status Progress Stepper */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'Pending', label: t('complaint_page.status.pending', 'Pending') },
                    { key: 'In Progress', label: t('complaint_page.status.in_progress', 'In Progress') },
                    {
                      key: trackedComplaint.status === 'Closed' ? 'Closed' : 'Resolved',
                      label:
                        trackedComplaint.status === 'Closed'
                          ? t('complaint_page.status.closed', 'Closed')
                          : t('complaint_page.status.resolved', 'Resolved'),
                    },
                  ].map((step, idx) => {
                    const currentIdx =
                      trackedComplaint.status === 'Pending'
                        ? 0
                        : trackedComplaint.status === 'In Progress'
                        ? 1
                        : 2;
                    const isDone = idx <= currentIdx;
                    return (
                      <div
                        key={step.key}
                        className={`p-2.5 rounded-xl border text-center text-xs font-bold transition-all ${
                          isDone
                            ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/40 border-[#10B981]/50 text-[#047857] dark:text-[#A7F3D0]'
                            : 'bg-slate-50/50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-400'
                        }`}
                      >
                        {step.label}
                      </div>
                    );
                  })}
                </div>

                {/* Related Service Tracking Card */}
                {(trackedComplaint.service_name || trackedComplaint.service_id) && (
                  <div className="p-4 rounded-2xl bg-[#ECFDF5]/50 dark:bg-[#064E3B]/20 border border-[#A7F3D0]/80 dark:border-[#064E3B]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#047857] dark:text-[#10B981] flex items-center gap-1.5">
                        <FaCut /> {t('complaint_page.related_service_label', 'Related Service')}
                      </span>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {trackedComplaint.service_name}
                      </div>
                      {(trackedComplaint.service_price != null || trackedComplaint.service_duration_minutes != null) && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-3">
                          {trackedComplaint.service_price != null && (
                            <span>{trackedComplaint.service_discount_price || trackedComplaint.service_price} ETB</span>
                          )}
                          {trackedComplaint.service_duration_minutes != null && (
                            <span>{trackedComplaint.service_duration_minutes} min</span>
                          )}
                        </div>
                      )}
                    </div>
                    {trackedComplaint.service_id && (
                      <Link
                        to={`/services/book/${trackedComplaint.service_id}`}
                        className="px-4 py-2 rounded-xl bg-[#047857] hover:bg-[#064E3B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm shrink-0"
                      >
                        <span>{t('complaint_page.view_service', 'View / Book Service')}</span>
                        <FaArrowRight className="text-[10px]" />
                      </Link>
                    )}
                  </div>
                )}

                {/* Complaint Details */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                    {t('complaint_page.submitted_description')}
                  </span>
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800">
                    {trackedComplaint.description}
                  </p>
                </div>

                {/* Official Resolution / Response */}
                {trackedComplaint.admin_response || trackedComplaint.resolution_notes ? (
                  <div className="p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border-2 border-emerald-500/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                        <FaCheckCircle /> {t('complaint_page.official_response')}
                      </span>
                      {trackedComplaint.response_date && (
                        <span className="text-[11px] text-slate-400">
                          {new Date(trackedComplaint.response_date).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line mb-0 font-medium">
                      {trackedComplaint.admin_response || trackedComplaint.resolution_notes}
                    </p>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
                    <FaInfoCircle className="text-sm shrink-0" />
                    <span>{t('complaint_page.under_review')}</span>
                  </div>
                )}

                {/* Status Update Timeline */}
                {trackedComplaint.history && trackedComplaint.history.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      {t('complaint_page.status_timeline', 'Status Update Timeline')}
                    </span>
                    <div className="space-y-2.5">
                      {trackedComplaint.history.map((h, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                        >
                          <div>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {h.old_status ? `${h.old_status} → ${h.new_status}` : h.new_status}
                            </span>
                            {h.change_notes && (
                              <p className="text-slate-500 dark:text-slate-400 m-0 mt-0.5">{h.change_notes}</p>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 shrink-0">
                            {new Date(h.created_at).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PublicComplaintPage;
