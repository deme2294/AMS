import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FaUser, FaEnvelope, FaPhone, FaLock, FaEye, FaEyeSlash, 
  FaUserPlus, FaArrowLeft, FaCheckCircle, FaCut, FaShieldAlt
} from 'react-icons/fa';
import { Alert, Spinner } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { request } from '../../services/apiService';

const CustomerRegister: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);
  
  // Get redirect URL from state or localStorage on mount
  useEffect(() => {
    const fromState = location.state?.from;
    const fromStorage = localStorage.getItem('redirectAfterLogin');
    const finalRedirect = fromState || fromStorage || '/dashboard/overview';
    setRedirectUrl(finalRedirect);
  }, [location]);
  
  const [formData, setFormData] = useState({
    username: '',
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: ''
  });

  const passwordCriteria = {
    length: formData.password.length >= 8,
    uppercase: /[A-Z]/.test(formData.password),
    lowercase: /[a-z]/.test(formData.password),
    number: /[0-9]/.test(formData.password),
    special: /[@$!%*?&]/.test(formData.password)
  };
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (error) setError(null);
  };

  const validateForm = (): boolean => {
    if (!formData.username.trim()) {
      setError(t('register_page.errors.username_required'));
      return false;
    }
    const usernameRegex = /^[a-zA-Z0-9_]{3,30}$/;
    if (!usernameRegex.test(formData.username)) {
      setError(t('register_page.errors.username_invalid'));
      return false;
    }
    if (!formData.full_name.trim()) {
      setError(t('register_page.errors.full_name_required'));
      return false;
    }
    if (!formData.email.trim()) {
      setError(t('register_page.errors.email_required'));
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError(t('register_page.errors.email_invalid'));
      return false;
    }
    if (!formData.phone.trim()) {
      setError(t('register_page.errors.phone_required'));
      return false;
    }
    if (!formData.password) {
      setError(t('register_page.errors.password_required'));
      return false;
    }
    
    // Check strong password requirements
    const isStrong = passwordCriteria.length && passwordCriteria.uppercase && 
                     passwordCriteria.lowercase && passwordCriteria.number && 
                     passwordCriteria.special;
    if (!isStrong) {
      setError(t('register_page.errors.password_weak'));
      return false;
    }
    
    if (formData.password !== formData.confirm_password) {
      setError(t('register_page.errors.passwords_mismatch'));
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    setError(null);

    try {
      const response = await request<{ success: boolean; message: string; user_id?: number }>('/register', {
        method: 'POST',
        data: {
          username: formData.username,
          full_name: formData.full_name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password
        }
      });

      if (response.success) {
        setSuccess(true);
        // Redirect to login after 2.5 seconds, passing the redirect URL
        setTimeout(() => {
          navigate('/login', { 
            state: { 
              message: t('register_page.success_redirect_message'),
              email: formData.username,
              from: redirectUrl || '/dashboard/overview'
            }
          });
        }, 2500);
      } else {
        setError(response.message || t('register_page.errors.registration_failed'));
      }
    } catch (err: any) {
      setError(err.message || t('register_page.errors.registration_error'));
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-[500px] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white/95 dark:bg-slate-950/60 backdrop-blur-2xl rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-[0_20px_50px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] p-8 max-w-md w-full text-center"
        >
          <div className="w-20 h-20 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-inner">
            <FaCheckCircle className="text-emerald-500 text-4xl" />
          </div>
          <h2 className="text-2xl font-bold font-heading text-slate-900 dark:text-white mb-3">{t('register_page.success_title')}</h2>
          <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed mb-6">
            {t('register_page.success_description')}
          </p>
          <div className="flex items-center justify-center gap-3 text-sm text-[#047857] dark:text-[#10B981] font-semibold bg-[#059669]/5 py-3 px-4 rounded-xl border border-[#047857]/15">
            <Spinner animation="border" size="sm" className="text-[#047857] dark:text-[#10B981]" />
            <span>{t('register_page.redirecting')}</span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto py-4 px-2">
      {/* Back Button */}
      <button 
        onClick={() => navigate('/')}
        className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-[#047857] dark:hover:text-white mb-6 transition-all duration-300 group text-sm font-semibold bg-white/80 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800/85 px-4 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/30 shadow-sm"
      >
        <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" /> {t('register_page.back_to_home')}
      </button>

      {/* Register Card */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/95 dark:bg-slate-950/50 backdrop-blur-2xl rounded-[2.5rem] border border-slate-200/80 dark:border-slate-800/80 shadow-[0_20px_60px_rgba(0,0,0,0.06)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] overflow-hidden transition-colors duration-300"
      >
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-emerald-700 via-emerald-800 to-teal-800 p-6 md:p-8 text-center relative overflow-hidden">
          {/* Atmospheric design glows */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-400/20 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-500/20 rounded-full blur-2xl pointer-events-none" />
          
          <div className="relative z-10">
            <div className="w-14 h-14 bg-white/15 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/25 shadow-inner">
              <FaCut className="text-white text-xl animate-pulse" />
            </div>
            <h1 className="text-2xl md:text-3xl font-heading font-black text-white tracking-tight">{t('register_page.title')}</h1>
            <p className="text-blue-100 text-xs md:text-sm mt-1.5 font-medium">{t('register_page.subtitle')}</p>
          </div>
        </div>

        {/* Form Container */}
        <div className="p-6 md:p-10">
          {error && (
            <Alert variant="danger" className="mb-6 bg-rose-50 dark:bg-red-950/40 border-rose-200 dark:border-red-800 text-rose-700 dark:text-red-200 rounded-xl py-3 px-4 backdrop-blur-sm text-sm">
              <div className="flex items-center gap-2.5">
                <FaShieldAlt className="text-rose-500 dark:text-red-400 text-base" />
                <span>{error}</span>
              </div>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Column 1: Personal Details */}
              <div className="section-indigo rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <span className="w-1.5 h-4 bg-[#047857] rounded-full"></span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-200 uppercase tracking-widest">{t('register_page.personal_details')}</h3>
                </div>

                {/* Full Name */}
                <div>
                  <label htmlFor="reg-fullname" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                    {t('register_page.full_name_label')} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <FaUser className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-sm pointer-events-none" />
                    <input
                      type="text"
                      id="reg-fullname"
                      name="full_name"
                      value={formData.full_name}
                      onChange={handleChange}
                      placeholder={t('register_page.full_name_placeholder')}
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/40 focus:border-[#047857] dark:focus:border-[#10B981] focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-[#10B981]/20 transition-all rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none text-sm font-medium"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{t('register_page.full_name_hint')}</p>
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="reg-email" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                    {t('register_page.email_label')} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <FaEnvelope className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-sm pointer-events-none" />
                    <input
                      type="email"
                      id="reg-email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder={t('register_page.email_placeholder')}
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/40 focus:border-[#047857] dark:focus:border-[#10B981] focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-[#10B981]/20 transition-all rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none text-sm font-medium"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{t('register_page.email_hint')}</p>
                </div>

                {/* Phone */}
                <div>
                  <label htmlFor="reg-phone" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                    {t('register_page.phone_label')} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <FaPhone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-sm pointer-events-none" />
                    <input
                      type="tel"
                      id="reg-phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder={t('register_page.phone_placeholder')}
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/40 focus:border-[#047857] dark:focus:border-[#10B981] focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-[#10B981]/20 transition-all rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none text-sm font-medium"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{t('register_page.phone_hint')}</p>
                </div>
              </div>

              {/* Column 2: Account Setup */}
              <div className="section-cyan rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <span className="w-1.5 h-4 bg-blue-600 rounded-full"></span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-200 uppercase tracking-widest">{t('register_page.account_setup')}</h3>
                </div>

                {/* Username */}
                <div>
                  <label htmlFor="reg-username" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                    {t('register_page.username_label')} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <FaUser className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-sm pointer-events-none" />
                    <input
                      type="text"
                      id="reg-username"
                      name="username"
                      value={formData.username}
                      onChange={handleChange}
                      placeholder={t('register_page.username_placeholder')}
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/40 focus:border-[#047857] dark:focus:border-[#10B981] focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-[#10B981]/20 transition-all rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none text-sm font-medium"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{t('register_page.username_hint')}</p>
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="reg-password" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                    {t('register_page.password_label')} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <FaLock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-sm pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="reg-password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="••••••••"
                      className="w-full pl-11 pr-12 py-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/40 focus:border-[#047857] dark:focus:border-[#10B981] focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-[#10B981]/20 transition-all rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none text-sm font-medium"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors"
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>

                {/* Dynamic Password Strength Checklist */}
                <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2.5">
                  <p className="font-bold text-slate-900 dark:text-slate-200 text-xs flex items-center gap-2">
                    <FaShieldAlt className="text-[#047857] dark:text-blue-400" /> {t('register_page.security_standards_check')}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-bold ${passwordCriteria.length ? "bg-emerald-500/20 text-emerald-600 dark:text-green-400" : "bg-rose-500/10 text-rose-500 dark:text-red-400"}`}>
                        {passwordCriteria.length ? "✓" : "•"}
                      </span>
                      <span className={passwordCriteria.length ? "text-emerald-700 dark:text-green-300 font-semibold" : "text-slate-500 dark:text-slate-400"}>
                        {t('register_page.criteria_length')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-bold ${passwordCriteria.uppercase ? "bg-emerald-500/20 text-emerald-600 dark:text-green-400" : "bg-rose-500/10 text-rose-500 dark:text-red-400"}`}>
                        {passwordCriteria.uppercase ? "✓" : "•"}
                      </span>
                      <span className={passwordCriteria.uppercase ? "text-emerald-700 dark:text-green-300 font-semibold" : "text-slate-500 dark:text-slate-400"}>
                        {t('register_page.criteria_uppercase')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-bold ${passwordCriteria.lowercase ? "bg-emerald-500/20 text-emerald-600 dark:text-green-400" : "bg-rose-500/10 text-rose-500 dark:text-red-400"}`}>
                        {passwordCriteria.lowercase ? "✓" : "•"}
                      </span>
                      <span className={passwordCriteria.lowercase ? "text-emerald-700 dark:text-green-300 font-semibold" : "text-slate-500 dark:text-slate-400"}>
                        {t('register_page.criteria_lowercase')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-bold ${passwordCriteria.number ? "bg-emerald-500/20 text-emerald-600 dark:text-green-400" : "bg-rose-500/10 text-rose-500 dark:text-red-400"}`}>
                        {passwordCriteria.number ? "✓" : "•"}
                      </span>
                      <span className={passwordCriteria.number ? "text-emerald-700 dark:text-green-300 font-semibold" : "text-slate-500 dark:text-slate-400"}>
                        {t('register_page.criteria_number')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 sm:col-span-2">
                      <span className={`flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-bold ${passwordCriteria.special ? "bg-emerald-500/20 text-emerald-600 dark:text-green-400" : "bg-rose-500/10 text-rose-500 dark:text-red-400"}`}>
                        {passwordCriteria.special ? "✓" : "•"}
                      </span>
                      <span className={passwordCriteria.special ? "text-emerald-700 dark:text-green-300 font-semibold" : "text-slate-500 dark:text-slate-400"}>
                        {t('register_page.criteria_special')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label htmlFor="reg-confirmpassword" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                    {t('register_page.confirm_password_label')} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <FaLock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-sm pointer-events-none" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      id="reg-confirmpassword"
                      name="confirm_password"
                      value={formData.confirm_password}
                      onChange={handleChange}
                      placeholder="••••••••"
                      className="w-full pl-11 pr-12 py-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/40 focus:border-[#047857] dark:focus:border-[#10B981] focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-[#10B981]/20 transition-all rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none text-sm font-medium"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors"
                    >
                      {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* Submit Button */}
            <div className="pt-4">
              <button
                type="submit"
                id="reg-submit-btn"
                disabled={loading}
                className="w-full py-4 bg-gradient-to-r from-emerald-600 via-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/20 hover:shadow-emerald-600/30 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2.5 text-sm uppercase tracking-wider"
              >
                {loading ? (
                  <>
                    <Spinner animation="border" size="sm" />
                    <span>{t('register_page.submitting')}</span>
                  </>
                ) : (
                  <>
                    <FaUserPlus className="text-base" />
                    <span>{t('register_page.submit_button')}</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Login Link */}
          <div className="text-center mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              {t('register_page.already_registered')}{' '}
              <Link 
                to="/login" 
                className="text-[#047857] dark:text-blue-400 font-bold hover:text-[#059669] dark:hover:text-blue-300 hover:underline transition-all"
              >
                {t('register_page.access_gateway')}
              </Link>
            </p>
          </div>
        </div>
      </motion.div>

      {/* Trust & Performance Indicators */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
        <div className="section-indigo backdrop-blur-md rounded-2xl p-4">
          <div className="text-2xl font-black font-heading text-transparent bg-clip-text bg-gradient-to-r from-[#047857] to-[#059669] dark:from-blue-400 dark:to-cyan-300">100%</div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider mt-1">{t('register_page.trust_ssl')}</div>
        </div>
        <div className="section-emerald backdrop-blur-md rounded-2xl p-4">
          <div className="text-2xl font-black font-heading text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-emerald-400 dark:to-teal-300">{t('register_page.trust_strict_value')}</div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider mt-1">{t('register_page.trust_role_segregation')}</div>
        </div>
        <div className="section-amber backdrop-blur-md rounded-2xl p-4">
          <div className="text-2xl font-black font-heading text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-orange-600 dark:from-amber-400 dark:to-orange-300">24/7</div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider mt-1">{t('register_page.trust_secure_logs')}</div>
        </div>
      </div>
    </div>
  );
};

export default CustomerRegister;
