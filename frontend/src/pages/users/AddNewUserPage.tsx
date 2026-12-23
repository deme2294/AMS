import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { addUser, getRoles, Role } from '../../services/apiService';
import { useNavigate } from 'react-router-dom';
import {
  FaUserPlus,
  FaShieldAlt,
  FaKey,
  FaEye,
  FaEyeSlash,
  FaArrowLeft,
  FaCheckCircle,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaUserTag,
} from 'react-icons/fa';
import { motion } from 'framer-motion';
import { Spinner } from 'react-bootstrap';
import DOMPurify from 'dompurify';
import { useAuth } from '../../components/Auth/AuthContext';
import { getRolePrefix } from '../../utils/roles';

const AddNewUserPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const rolePrefix = getRolePrefix(user);

  const [formData, setFormData] = useState({
    fname: '',
    lname: '',
    user_name: '',
    password: '',
    email: '',
    phone: '',
    role_id: '',
  });
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const rolesData = await getRoles();
        setRoles(rolesData);
      } catch (err: any) {
        console.error('Failed to load roles', err);
      }
    };
    fetchData();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError(null);
  };

  const handleGeneratePassword = () => {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@$!%*?&';
    const requiredChars = [
      'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)],
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)],
      '0123456789'[Math.floor(Math.random() * 10)],
      '@$!%*?&'[Math.floor(Math.random() * 7)],
    ];

    let generated = '';
    for (let i = 0; i < 8; i++) {
      generated += charset.charAt(Math.floor(Math.random() * charset.length));
    }

    const pwdArray = (generated + requiredChars.join('')).split('');
    for (let i = pwdArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pwdArray[i], pwdArray[j]] = [pwdArray[j], pwdArray[i]];
    }

    setFormData((prev) => ({ ...prev, password: pwdArray.join('').slice(0, 12) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (formData.password.length < 8) {
      setError(t('users_page.error_password'));
      return;
    }

    const cleanFname = DOMPurify.sanitize(formData.fname).trim();
    const cleanLname = DOMPurify.sanitize(formData.lname).trim();

    setLoading(true);
    setError(null);
    try {
      await addUser({
        ...formData,
        fname: cleanFname,
        lname: cleanLname,
      });
      setSuccess(true);
      setTimeout(() => navigate(`/${rolePrefix}/users/all`), 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-5">
        <motion.div
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', damping: 14 }}
          className="w-20 h-20 rounded-full bg-[#F5F3FF] dark:bg-emerald-950/60 border border-[#DDD6FE] dark:border-emerald-800 flex items-center justify-center shadow-lg"
        >
          <FaCheckCircle className="w-10 h-10 text-[#7C3AED] dark:text-emerald-400" />
        </motion.div>
        <div className="text-center space-y-1.5">
          <h2 className="text-2xl font-heading font-black text-slate-900 dark:text-white tracking-tight">
            {t('users_page.success_created')}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-widest text-xs">
            {t('common.loading')}
          </p>
        </div>
      </div>
    );
  }

  const inputBase =
    'w-full pl-10 pr-4 py-2.5 bg-white dark:bg-[#0F172A] border border-[#E5E7EB] dark:border-[#334155] rounded-xl text-sm font-medium text-[#1F2937] dark:text-[#F8FAFC] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#7C3AED] transition-all';
  const labelBase =
    'block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5';

  return (
    <div className="container-fluid py-6 px-4">
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Back Navigation */}
        <button
          type="button"
          onClick={() => navigate(`/${rolePrefix}/users/all`)}
          className="inline-flex items-center gap-2 text-slate-500 dark:text-slate-400 hover:text-[#7C3AED] dark:hover:text-emerald-400 transition-colors font-bold uppercase tracking-wider text-xs group"
        >
          <span className="w-8 h-8 rounded-xl bg-white dark:bg-[#1E293B] border border-[#E5E7EB] dark:border-[#334155] flex items-center justify-center shadow-sm group-hover:-translate-x-0.5 transition-transform">
            <FaArrowLeft className="text-xs" />
          </span>
          {t('users_page.back_to_dashboard')}
        </button>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-[#1E293B] rounded-2xl shadow-xl border border-[#E5E7EB] dark:border-[#334155] overflow-hidden"
        >
          {/* Top Emerald & Champagne Gold Header */}
          <div className="px-6 py-5 bg-[#4C1D95] border-b border-[#A78BFA]/30 text-white flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#7C3AED] border border-[#A78BFA]/50 flex items-center justify-center text-[#EDE9FE] text-lg shadow-sm">
                <FaUserPlus />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-heading font-black tracking-tight text-white leading-tight mb-0.5">
                  {t('users_page.new_user_title')}
                </h1>
                <p className="text-xs text-[#EDE9FE]/90 m-0">
                  {t('users_page.new_user_subtitle')}
                </p>
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#A78BFA]/20 text-[#EDE9FE] border border-[#A78BFA]/40">
              New Account
            </span>
          </div>

          <div className="p-6 sm:p-7">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-5 p-3.5 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 rounded-xl flex items-center gap-3 text-rose-600 dark:text-rose-400 text-xs font-semibold"
              >
                <FaShieldAlt className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Section 1: Personal Details */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-[#334155]">
                  <span className="w-1.5 h-4 bg-[#7C3AED] rounded-full" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 m-0">
                    Personal Information
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelBase}>{t('users_page.fname')} *</label>
                    <div className="relative">
                      <FaUser className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                      <input
                        type="text"
                        name="fname"
                        required
                        value={formData.fname}
                        placeholder="e.g. Abebe"
                        onChange={handleChange}
                        className={inputBase}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelBase}>{t('users_page.lname')} *</label>
                    <div className="relative">
                      <FaUser className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                      <input
                        type="text"
                        name="lname"
                        required
                        value={formData.lname}
                        placeholder="e.g. Kebede"
                        onChange={handleChange}
                        className={inputBase}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelBase}>{t('users_page.email')} *</label>
                    <div className="relative">
                      <FaEnvelope className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                      <input
                        type="email"
                        name="email"
                        required
                        value={formData.email}
                        placeholder="abebe@example.com"
                        onChange={handleChange}
                        className={inputBase}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelBase}>{t('users_page.phone')} *</label>
                    <div className="relative">
                      <FaPhone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                      <input
                        type="text"
                        name="phone"
                        required
                        value={formData.phone}
                        placeholder="+251 91..."
                        onChange={handleChange}
                        className={inputBase}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: System Access */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-[#334155]">
                  <span className="w-1.5 h-4 bg-[#A78BFA] rounded-full" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 m-0">
                    System Access
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelBase}>{t('users_page.username')} *</label>
                    <div className="relative">
                      <FaUserTag className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                      <input
                        type="text"
                        name="user_name"
                        required
                        value={formData.user_name}
                        placeholder="akebede"
                        onChange={handleChange}
                        className={inputBase}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelBase}>{t('users_page.system_role')} *</label>
                    <div className="relative">
                      <FaShieldAlt className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none" />
                      <select
                        name="role_id"
                        required
                        value={formData.role_id}
                        onChange={handleChange}
                        className={`${inputBase} cursor-pointer`}
                      >
                        <option value="">{t('users_page.select_role')}</option>
                        {roles.map((role) => (
                          <option key={role.role_id} value={role.role_id}>
                            {role.role_name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <div className="flex flex-wrap justify-between items-center gap-2 mb-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 m-0">
                        {t('users_page.security_key')} *
                      </label>
                      <button
                        type="button"
                        onClick={handleGeneratePassword}
                        className="text-[11px] font-bold uppercase tracking-wider bg-[#F5F3FF] dark:bg-emerald-950/60 text-[#7C3AED] dark:text-emerald-300 border border-[#DDD6FE] dark:border-emerald-800/60 px-2.5 py-1 rounded-lg hover:bg-[#EDE9FE] transition-colors"
                      >
                        {t('users_page.auto_generate')}
                      </button>
                    </div>
                    <div className="relative">
                      <FaKey className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        required
                        value={formData.password}
                        placeholder="Min 8 chars, uppercase, number & symbol"
                        onChange={handleChange}
                        className={`${inputBase} pr-11 font-mono`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#7C3AED] p-1 transition-colors"
                      >
                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-4 border-t border-slate-100 dark:border-[#334155] flex flex-col-reverse sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => navigate(`/${rolePrefix}/users/all`)}
                  className="sm:w-1/3 py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="sm:w-2/3 py-2.5 px-5 rounded-xl bg-[#7C3AED] hover:bg-[#4C1D95] text-white font-bold uppercase tracking-wider text-xs shadow-md shadow-[#7C3AED]/25 transition-all active:scale-[0.99] disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Spinner animation="border" size="sm" />
                      <span>{t('users_page.initializing')}</span>
                    </>
                  ) : (
                    <>
                      <FaUserPlus className="w-4 h-4" />
                      <span>{t('users_page.create_account')}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AddNewUserPage;
