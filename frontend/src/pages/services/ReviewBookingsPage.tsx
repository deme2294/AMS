import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FaCalendarAlt, FaClock, FaUser, FaPhone, FaEnvelope, 
  FaCheck, FaTimes, FaUndo, FaSearch, FaSpinner, FaCommentAlt, FaTags, FaEdit 
} from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import { bookingApi, workflowApi } from '../../services/serviceService';
import PaginationBar from '../../components/ui/PaginationBar';
import { useBranch } from '../../context/BranchContext';

interface Booking {
  id: number;
  service_name: string;
  price: number;
  category_name: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  notes: string | null;
  booking_date: string;
  time_slot: string;
  status: string;
  approval_status: 'waiting' | 'approved' | 'rejected' | 'changes_requested';
  rejection_reason: string | null;
  approval_note: string | null;
  reference_number: string | null;
  barber_name: string | null;
  duration_minutes?: number;
}

const ReviewBookingsPage: React.FC = () => {
  const { t } = useTranslation();
  const { selectedBranchId, currentBranch } = useBranch();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'waiting' | 'approved' | 'rejected' | 'changes_requested'>('waiting');
  const [searchTerm, setSearchTerm] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 6;
  
  // Rejection modal/input states
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Request Changes modal/input states
  const [requestingChangesId, setRequestingChangesId] = useState<number | null>(null);
  const [changeRequests, setChangeRequests] = useState('');
  const [internalNote, setInternalNote] = useState('');

  // Quick Accept states
  const [quickRef, setQuickRef] = useState('');
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickSuccess, setQuickSuccess] = useState<string | null>(null);
  const [quickError, setQuickError] = useState<string | null>(null);

  // Queue Approval Feedback state
  const [approvalFeedback, setApprovalFeedback] = useState<{
    id: number;
    message: string;
    ticket?: string;
    queuePosition?: number;
    waitTime?: number;
  } | null>(null);

  const handleQuickAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickRef.trim()) {
      setQuickError(t('review_bookings.err_invalid_ref'));
      return;
    }
    setQuickLoading(true);
    setQuickError(null);
    setQuickSuccess(null);
    try {
      const res = await bookingApi.approveBookingByReference(quickRef.trim());
      if (res.success) {
        setQuickSuccess(t('review_bookings.quick_success', { ref: quickRef.trim() }));
        setQuickRef('');
        await fetchBookings();
        setTimeout(() => setQuickSuccess(null), 6000);
      } else {
        setQuickError(res.message || t('review_bookings.err_quick_accept'));
      }
    } catch (err: any) {
      setQuickError(err.message || t('review_bookings.err_quick_accept_generic'));
    } finally {
      setQuickLoading(false);
    }
  };

  const fetchBookings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await bookingApi.getBookings({ branch_id: selectedBranchId });
      if (res.success) {
        setBookings(res.data);
      } else {
        setError(t('review_bookings.err_fetch'));
      }
    } catch (err: any) {
      setError(err.message || t('review_bookings.err_load'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [selectedBranchId]);

  const handleApprove = async (id: number) => {
    setActionLoadingId(id);
    try {
      const res = await bookingApi.approveBooking(id);
      if (res.success) {
        // Update local state dynamically
        setBookings(prev => prev.map(b => b.id === id ? { ...b, approval_status: 'approved', status: 'confirmed' } : b));
        const q = res.data?.queue;
        setApprovalFeedback({
          id,
          message: res.message || t('review_bookings.approved_success'),
          ticket: q?.ticket_number || res.data?.reference_number,
          queuePosition: q?.queue_position,
          waitTime: q?.estimated_wait_time,
        });
        setTimeout(() => setApprovalFeedback(null), 8000);
      } else {
        alert(res.message || t('review_bookings.err_approve'));
      }
    } catch (err: any) {
      alert(err.message || t('review_bookings.err_approve_generic'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleOpenReject = (id: number) => {
    setRejectingId(id);
    setRejectionReason('');
  };

  const handleReject = async (id: number) => {
    if (!rejectionReason.trim()) {
      alert(t('review_bookings.err_rejection_reason'));
      return;
    }
    
    setActionLoadingId(id);
    try {
      const res = await bookingApi.rejectBooking(id, rejectionReason.trim());
      if (res.success) {
        setBookings(prev => prev.map(b => b.id === id ? { 
          ...b, 
          approval_status: 'rejected', 
          status: 'cancelled',
          rejection_reason: rejectionReason.trim()
        } : b));
        setRejectingId(null);
      } else {
        alert(res.message || t('review_bookings.err_reject'));
      }
    } catch (err: any) {
      alert(err.message || t('review_bookings.err_reject_generic'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleOpenRequestChanges = (id: number) => {
    setRequestingChangesId(id);
    setChangeRequests('');
    setInternalNote('');
  };

  const handleRequestChanges = async (id: number) => {
    if (!changeRequests.trim()) {
      alert(t('review_bookings.err_changes_needed'));
      return;
    }
    
    setActionLoadingId(id);
    try {
      const res = await workflowApi.requestChanges(id, changeRequests.trim(), internalNote.trim() || undefined);
      if (res.success) {
        setBookings(prev => prev.map(b => b.id === id ? { 
          ...b, 
          approval_status: 'changes_requested', 
          approval_note: changeRequests.trim()
        } : b));
        setRequestingChangesId(null);
      } else {
        alert(res.message || t('review_bookings.err_request_changes'));
      }
    } catch (err: any) {
      alert(err.message || t('review_bookings.err_request_changes_generic'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const formatTime = (timeStr: string) => {
    if (!timeStr) return 'N/A';
    try {
      const [hours, minutes] = timeStr.split(':');
      const date = new Date();
      date.setHours(parseInt(hours), parseInt(minutes));
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return timeStr;
    }
  };

  const filteredBookings = bookings.filter(booking => {
    const matchesTab = booking.approval_status === activeTab;
    const matchesSearch = 
      booking.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.customer_phone.includes(searchTerm) ||
      booking.service_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (booking.reference_number && booking.reference_number.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-8 py-2">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-2 h-5 bg-[#047857] rounded-full"></span>
            <h1 className="text-3xl font-heading font-black tracking-tight text-slate-900 dark:text-white">
              {t('review_bookings.title')}
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t('review_bookings.subtitle')}
          </p>
        </div>
        
        {/* Search bar */}
        <div className="relative w-full md:w-80">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={t('review_bookings.search_placeholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-modern pl-10"
          />
        </div>
      </div>

      {/* Quick Accept Widget */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-5 border-l-4 border-l-emerald-500"
      >
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-emerald-500/20 shrink-0">
            <FaCheck className="text-sm" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-slate-900 dark:text-white text-sm">{t('review_bookings.quick_accept_title')}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('review_bookings.quick_accept_desc')}</p>
          </div>
        </div>

        <form onSubmit={handleQuickAccept} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder={t('review_bookings.quick_accept_placeholder')}
              value={quickRef}
              onChange={(e) => {
                setQuickRef(e.target.value);
                if (quickError) setQuickError(null);
              }}
              className="input-modern font-mono"
              required
            />
          </div>
          <button
            type="submit"
            disabled={quickLoading}
            className="btn-modern-primary text-xs font-bold py-2.5 px-6 shrink-0 flex items-center justify-center gap-2"
          >
            {quickLoading ? (
              <>
                <FaSpinner className="animate-spin" /> {t('review_bookings.accepting')}
              </>
            ) : (
              <>
                <FaCheck /> {t('review_bookings.accept_into_queue')}
              </>
            )}
          </button>
        </form>

        {quickSuccess && (
          <div className="mt-3 p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl text-emerald-700 dark:text-emerald-400 text-xs font-semibold leading-relaxed">
            {quickSuccess}
          </div>
        )}
        {quickError && (
          <div className="mt-3 p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 rounded-xl text-rose-700 dark:text-rose-400 text-xs font-semibold leading-relaxed">
            {quickError}
          </div>
        )}
      </motion.div>

      {/* Queue Approval Feedback Banner */}
      <AnimatePresence>
        {approvalFeedback && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -8 }}
            className="p-4 bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-indigo-500/10 border-2 border-emerald-500/40 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/30">
                <FaCheck className="text-base" />
              </div>
              <div>
                <h4 className="font-heading font-bold text-sm text-emerald-900 dark:text-emerald-300">
                  {approvalFeedback.message}
                </h4>
                <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-600 dark:text-slate-300 font-medium">
                  {approvalFeedback.ticket && (
                    <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-lg border border-emerald-300/40">
                      {t('review_bookings.ticket_label')} <strong>{approvalFeedback.ticket}</strong>
                    </span>
                  )}
                  {approvalFeedback.queuePosition !== undefined && (
                    <span className="bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-lg border border-indigo-300/40">
                      {t('review_bookings.queue_position_label')} <strong>#{approvalFeedback.queuePosition}</strong>
                    </span>
                  )}
                  {approvalFeedback.waitTime !== undefined && (
                    <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-lg border border-amber-300/40">
                      {t('review_bookings.est_wait_label')} <strong>{approvalFeedback.waitTime} {t('review_bookings.mins_unit')}</strong>
                    </span>
                  )}
                </div>
              </div>
            </div>
            <button
              onClick={() => setApprovalFeedback(null)}
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors self-end sm:self-center"
            >
              {t('review_bookings.dismiss')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tab Filters */}
      <div className="flex flex-wrap gap-2 p-1.5 glass-panel w-fit">
        <button
          onClick={() => setActiveTab('waiting')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all duration-200 ${
            activeTab === 'waiting'
              ? 'bg-[#047857] text-white shadow-md shadow-[#047857]/25'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {t('review_bookings.tab_pending', { count: bookings.filter(b => b.approval_status === 'waiting').length })}
        </button>
        
        <button
          onClick={() => setActiveTab('approved')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all duration-200 ${
            activeTab === 'approved'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/25'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {t('review_bookings.tab_approved', { count: bookings.filter(b => b.approval_status === 'approved').length })}
        </button>
        
        <button
          onClick={() => setActiveTab('rejected')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all duration-200 ${
            activeTab === 'rejected'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-500/25'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {t('review_bookings.tab_rejected', { count: bookings.filter(b => b.approval_status === 'rejected').length })}
        </button>
        
        <button
          onClick={() => setActiveTab('changes_requested')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all duration-200 ${
            activeTab === 'changes_requested'
              ? 'bg-amber-500 text-white shadow-md shadow-amber-500/25'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {t('review_bookings.tab_changes', { count: bookings.filter(b => b.approval_status === 'changes_requested').length })}
        </button>
      </div>

      {/* Loading / Error States */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 glass-card">
          <FaSpinner className="animate-spin text-4xl text-indigo-600 mb-4" />
          <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">{t('review_bookings.loading')}</p>
        </div>
      ) : error ? (
        <div className="p-8 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/30 rounded-2xl text-center">
          <p className="text-rose-600 dark:text-rose-400 font-semibold text-sm">{error}</p>
          <button 
            onClick={fetchBookings}
            className="btn-modern-secondary mt-4 text-xs"
          >
            {t('review_bookings.retry')}
          </button>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="py-20 text-center glass-card">
          <p className="text-slate-800 dark:text-slate-200 font-heading font-bold text-base">{t('review_bookings.empty_title')}</p>
          <p className="text-slate-400 text-xs mt-1">{t('review_bookings.empty_hint')}</p>
        </div>
      ) : (
        <>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <AnimatePresence>
            {filteredBookings
              .slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)
              .map((booking) => (
              <motion.div
                key={booking.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.2 }}
                className="glass-card-hover p-6 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Header: Service Name & Reference */}
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold uppercase tracking-wider rounded-md border border-slate-200 dark:border-slate-700">
                        {booking.category_name}
                      </span>
                      <h3 className="text-lg font-heading font-bold text-slate-900 dark:text-white mt-1.5">
                        {booking.service_name}
                      </h3>
                    </div>
                    
                    <div className="text-right">
                      <span className="text-base font-heading font-black text-indigo-600 dark:text-indigo-400 block">{booking.price} ETB</span>
                      {booking.reference_number && (
                        <span className="text-[11px] font-mono font-semibold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-500 dark:text-slate-400 mt-1 block border border-slate-200 dark:border-slate-700">
                          {booking.reference_number}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div className="p-3.5 bg-slate-50/80 dark:bg-slate-850/60 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="flex items-center gap-2.5 text-xs">
                      <FaUser className="text-indigo-500 w-3.5 shrink-0" />
                      <span className="font-bold text-slate-900 dark:text-slate-100">{booking.customer_name}</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400">
                      <FaPhone className="text-slate-400 w-3.5 shrink-0" />
                      <span>{booking.customer_phone}</span>
                    </div>
                    {booking.customer_email && (
                      <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400 overflow-hidden text-ellipsis">
                        <FaEnvelope className="text-slate-400 w-3.5 shrink-0" />
                        <span className="truncate">{booking.customer_email}</span>
                      </div>
                    )}
                  </div>

                  {/* Date / Time / Barber Details */}
                  <div className="grid grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-300 font-medium">
                    <div className="flex items-center gap-2">
                      <FaCalendarAlt className="text-indigo-500" />
                      <span>{new Date(booking.booking_date).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FaClock className="text-purple-500" />
                      <span>{formatTime(booking.time_slot)}</span>
                    </div>
                  </div>

                  {/* Notes if present */}
                  {booking.notes && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-850/40 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-800/60 flex gap-2">
                      <FaCommentAlt className="text-slate-400 mt-0.5 shrink-0" />
                      <p className="italic">"{booking.notes}"</p>
                    </div>
                  )}

                  {/* Show rejection reason if tab is rejected */}
                  {activeTab === 'rejected' && booking.rejection_reason && (
                    <div className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/20 p-2.5 rounded-xl border border-rose-200 dark:border-rose-900/40 flex gap-2">
                      <FaTimes className="text-rose-500 mt-0.5 shrink-0" />
                      <p><span className="font-bold">{t('review_bookings.reason_label')}</span> {booking.rejection_reason}</p>
                    </div>
                  )}

                  {/* Show change requests if tab is changes_requested */}
                  {activeTab === 'changes_requested' && booking.approval_note && (
                    <div className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 p-2.5 rounded-xl border border-amber-200 dark:border-amber-900/40 flex gap-2">
                      <FaEdit className="text-amber-500 mt-0.5 shrink-0" />
                      <p><span className="font-bold">{t('review_bookings.requested_label')}</span> {booking.approval_note}</p>
                    </div>
                  )}
                </div>

                {/* Actions Section */}
                <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                  {activeTab === 'waiting' ? (
                    rejectingId === booking.id ? (
                      <div className="space-y-3">
                        <input
                          type="text"
                          placeholder={t('review_bookings.rejection_placeholder')}
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          className="input-modern text-xs"
                          required
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleReject(booking.id)}
                            disabled={actionLoadingId === booking.id}
                            className="btn-modern-danger flex-1 py-2 text-xs"
                          >
                            {actionLoadingId === booking.id ? (
                              <FaSpinner className="animate-spin" />
                            ) : (
                              <>{t('review_bookings.confirm_reject')}</>
                            )}
                          </button>
                          <button
                            onClick={() => setRejectingId(null)}
                            className="btn-modern-secondary px-3 py-2 text-xs"
                          >
                            {t('review_bookings.cancel')}
                          </button>
                        </div>
                      </div>
                    ) : requestingChangesId === booking.id ? (
                      <div className="space-y-3">
                        <textarea
                          placeholder={t('review_bookings.changes_placeholder')}
                          value={changeRequests}
                          onChange={(e) => setChangeRequests(e.target.value)}
                          className="input-modern text-xs min-h-[70px]"
                          required
                        />
                        <textarea
                          placeholder={t('review_bookings.internal_note_placeholder')}
                          value={internalNote}
                          onChange={(e) => setInternalNote(e.target.value)}
                          className="input-modern text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleRequestChanges(booking.id)}
                            disabled={actionLoadingId === booking.id}
                            className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-xs rounded-xl flex-1 flex items-center justify-center gap-1.5 transition-all shadow-md shadow-amber-500/20"
                          >
                            {actionLoadingId === booking.id ? (
                              <FaSpinner className="animate-spin" />
                            ) : (
                              <>{t('review_bookings.send_request')}</>
                            )}
                          </button>
                          <button
                            onClick={() => setRequestingChangesId(null)}
                            className="btn-modern-secondary px-3 py-2 text-xs"
                          >
                            {t('review_bookings.cancel')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApprove(booking.id)}
                          disabled={actionLoadingId !== null}
                          className="flex-1 py-2 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 active:scale-95 transition-all"
                        >
                          {actionLoadingId === booking.id ? (
                            <FaSpinner className="animate-spin" />
                          ) : (
                            <>
                              <FaCheck /> {t('review_bookings.approve')}
                            </>
                          )}
                        </button>
                        
                        <button
                          onClick={() => handleOpenRequestChanges(booking.id)}
                          disabled={actionLoadingId !== null}
                          className="btn-modern-secondary py-2 px-3 text-xs"
                        >
                          <FaEdit className="text-amber-500" /> {t('review_bookings.changes')}
                        </button>
                        
                        <button
                          onClick={() => handleOpenReject(booking.id)}
                          disabled={actionLoadingId !== null}
                          className="btn-modern-secondary py-2 px-3 text-xs hover:border-rose-300 dark:hover:border-rose-800"
                        >
                          <FaTimes className="text-rose-500" /> {t('review_bookings.reject')}
                        </button>
                      </div>
                    )
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                      <FaTags />
                      <span>{t('review_bookings.status_marked_as')} <span className="font-bold text-slate-800 dark:text-slate-200 capitalize">{booking.approval_status}</span></span>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <PaginationBar
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(filteredBookings.length / ITEMS_PER_PAGE))}
          totalItems={filteredBookings.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={(page) => {
            setCurrentPage(page);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
        </>
      )}
    </div>
  );
};

export default ReviewBookingsPage;
