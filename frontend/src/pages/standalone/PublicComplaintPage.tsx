import React, { useState, useEffect } from 'react';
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
import {
  submitPublicComplaint,
  getPublicCategories,
  trackPublicComplaint,
  ComplaintCategory,
  Complaint,
  PublicComplaintData,
} from '../../services/apiService';
import { publicServiceApi, Service } from '../../services/serviceService';

const COMPLAINT_TYPE_OPTIONS = [
  {
    id: 'services',
    label: 'Service Quality',
    desc: 'Styling, technique, tools or haircut execution',
    icon: <FaCut className="text-indigo-500" />,
    color: 'border-indigo-500/30 bg-indigo-50/30 dark:bg-indigo-950/20'
  },
  {
    id: 'prices',
    label: 'Pricing & Billing',
    desc: 'Disputes on charges, discounts or package pricing',
    icon: <FaMoneyBillWave className="text-emerald-500" />,
    color: 'border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-950/20'
  },
  {
    id: 'availability',
    label: 'Availability & Delay',
    desc: 'Scheduling delays, barber absences or time slots',
    icon: <FaClock className="text-amber-500" />,
    color: 'border-amber-500/30 bg-amber-50/30 dark:bg-amber-950/20'
  },
  {
    id: 'staff',
    label: 'Staff Conduct',
    desc: 'Professionalism, communication or attitude',
    icon: <FaUserTie className="text-purple-500" />,
    color: 'border-purple-500/30 bg-purple-50/30 dark:bg-purple-950/20'
  },
  {
    id: 'hygiene',
    label: 'Cleanliness & Hygiene',
    desc: 'Sanitized equipment, cape hygiene or salon facility',
    icon: <FaMagic className="text-cyan-500" />,
    color: 'border-cyan-500/30 bg-cyan-50/30 dark:bg-cyan-950/20'
  },
  {
    id: 'other',
    label: 'Other Concerns',
    desc: 'General customer inquiries, website or feedback',
    icon: <FaCommentDots className="text-slate-500" />,
    color: 'border-slate-500/30 bg-slate-50/30 dark:bg-slate-900/30'
  },
];

