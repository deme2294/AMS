import React, { useState, FormEvent, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../Auth/AuthContext';
import validator from 'validator';
import axios from 'axios';
import { BACKEND_URL } from '../../services/apiService';
import {
    EyeIcon,
    EyeSlashIcon,
    LockClosedIcon,
    UserIcon,
    ShieldCheckIcon,
    ExclamationTriangleIcon,
    ArrowRightIcon,
    KeyIcon,
    EnvelopeIcon,
    DevicePhoneMobileIcon,
    CpuChipIcon,
    CloudIcon,
    WifiIcon,
    SparklesIcon,
    ClockIcon
} from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
    ShieldCheckIcon as ShieldSolidIcon,
    LockClosedIcon as LockSolidIcon,
    CheckCircleIcon as CheckSolidIcon,
    ExclamationTriangleIcon as WarningSolidIcon
} from '@heroicons/react/24/solid';

const MAX_ATTEMPTS = 5;
const ATTEMPT_COUNT_KEY = 'login_attempt_count';
const LAST_ATTEMPT_TIME_KEY = 'last_login_attempt';
const ATTEMPT_RESET_TIME = 1 * 60 * 1000; // 15 minutes
// Unified API Base URL construction consistent with the rest of the app
const API_BASE_URL = `${BACKEND_URL}/api`;


