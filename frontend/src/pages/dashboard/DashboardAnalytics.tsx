import React, { useState, useEffect, useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line, Pie, Doughnut } from 'react-chartjs-2';
import {
  analyticsApi,
  publicServiceApi,
  ServiceStats,
  DailyBooking,
  MonthlyBooking,
  CategoryBreakdown,
  ServiceBreakdown,
  BarberPerformance,
  StatusDistribution,
  RevenueStats,
} from '../../services/serviceService';
import { request } from '../../services/apiService';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const EMERALD_PALETTE = [
  '#7C3AED', // Primary Emerald
  '#0284C7', // Sky
  '#F59E0B', // Amber
  '#6366F1', // Indigo
  '#0D9488', // Teal
  '#EA580C', // Orange
  '#E11D48', // Rose
];

const STATUS_COLOR_MAP: Record<string, string> = {
  completed: '#7C3AED',
  approved: '#6366F1',
  serving: '#06B6D4',
  queued: '#8B5CF6',
  pending: '#F59E0B',
  waiting: '#F59E0B',
  changes_requested: '#EA580C',
  rejected: '#E11D48',
  cancelled: '#E11D48',
};

type AnalyticsTab = 'overview' | 'daily' | 'weekly' | 'monthly' | 'services' | 'barbers' | 'revenue' | 'complaints';
type ChartForm = 'all' | 'curve' | 'bar' | 'pie';
type PriceTier = 'all' | 'budget' | 'standard' | 'premium';

