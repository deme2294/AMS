import React, { useState, useEffect } from 'react';
import { request } from '../../services/apiService';
import { Link } from 'react-router-dom';
import { useAuth } from '../../components/Auth/AuthContext';

interface ComplaintAnalytics {
  total: number;
  statusBreakdown: Array<{ status: string; count: number }>;
  priorityBreakdown: Array<{ priority: string; count: number }>;
  typeBreakdown: Array<{ complaint_type: string; count: number }>;
  categoryBreakdown: Array<{ name: string; count: number }>;
  recentComplaints: Array<{
    complaint_id: number;
    reference_number?: string;
    title: string;
    name?: string;
    status: string;
    priority: string;
    created_at: string;
  }>;
}

const statusColors: Record<string, string> = {
  Pending: 'bg-amber-500',
  'In Progress': 'bg-sky-500',
  Resolved: 'bg-[#7C3AED]',
  Closed: 'bg-slate-500',
  Approved: 'bg-[#A78BFA]',
  Assigned: 'bg-teal-500',
};

const priorityColors: Record<string, string> = {
  High: 'bg-rose-500',
  Critical: 'bg-rose-600',
  Medium: 'bg-amber-500',
  Low: 'bg-[#7C3AED]',
};

const ComplaintAnalyticsPage: React.FC = () => {
  const { user, isCustomer, isBarber } = useAuth();
  const [analytics, setAnalytics] = useState<ComplaintAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const rolePrefix =
    String((user as any)?.role_name || (user as any)?.role || 'admin').toLowerCase();

  const loadAnalytics = async () => {
    if (isCustomer) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await request<{ success: boolean; data: ComplaintAnalytics }>(
        '/complaints/analytics',
        { method: 'GET' }
      );
      if (res?.success) {
        setAnalytics(res.data);
      } else {
        setError('Failed to load analytics data');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load analytics data');
      console.error('Complaint analytics error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [isCustomer]);

  if (isCustomer) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <div className="bg-white dark:bg-[#1E293B] border border-[#E5E7EB] dark:border-[#334155] rounded-2xl p-8 text-center shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            Staff & Admin Analytics Only
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            Complaint analytics are available only to Administrators and assigned Barbers. You can submit and track your own complaints from the Complaints page.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/customer/complaints"
              className="px-5 py-2.5 bg-[#7C3AED] hover:bg-[#4C1D95] text-white text-sm font-semibold rounded-xl transition-colors"
            >
              My Complaints
            </Link>
            <Link
              to="/customer/dashboard/overview"
              className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-semibold rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
        <div className="space-y-2">
          <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse w-64"></div>
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse w-48"></div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white dark:bg-[#1E293B] rounded-2xl shadow-sm p-5 border border-[#E5E7EB] dark:border-[#334155]">
              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded animate-pulse w-24 mb-4"></div>
              <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded animate-pulse w-16"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 sm:p-6 max-w-4xl mx-auto">
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 rounded-2xl p-8 text-center">
          <svg className="h-12 w-12 text-rose-500 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h3 className="text-lg font-bold text-rose-800 dark:text-rose-200 mb-1">Unable to Load Analytics</h3>
          <p className="text-sm text-rose-600 dark:text-rose-400 mb-5">{error}</p>
          <button
            onClick={loadAnalytics}
            className="px-5 py-2.5 bg-[#7C3AED] hover:bg-[#4C1D95] text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const totalCount = analytics?.total || 0;
  const pendingCount = analytics?.statusBreakdown?.find((s) => s.status === 'Pending')?.count || 0;
  const inProgressCount = analytics?.statusBreakdown?.find((s) => s.status === 'In Progress')?.count || 0;
  const resolvedCount = analytics?.statusBreakdown?.find((s) => s.status === 'Resolved')?.count || 0;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-heading font-black text-slate-900 dark:text-white tracking-tight">
              Complaint Analytics
            </h1>
            {isBarber && (
              <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-[#F5F3FF] dark:bg-emerald-950/60 text-[#7C3AED] dark:text-emerald-300 border border-[#DDD6FE] dark:border-emerald-800/60 whitespace-nowrap">
                Assigned to Me
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isBarber
              ? 'Metrics and status breakdown for complaints assigned to you by Admin'
              : 'Comprehensive complaint metrics, resolution tracking, and reports'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={loadAnalytics}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-[#1E293B] rounded-xl shadow-sm border border-[#E5E7EB] dark:border-[#334155] hover:bg-[#F5F3FF] dark:hover:bg-emerald-950/40 text-sm font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap transition-colors"
          >
            <svg className="h-4 w-4 text-[#7C3AED] dark:text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>Refresh</span>
          </button>
          <Link
            to={`/${rolePrefix}/dashboard/overview`}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#7C3AED] hover:bg-[#4C1D95] rounded-xl shadow-sm text-sm font-semibold text-white whitespace-nowrap transition-colors"
          >
            <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2v8a2 2 0 002 2h10a2 2 0 002-2V10l2 2" />
            </svg>
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-white dark:bg-[#1E293B] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#334155] border-t-2 border-t-[#7C3AED] shadow-sm min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Complaints
              </p>
              <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1.5">{totalCount}</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#F5F3FF] dark:bg-emerald-950/60 text-[#7C3AED] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E293B] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#334155] border-t-2 border-t-[#A78BFA] shadow-sm min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Pending
              </p>
              <p className="text-3xl font-extrabold text-[#5B21B6] dark:text-[#EDE9FE] mt-1.5">{pendingCount}</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#EDE9FE]/50 dark:bg-[#A78BFA]/15 text-[#5B21B6] dark:text-[#EDE9FE] flex items-center justify-center shrink-0">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E293B] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#334155] border-t-2 border-t-sky-600 shadow-sm min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                In Progress
              </p>
              <p className="text-3xl font-extrabold text-sky-600 dark:text-sky-400 mt-1.5">{inProgressCount}</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E293B] rounded-2xl p-5 border border-[#E5E7EB] dark:border-[#334155] border-t-2 border-t-emerald-500 shadow-sm min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Resolved
              </p>
              <p className="text-3xl font-extrabold text-[#7C3AED] dark:text-emerald-400 mt-1.5">{resolvedCount}</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.677 7.677a9 9 0 11-11.345-11.345 9 9 0 0111.345 11.345z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Breakdown Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
        <div className="bg-white dark:bg-[#1E293B] rounded-2xl shadow-sm p-5 sm:p-6 border border-[#E5E7EB] dark:border-[#334155]">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
            <svg className="h-5 w-5 text-[#7C3AED] dark:text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <span>Complaints by Status</span>
          </h3>
          {analytics?.statusBreakdown && analytics.statusBreakdown.length > 0 ? (
            <div className="space-y-4">
              {analytics.statusBreakdown.map((status) => {
                const color = statusColors[status.status] || 'bg-slate-400';
                const percentage = totalCount > 0 ? ((status.count / totalCount) * 100).toFixed(1) : '0.0';
                return (
                  <div key={status.status}>
                    <div className="flex justify-between items-center mb-1.5 text-sm">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">{status.status}</span>
                      <span className="font-bold text-slate-900 dark:text-white">{status.count} ({percentage}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`${color} h-2.5 rounded-full transition-all duration-500 ease-out`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-sm text-slate-500 dark:text-slate-400">No status data available</div>
          )}
        </div>

        <div className="bg-white dark:bg-[#1E293B] rounded-2xl shadow-sm p-5 sm:p-6 border border-[#E5E7EB] dark:border-[#334155]">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
            <svg className="h-5 w-5 text-[#7C3AED] dark:text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
            </svg>
            <span>Complaints by Category</span>
          </h3>
          {analytics?.categoryBreakdown && analytics.categoryBreakdown.length > 0 ? (
            <div className="space-y-4">
              {analytics.categoryBreakdown.slice(0, 6).map((category, index) => {
                const maxCount = Math.max(...analytics.categoryBreakdown.map((c) => c.count));
                const percentage = maxCount > 0 ? ((category.count / maxCount) * 100).toFixed(1) : '0.0';
                const categoryColors = [
                  'bg-[#7C3AED]',
                  'bg-[#6D28D9]',
                  'bg-[#A78BFA]',
                  'bg-sky-500',
                  'bg-teal-500',
                  'bg-emerald-400',
                ];
                const bgColor = categoryColors[index % categoryColors.length];
                return (
                  <div key={index}>
                    <div className="flex justify-between items-center mb-1.5 text-sm gap-2">
                      <span className="font-medium text-slate-700 dark:text-slate-200 truncate">{category.name}</span>
                      <span className="font-bold text-slate-900 dark:text-white shrink-0">{category.count}</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`${bgColor} h-2.5 rounded-full transition-all duration-500 ease-out`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-sm text-slate-500 dark:text-slate-400">No category data available</div>
          )}
        </div>

        <div className="bg-white dark:bg-[#1E293B] rounded-2xl shadow-sm p-5 sm:p-6 border border-[#E5E7EB] dark:border-[#334155]">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
            <svg className="h-5 w-5 text-[#A78BFA] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <span>Complaints by Priority</span>
          </h3>
          {analytics?.priorityBreakdown && analytics.priorityBreakdown.length > 0 ? (
            <div className="space-y-4">
              {analytics.priorityBreakdown.map((priority) => {
                const color = priorityColors[priority.priority] || 'bg-slate-400';
                const percentage = totalCount > 0 ? ((priority.count / totalCount) * 100).toFixed(1) : '0.0';
                return (
                  <div key={priority.priority}>
                    <div className="flex justify-between items-center mb-1.5 text-sm">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">{priority.priority}</span>
                      <span className="font-bold text-slate-900 dark:text-white">{priority.count} ({percentage}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`${color} h-2.5 rounded-full transition-all duration-500 ease-out`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-sm text-slate-500 dark:text-slate-400">No priority data available</div>
          )}
        </div>

        <div className="bg-white dark:bg-[#1E293B] rounded-2xl shadow-sm p-5 sm:p-6 border border-[#E5E7EB] dark:border-[#334155]">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
            <svg className="h-5 w-5 text-[#7C3AED] dark:text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
            <span>Complaints by Type</span>
          </h3>
          {analytics?.typeBreakdown && analytics.typeBreakdown.length > 0 ? (
            <div className="space-y-4">
              {analytics.typeBreakdown.map((type) => {
                const percentage = totalCount > 0 ? ((type.count / totalCount) * 100).toFixed(1) : '0.0';
                return (
                  <div key={type.complaint_type}>
                    <div className="flex justify-between items-center mb-1.5 text-sm">
                      <span className="font-semibold text-slate-700 dark:text-slate-200 capitalize">{type.complaint_type}</span>
                      <span className="font-bold text-slate-900 dark:text-white">{type.count} ({percentage}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="bg-[#6D28D9] h-2.5 rounded-full transition-all duration-500 ease-out"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-sm text-slate-500 dark:text-slate-400">No type data available</div>
          )}
        </div>
      </div>

      {/* Recent Complaints Table */}
      <div className="bg-white dark:bg-[#1E293B] rounded-2xl shadow-sm p-5 sm:p-6 border border-[#E5E7EB] dark:border-[#334155]">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
          <svg className="h-5 w-5 text-[#7C3AED] dark:text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Recent Complaints</span>
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E5E7EB] dark:divide-[#334155]">
            <thead className="bg-slate-50 dark:bg-[#0F172A]">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Title</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Priority</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#334155]">
              {analytics?.recentComplaints?.slice(0, 10).map((complaint) => (
                <tr key={complaint.complaint_id} className="hover:bg-[#F5F3FF]/60 dark:hover:bg-emerald-950/30 transition-colors">
                  <td className="px-4 py-3.5 whitespace-nowrap text-sm text-slate-900 dark:text-white font-medium">
                    {complaint.title}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-[#F5F3FF] dark:bg-emerald-950/60 text-[#7C3AED] dark:text-emerald-300 border border-[#DDD6FE] dark:border-emerald-800/60">
                      {complaint.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                        complaint.priority === 'High' || complaint.priority === 'Critical'
                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                          : complaint.priority === 'Medium'
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                          : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {complaint.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                    {new Date(complaint.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </td>
                </tr>
              ))}
              {(!analytics?.recentComplaints || analytics.recentComplaints.length === 0) && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    No recent complaints
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ComplaintAnalyticsPage;