const PublicComplaintPage: React.FC = () => {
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

  useEffect(() => {
    loadCategoriesAndServices();
  }, []);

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
      setFormError('Please provide your name and email address.');
      return;
    }
    if (!formData.title.trim() || !formData.description.trim()) {
      setFormError('Please provide a subject and detailed description of the complaint.');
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
        setFormError(res.message || 'Failed to submit complaint.');
      }
    } catch (err: any) {
      setFormError(err.response?.data?.message || err.message || 'An error occurred while submitting.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackRefNumber.trim()) {
      setTrackError('Please enter a Reference Number (e.g. CMP-2026-1234)');
      return;
    }

    try {
      setTrackingLoading(true);
      setTrackError(null);
      setTrackedComplaint(null);
      const res = await trackPublicComplaint(trackRefNumber.trim(), trackEmail.trim() || undefined);
      if (res.success && res.data) {
        setTrackedComplaint(res.data);
      } else {
        setTrackError(res.message || 'No complaint found matching this reference number.');
      }
    } catch (err: any) {
      setTrackError(err.response?.data?.message || err.message || 'Failed to locate complaint.');
    } finally {
      setTrackingLoading(false);
    }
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
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/60 dark:border-indigo-800/40 text-indigo-600 dark:text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-3">
          <FaShieldAlt /> Customer Care & Quality Assurance
        </div>
        <h1 className="text-3xl sm:text-4xl font-black font-heading text-slate-900 dark:text-white tracking-tight">
          Customer Complaints & Feedback
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2">
          Your feedback helps us maintain top-tier grooming standards. Submit concerns regarding services, pricing, availability, or staff conduct, and track your resolution in real time.
        </p>

        {/* Tab Toggle */}
        <div className="inline-flex p-1.5 rounded-2xl bg-slate-200/80 dark:bg-slate-800/80 border border-slate-300/60 dark:border-slate-700/60 mt-6 shadow-inner">
          <button
            onClick={() => {
              setActiveTab('submit');
              setSubmittedRef(null);
            }}
            className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
              activeTab === 'submit'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FaExclamationCircle /> Submit Complaint
          </button>
          <button
            onClick={() => setActiveTab('track')}
            className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
              activeTab === 'track'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FaSearch /> Track Resolution Status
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
                  Complaint Successfully Received
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
                  We take all feedback seriously. Our management team will review the issue and contact you with a resolution.
                </p>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 my-6 max-w-md mx-auto shadow-sm">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Your Tracking Reference Number
                  </span>
                  <div className="flex items-center justify-center gap-3">
                    <span className="text-2xl font-mono font-black text-indigo-600 dark:text-indigo-400">
                      {submittedRef}
                    </span>
                    <button
                      onClick={() => copyToClipboard(submittedRef)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                      title="Copy Reference Number"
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
                    Track Status Now
                  </button>
                  <button
                    onClick={() => setSubmittedRef(null)}
                    className="btn-modern btn-modern-secondary !px-6 !py-2.5 rounded-xl font-bold text-sm"
                  >
                    Submit Another Concern
                  </button>
                </div>
              </div>
            ) : (
              <div className="glass-card p-6 sm:p-10 rounded-3xl shadow-xl border border-slate-200/80 dark:border-slate-800/80">
                {formError && (
                  <Alert variant="danger" className="rounded-2xl mb-6">
                    {formError}
                  </Alert>
                )}

                <form onSubmit={handleSubmitComplaint} className="space-y-8">
                  {/* Step 1: Complaint Type Selection */}
                  <div>
                    <label className="block text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-2">
                      1. What is your complaint related to? <span className="text-rose-500">*</span>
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
                                ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 shadow-md ring-2 ring-indigo-500/20'
                                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900/60'
                            }`}
                          >
                            <div className="text-xl mt-0.5 shrink-0">{type.icon}</div>
                            <div className="flex-1">
                              <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-0.5">
                                {type.label}
                              </h4>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mb-0 leading-relaxed">
                                {type.desc}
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
                        Specific Service (Optional)
                      </label>
                      <select
                        name="service_id"
                        value={formData.service_id || ''}
                        onChange={handleInputChange}
                        className="input-modern w-full"
                      >
                        <option value="">-- Select Linked Service (if applicable) --</option>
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
                        Urgency / Priority
                      </label>
                      <select
                        name="priority"
                        value={formData.priority || 'Medium'}
                        onChange={handleInputChange}
                        className="input-modern w-full"
                      >
                        <option value="Low">Low - General Feedback / Inquiry</option>
                        <option value="Medium">Medium - Normal Issue / Needs Attention</option>
                        <option value="High">High - Significant Dissatisfaction / Urgent</option>
                        <option value="Critical">Critical - Immediate Management Action Required</option>
                      </select>
                    </div>
                  </div>

                  {/* Step 3: Complaint Subject & Detailed Description */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                        Subject / Brief Title <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="title"
                        required
                        placeholder="e.g., Unsanitized blades / Delayed appointment on Saturday"
                        value={formData.title}
                        onChange={handleInputChange}
                        className="input-modern w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                        Detailed Description of Incident <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        name="description"
                        rows={5}
                        required
                        placeholder="Please provide full details including what happened, date, time of visit, and any barber/staff member involved..."
                        value={formData.description}
                        onChange={handleInputChange}
                        className="input-modern w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                        Desired Resolution (Optional)
                      </label>
                      <input
                        type="text"
                        name="preferred_resolution"
                        placeholder="e.g., Full/Partial Refund, Complimentary redo by Senior Barber, Manager Call"
                        value={formData.preferred_resolution}
                        onChange={handleInputChange}
                        className="input-modern w-full"
                      />
                    </div>
                  </div>

                  {/* Step 4: Contact Information */}
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <FaUser /> Your Contact Information
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Full Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          name="name"
                          required
                          placeholder="John Doe"
                          value={formData.name}
                          onChange={handleInputChange}
                          className="input-modern w-full"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Email Address <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="email"
                          name="email"
                          required
                          placeholder="john@example.com"
                          value={formData.email}
                          onChange={handleInputChange}
                          className="input-modern w-full"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Phone Number (Optional)
                        </label>
                        <input
                          type="tel"
                          name="phone_number"
                          placeholder="+251 911 234 567"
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
                      className="btn-modern btn-modern-primary !px-8 !py-3 rounded-2xl font-bold text-sm shadow-lg shadow-indigo-500/25 inline-flex items-center gap-2"
                    >
                      {submitting ? (
                        <>
                          <Spinner animation="border" size="sm" /> Submitting...
                        </>
                      ) : (
                        <>
                          Submit Complaint <FaArrowRight />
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
            <div className="glass-card p-6 sm:p-8 rounded-3xl shadow-xl border border-slate-200/80 dark:border-slate-800/80 max-w-2xl mx-auto">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                <FaSearch className="text-indigo-500" /> Track Resolution by Reference Number
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                Enter your reference code (e.g. <code>CMP-2026-4892</code>) received during submission.
              </p>

              {trackError && (
                <Alert variant="danger" className="rounded-2xl mb-4 text-xs">
                  {trackError}
                </Alert>
              )}

              <form onSubmit={handleTrackSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Reference Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CMP-2026-8492"
                    value={trackRefNumber}
                    onChange={(e) => setTrackRefNumber(e.target.value.toUpperCase())}
                    className="input-modern w-full font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Email Address (Optional)
                  </label>
                  <input
                    type="email"
                    placeholder="Associated email address"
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
                      <Spinner animation="border" size="sm" /> Searching Database...
                    </>
                  ) : (
                    <>
                      <FaSearch /> Search Resolution Status
                    </>
                  )}
                </button>
              </form>
            </div>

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
                      Ref #{trackedComplaint.reference_number}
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
                          ? 'badge-indigo text-indigo-700 dark:text-indigo-300'
                          : trackedComplaint.status === 'Closed'
                          ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          : 'badge-amber text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      <FaClock className="text-xs" /> {trackedComplaint.status}
                    </span>
                  </div>
                </div>

                {/* Complaint Details */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                    Your Submitted Description
                  </span>
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800">
                    {trackedComplaint.description}
                  </p>
                </div>

                {/* Official Resolution / Response */}
                {trackedComplaint.admin_response ? (
                  <div className="p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border-2 border-emerald-500/30">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                        <FaCheckCircle /> Official Management Response
                      </span>
                      {trackedComplaint.response_date && (
                        <span className="text-[11px] text-slate-400">
                          {new Date(trackedComplaint.response_date).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line mb-0 font-medium">
                      {trackedComplaint.admin_response}
                    </p>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
                    <FaInfoCircle className="text-sm shrink-0" />
                    <span>Your complaint is currently under review by our salon management team. A formal response will be posted here once investigated.</span>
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
