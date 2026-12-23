import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FaTelegramPlane,
  FaExternalLinkAlt,
  FaCopy,
  FaCheck,
  FaCut,
  FaCalendarAlt,
  FaSearchLocation,
  FaPhoneAlt,
  FaShieldAlt,
} from 'react-icons/fa';
import { useAuth } from '../../components/Auth/AuthContext';

const CustomerTelegramBotPage: React.FC = () => {
  const { user } = useAuth();
  const [copiedLinkCmd, setCopiedLinkCmd] = useState(false);

  const identifier = user?.email || user?.phone || user?.user_name || '';
  const linkCommand = identifier ? `/link ${identifier}` : '/link your-email@example.com';

  const handleCopyLinkCmd = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(linkCommand);
      setCopiedLinkCmd(true);
      setTimeout(() => setCopiedLinkCmd(false), 2200);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#064E3B] to-[#047857] text-white p-6 shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
            <FaTelegramPlane className="text-2xl text-[#F5E6B3]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight m-0">
              Customer Telegram Assistant (@salon94bot)
            </h1>
            <p className="text-emerald-100/90 text-xs sm:text-sm mt-1 m-0">
              Browse available salon services, check your own bookings, and track live status directly from Telegram.
            </p>
          </div>
        </div>
        <a
          href="https://t.me/salon94bot"
          target="_blank"
          rel="noopener noreferrer"
          className="px-5 py-2.5 rounded-xl bg-white text-[#064E3B] hover:bg-[#F5E6B3] font-bold text-xs inline-flex items-center justify-center gap-2 decoration-none transition-colors shadow-sm shrink-0"
        >
          <FaTelegramPlane />
          <span>Open @salon94bot in Telegram</span>
          <FaExternalLinkAlt className="text-[10px]" />
        </a>
      </div>

      {/* Link Account Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-[#047857] dark:text-emerald-400">
          <FaShieldAlt />
          <h2 className="text-base font-bold text-slate-900 dark:text-white m-0">
            Step 1: Link Your Customer Account in Telegram
          </h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 m-0">
          Open <strong>@salon94bot</strong>, tap <strong>Start</strong>, and send the command below so the bot only shows your own bookings and permitted customer features:
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-3.5 rounded-xl bg-[#ECFDF5] dark:bg-emerald-950/30 border border-[#A7F3D0] dark:border-emerald-800">
          <code className="flex-1 text-sm font-bold text-[#064E3B] dark:text-emerald-300 break-all">
            {linkCommand}
          </code>
          <button
            type="button"
            onClick={handleCopyLinkCmd}
            className="px-4 py-2 rounded-lg bg-[#047857] hover:bg-[#064E3B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
          >
            {copiedLinkCmd ? <FaCheck /> : <FaCopy />}
            <span>{copiedLinkCmd ? 'Copied!' : 'Copy Command'}</span>
          </button>
        </div>
      </div>

      {/* Permitted Customer Bot Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] dark:bg-emerald-950/40 text-[#047857] dark:text-emerald-400 flex items-center justify-center">
            <FaCut />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white m-0">/c_services</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
            Browse active salon services, prices, ratings, and direct booking links.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] dark:bg-emerald-950/40 text-[#047857] dark:text-emerald-400 flex items-center justify-center">
            <FaCalendarAlt />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white m-0">/mybookings</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
            View your personal appointments, scheduled times, and assigned specialist.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] dark:bg-emerald-950/40 text-[#047857] dark:text-emerald-400 flex items-center justify-center">
            <FaSearchLocation />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white m-0">/track &lt;REF&gt;</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
            Track live status of your booking (BOOK-...) or feedback (COMP-...).
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] dark:bg-emerald-950/40 text-[#047857] dark:text-emerald-400 flex items-center justify-center">
            <FaPhoneAlt />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white m-0">/contact</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
            Get salon Telegram (@All_isfake), WhatsApp, Instagram, and email support.
          </p>
        </div>
      </div>

      {/* Quick Customer Portal Actions */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 m-0">
          Prefer using the web portal? Jump straight to your customer tools:
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/customer/customer/services"
            className="px-4 py-2 rounded-xl bg-[#047857] hover:bg-[#064E3B] text-white text-xs font-bold decoration-none transition-colors"
          >
            Browse &amp; Book Services
          </Link>
          <Link
            to="/customer/queues/track"
            className="px-4 py-2 rounded-xl bg-[#ECFDF5] dark:bg-emerald-950/50 text-[#047857] dark:text-emerald-300 border border-[#A7F3D0] dark:border-emerald-800 text-xs font-bold decoration-none transition-colors"
          >
            Track Live Queue
          </Link>
          <Link
            to="/customer/complaints"
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold decoration-none transition-colors"
          >
            Feedback &amp; Complaints
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CustomerTelegramBotPage;