const DashboardAnalytics: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  const [serviceStats, setServiceStats] = useState<ServiceStats | null>(null);
  const [dailyBookings, setDailyBookings] = useState<DailyBooking[]>([]);
  const [monthlyBookings, setMonthlyBookings] = useState<MonthlyBooking[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryBreakdown[]>([]);
  const [serviceBreakdown, setServiceBreakdown] = useState<ServiceBreakdown[]>([]);
  const [barberPerformance, setBarberPerformance] = useState<BarberPerformance[]>([]);
  const [statusDistribution, setStatusDistribution] = useState<StatusDistribution | null>(null);
  const [revenueStats, setRevenueStats] = useState<RevenueStats | null>(null);
  const [complaintStats, setComplaintStats] = useState<any>(null);
  const [allServicesList, setAllServicesList] = useState<any[]>([]);

  const [activeTab, setActiveTab] = useState<AnalyticsTab>('overview');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [priceTier, setPriceTier] = useState<PriceTier>('all');
  const [chartForm, setChartForm] = useState<ChartForm>('all');
  const [allCategoryOptions, setAllCategoryOptions] = useState<string[]>([]);

  useEffect(() => {
    const syncTheme = () => {
      setIsDarkMode(document.documentElement.classList.contains('dark'));
    };
    window.addEventListener('ams-theme-change', syncTheme);
    window.addEventListener('storage', syncTheme);
    return () => {
      window.removeEventListener('ams-theme-change', syncTheme);
      window.removeEventListener('storage', syncTheme);
    };
  }, []);

  useEffect(() => {
    publicServiceApi.getCategories()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setAllCategoryOptions(res.data.map((c) => c.category_name).filter(Boolean));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadAnalyticsData();
  }, [selectedCategory, priceTier]);

  const loadAnalyticsData = async () => {
    try {
      setLoading(true);
      setError(null);

      const filters = {
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        price_tier: priceTier !== 'all' ? priceTier : undefined,
      };

      const [
        statsRes,
        dailyRes,
        monthlyRes,
        categoryRes,
        serviceRes,
        barberRes,
        statusRes,
        revenueRes,
      ] = await Promise.all([
        analyticsApi.getServiceStats(filters),
        analyticsApi.getDailyBookings(30, filters),
        analyticsApi.getMonthlyBookings(12, filters),
        analyticsApi.getCategoryBreakdown(filters),
        analyticsApi.getServiceBreakdown(filters),
        analyticsApi.getBarberPerformance(filters),
        analyticsApi.getStatusDistribution(filters),
        analyticsApi.getRevenueStats(filters),
      ]);

      if (statsRes.success) setServiceStats(statsRes.data);
      if (dailyRes.success) setDailyBookings(dailyRes.data);
      if (monthlyRes.success) setMonthlyBookings(monthlyRes.data);
      if (categoryRes.success) setCategoryBreakdown(categoryRes.data);
      if (serviceRes.success) setServiceBreakdown(serviceRes.data);
      if (barberRes.success) setBarberPerformance(barberRes.data);
      if (statusRes.success) setStatusDistribution(statusRes.data);
      if (revenueRes.success) setRevenueStats(revenueRes.data);

      const [compSettled, svcSettled] = await Promise.allSettled([
        request<{ success: boolean; data: any }>('/complaints/analytics'),
        publicServiceApi.getAll(),
      ]);
      if (compSettled.status === 'fulfilled' && compSettled.value?.success) {
        setComplaintStats(compSettled.value.data);
      }
      if (svcSettled.status === 'fulfilled' && svcSettled.value?.success) {
        setAllServicesList(svcSettled.value.data || []);
      }
    } catch (err) {
      console.error('Error loading analytics:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const textColor = isDarkMode ? '#CBD5E1' : '#334155';
  const gridColor = isDarkMode ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.06)';

  const cartesianOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index' as const, intersect: false },
      plugins: {
        legend: {
          position: 'top' as const,
          labels: { color: textColor, usePointStyle: true, boxWidth: 8, padding: 14 },
        },
        tooltip: {
          backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
          titleColor: isDarkMode ? '#f8fafc' : '#0f172a',
          bodyColor: isDarkMode ? '#cbd5e1' : '#334155',
          borderColor: '#DDD6FE',
          borderWidth: 1,
          padding: 10,
        },
      },
      scales: {
        x: {
          ticks: { color: textColor, font: { size: 11 } },
          grid: { color: gridColor },
        },
        y: {
          beginAtZero: true,
          suggestedMax: 5,
          ticks: {
            color: textColor,
            font: { size: 11 },
            precision: 0,
            maxTicksLimit: 8,
          },
          grid: { color: gridColor },
        },
      },
    }),
    [isDarkMode, textColor, gridColor]
  );

  const radialOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom' as const,
          labels: { color: textColor, usePointStyle: true, boxWidth: 9, padding: 14 },
        },
        tooltip: {
          backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
          titleColor: isDarkMode ? '#f8fafc' : '#0f172a',
          bodyColor: isDarkMode ? '#cbd5e1' : '#334155',
          borderColor: '#DDD6FE',
          borderWidth: 1,
          padding: 10,
        },
      },
    }),
    [isDarkMode, textColor]
  );

  // Weekly aggregation from dailyBookings (last 30 days grouped into 7-day buckets)
  const weeklyBookings = useMemo(() => {
    if (!dailyBookings.length) return [];
    const weeks: Array<{ label: string; total: number; approved: number; pending: number; completed: number }> = [];
    for (let i = 0; i < dailyBookings.length; i += 7) {
      const slice = dailyBookings.slice(i, i + 7);
      const start = new Date(slice[0].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const end = new Date(slice[slice.length - 1].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      weeks.push({
        label: `Wk ${weeks.length + 1} (${start}–${end})`,
        total: slice.reduce((s, d) => s + Number(d.total || 0), 0),
        approved: slice.reduce((s, d) => s + Number(d.approved || 0), 0),
        pending: slice.reduce((s, d) => s + Number(d.pending || 0), 0),
        completed: slice.reduce((s, d) => s + Number(d.completed || 0), 0),
      });
    }
    return weeks;
  }, [dailyBookings]);

  // Unique category list for filter dropdown (preserves all options even when one category is selected)
  const availableCategories = useMemo(() => {
    const names = new Set<string>(allCategoryOptions);
    categoryBreakdown.forEach((c) => {
      if (c.category) names.add(c.category);
    });
    serviceBreakdown.forEach((s) => {
      if (s.category) names.add(s.category);
    });
    return Array.from(names);
  }, [allCategoryOptions, categoryBreakdown, serviceBreakdown]);

  // Filtered services by Category & Price Tier
  const filteredServices = useMemo(() => {
    return serviceBreakdown.filter((s) => {
      if (selectedCategory !== 'all' && s.category !== selectedCategory) return false;
      const p = Number(s.price || 0);
      if (priceTier === 'budget' && p >= 300) return false;
      if (priceTier === 'standard' && (p < 300 || p > 700)) return false;
      if (priceTier === 'premium' && p <= 700) return false;
      return true;
    });
  }, [serviceBreakdown, selectedCategory, priceTier]);

  const filteredCategories = useMemo(() => {
    return categoryBreakdown.filter((c) => {
      if (selectedCategory !== 'all' && c.category !== selectedCategory) return false;
      const p = Number(c.avg_price || 0);
      if (priceTier === 'budget' && p >= 300) return false;
      if (priceTier === 'standard' && (p < 300 || p > 700)) return false;
      if (priceTier === 'premium' && p <= 700) return false;
      return true;
    });
  }, [categoryBreakdown, selectedCategory, priceTier]);

  // Price Tier distribution for Pie/Bar analytics
  const priceTierStats = useMemo(() => {
    const buckets = {
      budget: { label: 'Budget (< 300 ETB)', bookings: 0, revenue: 0, count: 0 },
      standard: { label: 'Standard (300–700 ETB)', bookings: 0, revenue: 0, count: 0 },
      premium: { label: 'Premium (> 700 ETB)', bookings: 0, revenue: 0, count: 0 },
    };
    const source = selectedCategory === 'all'
      ? serviceBreakdown
      : serviceBreakdown.filter((s) => s.category === selectedCategory);

    source.forEach((s) => {
      const p = Number(s.price || 0);
      const bk = Number(s.total_bookings || 0);
      const comp = Number(s.completed || 0);
      const target = p < 300 ? buckets.budget : p <= 700 ? buckets.standard : buckets.premium;
      target.count += 1;
      target.bookings += bk;
      target.revenue += (comp || bk) * p;
    });
    return Object.values(buckets);
  }, [serviceBreakdown, selectedCategory]);

  const completionRate = useMemo(() => {
    const total = Number(serviceStats?.total || 0);
    const completed = Number(serviceStats?.completed || 0);
    if (!total) return 0;
    return Math.round((completed / total) * 100);
  }, [serviceStats]);

  const avgCompletedTicket = useMemo(() => {
    const totalCompleted = Number(serviceStats?.completed || 0);
    const totalRev = Number(revenueStats?.total || 0);
    if (totalCompleted > 0 && totalRev > 0) return totalRev / totalCompleted;
    const avgFromCats =
      categoryBreakdown.length > 0
        ? categoryBreakdown.reduce((sum, c) => sum + Number(c.avg_price || 0), 0) / categoryBreakdown.length
        : 0;
    return avgFromCats || 350;
  }, [serviceStats, revenueStats, categoryBreakdown]);

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-14 w-14 border-b-2 border-[#7C3AED] mx-auto mb-4" />
          <p className="text-slate-600 dark:text-slate-300 font-medium">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-2xl p-8 text-center">
          <h3 className="text-xl font-semibold text-rose-800 dark:text-rose-200 mb-2">Error Loading Analytics</h3>
          <p className="text-rose-600 dark:text-rose-300 mb-6">{error}</p>
          <button
            onClick={loadAnalyticsData}
            className="px-6 py-2.5 bg-rose-600 text-white rounded-xl hover:bg-rose-700 transition-colors font-semibold"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Status Pie/Donut data
  const rawStatuses =
    statusDistribution?.booking_status?.length
      ? statusDistribution.booking_status
      : statusDistribution?.approval_status || [];

  const statusLabels = rawStatuses.map((s) =>
    String(s.status || 'Unknown')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
  );
  const statusValues = rawStatuses.map((s) => Number(s.count || 0));
  const statusColors = rawStatuses.map(
    (s, i) =>
      STATUS_COLOR_MAP[String(s.status || '').toLowerCase()] ||
      EMERALD_PALETTE[i % EMERALD_PALETTE.length]
  );

  const statusPieData = {
    labels: statusLabels.length ? statusLabels : ['Completed', 'Waiting / Pending', 'Approved', 'Serving'],
    datasets: [
      {
        data: statusLabels.length
          ? statusValues
          : [
              serviceStats?.completed || 0,
              serviceStats?.inQueue || serviceStats?.pending || 0,
              serviceStats?.approved || 0,
              serviceStats?.serving || 0,
            ],
        backgroundColor: statusLabels.length ? statusColors : ['#7C3AED', '#F59E0B', '#6366F1', '#06B6D4'],
        borderWidth: 2,
        borderColor: isDarkMode ? '#0f172a' : '#ffffff',
      },
    ],
  };

  // Helper to build multi-form dataset for Daily / Weekly / Monthly
  const buildTimeSeriesData = (
    labels: string[],
    totals: number[],
    completeds: number[],
    pendings: number[],
    approveds: number[],
    asLine: boolean
  ) => ({
    labels,
    datasets: [
      {
        label: 'Total Booked',
        data: totals,
        backgroundColor: asLine ? 'rgba(2, 132, 199, 0.14)' : '#0284C7',
        borderColor: '#0284C7',
        fill: asLine,
        tension: 0.42,
        borderRadius: asLine ? undefined : 6,
      },
      {
        label: 'Completed',
        data: completeds,
        backgroundColor: asLine ? 'rgba(124, 58, 237, 0.18)' : '#7C3AED',
        borderColor: '#7C3AED',
        fill: asLine,
        tension: 0.42,
        borderRadius: asLine ? undefined : 6,
      },
      {
        label: 'Waiting / Pending',
        data: pendings,
        backgroundColor: asLine ? 'rgba(245, 158, 11, 0.10)' : '#F59E0B',
        borderColor: '#F59E0B',
        fill: false,
        tension: 0.42,
        borderRadius: asLine ? undefined : 6,
      },
      {
        label: 'Approved',
        data: approveds,
        backgroundColor: asLine ? 'rgba(99, 102, 241, 0.14)' : '#6366F1',
        borderColor: '#6366F1',
        fill: false,
        tension: 0.42,
        borderRadius: asLine ? undefined : 6,
      },
    ],
  });

  const dailyLabels = dailyBookings.map((d) =>
    new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  );
  const weeklyLabels = weeklyBookings.map((w) => w.label);
  const monthlyLabels = monthlyBookings.map((m) => m.month_name);

  const categoryBarData = {
    labels: filteredCategories.map((c) => c.category || 'Uncategorized'),
    datasets: [
      {
        label: 'Total Booked',
        data: filteredCategories.map((c) => Number(c.total_bookings || 0)),
        backgroundColor: '#0284C7',
        borderRadius: 6,
      },
      {
        label: 'Completed',
        data: filteredCategories.map((c) => Number(c.completed || 0)),
        backgroundColor: '#7C3AED',
        borderRadius: 6,
      },
    ],
  };

  const categoryIncomePieData = {
    labels: filteredCategories.map((c) => c.category || 'Uncategorized'),
    datasets: [
      {
        label: 'Income (ETB)',
        data: filteredCategories.map((c) =>
          Math.round(Number(c.completed || c.total_bookings || 0) * Number(c.avg_price || 0))
        ),
        backgroundColor: EMERALD_PALETTE,
        borderWidth: 2,
        borderColor: isDarkMode ? '#0f172a' : '#ffffff',
      },
    ],
  };

  const topServices = filteredServices.slice(0, 8);
  const topServicesBarData = {
    labels: topServices.map((s) => (s.service.length > 18 ? `${s.service.slice(0, 18)}…` : s.service)),
    datasets: [
      {
        label: 'Booked',
        data: topServices.map((s) => Number(s.total_bookings || 0)),
        backgroundColor: '#0284C7',
        borderRadius: 6,
      },
      {
        label: 'Completed',
        data: topServices.map((s) => Number(s.completed || 0)),
        backgroundColor: '#7C3AED',
        borderRadius: 6,
      },
    ],
  };

  const lastSixMonths = monthlyBookings.slice(-6);
  const revenueCurveData = {
    labels: lastSixMonths.map((m) => m.month_name),
    datasets: [
      {
        label: 'Completed Income (ETB)',
        data: lastSixMonths.map((m) => Math.round(Number(m.completed || 0) * avgCompletedTicket)),
        borderColor: '#7C3AED',
        backgroundColor: 'rgba(124, 58, 237, 0.16)',
        fill: true,
        tension: 0.42,
        pointRadius: 5,
      },
      {
        label: 'Projected Bookings Value (ETB)',
        data: lastSixMonths.map((m) => Math.round(Number(m.total || 0) * avgCompletedTicket)),
        borderColor: '#0284C7',
        backgroundColor: 'rgba(2, 132, 199, 0.10)',
        borderDash: [5, 5],
        fill: false,
        tension: 0.42,
        pointRadius: 4,
      },
    ],
  };

  const barberBarData = {
    labels: barberPerformance.map((b) => b.barber_name),
    datasets: [
      {
        label: 'Total Assigned',
        data: barberPerformance.map((b) => Number(b.total_bookings || 0)),
        backgroundColor: '#0284C7',
        borderRadius: 6,
      },
      {
        label: 'Completed',
        data: barberPerformance.map((b) => Number(b.completed_bookings || 0)),
        backgroundColor: '#7C3AED',
        borderRadius: 6,
      },
    ],
  };

  const renderTimeAnalyticsSection = (
    title: string,
    subtitle: string,
    labels: string[],
    totals: number[],
    completeds: number[],
    pendings: number[],
    approveds: number[]
  ) => {
    const totalSum = totals.reduce((a, b) => a + b, 0);
    const compSum = completeds.reduce((a, b) => a + b, 0);
    const pendSum = pendings.reduce((a, b) => a + b, 0);
    const appSum = approveds.reduce((a, b) => a + b, 0);

    const summaryPieData = {
      labels: ['Completed', 'Waiting / Pending', 'Approved'],
      datasets: [
        {
          data: [compSum, pendSum, appSum],
          backgroundColor: ['#7C3AED', '#F59E0B', '#6366F1'],
          borderWidth: 2,
          borderColor: isDarkMode ? '#0f172a' : '#ffffff',
        },
      ],
    };

    const showCurve = chartForm === 'all' || chartForm === 'curve';
    const showBar = chartForm === 'all' || chartForm === 'bar';
    const showPie = chartForm === 'all' || chartForm === 'pie';

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="glass-card p-4 border-t-2 border-t-[#6D28D9]">
            <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Period Total</p>
            <p className="text-2xl font-heading font-black text-slate-900 dark:text-white mt-1">{totalSum}</p>
          </div>
          <div className="glass-card p-4 border-t-2 border-t-[#7C3AED]">
            <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Completed</p>
            <p className="text-2xl font-heading font-black text-[#7C3AED] dark:text-emerald-400 mt-1">{compSum}</p>
          </div>
          <div className="glass-card p-4 border-t-2 border-t-amber-500">
            <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Waiting / Pending</p>
            <p className="text-2xl font-heading font-black text-amber-600 dark:text-amber-400 mt-1">{pendSum}</p>
          </div>
          <div className="glass-card p-4 border-t-2 border-t-[#10B981]">
            <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Approved</p>
            <p className="text-2xl font-heading font-black text-emerald-600 dark:text-emerald-300 mt-1">{appSum}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {showCurve && (
            <div className="glass-card p-6">
              <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">{title} — Curve</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">{subtitle}</p>
              <div className="h-80">
                <Line data={buildTimeSeriesData(labels, totals, completeds, pendings, approveds, true)} options={cartesianOptions} />
              </div>
            </div>
          )}

          {showBar && (
            <div className="glass-card p-6">
              <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">{title} — Bar Graph</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">{subtitle}</p>
              <div className="h-80">
                <Bar data={buildTimeSeriesData(labels, totals, completeds, pendings, approveds, false)} options={cartesianOptions} />
              </div>
            </div>
          )}

          {showPie && (
            <div className="glass-card p-6 lg:col-span-2">
              <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">{title} — Status Share (Pie / Donut)</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Completed vs Waiting vs Approved share for this period</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="h-72">
                  <Pie data={summaryPieData} options={radialOptions} />
                </div>
                <div className="h-72">
                  <Doughnut data={summaryPieData} options={radialOptions} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5 sm:space-y-6 w-full min-w-0 overflow-x-hidden">
      {/* Header Banner */}
      <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#4C1D95] via-[#7C3AED] to-[#6D28D9] text-white shadow-xl border border-[#A78BFA]/25 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-[#EDE9FE] text-xs font-bold uppercase tracking-wider mb-2">
            <span className="w-2 h-2 rounded-full bg-[#EDE9FE] animate-pulse" />
            Business Intelligence
          </span>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-heading font-black tracking-tight break-words">
            Analytics & Performance Suite
          </h1>
          <p className="text-xs sm:text-sm text-[#EDE9FE]/90 mt-1">
            Daily, weekly, and monthly analytics with category & price filters across Pie, Curve, and Bar charts.
          </p>
        </div>
        <button
          onClick={loadAnalyticsData}
          className="self-start md:self-auto px-4 py-2.5 rounded-xl bg-white text-[#7C3AED] hover:bg-[#F5F3FF] font-bold text-xs sm:text-sm shadow-md transition-all active:scale-95 flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Interactive Filter & Chart Type Bar */}
      <div className="glass-card p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 w-full min-w-0">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full lg:w-auto">
          <div className="min-w-0">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Service Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="input-modern !py-2 !px-3 text-xs font-semibold w-full sm:min-w-[170px]"
            >
              <option value="all">All Categories</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Price Range
            </label>
            <select
              value={priceTier}
              onChange={(e) => setPriceTier(e.target.value as PriceTier)}
              className="input-modern !py-2 !px-3 text-xs font-semibold w-full sm:min-w-[180px]"
            >
              <option value="all">All Prices</option>
              <option value="budget">Budget (&lt; 300 ETB)</option>
              <option value="standard">Standard (300–700 ETB)</option>
              <option value="premium">Premium (&gt; 700 ETB)</option>
            </select>
          </div>
        </div>

        <div className="w-full lg:w-auto min-w-0">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
            Chart Display Form
          </label>
          <div className="grid grid-cols-2 sm:inline-flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full sm:w-auto">
            {[
              { id: 'all', label: 'All Forms' },
              { id: 'curve', label: 'Curve' },
              { id: 'bar', label: 'Bar Graph' },
              { id: 'pie', label: 'Pie / Donut' },
            ].map((form) => (
              <button
                key={form.id}
                type="button"
                onClick={() => setChartForm(form.id as ChartForm)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                  chartForm === form.id
                    ? 'bg-[#7C3AED] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#7C3AED] dark:hover:text-[#C084FC]'
                }`}
              >
                {form.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto gap-1.5 sm:gap-2 p-1.5 rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 shadow-sm backdrop-blur-md">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'daily', label: 'Daily' },
          { id: 'weekly', label: 'Weekly' },
          { id: 'monthly', label: 'Monthly' },
          { id: 'services', label: 'Categories & Prices' },
          { id: 'barbers', label: 'Barbers' },
          { id: 'revenue', label: 'Income & Revenue' },
          { id: 'complaints', label: 'Complaints & Ratings' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as AnalyticsTab)}
            className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#7C3AED] dark:hover:text-[#C084FC] hover:bg-[#F5F3FF] dark:hover:bg-[#4C1D95]/30'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
            <div className="glass-card-hover p-4 border-t-2 border-t-[#7C3AED]">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Income</p>
              <p className="text-xl font-heading font-black text-[#7C3AED] dark:text-emerald-400 mt-1">
                ETB {Number(revenueStats?.total || 0).toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Today: ETB {Number(revenueStats?.today || 0).toFixed(0)}</p>
            </div>

            <div className="glass-card-hover p-4 border-t-2 border-t-[#6D28D9]">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Services Booked</p>
              <p className="text-2xl font-heading font-black text-slate-900 dark:text-white mt-1">{serviceStats?.total || 0}</p>
              <p className="text-[11px] text-[#6D28D9] dark:text-emerald-400 font-semibold mt-1">This month: {serviceStats?.thisMonth || 0}</p>
            </div>

            <div className="glass-card-hover p-4 border-t-2 border-t-[#10B981]">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Completed</p>
              <p className="text-2xl font-heading font-black text-[#7C3AED] dark:text-emerald-400 mt-1">{serviceStats?.completed || 0}</p>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1">{completionRate}% completion rate</p>
            </div>

            <div className="glass-card-hover p-4 border-t-2 border-t-amber-500">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Waiting / Queue</p>
              <p className="text-2xl font-heading font-black text-amber-600 dark:text-amber-400 mt-1">{serviceStats?.inQueue || 0}</p>
              <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold mt-1">Pending: {serviceStats?.pending || 0}</p>
            </div>

            <div className="glass-card-hover p-4 border-t-2 border-t-sky-500">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Serving Now</p>
              <p className="text-2xl font-heading font-black text-sky-600 dark:text-sky-400 mt-1">{serviceStats?.serving || 0}</p>
              <p className="text-[11px] text-sky-600 dark:text-sky-400 font-semibold mt-1">Approved: {serviceStats?.approved || 0}</p>
            </div>

            <div className="glass-card-hover p-4 border-t-2 border-t-teal-600">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Monthly Income</p>
              <p className="text-xl font-heading font-black text-teal-700 dark:text-teal-300 mt-1">
                ETB {Number(revenueStats?.thisMonth || 0).toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Week: ETB {Number(revenueStats?.thisWeek || 0).toFixed(0)}</p>
            </div>
          </div>

          {/* Row 1: Smooth Trend Curve + Status Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {(chartForm === 'all' || chartForm === 'curve') && (
              <div className={`glass-card p-6 ${chartForm === 'all' ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
                <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                  Bookings & Completion Curve (Last 6 Months)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Smooth trend comparing total booked vs completed vs approved services
                </p>
                <div className="h-72">
                  <Line
                    data={{
                      labels: lastSixMonths.map((m) => m.month_name),
                      datasets: [
                        {
                          label: 'Total Booked',
                          data: lastSixMonths.map((m) => m.total),
                          borderColor: '#0284C7',
                          backgroundColor: 'rgba(2, 132, 199, 0.14)',
                          borderWidth: 2.5,
                          pointRadius: 4,
                          pointHoverRadius: 6,
                          pointBackgroundColor: '#0284C7',
                          fill: true,
                          tension: 0.42,
                        },
                        {
                          label: 'Completed',
                          data: lastSixMonths.map((m) => m.completed),
                          borderColor: '#7C3AED',
                          backgroundColor: 'rgba(124, 58, 237, 0.18)',
                          fill: true,
                          tension: 0.42,
                        },
                        {
                          label: 'Approved',
                          data: lastSixMonths.map((m) => m.approved),
                          borderColor: '#6366F1',
                          backgroundColor: 'rgba(99, 102, 241, 0.12)',
                          fill: false,
                          tension: 0.42,
                        },
                      ],
                    }}
                    options={cartesianOptions}
                  />
                </div>
              </div>
            )}

            {(chartForm === 'all' || chartForm === 'pie') && (
              <div className={`glass-card p-6 ${chartForm === 'pie' ? 'lg:col-span-3' : ''}`}>
                <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                  Status Breakdown (Pie / Donut)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Completed, waiting, serving & pending distribution
                </p>
                <div className="h-72">
                  <Doughnut data={statusPieData} options={radialOptions} />
                </div>
              </div>
            )}
          </div>

          {/* Row 2: Category Bar Graph + Category Income Pie */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {(chartForm === 'all' || chartForm === 'bar') && (
              <div className="glass-card p-6">
                <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                  Services Booked vs Completed by Category (Bar)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Filtered category demand & completion volume</p>
                <div className="h-72">
                  <Bar data={categoryBarData} options={cartesianOptions} />
                </div>
              </div>
            )}

            {(chartForm === 'all' || chartForm === 'pie') && (
              <div className="glass-card p-6">
                <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                  Income Share by Category (Pie)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Estimated revenue contribution per category</p>
                <div className="h-72">
                  <Pie data={categoryIncomePieData} options={radialOptions} />
                </div>
              </div>
            )}
          </div>

          {/* Row 3: Top Booked Services Bar Graph */}
          {topServices.length > 0 && (chartForm === 'all' || chartForm === 'bar') && (
            <div className="glass-card p-6">
              <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                Top Services Performance (Bar Graph)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Most booked and completed individual services
              </p>
              <div className="h-72">
                <Bar data={topServicesBarData} options={cartesianOptions} />
              </div>
            </div>
          )}
        </>
      )}

      {/* Daily Tab */}
      {activeTab === 'daily' &&
        renderTimeAnalyticsSection(
          'Daily Bookings (Last 30 Days)',
          'Day-by-day booked, completed, waiting/pending, and approved counts',
          dailyLabels,
          dailyBookings.map((d) => d.total),
          dailyBookings.map((d) => d.completed),
          dailyBookings.map((d) => d.pending),
          dailyBookings.map((d) => d.approved)
        )}

      {/* Weekly Tab */}
      {activeTab === 'weekly' &&
        renderTimeAnalyticsSection(
          'Weekly Bookings (Rolling 7-Day Weeks)',
          'Week-over-week booked, completed, waiting/pending, and approved performance',
          weeklyLabels,
          weeklyBookings.map((w) => w.total),
          weeklyBookings.map((w) => w.completed),
          weeklyBookings.map((w) => w.pending),
          weeklyBookings.map((w) => w.approved)
        )}

      {/* Monthly Tab */}
      {activeTab === 'monthly' &&
        renderTimeAnalyticsSection(
          'Monthly Bookings (Last 12 Months)',
          'Month-by-month growth across booked, completed, and approved services',
          monthlyLabels,
          monthlyBookings.map((m) => m.total),
          monthlyBookings.map((m) => m.completed),
          monthlyBookings.map((m) => Math.max(0, Number(m.total || 0) - Number(m.completed || 0) - Number(m.approved || 0))),
          monthlyBookings.map((m) => m.approved)
        )}

      {/* Categories & Prices Tab */}
      {activeTab === 'services' && (
        <div className="space-y-6">
          {(chartForm === 'all' || chartForm === 'curve') && (
            <div className="glass-card p-6">
              <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                Category Demand & Completion Curve
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Smooth trend comparing total booked vs completed services across categories
              </p>
              <div className="h-72">
                <Line
                  data={{
                    labels: filteredCategories.map((c) => c.category || 'Uncategorized'),
                    datasets: [
                      {
                        label: 'Total Booked',
                        data: filteredCategories.map((c) => Number(c.total_bookings || 0)),
                        borderColor: '#0284C7',
                        backgroundColor: 'rgba(2, 132, 199, 0.14)',
                        fill: true,
                        tension: 0.42,
                        pointRadius: 5,
                      },
                      {
                        label: 'Completed',
                        data: filteredCategories.map((c) => Number(c.completed || 0)),
                        borderColor: '#7C3AED',
                        backgroundColor: 'rgba(124, 58, 237, 0.18)',
                        fill: true,
                        tension: 0.42,
                        pointRadius: 5,
                      },
                    ],
                  }}
                  options={cartesianOptions}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {(chartForm === 'all' || chartForm === 'pie') && (
              <>
                <div className="glass-card p-6">
                  <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                    Bookings by Category (Donut)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Share by service category</p>
                  <div className="h-72">
                    <Doughnut
                      data={{
                        labels: filteredCategories.map((c) => c.category || 'Uncategorized'),
                        datasets: [
                          {
                            label: 'Bookings',
                            data: filteredCategories.map((c) => c.total_bookings || 0),
                            backgroundColor: EMERALD_PALETTE,
                            borderWidth: 2,
                            borderColor: isDarkMode ? '#0f172a' : '#ffffff',
                          },
                        ],
                      }}
                      options={radialOptions}
                    />
                  </div>
                </div>

                <div className="glass-card p-6">
                  <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                    Price Tier Share (Pie)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Bookings across Budget, Standard & Premium tiers</p>
                  <div className="h-72">
                    <Pie
                      data={{
                        labels: priceTierStats.map((t) => t.label),
                        datasets: [
                          {
                            data: priceTierStats.map((t) => t.bookings),
                            backgroundColor: ['#10B981', '#7C3AED', '#F59E0B'],
                            borderWidth: 2,
                            borderColor: isDarkMode ? '#0f172a' : '#ffffff',
                          },
                        ],
                      }}
                      options={radialOptions}
                    />
                  </div>
                </div>
              </>
            )}

            {(chartForm === 'all' || chartForm === 'bar') && (
              <div className={`glass-card p-6 ${chartForm === 'bar' ? 'lg:col-span-3' : ''}`}>
                <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                  Revenue by Price Tier (Bar)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Estimated income (ETB) by price tier</p>
                <div className="h-72">
                  <Bar
                    data={{
                      labels: priceTierStats.map((t) => t.label.split(' ')[0]),
                      datasets: [
                        {
                          label: 'Estimated Income (ETB)',
                          data: priceTierStats.map((t) => Math.round(t.revenue)),
                          backgroundColor: ['#10B981', '#7C3AED', '#0D9488'],
                          borderRadius: 6,
                        },
                      ],
                    }}
                    options={cartesianOptions}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="glass-card p-6">
            <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-4">
              Filtered Services Leaderboard ({filteredServices.length})
            </h3>
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {filteredServices.slice(0, 12).map((service, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3.5 bg-[#F5F3FF]/60 dark:bg-slate-800/60 rounded-xl border border-[#DDD6FE]/60 dark:border-slate-800"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 bg-[#7C3AED] text-white rounded-xl flex items-center justify-center font-bold text-xs shadow-sm">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100 text-sm leading-tight">
                        {service.service}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{service.category}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#7C3AED] dark:text-emerald-400 text-sm">
                      {service.total_bookings} booked
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      ETB {Number(service.price).toFixed(2)} • {service.completed} done
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Barbers Tab */}
      {activeTab === 'barbers' && (
        <div className="space-y-6">
          {barberPerformance.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {(chartForm === 'all' || chartForm === 'curve') && (
                <div className={`glass-card p-6 ${chartForm === 'curve' ? 'lg:col-span-2' : 'lg:col-span-2'}`}>
                  <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                    Barber Workload & Completion Curve
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                    Smooth comparison of assigned vs completed bookings per specialist
                  </p>
                  <div className="h-72">
                    <Line
                      data={{
                        labels: barberPerformance.map((b) => b.barber_name),
                        datasets: [
                          {
                            label: 'Total Assigned',
                            data: barberPerformance.map((b) => Number(b.total_bookings || 0)),
                            borderColor: '#0284C7',
                            backgroundColor: 'rgba(2, 132, 199, 0.14)',
                            fill: true,
                            tension: 0.42,
                            pointRadius: 5,
                          },
                          {
                            label: 'Completed',
                            data: barberPerformance.map((b) => Number(b.completed_bookings || 0)),
                            borderColor: '#7C3AED',
                            backgroundColor: 'rgba(124, 58, 237, 0.18)',
                            fill: true,
                            tension: 0.42,
                            pointRadius: 5,
                          },
                        ],
                      }}
                      options={cartesianOptions}
                    />
                  </div>
                </div>
              )}

              {(chartForm === 'all' || chartForm === 'bar') && (
                <div className={`glass-card p-6 ${chartForm === 'bar' ? 'lg:col-span-2' : ''}`}>
                  <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-4">
                    Barber Workload & Completion (Bar Graph)
                  </h3>
                  <div className="h-72">
                    <Bar data={barberBarData} options={cartesianOptions} />
                  </div>
                </div>
              )}

              {(chartForm === 'all' || chartForm === 'pie') && (
                <div className={`glass-card p-6 ${chartForm === 'pie' ? 'lg:col-span-2' : ''}`}>
                  <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-4">
                    Completed Bookings Share by Barber (Pie)
                  </h3>
                  <div className="h-72">
                    <Pie
                      data={{
                        labels: barberPerformance.map((b) => b.barber_name),
                        datasets: [
                          {
                            data: barberPerformance.map((b) => Number(b.completed_bookings || 0)),
                            backgroundColor: EMERALD_PALETTE,
                            borderWidth: 2,
                            borderColor: isDarkMode ? '#0f172a' : '#ffffff',
                          },
                        ],
                      }}
                      options={radialOptions}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="glass-card p-6">
            <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-6">
              Barber Performance Breakdown
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {barberPerformance.map((barber, index) => (
                <div
                  key={index}
                  className="bg-slate-50/70 dark:bg-slate-800/50 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-700/60 shadow-sm"
                >
                  <div className="flex items-center gap-3.5 mb-4">
                    <div className="w-12 h-12 bg-[#7C3AED] text-white rounded-2xl flex items-center justify-center font-heading font-black text-base shadow-sm">
                      {barber.barber_name?.charAt(0) || 'B'}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white leading-tight">{barber.barber_name}</p>
                      <p className="text-xs text-[#7C3AED] dark:text-[#10B981] font-semibold mt-0.5">
                        Barber Specialist
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="text-center p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
                      <p className="text-xl font-heading font-black text-slate-900 dark:text-white">
                        {barber.total_bookings}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Total</p>
                    </div>
                    <div className="text-center p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
                      <p className="text-xl font-heading font-black text-[#7C3AED] dark:text-emerald-400">
                        {barber.completed_bookings}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">
                        Completed
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700/50 shadow-sm flex items-center justify-between">
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Avg. Service Price</span>
                    <span className="text-base font-heading font-bold text-[#7C3AED] dark:text-[#10B981]">
                      ETB {Number(barber.avg_service_price || 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Revenue Tab */}
      {activeTab === 'revenue' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
            <div className="bg-gradient-to-br from-[#7C3AED] to-[#4C1D95] rounded-2xl shadow-lg shadow-[#7C3AED]/20 p-5 text-white">
              <p className="text-emerald-100 text-xs font-semibold uppercase tracking-wider">Today's Income</p>
              <p className="text-2xl sm:text-3xl font-heading font-black mt-1">
                ETB {revenueStats?.today?.toFixed(2) || '0.00'}
              </p>
            </div>
            <div className="bg-gradient-to-br from-[#6D28D9] to-[#7C3AED] rounded-2xl shadow-lg shadow-[#6D28D9]/20 p-5 text-white">
              <p className="text-emerald-100 text-xs font-semibold uppercase tracking-wider">This Week</p>
              <p className="text-2xl sm:text-3xl font-heading font-black mt-1">
                ETB {revenueStats?.thisWeek?.toFixed(2) || '0.00'}
              </p>
            </div>
            <div className="bg-gradient-to-br from-[#10B981] to-[#6D28D9] rounded-2xl shadow-lg shadow-[#10B981]/20 p-5 text-white">
              <p className="text-emerald-50 text-xs font-semibold uppercase tracking-wider">This Month</p>
              <p className="text-2xl sm:text-3xl font-heading font-black mt-1">
                ETB {revenueStats?.thisMonth?.toFixed(2) || '0.00'}
              </p>
            </div>
            <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl shadow-lg shadow-amber-500/20 p-5 text-white">
              <p className="text-amber-100 text-xs font-semibold uppercase tracking-wider">Total Income</p>
              <p className="text-2xl sm:text-3xl font-heading font-black mt-1">
                ETB {revenueStats?.total?.toFixed(2) || '0.00'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {(chartForm === 'all' || chartForm === 'curve') && (
              <div className={`glass-card p-6 ${chartForm === 'all' ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
                <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                  Income Trend Curve (Last 6 Months)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Completed service income vs total booked value
                </p>
                <div className="h-80">
                  <Line data={revenueCurveData} options={cartesianOptions} />
                </div>
              </div>
            )}

            {(chartForm === 'all' || chartForm === 'pie') && (
              <div className={`glass-card p-6 ${chartForm === 'pie' ? 'lg:col-span-3' : ''}`}>
                <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                  Income by Category (Pie)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Revenue share across service categories</p>
                <div className="h-80">
                  <Pie data={categoryIncomePieData} options={radialOptions} />
                </div>
              </div>
            )}

            {(chartForm === 'all' || chartForm === 'bar') && (
              <div className="glass-card p-6 lg:col-span-3">
                <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                  Top Revenue-Generating Services (Bar Graph)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Estimated income (ETB) for filtered services
                </p>
                <div className="h-72">
                  <Bar
                    data={{
                      labels: topServices.map((s) => (s.service.length > 18 ? `${s.service.slice(0, 18)}…` : s.service)),
                      datasets: [
                        {
                          label: 'Completed Income (ETB)',
                          data: topServices.map((s) => Math.round(Number(s.completed || 0) * Number(s.price || 0))),
                          backgroundColor: '#7C3AED',
                          borderRadius: 6,
                        },
                        {
                          label: 'Booked Value (ETB)',
                          data: topServices.map((s) => Math.round(Number(s.total_bookings || 0) * Number(s.price || 0))),
                          backgroundColor: '#0284C7',
                          borderRadius: 6,
                        },
                      ],
                    }}
                    options={cartesianOptions}
                  />
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Complaints & Service Ratings Tab */}
      {activeTab === 'complaints' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="glass-card p-4 border-t-2 border-t-[#7C3AED]">
              <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Total Complaints</p>
              <p className="text-2xl font-heading font-black text-slate-900 dark:text-white mt-1">
                {complaintStats?.total || 0}
              </p>
            </div>
            <div className="glass-card p-4 border-t-2 border-t-amber-500">
              <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Pending Issues</p>
              <p className="text-2xl font-heading font-black text-amber-600 dark:text-amber-400 mt-1">
                {(complaintStats?.statusDistribution || []).find((s: any) => String(s.status).toLowerCase() === 'pending')?.count || 0}
              </p>
            </div>
            <div className="glass-card p-4 border-t-2 border-t-emerald-500">
              <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Resolved</p>
              <p className="text-2xl font-heading font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {(complaintStats?.statusDistribution || []).find((s: any) => String(s.status).toLowerCase() === 'resolved')?.count || 0}
              </p>
            </div>
            <div className="glass-card p-4 border-t-2 border-t-[#A78BFA]">
              <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Active Services</p>
              <p className="text-2xl font-heading font-black text-[#7C3AED] dark:text-[#A78BFA] mt-1">
                {allServicesList.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {(chartForm === 'all' || chartForm === 'bar') && (
              <div className="glass-card p-6">
                <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                  Complaints by Status (Bar Chart)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Customer feedback &amp; service complaints status distribution
                </p>
                <div className="h-72">
                  <Bar
                    data={{
                      labels: (complaintStats?.statusDistribution || []).map((s: any) => s.status || 'Unknown'),
                      datasets: [
                        {
                          label: 'Complaints',
                          data: (complaintStats?.statusDistribution || []).map((s: any) => Number(s.count || 0)),
                          backgroundColor: ['#F59E0B', '#0284C7', '#10B981', '#7C3AED', '#E11D48'],
                          borderRadius: 6,
                        },
                      ],
                    }}
                    options={cartesianOptions}
                  />
                </div>
              </div>
            )}

            {(chartForm === 'all' || chartForm === 'pie') && (
              <div className="glass-card p-6">
                <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                  Complaints by Priority &amp; Type (Pie / Donut)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Breakdown by priority level
                </p>
                <div className="h-72">
                  <Doughnut
                    data={{
                      labels: (complaintStats?.priorityDistribution || []).map((p: any) => p.priority || 'Medium'),
                      datasets: [
                        {
                          data: (complaintStats?.priorityDistribution || []).map((p: any) => Number(p.count || 0)),
                          backgroundColor: ['#7C3AED', '#F59E0B', '#E11D48', '#0284C7'],
                          borderWidth: 2,
                          borderColor: isDarkMode ? '#0f172a' : '#ffffff',
                        },
                      ],
                    }}
                    options={radialOptions}
                  />
                </div>
              </div>
            )}

            {(chartForm === 'all' || chartForm === 'curve') && (
              <div className="glass-card p-6 lg:col-span-2">
                <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-1">
                  Service Ratings &amp; Review Volume (Curve)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Average rating (out of 5) and total reviews across created services
                </p>
                <div className="h-72">
                  <Line
                    data={{
                      labels: allServicesList.slice(0, 10).map((s: any) =>
                        String(s.service_name || '').length > 16
                          ? `${String(s.service_name).slice(0, 16)}…`
                          : s.service_name
                      ),
                      datasets: [
                        {
                          label: 'Avg Rating (0-5)',
                          data: allServicesList.slice(0, 10).map((s: any) => Number(s.avg_rating || s.rating_avg || 0)),
                          borderColor: '#7C3AED',
                          backgroundColor: 'rgba(124, 58, 237, 0.16)',
                          fill: true,
                          tension: 0.4,
                        },
                        {
                          label: 'Total Reviews',
                          data: allServicesList.slice(0, 10).map((s: any) => Number(s.total_ratings || s.rating_count || 0)),
                          borderColor: '#F59E0B',
                          backgroundColor: 'rgba(245, 158, 11, 0.12)',
                          fill: true,
                          tension: 0.4,
                        },
                      ],
                    }}
                    options={cartesianOptions}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardAnalytics;
