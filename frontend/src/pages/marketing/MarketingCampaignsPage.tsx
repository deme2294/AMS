import React, { useState, useEffect } from 'react';
import {
  MegaphoneIcon,
  UserGroupIcon,
  SparklesIcon,
  PaperAirplaneIcon,
  ChatBubbleLeftRightIcon,
  TagIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import {
  getAudienceSegments,
  getMarketingCampaigns,
  createMarketingCampaign,
  executeMarketingCampaign,
  getNotificationLogs,
  AudienceSegments,
  MarketingCampaign
} from '../../services/apiService';

const MarketingCampaignsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'campaigns' | 'logs'>('campaigns');
  const [segments, setSegments] = useState<AudienceSegments | null>(null);
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [campaignType, setCampaignType] = useState<any>('inactive_customers');
  const [channel, setChannel] = useState<'whatsapp' | 'sms' | 'email'>('whatsapp');
  const [promoCode, setPromoCode] = useState('RECONNECT20');
  const [discountPercent, setDiscountPercent] = useState(20);
  const [messageTemplate, setMessageTemplate] = useState(
    'Hello {customer_name}! We miss you at Salon Management System. Book your next salon & spa session this week with code {promo_code} and receive {discount} off!'
  );
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [executingId, setExecutingId] = useState<number | null>(null);

  // Toast
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const notify = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    try {
      setLoading(true);
      if (activeTab === 'campaigns') {
        const [segRes, campRes] = await Promise.allSettled([
          getAudienceSegments(),
          getMarketingCampaigns()
        ]);
        if (segRes.status === 'fulfilled' && segRes.value?.segments) {
          setSegments(segRes.value.segments);
        }
        if (campRes.status === 'fulfilled' && campRes.value?.campaigns) {
          setCampaigns(campRes.value.campaigns);
        }
      } else {
        const logsRes = await getNotificationLogs({ limit: 50 });
        if (logsRes.success && logsRes.logs) {
          setLogs(logsRes.logs);
        }
      }
    } catch (err: any) {
      console.warn('[MARKETING] Load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !messageTemplate) {
      notify('Campaign title and message template are required.', 'error');
      return;
    }

    try {
      setSavingCampaign(true);
      const res = await createMarketingCampaign({
        title,
        campaign_type: campaignType,
        channel,
        criteria_days_inactive: 60,
        promo_code: promoCode,
        discount_percentage: discountPercent,
        message_template: messageTemplate
      });

      if (res.success) {
        notify(`Campaign created! Targeted ${res.target_count} audience members.`);
        setTitle('');
        loadData();
      }
    } catch (err: any) {
      notify(err.message || 'Failed to create campaign', 'error');
    } finally {
      setSavingCampaign(false);
    }
  };

  const handleExecute = async (id: number) => {
    try {
      setExecutingId(id);
      const res = await executeMarketingCampaign(id);
      if (res.success) {
        notify(`Dispatched campaign! ${res.dispatched} messages sent.`);
        loadData();
      }
    } catch (err: any) {
      notify(err.message || 'Execution error', 'error');
    } finally {
      setExecutingId(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Notification */}
      {notification && (
        <div className={`p-4 rounded-2xl shadow-xl flex items-center justify-between text-xs font-bold text-white transition-all ${
          notification.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'
        }`}>
          <span>{notification.message}</span>
          <button onClick={() => setNotification(null)} className="ml-4 opacity-80 hover:opacity-100">✕</button>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
            <MegaphoneIcon className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              Customer Retention & Marketing Campaigns
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Automated re-engagement, audience segmentation, promo codes & WhatsApp broadcast logs
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
          <button
            onClick={() => setActiveTab('campaigns')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'campaigns'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Campaigns & Studio
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'logs'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Message Delivery Logs
          </button>
        </div>
      </div>

      {activeTab === 'campaigns' && (
        <>
          {/* Audience Segment KPI Cards */}
          {segments && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
                  Inactive 60+ Days
                </span>
                <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
                  {segments.inactive_60d}
                </div>
                <span className="text-[10px] text-slate-400 font-medium">Re-engagement Candidates</span>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
                  Frequent Visitors
                </span>
                <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                  {segments.frequent_visitors}
                </div>
                <span className="text-[10px] text-slate-400 font-medium">3+ Completed Visits</span>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
                  VIP High Spenders
                </span>
                <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
                  {segments.high_value}
                </div>
                <span className="text-[10px] text-slate-400 font-medium">&gt; 1,000 ETB Lifetime Spend</span>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
                  Total Guest Base
                </span>
                <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                  {segments.total_customers}
                </div>
                <span className="text-[10px] text-slate-400 font-medium">Registered Client Accounts</span>
              </div>
            </div>
          )}

          {/* Campaign Creation Studio & Active Campaigns */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Create Campaign Form (5 cols) */}
            <form onSubmit={handleCreateCampaign} className="lg:col-span-5 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl space-y-4 text-xs">
              <h2 className="text-base font-black text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
                Launch Marketing Campaign
              </h2>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Campaign Title</label>
                <input
                  type="text"
                  placeholder="e.g. November Re-engagement Special"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Target Segment</label>
                  <select
                    value={campaignType}
                    onChange={(e) => setCampaignType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                  >
                    <option value="inactive_customers">Inactive 60+ Days</option>
                    <option value="frequent_visitors">Frequent Clients</option>
                    <option value="high_value">VIP Spenders</option>
                    <option value="all_subscribers">All Guests</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Channel</label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                  >
                    <option value="whatsapp">WhatsApp Business</option>
                    <option value="sms">SMS Text</option>
                    <option value="email">Email</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Promo Code</label>
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold text-slate-900 dark:text-white"
                  >
                  </input>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Discount %</label>
                  <input
                    type="number"
                    min="5"
                    max="50"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Message Template <span className="text-[10px] font-normal text-slate-400">Tokens: &#123;customer_name&#125;, &#123;promo_code&#125;, &#123;discount&#125;</span>
                </label>
                <textarea
                  rows={4}
                  value={messageTemplate}
                  onChange={(e) => setMessageTemplate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                />
              </div>

              <button
                type="submit"
                disabled={savingCampaign}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white font-black shadow-lg shadow-amber-500/25 active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <SparklesIcon className="w-5 h-5" />
                <span>{savingCampaign ? 'Saving Campaign...' : 'Save & Prepare Broadcast'}</span>
              </button>
            </form>

            {/* Campaign History & Dispatch List (7 cols) */}
            <div className="lg:col-span-7 space-y-3">
              <h2 className="text-base font-black text-slate-900 dark:text-white pb-2">
                Active & Previous Campaigns ({campaigns.length})
              </h2>

              {campaigns.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  No marketing campaigns created yet. Build your first campaign using the studio on the left.
                </div>
              ) : (
                campaigns.map((camp) => (
                  <div
                    key={camp.id}
                    className="p-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-slate-900 dark:text-white text-sm">{camp.title}</span>
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                            camp.status === 'completed'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : camp.status === 'running'
                              ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300 animate-pulse'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}>
                            {camp.status}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Segment: <span className="font-bold capitalize">{camp.campaign_type.replace('_', ' ')}</span> • Promo: <span className="font-mono font-bold text-amber-600">{camp.promo_code}</span> ({camp.discount_percentage}% off)
                        </div>
                      </div>

                      {camp.status !== 'completed' && (
                        <button
                          onClick={() => handleExecute(camp.id)}
                          disabled={executingId === camp.id}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
                        >
                          <PaperAirplaneIcon className="w-3.5 h-3.5" />
                          <span>{executingId === camp.id ? 'Sending...' : 'Dispatch'}</span>
                        </button>
                      )}
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 italic text-[11px]">
                      "{camp.message_template}"
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <span>Target: {camp.target_count} recipients</span>
                      <span>Delivered: {camp.sent_count}</span>
                      <span>Created: {new Date(camp.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {/* Message Delivery Logs Tab */}
      {activeTab === 'logs' && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              Multi-Channel Dispatch History (WhatsApp / SMS / Email)
            </h3>
            <button
              onClick={loadData}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
            >
              <ArrowPathIcon className="w-3.5 h-3.5" />
              <span>Refresh Logs</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-400 uppercase text-[10px] font-bold">
                <tr>
                  <th className="p-3">Event Type</th>
                  <th className="p-3">Recipient Phone</th>
                  <th className="p-3">Channel</th>
                  <th className="p-3">Message Preview</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Sent At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-slate-400">
                      No communication logs found. Automated reminders and campaign dispatches will appear here.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="p-3 font-bold text-slate-900 dark:text-white capitalize">
                        {log.event_type.replace('_', ' ')}
                      </td>
                      <td className="p-3 font-mono">{log.recipient_phone || '—'}</td>
                      <td className="p-3 uppercase font-bold text-[10px] text-indigo-500">{log.channel}</td>
                      <td className="p-3 text-slate-500 dark:text-slate-400 max-w-xs truncate">{log.message}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          log.status === 'delivered' || log.status === 'sent'
                            ? 'bg-emerald-500/15 text-emerald-600'
                            : 'bg-rose-500/15 text-rose-600'
                        }`}>
                          {log.status}
                        </span>
                      </td>
                      <td className="p-3 text-slate-400 font-mono text-[10px]">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default MarketingCampaignsPage;
