import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft, Mail, Lock, ShieldCheck, KeyRound, Star, Users } from 'lucide-react';
import authService from '../../services/authService';
import tenantService from '../../services/tenantService';
import grovitLogo from '../../assets/grovit-logo.png';

const LoginTabs = () => (
  <div className="flex gap-2 mb-10 p-1.5 bg-slate-100 rounded-2xl">
    <span
      className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-[14px] font-semibold bg-white shadow-sm text-[#0076c0]"
    >
      <Users size={15} />
      User Login
    </span>
    <Link
      to="/influencer/login"
      className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-[14px] font-semibold text-slate-400 hover:text-slate-600 transition-all"
    >
      <Star size={15} />
      Influencer Login
    </Link>
  </div>
);

const STATS = [
  { value: '10+', label: 'Businesses' },
  { value: '100+', label: 'Users' },
  { value: '24/7', label: 'Support' },
];

const InputField = ({ label, type = 'text', value, onChange, placeholder, required, maxLength, minLength, rightElement, icon: Icon, mono = false }) => {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (show ? 'text' : 'password') : type;

  return (
    <div className="space-y-2">
      <label className="text-[13px] font-semibold text-slate-500 uppercase tracking-wider block">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
            <Icon size={16} />
          </div>
        )}
        <input
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          maxLength={maxLength}
          minLength={minLength}
          autoComplete={isPassword ? 'current-password' : undefined}
          className={`w-full ${Icon ? 'pl-11' : 'pl-4'} ${isPassword ? 'pr-12' : 'pr-4'} py-3.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#0076c0]/30 focus:border-[#0076c0] transition-all outline-none placeholder:text-slate-300 text-[15px] text-slate-800 ${mono ? 'tracking-[0.4em] font-mono text-center' : ''}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow(s => !s)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
        {rightElement && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2">{rightElement}</div>
        )}
      </div>
    </div>
  );
};

const AlertBox = ({ type, message }) => (
  <motion.div
    initial={{ opacity: 0, y: -8, scale: 0.98 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: -8 }}
    className={`p-4 rounded-2xl text-sm font-medium flex items-start gap-3 ${type === 'error'
        ? 'bg-red-50 text-red-600 border border-red-100'
        : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
      }`}
  >
    <span className="mt-0.5 shrink-0">
      {type === 'error' ? '✕' : '✓'}
    </span>
    {message}
  </motion.div>
);

// Reasons Core / the Grovit backend send back on /login?sso_error=...
const SSO_ERROR_MESSAGES = {
  not_enabled: "Grovit isn't switched on for your business yet. Please contact support.",
  not_owner: 'Only the business owner can open Grovit from Finance.',
  no_business: 'Your Finance account has no business selected.',
  membership_inactive: 'Your Finance account or business is not active.',
  email_required: 'Add an email address to your Finance account, then try again.',
  email_unverified: 'A Grovit account already uses this email. Verify your email in Finance, then try again.',
  email_in_use: 'This email is already used by another Grovit account. Sign in with your Grovit password instead.',
  account_inactive: 'Your Grovit account is not active.',
  expired: 'Sign-in took too long. Please try again.',
  access_denied: 'Sign-in was cancelled.',
};
const ssoErrorMessage = (code) =>
  code ? (SSO_ERROR_MESSAGES[code] || "We couldn't sign you in with Finance. Please try again.") : '';

const Login = () => {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(() => ssoErrorMessage(searchParams.get('sso_error')));
  const [successMsg, setSuccessMsg] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  // 0: Login, 1: Request OTP, 2: Verify OTP, 3: Reset Password
  const [fpMode, setFpMode] = useState(0);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const navigate = useNavigate();

  const clearMessages = () => { setError(''); setSuccessMsg(''); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    clearMessages();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address.');
      setLoading(false);
      return;
    }
    if (!password.length) {
      setError('Password is required.');
      setLoading(false);
      return;
    }

    try {
      await authService.login({ email, password });
      try {
        const bizRes = await tenantService.getBusinessAccount();
        navigate(bizRes?.data ? '/dashboard/dashboard-view-2' : '/onboarding');
      } catch {
        navigate('/onboarding');
      }
    } catch (err) {
      if (err.financeLoginRequired) {
        // Finance / Pandit Sathi account: the password lives in Core, so sign in there.
        window.location.assign(authService.financeLoginUrl());
        return;
      }
      setError(err.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    clearMessages();

    try {
      if (fpMode === 1) {
        await authService.forgotPassword({ email });
        setFpMode(2);
        setSuccessMsg("We've sent a 6-digit verification code to your email.");
      } else if (fpMode === 2) {
        await authService.verifyForgotPasswordOtp({ email, otp });
        setFpMode(3);
        setSuccessMsg("OTP Verified! Please enter a new password.");
      } else if (fpMode === 3) {
        if (newPassword !== confirmPassword) {
          setError("Passwords do not match.");
          setLoading(false);
          return;
        }
        await authService.resetPassword({ email, otp, newPassword });
        setFpMode(0);
        setOtp(''); setNewPassword(''); setConfirmPassword(''); setPassword('');
        setSuccessMsg("Password reset successfully. You can now log in.");
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fpStepMeta = {
    1: { icon: Mail, title: 'Forgot Password', subtitle: "Enter your email and we'll send a verification code." },
    2: { icon: ShieldCheck, title: 'Verify Your Email', subtitle: 'Enter the 6-digit code we sent to your inbox.' },
    3: { icon: KeyRound, title: 'New Password', subtitle: 'Create a strong new password for your account.' },
  };

  return (
    <div className="flex min-h-screen bg-white" style={{ fontFamily: 'var(--font-primary)' }}>

      {/* ── Left panel ──────────────────────────────────────────────── */}
      <div className="hidden lg:flex w-[48%] flex-col justify-between p-12 relative overflow-hidden"
        style={{ background: 'linear-gradient(145deg, #f0f6ff 0%, #e8f0fe 50%, #ede9fe 100%)' }}
      >
        {/* Subtle grid */}
        <div className="absolute inset-0 -z-0"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #c7d2fe 1px, transparent 0)',
            backgroundSize: '32px 32px',
            opacity: 0.4,
          }}
        />
        {/* Blobs */}
        <div className="absolute top-[-80px] right-[-80px] w-[360px] h-[360px] bg-blue-200/40 rounded-full blur-[100px] -z-0" />
        <div className="absolute bottom-[-60px] left-[-40px] w-[280px] h-[280px] bg-indigo-200/30 rounded-full blur-[80px] -z-0" />

        {/* Logo */}
        <div className="relative z-10 mb-2">
          <Link to="/">
            <img src={grovitLogo} alt="GrovIT" className="h-9 w-auto object-contain" draggable={false} />
          </Link>
        </div>

        {/* Center content */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="relative z-10"
        >
          <div className="inline-flex items-center gap-2 bg-white/70 border border-blue-100 text-[#0076c0] text-xs font-bold uppercase tracking-widest px-3.5 py-1.5 rounded-full mb-7 shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0076c0] animate-pulse" />
            AI-Powered Growth Platform
          </div>

          <h1 className="text-[40px] font-bold text-slate-900 leading-[1.1] mb-5">
            Manage your &nbsp;
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0076c0] to-[#6366f1]">
              business growth
            </span>
            <br /> in one place
          </h1>

          <p className="text-slate-500 text-[16px] leading-relaxed max-w-[320px] mb-10">
            WhatsApp automation, campaign management, bookings, reviews — all unified.
          </p>

          {/* Stats row */}
          <div className="flex items-center gap-6">
            {STATS.map((s, i) => (
              <div key={i} className="text-center">
                <div className="text-[22px] font-extrabold text-slate-800">{s.value}</div>
                <div className="text-[11px] text-slate-400 font-medium uppercase tracking-wide">{s.label}</div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Dashboard mock card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="relative z-10 bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/80 p-5"
        >
          <div className="flex items-center gap-2 mb-4">
            <div className="w-2 h-2 rounded-full bg-red-300" />
            <div className="w-2 h-2 rounded-full bg-yellow-300" />
            <div className="w-2 h-2 rounded-full bg-green-300" />
            <div className="ml-auto text-[11px] font-semibold text-slate-400 bg-slate-100 px-3 py-1 rounded-full">Dashboard</div>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            {[
              { label: 'Revenue', val: '₹2.4L', color: 'bg-blue-500', light: 'bg-blue-50', text: 'text-blue-600' },
              { label: 'Bookings', val: '148', color: 'bg-indigo-500', light: 'bg-indigo-50', text: 'text-indigo-600' },
              { label: 'Reviews', val: '4.9★', color: 'bg-emerald-500', light: 'bg-emerald-50', text: 'text-emerald-600' },
            ].map((kpi, i) => (
              <div key={i} className={`${kpi.light} rounded-2xl p-3`}>
                <div className={`text-[11px] font-semibold ${kpi.text} mb-1`}>{kpi.label}</div>
                <div className="text-[17px] font-extrabold text-slate-800">{kpi.val}</div>
              </div>
            ))}
          </div>

          <div className="bg-slate-50 rounded-2xl p-3 flex items-end gap-1.5 h-14">
            {[55, 35, 80, 50, 90, 65, 75, 45, 85, 60].map((h, i) => (
              <div key={i} className="flex-1 rounded-t-sm"
                style={{
                  height: `${h}%`,
                  background: `linear-gradient(to top, #0076c0, #6366f1)`,
                  opacity: 0.6 + i * 0.04,
                }}
              />
            ))}
          </div>
        </motion.div>

        {/* Footer */}
        <div className="relative z-10">
          <p className="text-slate-400 text-[12px] font-medium">© 2026 Astroraag AI Solutions Pvt Ltd</p>
        </div>
      </div>

      {/* ── Right panel ─────────────────────────────────────────────── */}
      <div className="w-full lg:w-[52%] flex items-center justify-center p-6 bg-white">
        <AnimatePresence mode="wait">
          <motion.div
            key={fpMode}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.35 }}
            className="w-full max-w-[420px]"
          >
            {/* Mobile logo */}
            <Link to="/" className="inline-flex lg:hidden mb-8">
              <img src={grovitLogo} alt="GrovIT" className="h-8 w-auto object-contain" draggable={false} />
            </Link>

            {/* ── LOGIN ── */}
            {fpMode === 0 && (
              <>
                <LoginTabs />
                <div className="mb-10">
                  <h2 className="text-[32px] font-bold text-slate-900 mb-2">Welcome back 👋</h2>
                  <p className="text-slate-400 text-[15px]">Sign in to your GrovIT dashboard.</p>
                </div>

                <form className="space-y-5" onSubmit={handleSubmit}>
                  <AnimatePresence>
                    {error && <AlertBox type="error" message={error} />}
                    {successMsg && <AlertBox type="success" message={successMsg} />}
                  </AnimatePresence>

                  <InputField
                    label="Email Address"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    required
                    icon={Mail}
                  />

                  <InputField
                    label="Password"
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    icon={Lock}
                  />

                  <div className="flex items-center justify-between pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <div
                        onClick={() => setRememberMe(r => !r)}
                        className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all cursor-pointer ${rememberMe ? 'bg-[#0076c0] border-[#0076c0]' : 'border-slate-300 bg-white'
                          }`}
                      >
                        {rememberMe && (
                          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                            <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </div>
                      <span className="text-[14px] text-slate-500 font-medium">Keep me logged in</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => { setFpMode(1); clearMessages(); }}
                      className="text-[13px] font-semibold text-[#0076c0] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className={`w-full py-4 rounded-lg font-bold text-[16px] text-white transition-all mt-2
                      bg-gradient-to-r from-[#0076c0] to-[#4f46e5]
                      shadow-[0_8px_24px_-8px_rgba(0,118,192,0.5)]
                      hover:shadow-[0_12px_32px_-8px_rgba(0,118,192,0.6)]
                      hover:scale-[1.01] active:scale-[0.99]
                      ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
                  >
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="3" strokeOpacity="0.3" />
                          <path d="M12 2a10 10 0 0 1 10 10" stroke="white" strokeWidth="3" strokeLinecap="round" />
                        </svg>
                        Signing in...
                      </span>
                    ) : 'Sign In'}
                  </button>
                </form>

                {/* Finance / Pandit Sathi distributors: one login for every app */}
                <div className="flex items-center gap-3 my-6">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-[12px] font-semibold text-slate-400 uppercase tracking-wider">or</span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>
                <a
                  href={authService.financeLoginUrl()}
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-bold text-[15px]
                    text-[#0076c0] bg-white border-2 border-[#0076c0]/20 hover:border-[#0076c0]/50
                    hover:bg-[#0076c0]/5 transition-all"
                >
                  <ShieldCheck size={18} />
                  Business Login
                </a>

                <p className="mt-8 text-center text-slate-400 text-[14px]">
                  Don't have an account?{' '}
                  <Link to="/register" className="text-[#0076c0] font-bold hover:underline">Create one free</Link>
                </p>
              </>
            )}

            {/* ── FORGOT PASSWORD ── */}
            {fpMode !== 0 && (() => {
              const meta = fpStepMeta[fpMode];
              const StepIcon = meta.icon;

              return (
                <>
                  {/* Step indicator */}
                  <div className="flex items-center gap-2 mb-8">
                    {[1, 2, 3].map(step => (
                      <React.Fragment key={step}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${fpMode > step
                            ? 'bg-[#0076c0] text-white'
                            : fpMode === step
                              ? 'bg-[#0076c0] text-white ring-4 ring-blue-100'
                              : 'bg-slate-100 text-slate-400'
                          }`}>
                          {fpMode > step ? (
                            <svg width="12" height="10" viewBox="0 0 12 10" fill="none">
                              <path d="M1 5L4.5 8.5L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          ) : step}
                        </div>
                        {step < 3 && (
                          <div className={`flex-1 h-0.5 rounded-full transition-all ${fpMode > step ? 'bg-[#0076c0]' : 'bg-slate-100'}`} />
                        )}
                      </React.Fragment>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => { setFpMode(0); clearMessages(); }}
                    className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-400 hover:text-slate-700 transition-colors mb-6"
                  >
                    <ArrowLeft size={14} />
                    Back to Login
                  </button>

                  {/* Icon + heading */}
                  <div className="flex items-start gap-4 mb-8">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center shrink-0">
                      <StepIcon size={20} className="text-[#0076c0]" />
                    </div>
                    <div>
                      <h2 className="text-[26px] font-bold text-slate-900 leading-tight mb-1">
                        {meta.title}
                      </h2>
                      <p className="text-slate-400 text-[14px] leading-relaxed">{meta.subtitle}</p>
                    </div>
                  </div>

                  <form className="space-y-5" onSubmit={handleForgotPasswordSubmit}>
                    <AnimatePresence>
                      {error && <AlertBox type="error" message={error} />}
                      {successMsg && <AlertBox type="success" message={successMsg} />}
                    </AnimatePresence>

                    {fpMode === 1 && (
                      <InputField
                        label="Account Email"
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        required
                        icon={Mail}
                      />
                    )}

                    {fpMode === 2 && (
                      <div className="space-y-2">
                        <label className="text-[13px] font-semibold text-slate-500 uppercase tracking-wider block">
                          Verification Code
                        </label>
                        <input
                          type="text"
                          value={otp}
                          onChange={e => setOtp(e.target.value)}
                          placeholder="0  0  0  0  0  0"
                          maxLength={6}
                          required
                          className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#0076c0]/30 focus:border-[#0076c0] transition-all outline-none text-center tracking-[0.6em] font-mono text-xl text-slate-800 placeholder:text-slate-300 placeholder:tracking-[0.4em]"
                        />
                        <p className="text-[12px] text-slate-400 text-center">
                          Sent to <span className="font-semibold text-slate-600">{email}</span>
                        </p>
                      </div>
                    )}

                    {fpMode === 3 && (
                      <>
                        <InputField
                          label="New Password"
                          type="password"
                          value={newPassword}
                          onChange={e => setNewPassword(e.target.value)}
                          placeholder="Min. 8 characters"
                          required
                          minLength={8}
                          icon={Lock}
                        />
                        <InputField
                          label="Confirm Password"
                          type="password"
                          value={confirmPassword}
                          onChange={e => setConfirmPassword(e.target.value)}
                          placeholder="Repeat your password"
                          required
                          minLength={8}
                          icon={Lock}
                        />
                      </>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className={`w-full py-4 rounded-lg font-bold text-[16px] text-white transition-all mt-2
                        bg-gradient-to-r from-[#0076c0] to-[#4f46e5]
                        shadow-[0_8px_24px_-8px_rgba(0,118,192,0.5)]
                        hover:shadow-[0_12px_32px_-8px_rgba(0,118,192,0.6)]
                        hover:scale-[1.01] active:scale-[0.99]
                        ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                      {loading ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                            <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="3" strokeOpacity="0.3" />
                            <path d="M12 2a10 10 0 0 1 10 10" stroke="white" strokeWidth="3" strokeLinecap="round" />
                          </svg>
                          Processing...
                        </span>
                      ) : fpMode === 1 ? 'Send Verification Code' : fpMode === 2 ? 'Verify Code' : 'Update Password'}
                    </button>
                  </form>
                </>
              );
            })()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Login;