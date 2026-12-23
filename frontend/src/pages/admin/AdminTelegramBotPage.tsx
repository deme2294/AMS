import React, { useEffect, useState } from 'react';
import {
  FaTelegramPlane,
  FaCheckCircle,
  FaExclamationTriangle,
  FaSyncAlt,
  FaPaperPlane,
  FaSave,
  FaExternalLinkAlt,
  FaBroadcastTower,
  FaCalendarAlt,
} from 'react-icons/fa';
import {
  telegramApi,
  TelegramStatusData,
  TelegramDiscoveredChat,
} from '../../services/telegramService';
import { bookingApi } from '../../services/serviceService';

const AdminTelegramBotPage: React.FC = () => {
  const [status, setStatus] = useState<TelegramStatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingMsg, setSendingMsg] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [pushingBookingId, setPushingBookingId] = useState<number | null>(null);

  const [chatId, setChatId] = useState('');
  const [channelId, setChannelId] = useState('');
  const [contactUsername, setContactUsername] = useState('All_isfake');
  const [isEnabled, setIsEnabled] = useState(true);

  const [customMessage, setCustomMessage] = useState('');
  const [discoveredChats, setDiscoveredChats] = useState<TelegramDiscoveredChat[]>([]);
  const [recentBookings, setRecentBookings] = useState<any[]>([]);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [statusRes, bookingsRes] = await Promise.allSettled([
        telegramApi.getStatus(),
        bookingApi.getBookings(),
      ]);

      if (statusRes.status === 'fulfilled' && statusRes.value?.success) {
        const d = statusRes.value.data;
        setStatus(d);
        setChatId(d.chat_id || '');
        setChannelId(d.channel_id || '');
        setContactUsername(d.contact_username || 'All_isfake');
        setIsEnabled(Boolean(d.is_enabled));
      }

      if (bookingsRes.status === 'fulfilled' && bookingsRes.value?.success) {
        setRecentBookings((bookingsRes.value.data || []).slice(0, 8));
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to load Telegram bot settings' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setFeedback(null);
      const res = await telegramApi.updateConfig({
        chat_id: chatId.trim(),
        channel_id: channelId.trim(),
        contact_username: contactUsername.trim().replace(/^@/, ''),
        is_enabled: isEnabled,
      });
      if (res.success) {
        setFeedback({ type: 'success', text: 'Telegram bot configuration saved.' });
        await loadData();
      } else {
        setFeedback({ type: 'error', text: res.message || 'Failed to save configuration' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Error saving configuration' });
    } finally {
      setSaving(false);
    }
  };

  const handleDetectChats = async () => {
    try {
      setDetecting(true);
      setFeedback(null);
      const res = await telegramApi.getUpdates();
      if (res.success) {
        setDiscoveredChats(res.data || []);
        if ((res.data || []).length === 0) {
          setFeedback({
            type: 'error',
            text: `No recent chats found. Send /start to @${status?.bot_username || 'salon94bot'} first, then click Detect Chats again.`,
          });
        }
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to fetch Telegram updates' });
    } finally {
      setDetecting(false);
    }
  };

  const handleSendTestOrCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSendingMsg(true);
      setFeedback(null);
      const res = await telegramApi.sendMessage({
        message: customMessage.trim() || undefined,
      });
      if (res.success) {
        setFeedback({ type: 'success', text: res.message || 'Message sent to Telegram!' });
        setCustomMessage('');
      } else {
        setFeedback({ type: 'error', text: res.message || 'Failed to send Telegram message' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to send Telegram message' });
    } finally {
      setSendingMsg(false);
    }
  };

  const handlePushBooking = async (bookingId: number) => {
    try {
      setPushingBookingId(bookingId);
      setFeedback(null);
      const res = await telegramApi.sendBooking(bookingId);
      if (res.success) {
        setFeedback({ type: 'success', text: res.message || 'Booking sent to Telegram!' });
      } else {
        setFeedback({ type: 'error', text: res.message || 'Failed to send booking to Telegram' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to send booking to Telegram' });
    } finally {
      setPushingBookingId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#4C1D95] to-[#7C3AED] text-white p-6 shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-[#A78BFA]/40 flex items-center justify-center shrink-0">
            <FaTelegramPlane className="text-2xl text-[#EDE9FE]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight m-0">
              Telegram Bot &amp; Channel Portal
            </h1>
            <p className="text-emerald-100/90 text-xs sm:text-sm mt-1 m-0">
              Shared Admin access for @{status?.bot_username || 'salon94bot'} booking alerts, channel broadcasts, and chat discovery.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={status?.bot_url || 'https://t.me/salon94bot'}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-xl bg-white text-[#4C1D95] hover:bg-[#EDE9FE] font-bold text-xs inline-flex items-center gap-2 decoration-none transition-colors shadow-sm"
          >
            <FaTelegramPlane />
            <span>Open @{status?.bot_username || 'salon94bot'}</span>
            <FaExternalLinkAlt className="text-[10px]" />
          </a>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs inline-flex items-center gap-1.5 transition-colors border border-white/20"
          >
            <FaSyncAlt className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-sm font-medium flex items-center gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-[#F5F3FF] dark:bg-emerald-950/40 border-[#DDD6FE] dark:border-emerald-800 text-[#4C1D95] dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <FaCheckCircle className="shrink-0 text-[#7C3AED]" />
          ) : (
            <FaExclamationTriangle className="shrink-0 text-red-500" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 m-0">Bot Connection</p>
          <div className="mt-2 flex items-center gap-2">
            {status?.bot_info ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#EDE9FE] text-[#4C1D95]">
                <FaCheckCircle /> Connected (@{status.bot_info.username})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                <FaExclamationTriangle /> {status?.bot_error || (status?.has_token ? 'Checking...' : 'Token Missing')}
              </span>
            )}
          </div>
          {status?.token_preview && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 mb-0">
              Token: <code>{status.token_preview}</code>
            </p>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 m-0">Active Chat / Channel</p>
          <p className="text-sm font-bold text-slate-900 dark:text-white mt-2 mb-0 break-all">
            Chat: {status?.chat_id || 'Not set'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0 break-all">
            Channel: {status?.channel_id || 'Optional (not set)'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 m-0">Auto Booking Alerts</p>
          <p className="text-sm font-bold text-slate-900 dark:text-white mt-2 mb-0">
            {status?.is_enabled ? 'Enabled for All Bookings' : 'Paused'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">
            Public Contact: @{status?.contact_username || 'All_isfake'}
          </p>
        </div>
      </div>

      {/* Interactive Bot Control Commands Reference */}
      <div className="bg-[#F5F3FF] dark:bg-emerald-950/30 rounded-2xl border border-[#DDD6FE] dark:border-emerald-800/70 p-4 sm:p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-[#4C1D95] dark:text-emerald-300 mb-2">
          Interactive Bot Commands in @{status?.bot_username || 'salon94bot'} (Admin Control)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
          <div className="bg-white dark:bg-slate-900 rounded-xl p-2.5 border border-[#EDE9FE] dark:border-emerald-900">
            <code className="font-bold text-[#7C3AED]">/help</code>
            <p className="text-slate-500 m-0 mt-0.5">Control menu</p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl p-2.5 border border-[#EDE9FE] dark:border-emerald-900">
            <code className="font-bold text-[#7C3AED]">/bookings</code>
            <p className="text-slate-500 m-0 mt-0.5">Approve, assign &amp; status</p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl p-2.5 border border-[#EDE9FE] dark:border-emerald-900">
            <code className="font-bold text-[#7C3AED]">/services</code>
            <p className="text-slate-500 m-0 mt-0.5">Toggle, edit, delete</p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl p-2.5 border border-[#EDE9FE] dark:border-emerald-900">
            <code className="font-bold text-[#7C3AED]">/addservice</code>
            <p className="text-slate-500 m-0 mt-0.5">Add &amp; /editservice</p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl p-2.5 border border-[#EDE9FE] dark:border-emerald-900">
            <code className="font-bold text-[#7C3AED]">/ratings</code>
            <p className="text-slate-500 m-0 mt-0.5">View &amp; moderate</p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl p-2.5 border border-[#EDE9FE] dark:border-emerald-900">
            <code className="font-bold text-[#7C3AED]">/complaints</code>
            <p className="text-slate-500 m-0 mt-0.5">Assign, status &amp; /reply</p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl p-2.5 border border-[#EDE9FE] dark:border-emerald-900">
            <code className="font-bold text-[#7C3AED]">/stats</code>
            <p className="text-slate-500 m-0 mt-0.5">Live salon counts</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Configuration + Send Message */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Configuration Form */}
        <form
          onSubmit={handleSaveConfig}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white m-0">
              Bot &amp; Channel Target Settings
            </h2>
            <button
              type="button"
              onClick={handleDetectChats}
              disabled={detecting}
              className="px-3 py-1.5 rounded-lg bg-[#F5F3FF] dark:bg-emerald-950/50 text-[#7C3AED] dark:text-emerald-300 border border-[#DDD6FE] dark:border-emerald-800 text-xs font-bold hover:bg-[#EDE9FE] transition-colors inline-flex items-center gap-1.5"
            >
              <FaBroadcastTower />
              <span>{detecting ? 'Detecting...' : 'Detect Chats'}</span>
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Admin Chat ID (private chat or group ID)
            </label>
            <input
              type="text"
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
              placeholder="e.g. 5984713365"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Telegram Channel ID (optional, add bot as channel admin)
            </label>
            <input
              type="text"
              value={channelId}
              onChange={(e) => setChannelId(e.target.value)}
              placeholder="e.g. @my_salon_channel or -1001234567890"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Public Contact Username (without @)
            </label>
            <input
              type="text"
              value={contactUsername}
              onChange={(e) => setContactUsername(e.target.value)}
              placeholder="All_isfake"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isEnabled}
              onChange={(e) => setIsEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#7C3AED]"
            />
            <span>Automatically push new &amp; updated bookings to Telegram</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 rounded-xl bg-[#7C3AED] hover:bg-[#4C1D95] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <FaSave />
            <span>{saving ? 'Saving...' : 'Save Telegram Configuration'}</span>
          </button>

          {discoveredChats.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 m-0">
                Discovered Bot Chats
              </p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {discoveredChats.map((c) => (
                  <div
                    key={c.chat_id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 dark:text-slate-200 m-0 truncate">
                        {c.title} {c.username ? `(@${c.username})` : ''}
                      </p>
                      <p className="text-slate-500 m-0">
                        ID: <code>{c.chat_id}</code> • {c.type}
                      </p>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setChatId(c.chat_id)}
                        className="px-2.5 py-1 rounded-lg bg-[#7C3AED] text-white font-bold hover:bg-[#4C1D95]"
                      >
                        Use Chat
                      </button>
                      <button
                        type="button"
                        onClick={() => setChannelId(c.chat_id)}
                        className="px-2.5 py-1 rounded-lg bg-[#A78BFA] text-[#4C1D95] font-bold hover:bg-[#EDE9FE]"
                      >
                        Use Channel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Send Test / Custom Broadcast */}
        <form
          onSubmit={handleSendTestOrCustom}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col justify-between space-y-4"
        >
          <div className="space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white m-0">
              Send Test or Admin Message via Bot
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
              Send a message from any Admin account directly to the configured Telegram chat and channel. Leave blank to send a quick test ping.
            </p>
            <textarea
              rows={5}
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="Write an announcement or leave blank to send a test alert..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
            />
          </div>

          <button
            type="submit"
            disabled={sendingMsg}
            className="w-full py-2.5 px-4 rounded-xl bg-[#7C3AED] hover:bg-[#4C1D95] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <FaPaperPlane />
            <span>{sendingMsg ? 'Sending...' : 'Send Message to Telegram'}</span>
          </button>
        </form>
      </div>

      {/* Recent Bookings Quick Push Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white m-0 flex items-center gap-2">
            <FaCalendarAlt className="text-[#7C3AED]" />
            <span>Recent Bookings — Manual Telegram Push</span>
          </h2>
        </div>

        {recentBookings.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 m-0">
            No bookings loaded yet. New customer bookings are sent to Telegram automatically.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Reference</th>
                  <th className="py-2.5 pr-4">Service</th>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Date &amp; Time</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-4 font-mono text-xs font-bold text-[#7C3AED] dark:text-emerald-400">
                      {b.reference_number || `#${b.id}`}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-slate-800 dark:text-slate-200">
                      {b.service_name || `Service #${b.service_id}`}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                      {b.customer_name} ({b.customer_phone})
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                      {b.appointment_date || b.booking_date} {b.appointment_time || b.time_slot}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#F5F3FF] text-[#7C3AED] dark:bg-emerald-950/50 dark:text-emerald-300">
                        {b.booking_status || b.status || 'pending'}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handlePushBooking(b.id)}
                        disabled={pushingBookingId === b.id}
                        className="px-3 py-1.5 rounded-lg bg-[#7C3AED] hover:bg-[#4C1D95] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                      >
                        <FaTelegramPlane />
                        <span>{pushingBookingId === b.id ? 'Sending...' : 'Send to Telegram'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminTelegramBotPage;