const LoginPage: React.FC = () => {
    const { t } = useTranslation();
    // Form state
    const [userName, setUserName] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [rememberMe, setRememberMe] = useState(false);

    // Refs to force-clear input values
    const usernameRef = useRef<HTMLInputElement>(null);
    const passwordRef = useRef<HTMLInputElement>(null);

    // Forgot password modal state
    const [showForgotModal, setShowForgotModal] = useState(false);
    const [forgotEmail, setForgotEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [forgotMsg, setForgotMsg] = useState<string | null>(null);
    const [forgotLoading, setForgotLoading] = useState(false);
    const [forgotStep, setForgotStep] = useState<'email' | 'otp'>('email');
    const [isRedeemingOnly, setIsRedeemingOnly] = useState(false);

    // Security state
    const [attemptCount, setAttemptCount] = useState(0);
    const [lockMessage, setLockMessage] = useState<string | null>(null);
    const [isAccountLocked, setIsAccountLocked] = useState(false);
    const [sessionConflict, setSessionConflict] = useState(false);
    const [sessionData, setSessionData] = useState<any>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    // UI state
    const [isFormFocused, setIsFormFocused] = useState(false);

    const { login } = useAuth();
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    // Handle both string and object 'from' state
    const fromState = location.state?.from;
    let from = typeof fromState === 'string' ? fromState : (fromState?.pathname || "/dashboard/overview");

    // Handle success message from registration and pre-fill email
    useEffect(() => {
        const msg = location.state?.message;
        const email = location.state?.email;
        if (msg) {
            setSuccessMessage(msg);
        }
        if (email) {
            setUserName(email);
            if (usernameRef.current) usernameRef.current.value = email;
        }
    }, [location.state]);

    // Clear form fields on mount to prevent browser auto-fill
    useEffect(() => {
        setPassword('');
        setError(null);
        // Force clear input values via refs
        if (passwordRef.current) passwordRef.current.value = '';
    }, []);

    // Clear fields when page becomes visible (handles back button navigation)
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                setUserName('');
                setPassword('');
                if (usernameRef.current) usernameRef.current.value = '';
                if (passwordRef.current) passwordRef.current.value = '';
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, []);

    // Initialize attempt count from localStorage
    useEffect(() => {
        const storedAttemptCount = localStorage.getItem(ATTEMPT_COUNT_KEY);
        const lastAttemptTime = localStorage.getItem(LAST_ATTEMPT_TIME_KEY);

        if (storedAttemptCount && lastAttemptTime) {
            const timeSinceLastAttempt = Date.now() - parseInt(lastAttemptTime);

            if (timeSinceLastAttempt > ATTEMPT_RESET_TIME) {
                localStorage.removeItem(ATTEMPT_COUNT_KEY);
                localStorage.removeItem(LAST_ATTEMPT_TIME_KEY);
                setAttemptCount(0);
            } else {
                const count = parseInt(storedAttemptCount);
                setAttemptCount(count);

                if (count >= MAX_ATTEMPTS) {
                    setIsAccountLocked(true);
                    setLockMessage(`Access restricted due to security policy. Please use the redemption code.`);
                } else {
                    const remainingAttempts = MAX_ATTEMPTS - count;
                    setLockMessage(`Security Warning: ${count} of ${MAX_ATTEMPTS} attempts used. ${remainingAttempts} attempt(s) remaining.`);
                }
            }
        }
    }, []);

    const isPasswordStrong = (pwd: string) => {
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        return passwordRegex.test(pwd);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isLoading) return;

        setIsLoading(true);
        if (isAccountLocked) {
            setError("Account is temporarily locked due to too many failed attempts.");
            setIsLoading(false); // Ensure loading state is reset
            return;
        }
        setError(null);

        const effectiveUsername = (userName || usernameRef.current?.value || '').trim();
        const effectivePassword = password || passwordRef.current?.value || '';

        if (!effectiveUsername) {
            setError("Username/Email is required.");
            setIsLoading(false);
            return;
        }
        if (!effectivePassword) {
            setError("Password is required.");
            setIsLoading(false);
            return;
        }

        try {
            const result = await login({
                user_name: effectiveUsername,
                pass: effectivePassword,
                forceLogout: true
            });

            console.log("[AUTH] Login Result:", result);

            if (result.success) {
                setAttemptCount(0);
                setLockMessage(null);
                setError(null);
                setIsAccountLocked(false);
                setSessionConflict(false);
                // Security: Clear all possible sensitive keys from storage
                localStorage.removeItem(ATTEMPT_COUNT_KEY);
                localStorage.removeItem(LAST_ATTEMPT_TIME_KEY);
                localStorage.removeItem('user');
                // Clear username and password fields for security
                setUserName('');
                setPassword('');
                if (usernameRef.current) usernameRef.current.value = '';
                if (passwordRef.current) passwordRef.current.value = '';

                navigate(from, { replace: true });
            } else {
                // Handle different types of login failures
                if (result.conflict) {
                    setSessionConflict(true);
                    setSessionData(result.session);
                    setError("Another session is active. Please choose an option below.");
                } else if (result.locked) {
                    setIsAccountLocked(true);
                    setLockMessage(result.message || "Account is temporarily locked.");
                } else {
                    const errorMessage = result.message || "Invalid username or password.";
                    setError(errorMessage);

                    // Update local attempt count
                    const newAttemptCount = attemptCount + 1;
                    setAttemptCount(newAttemptCount);
                    localStorage.setItem(ATTEMPT_COUNT_KEY, newAttemptCount.toString());
                    localStorage.setItem(LAST_ATTEMPT_TIME_KEY, Date.now().toString());

                    if (newAttemptCount >= MAX_ATTEMPTS) {
                        setIsAccountLocked(true);
                        setLockMessage(`Maximum login attempts reached (${MAX_ATTEMPTS}). Account temporarily locked. Please try again later.`);
                    } else {
                        const remainingAttempts = MAX_ATTEMPTS - newAttemptCount;
                        setLockMessage(`Login attempt ${newAttemptCount} of ${MAX_ATTEMPTS}. ${remainingAttempts} attempt(s) remaining before account lock.`);
                    }
                }
            }
        } catch (loginError) {
            console.error('Login error:', loginError);
            setError("An unexpected error occurred. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleForgotRequest = async (e: React.FormEvent) => {
        e.preventDefault();
        setForgotMsg(null);
        setForgotLoading(true);

        if (!forgotEmail) {
            setForgotMsg('Please enter your email or username.');
            setForgotLoading(false);
            return;
        }

        try {
            const endpoint = isRedeemingOnly ? 'resend-redemption' : 'forgot-password';
            const res = await axios.post(`${API_BASE_URL}/${endpoint}`, {
                email: forgotEmail
            }, {
                withCredentials: true
            });

            if (res.data) {
                setForgotMsg(isRedeemingOnly ? 'A new unlock code has been sent.' : 'OTP sent to your email. Please check your inbox.');
                setForgotStep('otp');
            }
        } catch (err: any) {
            const errorData = err.response?.data;
            setForgotMsg(errorData?.message || errorData?.error || "Network error: Failed to send OTP.");
        }
        setForgotLoading(false);
    };

    const handleRedeemOnly = async (e: React.FormEvent) => {
        e.preventDefault();
        setForgotMsg(null);
        setForgotLoading(true);

        try {
            const res = await axios.post(`${API_BASE_URL}/redeem-account`, {
                email: forgotEmail,
                code: otp
            }, {
                withCredentials: true
            });

            if (res.data) {
                setForgotMsg('Account unlocked successfully! You can now log in.');
                setIsAccountLocked(false);
                setAttemptCount(0);
                setLockMessage(null);
                localStorage.removeItem(ATTEMPT_COUNT_KEY);
                localStorage.removeItem(LAST_ATTEMPT_TIME_KEY);

                setTimeout(() => {
                    setShowForgotModal(false);
                    setForgotStep('email');
                    setForgotEmail('');
                    setOtp('');
                    setIsRedeemingOnly(false);
                    setForgotMsg(null);
                }, 2000);
            }
        } catch (err: any) {
            const errorData = err.response?.data;
            setForgotMsg(errorData?.message || errorData?.error || "Error: Failed to unlock.");
        }
        setForgotLoading(false);
    };

    const handleForgotReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setForgotMsg(null);
        setForgotLoading(true);

        if (!validator.isLength(otp, { min: 4, max: 8 })) {
            setForgotMsg('Invalid OTP format.');
            setForgotLoading(false);
            return;
        }
        if (!isPasswordStrong(newPassword)) {
            setForgotMsg('New password must be strong (8+ chars, uppercase, lowercase, number, symbol).');
            setForgotLoading(false);
            return;
        }

        try {
            const res = await axios.post(`${API_BASE_URL}/reset-password`, {
                email: forgotEmail,
                code: otp,
                newPassword: newPassword
            }, {
                withCredentials: true
            });

            if (res.data) {
                setForgotMsg('Success! Your password has been changed. You can now log in.');
                // Clear local lock states
                setIsAccountLocked(false);
                setAttemptCount(0);
                setLockMessage(null);
                localStorage.removeItem(ATTEMPT_COUNT_KEY);
                localStorage.removeItem(LAST_ATTEMPT_TIME_KEY);

                setTimeout(() => {
                    setShowForgotModal(false);
                    setForgotStep('email');
                    setForgotEmail('');
                    setOtp('');
                    setNewPassword('');
                    setForgotMsg(null);
                }, 2000);
            }
        } catch (err: any) {
            const errorData = err.response?.data;
            setForgotMsg(errorData?.message || errorData?.error || "Network error: Failed to reset password.");
        }
        setForgotLoading(false);
    };

    const handleForceLogin = async () => {
        setError(null);
        setIsLoading(true);
        try {
            const effectiveUsername = (userName || usernameRef.current?.value || '').trim();
            const effectivePassword = password || passwordRef.current?.value || '';
            const result = await login({
                user_name: effectiveUsername,
                pass: effectivePassword,
                forceLogout: true
            });

            if (result.success) {
                setSessionConflict(false);
                navigate(from, { replace: true });
            } else {
                setError(result.message || "Force logout failed.");
            }
        } catch (error) {
            setError("An unexpected error occurred during force logout.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setUserName(e.target.value);
        if (error) setError(null);
    };

    const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setPassword(e.target.value);
        if (error) setError(null);
    };

    return (
        <div className="relative isolate flex min-h-[calc(100dvh-14rem)] w-full items-center justify-center overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-indigo-50 text-slate-800 shadow-sm dark:border-slate-800 dark:from-slate-950 dark:via-slate-950 dark:to-indigo-950/40 dark:text-slate-100">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
                <div className="absolute top-[-10%] left-[-10%] h-[45%] w-[45%] rounded-full bg-indigo-300/30 blur-[140px] dark:bg-[#7C3AED]/15"></div>
                <div className="absolute bottom-[-10%] right-[-10%] h-[45%] w-[45%] rounded-full bg-purple-300/25 blur-[140px] dark:bg-purple-600/15"></div>
                <div className="absolute right-[20%] top-[30%] h-[25%] w-[25%] rounded-full bg-cyan-300/20 blur-[100px] dark:bg-cyan-500/10"></div>

                {/* Mesh Grid */}
                <div className="absolute inset-0 opacity-[0.04] dark:opacity-[0.06]" style={{
                    backgroundImage: 'radial-gradient(circle at 2px 2px, #6366f1 1px, transparent 0)',
                    backgroundSize: '40px 40px'
                }}></div>
            </div>

            {/* Main Content */}
            <div className="relative z-10 flex min-w-0 w-full max-w-[1600px] flex-col items-center justify-center gap-8 px-3 py-6 sm:px-6 sm:py-8 xl:flex-row xl:gap-0">
                {/* Left Side - Branding & Info */}
                <div className="flex w-full min-w-0 flex-col justify-center px-2 sm:px-4 xl:w-[56%] xl:pl-12 xl:pr-6">
                    <motion.div
                        initial={{ opacity: 0, x: -50 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.8 }}
                        className="mb-4 text-left"
                    >
                        <div className="flex flex-col mb-4">
                            <div>
                                <h1 className="mb-3 text-4xl font-black leading-[1.05] tracking-tight text-slate-900 dark:text-white font-display 2xl:text-5xl">
                                    {t('login_page.hero_title')}
                                    <span className="block bg-gradient-to-r from-indigo-600 via-indigo-500 to-[#7C3AED] bg-clip-text text-transparent dark:from-indigo-400 dark:via-sky-300 dark:to-teal-300">
                                        {t('login_page.hero_title_accent')}
                                    </span>
                                </h1>
                                <div className="h-1 w-20 bg-gradient-to-r from-indigo-500 to-sky-400 rounded-full mb-3"></div>
                                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7C3AED] dark:text-indigo-200/80">{t('login_page.brand_description')}</p>
                            </div>
                        </div>

                        <p className="mb-6 max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-300 xl:text-base">
                            {t('login_page.hero_description')}
                        </p>
                    </motion.div>

                    {/* Feature Highlights */}
                    <div className="space-y-4">
                        <div className="group flex items-center space-x-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-[#6D28D9]/20 transition-transform duration-300 group-hover:scale-110">
                                <ShieldSolidIcon className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{t('login_page.bookings_title')}</h3>
                                <p className="text-xs text-slate-600 dark:text-slate-400">{t('login_page.bookings_description')}</p>
                            </div>
                        </div>

                        <div className="group flex items-center space-x-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-600 shadow-lg shadow-purple-500/20 transition-transform duration-300 group-hover:scale-110">
                                <CloudIcon className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{t('login_page.staff_title')}</h3>
                                <p className="text-xs text-slate-600 dark:text-slate-400">{t('login_page.staff_description')}</p>
                            </div>
                        </div>

                        <div className="group flex items-center space-x-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-600 shadow-lg shadow-[#6D28D9]/20 transition-transform duration-300 group-hover:scale-110">
                                <CpuChipIcon className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{t('login_page.insights_title')}</h3>
                                <p className="text-xs text-slate-600 dark:text-slate-400">{t('login_page.insights_description')}</p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-8 max-w-lg rounded-2xl border border-[#DDD6FE]/80 bg-white/70 p-4 shadow-sm backdrop-blur-sm dark:border-slate-700/70 dark:bg-slate-900/50">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{t('login_page.workspace_title')}</p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{t('login_page.workspace_description')}</p>
                    </div>
                </div>

                {/* Right Side - Login Form */}
                <div className="flex h-full w-full items-center justify-center px-1 py-2 sm:px-4 xl:w-[44%]">
                    <div className="w-full max-w-md">
                        {/* Login Card */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, delay: 0.2 }}
                            className={`rounded-3xl border border-slate-200/90 bg-white/90 p-5 shadow-xl shadow-slate-900/5 backdrop-blur-2xl transition-all duration-300 dark:border-slate-800/90 dark:bg-slate-900/85 dark:shadow-black/30 sm:p-8 ${isFormFocused ? 'border-[#7C3AED]/50 shadow-[#6D28D9]/10' : ''}`}
                        >
                            {/* Header */}
                            <div className="text-center mb-7">
                                <div className="mx-auto mb-4 flex w-fit items-center gap-2.5 xl:hidden">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6D28D9] text-white shadow-md shadow-[#7C3AED]/20">
                                        <SparklesIcon className="h-5 w-5" />
                                    </div>
                                    <div className="text-left">
                                        <p className="text-sm font-black tracking-wide text-slate-900 dark:text-white">Salon Management System</p>
                                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{t('login_page.brand_description')}</p>
                                    </div>
                                </div>
                                <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white xl:text-3xl">
                                    {t('login_page.welcome')}
                                </h1>
                                <p className="text-sm text-slate-600 dark:text-slate-400">{t('login_page.sign_in_subtitle')}</p>
                                <div className="mt-3 inline-flex items-center rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-3.5 py-1 dark:border-[#7C3AED]/25 dark:bg-[#6D28D9]/10">
                                    <span className="flex items-center text-[10px] font-bold uppercase tracking-widest text-[#7C3AED] dark:text-[#DDD6FE]">
                                        <SparklesIcon className="mr-1.5 h-3 w-3 text-[#7C3AED] dark:text-[#10B981]" />
                                        {t('login_page.workspace_title')}
                                    </span>
                                </div>
                            </div>

                            {/* Success Message from Registration */}
                            {successMessage && (
                                <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 backdrop-blur-sm dark:border-emerald-500/40 dark:bg-emerald-950/40">
                                    <div className="flex items-center space-x-3">
                                        <CheckSolidIcon className="h-5 w-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
                                        <div>
                                            <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">{t('common.success')}</p>
                                            <p className="mt-0.5 text-xs text-emerald-800/90 dark:text-emerald-200/90">{successMessage}</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Error Messages */}
                            {error && (
                                <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 backdrop-blur-sm dark:border-rose-500/40 dark:bg-rose-950/40">
                                    <div className="flex items-center space-x-3">
                                        <WarningSolidIcon className="h-5 w-5 flex-shrink-0 text-rose-600 dark:text-rose-400" />
                                        <div>
                                            <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">{t('login_page.login_failed')}</p>
                                            <p className="mt-0.5 text-xs text-rose-800/90 dark:text-rose-200/90">{error}</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Lock Warning */}
                            {lockMessage && (
                                <div className={`mb-6 p-4 rounded-2xl backdrop-blur-sm border ${lockMessage.toLowerCase().includes("locked") ||
                                    lockMessage.toLowerCase().includes("maximum") ||
                                    isAccountLocked
                                    ? "bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:border-rose-500/40"
                                    : "bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-500/40"
                                    }`}>
                                    <div className="flex items-center space-x-3">
                                        {isAccountLocked ? (
                                            <LockSolidIcon className="h-5 w-5 flex-shrink-0 text-rose-600 dark:text-rose-400" />
                                        ) : (
                                            <ExclamationTriangleIcon className="h-5 w-5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
                                        )}
                                        <div>
                                            <p className={`text-sm font-semibold ${isAccountLocked ? 'text-rose-800 dark:text-rose-300' : 'text-amber-800 dark:text-amber-300'}`}>
                                                {isAccountLocked ? t('login_page.account_locked') : t('login_page.security_alert')}
                                            </p>
                                            <p className={`mt-0.5 text-xs ${isAccountLocked ? 'text-rose-800/90 dark:text-rose-200/90' : 'text-amber-800/90 dark:text-amber-200/90'}`}>
                                                {lockMessage}
                                            </p>
                                            {isAccountLocked && (
                                                <div className="mt-4 border-t border-rose-200 pt-4 dark:border-rose-500/20">
                                                    <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                                                        {t('login_page.redemption_required')}
                                                    </p>
                                                    <div className="flex flex-col space-y-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setIsRedeemingOnly(true);
                                                                setForgotStep('email');
                                                                setShowForgotModal(true);
                                                                setForgotEmail(userName);
                                                                setForgotMsg(null);
                                                            }}
                                                            className="w-full py-2.5 bg-gradient-to-r from-rose-600 to-orange-600 text-white text-xs font-bold rounded-xl shadow-lg hover:shadow-rose-500/20 transition-all flex items-center justify-center space-x-2"
                                                        >
                                                            <EnvelopeIcon className="w-4 h-4" />
                                                            <span>{t('login_page.request_code')}</span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setIsRedeemingOnly(true);
                                                                setForgotStep('otp');
                                                                setShowForgotModal(true);
                                                                setForgotEmail(userName);
                                                                setForgotMsg("Enter the 6-digit redemption code from your email.");
                                                            }}
                                                            className="flex w-full items-center justify-center space-x-2 rounded-xl border border-rose-200 bg-white/80 py-2.5 text-xs font-bold text-rose-700 transition-all hover:bg-rose-50 dark:border-rose-500/30 dark:bg-slate-800/60 dark:text-rose-300 dark:hover:bg-slate-800"
                                                        >
                                                            <CheckSolidIcon className="w-4 h-4" />
                                                            <span>{t('login_page.unlock_with_code')}</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Login Form */}
                            <form onSubmit={handleSubmit} className="space-y-4">
                                {/* Username Field */}
                                <div>
                                    <label htmlFor="username" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        {t('login_page.username_label')}
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                            <UserIcon className="h-4 w-4 text-slate-400" />
                                        </div>
                                        <input
                                            ref={usernameRef}
                                            id="username"
                                            type="text"
                                            name="fake-username-field"
                                            autoComplete="off"
                                            value={userName}
                                            onChange={handleUsernameChange}
                                            onFocus={() => setIsFormFocused(true)}
                                            onBlur={() => setIsFormFocused(false)}
                                            required
                                            disabled={isLoading || isAccountLocked}
                                            className="w-full min-w-0 rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-3.5 text-sm text-slate-900 placeholder-slate-500 transition-all focus:border-[#7C3AED] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10B981]/25 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700/80 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-950 dark:placeholder-slate-500"
                                            placeholder={t('login_page.username_placeholder')}
                                        />
                                    </div>
                                </div>

                                {/* Password Field */}
                                <div>
                                    <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        {t('login_page.password_label')}
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                            <LockClosedIcon className="h-4 w-4 text-slate-400" />
                                        </div>
                                        <input
                                            ref={passwordRef}
                                            id="password"
                                            name="fake-password-field"
                                            type={showPassword ? "text" : "password"}
                                            autoComplete="off"
                                            value={password}
                                            onChange={handlePasswordChange}
                                            onFocus={() => setIsFormFocused(true)}
                                            onBlur={() => setIsFormFocused(false)}
                                            required
                                            disabled={isLoading || isAccountLocked}
                                            className="w-full min-w-0 rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-10 text-sm text-slate-900 placeholder-slate-500 transition-all focus:border-[#7C3AED] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10B981]/25 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700/80 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-950 dark:placeholder-slate-500"
                                            placeholder={t('login_page.password_placeholder')}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-500 transition-colors duration-200 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                                            disabled={isLoading || isAccountLocked}
                                        >
                                            {showPassword ? (
                                                <EyeSlashIcon className="h-4 w-4" />
                                            ) : (
                                                <EyeIcon className="h-4 w-4" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* Remember Me & Forgot Password */}
                                <div className="flex items-center justify-between pt-1">
                                    <label className="flex items-center space-x-2 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={rememberMe}
                                            onChange={(e) => setRememberMe(e.target.checked)}
                                            disabled={isLoading || isAccountLocked}
                                            className="h-4 w-4 cursor-pointer rounded border-slate-300 bg-white text-[#7C3AED] accent-indigo-600 focus:ring-2 focus:ring-[#10B981]/20 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950"
                                        />
                                        <span className="text-xs text-slate-700 dark:text-slate-300">{t('login_page.remember_me')}</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsRedeemingOnly(false);
                                            setShowForgotModal(true);
                                        }}
                                        className="text-xs font-semibold text-[#7C3AED] transition-colors hover:text-indigo-800 dark:text-[#10B981] dark:hover:text-[#DDD6FE]"
                                    >
                                        {t('login_page.forgot_password')}
                                    </button>
                                </div>

                                {/* Submit Button */}
                                <button
                                    type="submit"
                                    disabled={isLoading || isAccountLocked}
                                    className={`w-full py-3.5 px-6 rounded-xl font-semibold text-white transition-all duration-200 active:scale-[0.98] shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none text-sm flex items-center justify-center space-x-2 ${isAccountLocked
                                        ? 'bg-gradient-to-r from-rose-600 to-red-700 shadow-rose-600/30'
                                        : 'bg-gradient-to-r from-[#7C3AED] via-[#6D28D9] to-[#7C3AED] hover:from-indigo-500 hover:to-blue-500 shadow-[#7C3AED]/30 hover:shadow-[#7C3AED]/40 hover:-translate-y-0.5'
                                        }`}
                                >
                                    {isLoading ? (
                                        <div className="flex items-center justify-center space-x-2">
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                            <span>{t('login_page.authenticating')}</span>
                                        </div>
                                    ) : isAccountLocked ? (
                                        <div className="flex items-center justify-center space-x-2">
                                            <LockSolidIcon className="w-4 h-4" />
                                            <span>{t('login_page.account_locked')}</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-center space-x-2">
                                            <span>{t('login_page.sign_in_button')}</span>
                                            <ArrowRightIcon className="w-4 h-4" />
                                        </div>
                                    )}
                                </button>
                            </form>

                            {/* Security Notice */}
                            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700/50 dark:bg-slate-800/30">
                                <div className="flex items-center space-x-2 mb-1">
                                    <ShieldCheckIcon className="h-3 w-3 text-emerald-600 dark:text-green-400" />
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">{t('login_page.security_notice')}</span>
                                </div>
                                <p className="text-[10px] leading-relaxed text-slate-600 dark:text-slate-400">
                                    {t('login_page.secure_signin_notice')}
                                </p>
                            </div>
                        </motion.div>

                    </div>

                    {/* Forgot Password Modal */}
                    {
                        showForgotModal && (
                            <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/40 p-3 backdrop-blur-md dark:bg-black/70 sm:items-center sm:p-4">
                                <div className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white/95 shadow-2xl backdrop-blur-2xl dark:border-slate-800 dark:bg-slate-900/95 sm:max-h-[calc(100dvh-2rem)]">
                                    {/* Modal Header */}
                                    <div className="border-b border-slate-200 p-4 dark:border-slate-800 sm:p-6">
                                        <div className="flex items-center justify-between mb-5">
                                            <div className="flex items-center space-x-3">
                                                <div className={`rounded-xl border p-2.5 ${isRedeemingOnly ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/15 dark:text-amber-300' : 'border-[#DDD6FE] bg-[#F5F3FF] text-[#7C3AED] dark:border-[#7C3AED]/20 dark:bg-[#6D28D9]/15 dark:text-[#DDD6FE]'}`}>
                                                    {isRedeemingOnly ? <ShieldCheckIcon className="h-5 w-5 text-amber-700 dark:text-amber-400" /> : <KeyIcon className="h-5 w-5 text-[#7C3AED] dark:text-[#10B981]" />}
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                                                        {isRedeemingOnly ? 'Account Redemption' : 'Password Recovery'}
                                                    </h3>
                                                    <p className="text-xs text-slate-600 dark:text-slate-400">
                                                        {isRedeemingOnly ? 'Secure account unlocking process' : 'Secure account recovery process'}
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    setShowForgotModal(false);
                                                    setForgotStep('email');
                                                    setForgotMsg(null);
                                                    setIsRedeemingOnly(false);
                                                }}
                                                className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:bg-slate-700/80 dark:hover:text-white"
                                                aria-label="Close password recovery"
                                            >
                                                ✕
                                            </button>
                                        </div>

                                        <div className={`relative overflow-hidden rounded-2xl border p-4 ${isRedeemingOnly ? 'border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-950/20' : 'border-[#DDD6FE] bg-[#F5F3FF] dark:border-[#7C3AED]/20 dark:bg-[#4C1D95]/20'}`}>
                                            <h4 className={`mb-1.5 text-xs font-bold uppercase tracking-wider ${isRedeemingOnly ? 'text-amber-800 dark:text-amber-400' : 'text-indigo-800 dark:text-[#10B981]'}`}>
                                                {isRedeemingOnly ? 'UNLOCK ACCOUNT' : 'RECOVER ACCOUNT'}
                                            </h4>
                                            <p className="relative z-10 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                                                {isRedeemingOnly
                                                    ? "Your account is temporarily locked. Enter the redemption code sent to your email to restore access. No password change is required."
                                                    : "Enter your email address and we'll send you a 6-digit verification code to reset your account password."}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Modal Body */}
                                    <div className="p-4 sm:p-6">

                                        {forgotMsg && (
                                            <div className={`mb-4 p-3.5 rounded-xl border ${forgotMsg.toLowerCase().includes('successful')
                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300'
                                                : 'border-[#DDD6FE] bg-[#F5F3FF] text-indigo-800 dark:border-[#7C3AED]/40 dark:bg-[#4C1D95]/40 dark:text-[#DDD6FE]'
                                                }`}>
                                                <div className="flex items-center space-x-2.5">
                                                    {(forgotMsg as string).toLowerCase().includes('successful') ? (
                                                        <CheckSolidIcon className="h-4 w-4 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
                                                    ) : (
                                                        <EnvelopeIcon className="h-4 w-4 flex-shrink-0 text-[#7C3AED] dark:text-[#10B981]" />
                                                    )}
                                                    <p className="text-xs">
                                                        {forgotMsg}
                                                    </p>
                                                </div>
                                            </div>
                                        )}

                                        {forgotStep === 'email' && (
                                            <form onSubmit={handleForgotRequest} className="space-y-4">
                                                <div>
                                                    <label htmlFor="forgot-email" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                                        Email Address
                                                    </label>
                                                    <div className="relative">
                                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                                            <EnvelopeIcon className="h-4 w-4 text-slate-400" />
                                                        </div>
                                                        <input
                                                            id="forgot-email"
                                                            type="email"
                                                            value={forgotEmail}
                                                            onChange={(e) => setForgotEmail(e.target.value)}
                                                            required
                                                            disabled={forgotLoading}
                                                            className="w-full min-w-0 rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-3.5 text-sm text-slate-900 placeholder-slate-500 transition-all focus:border-[#7C3AED] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10B981]/25 disabled:opacity-50 dark:border-slate-700/80 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-950 dark:placeholder-slate-500"
                                                            placeholder="Enter your registered email"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="flex flex-col space-y-3 pt-1">
                                                    <button
                                                        type="submit"
                                                        disabled={forgotLoading}
                                                        className={`w-full py-3 px-6 bg-gradient-to-r ${isRedeemingOnly ? 'from-amber-600 to-orange-600 shadow-amber-600/30' : 'from-[#7C3AED] via-[#6D28D9] to-[#7C3AED] shadow-[#7C3AED]/30'} hover:opacity-95 text-white font-semibold rounded-xl transition-all duration-200 active:scale-[0.98] shadow-lg disabled:opacity-50 disabled:cursor-not-allowed text-sm`}
                                                    >
                                                        {forgotLoading ? (
                                                            <div className="flex items-center justify-center space-x-2">
                                                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                                                <span>Sending Code...</span>
                                                            </div>
                                                        ) : (
                                                            isRedeemingOnly ? 'Send Unlock Code' : 'Send Recovery Code'
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (!forgotEmail) {
                                                                setForgotMsg("Please enter your email first.");
                                                                return;
                                                            }
                                                            setForgotStep('otp');
                                                            setForgotMsg("Use the code from the security alert email.");
                                                        }}
                                                        className="py-1 text-center text-xs font-medium text-[#7C3AED] transition-colors hover:text-indigo-800 dark:text-[#10B981] dark:hover:text-[#DDD6FE]"
                                                    >
                                                        Already have a code from system alert?
                                                    </button>
                                                </div>
                                            </form>
                                        )}

                                        {forgotStep === 'otp' && (
                                            <form onSubmit={isRedeemingOnly ? handleRedeemOnly : handleForgotReset} className="space-y-4">
                                                <div>
                                                    <label htmlFor="otp" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                                        {isRedeemingOnly ? 'Redemption Code' : 'Verification Code'}
                                                    </label>
                                                    <div className="relative">
                                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                                            <DevicePhoneMobileIcon className="h-4 w-4 text-slate-400" />
                                                        </div>
                                                        <input
                                                            id="otp"
                                                            type="text"
                                                            value={otp}
                                                            onChange={(e) => setOtp(e.target.value)}
                                                            required
                                                            disabled={forgotLoading}
                                                            className="w-full min-w-0 rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-3.5 text-center font-mono text-sm tracking-widest text-slate-900 placeholder-slate-500 transition-all focus:border-[#7C3AED] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10B981]/25 disabled:opacity-50 dark:border-slate-700/80 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-950 dark:placeholder-slate-500"
                                                            placeholder="Enter 6-digit code"
                                                            maxLength={6}
                                                        />
                                                    </div>
                                                </div>

                                                {!isRedeemingOnly && (
                                                    <div>
                                                        <label htmlFor="new-password" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                                            New Password
                                                        </label>
                                                        <div className="relative">
                                                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                                                <LockClosedIcon className="h-4 w-4 text-slate-400" />
                                                            </div>
                                                            <input
                                                                id="new-password"
                                                                type="password"
                                                                value={newPassword}
                                                                onChange={(e) => setNewPassword(e.target.value)}
                                                                required
                                                                disabled={forgotLoading}
                                                                className="w-full min-w-0 rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-3.5 text-sm text-slate-900 placeholder-slate-500 transition-all focus:border-[#7C3AED] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10B981]/25 disabled:opacity-50 dark:border-slate-700/80 dark:bg-slate-950/70 dark:text-white dark:focus:bg-slate-950 dark:placeholder-slate-500"
                                                                placeholder="Enter new secure password"
                                                            />
                                                        </div>
                                                    </div>
                                                )}

                                                <button
                                                    type="submit"
                                                    disabled={forgotLoading}
                                                    className={`w-full py-3 px-6 bg-gradient-to-r ${isRedeemingOnly ? 'from-amber-600 to-orange-600' : 'from-[#7C3AED] to-[#6D28D9]'} text-white font-semibold rounded-xl transition-all duration-200 active:scale-[0.98] shadow-lg shadow-black/30 disabled:opacity-50 disabled:cursor-not-allowed text-sm`}
                                                >
                                                    {forgotLoading ? (
                                                        <div className="flex items-center justify-center space-x-2">
                                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                                            <span>{isRedeemingOnly ? 'Unblocking...' : 'Resetting...'}</span>
                                                        </div>
                                                    ) : (
                                                        isRedeemingOnly ? 'Unlock & Unblock Now' : 'Reset Password'
                                                    )}
                                                </button>
                                            </form>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    }

                    {/* Session Conflict Modal */}
                    {sessionConflict && (
                        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-md dark:bg-black/70 sm:p-4">
                            <motion.div
                                initial={{ scale: 0.95, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl sm:rounded-3xl border border-red-200 bg-white shadow-2xl dark:border-red-500/30 dark:bg-slate-900 sm:max-h-[calc(100dvh-2rem)]"
                            >
                                <div className="p-4 sm:p-6 text-center">
                                    <div className="mx-auto mb-3 sm:mb-4 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-red-500/10">
                                        <ExclamationTriangleIcon className="h-6 w-6 sm:h-7 sm:w-7 text-red-600 dark:text-red-500" />
                                    </div>
                                    <h3 className="mb-1.5 text-lg sm:text-2xl font-bold text-slate-900 dark:text-white">Access Restricted</h3>
                                    <p className="mb-3 sm:mb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                                        Your account is already active on another device. To ensure security, you must log out of the other device before signing in here.
                                    </p>

                                    <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 dark:border-red-500/20 dark:bg-red-500/10">
                                        <ShieldCheckIcon className="h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0 text-red-600 dark:text-red-400" />
                                        <p className="text-left text-[11px] leading-snug text-red-800 dark:text-red-300 m-0">
                                            A security alert has been dispatched to your email regarding this concurrent session.
                                        </p>
                                    </div>

                                    {sessionData && (
                                        <div className="mb-4 sm:mb-5 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4 text-left shadow-inner dark:border-slate-700/50 dark:bg-slate-800/40">
                                            <div className="mb-2.5 sm:mb-3 flex items-center justify-between border-b border-slate-200 pb-2 dark:border-white/5">
                                                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Conflicting Session Info</span>
                                                <div className="flex items-center space-x-1">
                                                    <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></div>
                                                    <span className="text-[9px] font-bold uppercase text-red-600 dark:text-red-400">LIVE</span>
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 gap-2.5 sm:gap-3">
                                                <div className="flex items-start space-x-3">
                                                    <div className="w-7 h-7 sm:w-8 sm:h-8 bg-[#F5F3FF] dark:bg-emerald-500/10 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                                                        <WifiIcon className="h-4 w-4 text-[#7C3AED] dark:text-emerald-400" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-0.5">Origin (IP)</p>
                                                        <p className="truncate font-mono text-xs sm:text-sm text-slate-900 dark:text-white">{sessionData.ip}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-start space-x-3">
                                                    <div className="w-7 h-7 sm:w-8 sm:h-8 bg-amber-500/10 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                                                        <DevicePhoneMobileIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-0.5">Platform</p>
                                                        <p className="line-clamp-2 text-[11px] text-slate-700 dark:text-slate-200 break-words">{sessionData.ua}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-start space-x-3">
                                                    <div className="w-7 h-7 sm:w-8 sm:h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                                                        <ClockIcon className="h-4 w-4 text-[#6D28D9] dark:text-emerald-400" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-0.5">Established</p>
                                                        <p className="text-[11px] text-slate-700 dark:text-slate-200">{new Date(sessionData.started).toLocaleString()}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex flex-col space-y-2">
                                        <button
                                            onClick={handleForceLogin}
                                            disabled={isLoading}
                                            className="w-full py-3 sm:py-3.5 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-xs sm:text-sm font-bold rounded-xl sm:rounded-2xl shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center space-x-2 border border-red-400/20"
                                        >
                                            {isLoading ? (
                                                <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                            ) : (
                                                <LockClosedIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                                            )}
                                            <span>FORCE LOGOUT & LOG IN NOW</span>
                                        </button>
                                        <button
                                            onClick={() => setSessionConflict(false)}
                                            className="w-full py-2 text-xs sm:text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                                        >
                                            Go Back
                                        </button>
                                    </div>
                                </div>
                                <div className="border-t border-red-100 bg-red-50/70 px-4 py-3 dark:border-red-500/10 dark:bg-red-500/5">
                                    <p className="text-center text-[10px] leading-tight text-red-700/80 dark:text-red-400/70 m-0">
                                        Note: Terminating the other session will immediately disconnect that device from the system.
                                    </p>
                                </div>
                            </motion.div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
