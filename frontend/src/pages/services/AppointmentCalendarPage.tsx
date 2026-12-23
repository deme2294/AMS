import React, { useState, useEffect } from 'react';
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  UserIcon,
  BuildingStorefrontIcon,
  SparklesIcon,
  PlusIcon,
  FunnelIcon,
  CheckCircleIcon,
  XMarkIcon,
  ShareIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { useTranslation } from 'react-i18next';
import {
  getServiceBookings,
  getServices,
  getEmployees,
  ServiceBooking,
  Service,
  Employee
} from '../../services/apiService';
import { useBranch } from '../../context/BranchContext';

const AppointmentCalendarPage: React.FC = () => {
  const { t } = useTranslation();
  const { currentBranch, selectedBranchId, branches } = useBranch();

  // View mode
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('week');
  const [currentDate, setCurrentDate] = useState<Date>(new Date());

  // Data
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [selectedBarberId, setSelectedBarberId] = useState<string>('all');
  const [selectedServiceId, setSelectedServiceId] = useState<string>('all');

  // Selected Booking Modal
  const [selectedBooking, setSelectedBooking] = useState<ServiceBooking | null>(null);

  useEffect(() => {
    loadData();
  }, [selectedBranchId, currentDate]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [bookingsRes, srvRes, empRes] = await Promise.allSettled([
        getServiceBookings({
          branch_id: selectedBranchId !== 'all' ? selectedBranchId : undefined
        }),
        getServices({
          branch_id: selectedBranchId !== 'all' ? selectedBranchId : undefined
        }),
        getEmployees()
      ]);

      if (bookingsRes.status === 'fulfilled' && (bookingsRes.value as any)?.data) {
        setBookings((bookingsRes.value as any).data);
      }
      if (srvRes.status === 'fulfilled' && srvRes.value?.data) {
        setServices(srvRes.value.data);
      }
      if (empRes.status === 'fulfilled' && (empRes.value as any)?.data) {
        setBarbers((empRes.value as any).data);
      }
    } catch (err) {
      console.warn('[CALENDAR] Data fetch warning:', err);
    } finally {
      setLoading(false);
    }
  };

  // Date Navigation
  const handlePrev = () => {
    const d = new Date(currentDate);
    if (viewMode === 'month') d.setMonth(d.getMonth() - 1);
    else if (viewMode === 'week') d.setDate(d.getDate() - 7);
    else d.setDate(d.getDate() - 1);
    setCurrentDate(d);
  };

  const handleNext = () => {
    const d = new Date(currentDate);
    if (viewMode === 'month') d.setMonth(d.getMonth() + 1);
    else if (viewMode === 'week') d.setDate(d.getDate() + 7);
    else d.setDate(d.getDate() + 1);
    setCurrentDate(d);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Week Days calculation
  const getWeekDays = (baseDate: Date) => {
    const start = new Date(baseDate);
    const day = start.getDay();
    const diff = start.getDate() - day + (day === 0 ? -6 : 1); // Monday start
    start.setDate(diff);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const nextDay = new Date(start);
      nextDay.setDate(start.getDate() + i);
      days.push(nextDay);
    }
    return days;
  };

  const weekDays = getWeekDays(currentDate);

  // Month days
  const getMonthDays = (baseDate: Date) => {
    const year = baseDate.getFullYear();
    const month = baseDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const days: { date: Date; isCurrentMonth: boolean }[] = [];
    // Pad leading days
    const leadingDays = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
    for (let i = leadingDays; i > 0; i--) {
      days.push({ date: new Date(year, month, 1 - i), isCurrentMonth: false });
    }
    // Month days
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }
    return days;
  };

  const monthDays = getMonthDays(currentDate);

  // Filter Bookings
  const filteredBookings = bookings.filter((b: any) => {
    if (selectedBarberId !== 'all' && String(b.barber_id) !== String(selectedBarberId)) return false;
    if (selectedServiceId !== 'all' && String(b.service_id) !== String(selectedServiceId)) return false;
    return true;
  });

  const getBookingsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return filteredBookings.filter((b: any) => {
      const bDate = typeof b.appointment_date === 'string' ? b.appointment_date.split('T')[0] : '';
      return bDate === dateStr;
    });
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'confirmed':
      case 'approved':
        return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
      case 'completed':
        return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30';
      case 'pending':
        return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
      case 'cancelled':
        return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';
      default:
        return 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30';
    }
  };

  const hours = Array.from({ length: 12 }, (_, i) => i + 8); // 8:00 to 19:00

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <CalendarDaysIcon className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                {t('calendar_page.title')}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t('calendar_page.subtitle')}
              </p>
            </div>
          </div>
        </div>

        {/* View Switcher & Date Navigation */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* View Mode Toggle */}
          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
            {(['month', 'week', 'day'] as const).map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all ${
                  viewMode === mode
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {t(`calendar_page.mode_${mode}`)}
              </button>
            ))}
          </div>

          {/* Date Controls */}
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
            <button
              onClick={handlePrev}
              className="p-1.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-all"
              aria-label={t('calendar_page.prev_period')}
            >
              <ChevronLeftIcon className="w-4 h-4" />
            </button>
            <button
              onClick={handleToday}
              className="px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition-all"
            >
              {t('calendar_page.today')}
            </button>
            <button
              onClick={handleNext}
              className="p-1.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-all"
              aria-label={t('calendar_page.next_period')}
            >
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          </div>

          <span className="text-sm font-black text-slate-900 dark:text-white px-2">
            {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric', day: viewMode === 'day' ? 'numeric' : undefined })}
          </span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm text-xs">
        <div className="flex items-center gap-3 w-full sm:w-auto flex-wrap">
          <div className="flex items-center gap-1.5">
            <BuildingStorefrontIcon className="w-4 h-4 text-indigo-500" />
            <span className="font-bold text-slate-700 dark:text-slate-300">
              {currentBranch?.branch_name || t('calendar_page.all_locations')}
            </span>
          </div>

          {/* Stylist Filter */}
          <div className="flex items-center gap-1.5">
            <UserIcon className="w-4 h-4 text-slate-400" />
            <select
              value={selectedBarberId}
              onChange={(e) => setSelectedBarberId(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
            >
              <option value="all">{t('calendar_page.all_stylists', { count: barbers.length })}</option>
              {barbers.map((b: any) => (
                <option key={b.employee_id || b.id} value={b.employee_id || b.id}>
                  {b.name || `${b.fname || ''} ${b.lname || ''}`}
                </option>
              ))}
            </select>
          </div>

          {/* Service Filter */}
          <div className="flex items-center gap-1.5">
            <SparklesIcon className="w-4 h-4 text-slate-400" />
            <select
              value={selectedServiceId}
              onChange={(e) => setSelectedServiceId(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
            >
              <option value="all">{t('calendar_page.all_services', { count: services.length })}</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.service_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-slate-500 font-bold">
          {t('calendar_page.showing_appointments', { count: filteredBookings.length })}
        </div>
      </div>

      {/* Week View Grid */}
      {viewMode === 'week' && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-x-auto">
          <div className="min-w-[680px]">
          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 text-center font-bold">
            {weekDays.map((d, i) => {
              const isToday = d.toDateString() === new Date().toDateString();
              return (
                <div
                  key={i}
                  className={`p-3.5 border-r last:border-r-0 border-slate-100 dark:border-slate-800 ${
                    isToday ? 'bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                    {d.toLocaleDateString('en-US', { weekday: 'short' })}
                  </div>
                  <div className="text-base font-black mt-0.5">{d.getDate()}</div>
                </div>
              );
            })}
          </div>

          {/* Daily Columns */}
          <div className="grid grid-cols-7 min-h-[500px]">
            {weekDays.map((d, idx) => {
              const dayBookings = getBookingsForDate(d);
              return (
                <div
                  key={idx}
                  className="p-2 border-r last:border-r-0 border-slate-100 dark:border-slate-800/80 space-y-2 bg-slate-50/20 dark:bg-slate-900/40 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors"
                >
                  {dayBookings.length === 0 ? (
                    <div className="text-center py-10 text-[10px] text-slate-400">
                      {t('calendar_page.no_bookings')}
                    </div>
                  ) : (
                    dayBookings.map((b: any) => (
                      <div
                        key={b.id}
                        onClick={() => setSelectedBooking(b)}
                        className={`p-2 rounded-xl border text-xs cursor-pointer transition-all hover:scale-[1.02] shadow-sm ${getStatusColor(b.status)}`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-bold">
                          <span>{(b.appointment_time || '').slice(0, 5)}</span>
                          <span className="uppercase">{b.status}</span>
                        </div>
                        <div className="font-black text-slate-900 dark:text-white mt-1 truncate">
                          {b.service_name || 'Haircut'}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {b.customer_name || `${b.fname || ''} ${b.lname || ''}` || 'Guest'}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
          </div>
        </div>
      )}

      {/* Month View Grid */}
      {viewMode === 'month' && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-x-auto">
          <div className="min-w-[680px]">
          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 text-center font-bold text-xs text-slate-400 py-3">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(name => (
              <div key={name}>{name}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 auto-rows-fr">
            {monthDays.map((cell, idx) => {
              const dayBookings = getBookingsForDate(cell.date);
              const isToday = cell.date.toDateString() === new Date().toDateString();
              return (
                <div
                  key={idx}
                  className={`min-h-[100px] p-2 border-b border-r last:border-r-0 border-slate-100 dark:border-slate-800 transition-colors ${
                    !cell.isCurrentMonth
                      ? 'bg-slate-50/50 dark:bg-slate-950/40 opacity-40'
                      : isToday
                      ? 'bg-indigo-50/30 dark:bg-indigo-950/30'
                      : 'bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex justify-between items-center text-xs font-bold">
                    <span className={isToday ? 'w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black' : 'text-slate-600 dark:text-slate-300'}>
                      {cell.date.getDate()}
                    </span>
                    {dayBookings.length > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600">
                        {dayBookings.length}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 mt-1.5">
                    {dayBookings.slice(0, 2).map((b: any) => (
                      <div
                        key={b.id}
                        onClick={() => setSelectedBooking(b)}
                        className={`p-1 rounded-lg border text-[10px] font-bold truncate cursor-pointer ${getStatusColor(b.status)}`}
                      >
                        {(b.appointment_time || '').slice(0, 5)} {b.service_name}
                      </div>
                    ))}
                    {dayBookings.length > 2 && (
                      <div className="text-[9px] text-slate-400 font-bold text-center">
                        {t('calendar_page.more_count', { count: dayBookings.length - 2 })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          </div>
        </div>
      )}

      {/* Day View Timeline */}
      {viewMode === 'day' && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-5 space-y-4">
          <h3 className="text-base font-black text-slate-900 dark:text-white">
            {t('calendar_page.hourly_schedule_for', { date: currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) })}
          </h3>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {hours.map(hour => {
              const hourStr = `${hour.toString().padStart(2, '0')}:00`;
              const hourBookings = getBookingsForDate(currentDate).filter((b: any) => {
                const time = (b.appointment_time || '');
                return parseInt(time.split(':')[0], 10) === hour;
              });

              return (
                <div key={hour} className="py-3 flex items-start gap-4">
                  <div className="w-16 font-mono font-bold text-xs text-slate-400 shrink-0 pt-1">
                    {hourStr}
                  </div>
                  <div className="flex-1 flex flex-wrap gap-2">
                    {hourBookings.length === 0 ? (
                      <span className="text-xs text-slate-300 dark:text-slate-700 italic pt-1">{t('calendar_page.open_slot')}</span>
                    ) : (
                      hourBookings.map((b: any) => (
                        <div
                          key={b.id}
                          onClick={() => setSelectedBooking(b)}
                          className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer shadow-sm hover:scale-[1.02] transition-transform ${getStatusColor(b.status)}`}
                        >
                          <div className="flex items-center gap-2">
                            <span>{(b.appointment_time || '').slice(0, 5)}</span>
                            <span>•</span>
                            <span className="font-black">{b.service_name}</span>
                          </div>
                          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                            {t('calendar_page.customer_label')} {b.customer_name || `${b.fname || ''} ${b.lname || ''}`} | {t('calendar_page.stylist_label')} {b.barber_name || t('calendar_page.assigned')}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Appointment Details Drawer Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-6 animate-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${getStatusColor(selectedBooking.status)}`}>
                  {selectedBooking.status}
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                  {(selectedBooking as any).service_name || 'Haircut & Styling'}
                </h3>
              </div>
              <button
                onClick={() => setSelectedBooking(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-400 font-bold">{t('calendar_page.booking_ref')}</span>
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {(selectedBooking as any).booking_reference || `BK-${selectedBooking.id}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-bold">{t('calendar_page.date_time')}</span>
                <span className="font-bold">
                  {selectedBooking.appointment_date} {t('calendar_page.at')} {(selectedBooking.appointment_time || '').slice(0, 5)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-bold">{t('calendar_page.assigned_stylist')}</span>
                <span className="font-bold">{(selectedBooking as any).barber_name || t('calendar_page.senior_barber')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-bold">{t('calendar_page.client_label')}</span>
                <span className="font-bold">
                  {(selectedBooking as any).customer_name || `${(selectedBooking as any).fname || ''} ${(selectedBooking as any).lname || ''}` || t('calendar_page.registered_guest')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-bold">{t('calendar_page.client_phone')}</span>
                <span>{(selectedBooking as any).phone || t('calendar_page.not_on_file')}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <button
                onClick={() => {
                  const phone = (selectedBooking as any).phone || '';
                  if (phone) {
                    const text = `Hello ${(selectedBooking as any).fname || 'Guest'}, your appointment for ${(selectedBooking as any).service_name} at Salon Management System is confirmed on ${selectedBooking.appointment_date} at ${(selectedBooking.appointment_time || '').slice(0, 5)}. Ref: ${(selectedBooking as any).booking_reference || selectedBooking.id}.`;
                    window.open(`https://wa.me/${phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(text)}`, '_blank');
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm"
              >
                <ShareIcon className="w-4 h-4" />
                <span>{t('calendar_page.whatsapp_notification')}</span>
              </button>

              <button
                onClick={() => setSelectedBooking(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs"
              >
                {t('calendar_page.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentCalendarPage;
