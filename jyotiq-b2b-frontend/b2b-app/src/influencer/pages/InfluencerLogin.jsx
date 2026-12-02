import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, Star, Users } from 'lucide-react';
import { influencerLogin } from '../services/influencerAuthService.js';
import grovitLogo from '../../assets/grovit-logo.png';

/* ─── Design tokens (mirrors main Login.jsx exactly) ──────────────────────── */
const BRAND_GRADIENT = 'linear-gradient(145deg, #f0f6ff 0%, #e8f0fe 50%, #ede9fe 100%)';
const BTN_CLASS =
  `w-full py-4 rounded-lg font-bold text-[16px] text-white transition-all mt-2
   bg-gradient-to-r from-[#0076c0] to-[#4f46e5]
   shadow-[0_8px_24px_-8px_rgba(0,118,192,0.5)]
   hover:shadow-[0_12px_32px_-8px_rgba(0,118,192,0.6)]
   hover:scale-[1.01] active:scale-[0.99]`;

const STATS = [
  { value: '5K+', label: 'Influencers' },
  { value: '98%', label: 'Satisfaction' },
  { value: '24/7', label: 'Support' },
];

/* ─── Sub-components ───────────────────────────────────────────────────────── */

const InputField = ({ label, type = 'text', value, onChange, placeholder, required, icon: Icon }) => {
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
          autoComplete={isPassword ? 'current-password' : undefined}
          className={`w-full pl-11 ${isPassword ? 'pr-12' : 'pr-4'} py-3.5 bg-slate-50 border border-slate-200 rounded-lg
            focus:ring-2 focus:ring-[#0076c0]/30 focus:border-[#0076c0]
            transition-all outline-none placeholder:text-slate-300 text-[15px] text-slate-800`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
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
    className={`p-4 rounded-2xl text-sm font-medium flex items-start gap-3 ${
      type === 'error'
        ? 'bg-red-50 text-red-600 border border-red-100'
        : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
    }`}
  >
    <span className="mt-0.5 shrink-0">{type === 'error' ? '✕' : '✓'}</span>
    {message}
  </motion.div>
);

/* ─── Tab switcher — identical layout to the one in Login.jsx ─────────────── */
const LoginTypeTabs = ({ active }) => (
  <div className="flex gap-2 mb-10 p-1.5 bg-slate-100 rounded-2xl">
    <Link
      to="/login"
      className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-[14px] font-semibold transition-all
        ${active === 'user' ? 'bg-white shadow-sm text-[#0076c0]' : 'text-slate-400 hover:text-slate-600'}`}
    >
      <Users size={15} />
      User Login
    </Link>
    <Link
      to="/influencer/login"
      className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-[14px] font-semibold transition-all
        ${active === 'influencer' ? 'bg-white shadow-sm text-[#0076c0]' : 'text-slate-400 hover:text-slate-600'}`}
    >
      <Star size={15} />
      Influencer Login
    </Link>
  </div>
);

/* ─── Page ─────────────────────────────────────────────────────────────────── */
const InfluencerLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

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
      await influencerLogin({ email, password });
      navigate('/influencer/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white" style={{ fontFamily: 'var(--font-primary)' }}>

      {/* ── Left decorative panel (mirrors main Login left panel) ─────── */}
      <div
        className="hidden lg:flex w-[48%] flex-col justify-between p-12 relative overflow-hidden"
        style={{ background: BRAND_GRADIENT }}
      >
        {/* Grid texture */}
        <div
          className="absolute inset-0 -z-0"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #c7d2fe 1px, transparent 0)',
            backgroundSize: '32px 32px',
            opacity: 0.4,
          }}
        />
        {/* Ambient blobs */}
        <div className="absolute top-[-80px] right-[-80px] w-[360px] h-[360px] bg-blue-200/40 rounded-full blur-[100px] -z-0" />
        <div className="absolute bottom-[-60px] left-[-40px] w-[280px] h-[280px] bg-indigo-200/30 rounded-full blur-[80px] -z-0" />

        {/* Logo */}
        <div className="relative z-10">
          <Link to="/">
            <img src={grovitLogo} alt="GrovIT" className="h-9 w-auto object-contain" draggable={false} />
          </Link>
        </div>

        {/* Hero copy */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="relative z-10"
        >
          <div className="inline-flex items-center gap-2 bg-white/70 border border-blue-100 text-[#0076c0] text-xs font-bold uppercase tracking-widest px-3.5 py-1.5 rounded-full mb-7 shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0076c0] animate-pulse" />
            Influencer Portal
          </div>

          <h1 className="text-[40px] font-bold text-slate-900 leading-[1.1] mb-5">
            Grow your&nbsp;
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0076c0] to-[#4f46e5]">
              influence
            </span>
            <br />with GrovIT
          </h1>

          <p className="text-slate-500 text-[16px] leading-relaxed max-w-[320px] mb-10">
            Manage campaigns, track performance, and collaborate with top brands — all in one place.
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

        {/* Influencer metrics mock card */}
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
            <div className="ml-auto text-[11px] font-semibold text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
              Influencer Dashboard
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 mb-4">
            {[
              { label: 'Campaigns', val: '24', light: 'bg-blue-50', text: 'text-blue-600' },
              { label: 'Reach', val: '1.2M', light: 'bg-indigo-50', text: 'text-indigo-600' },
              { label: 'Earnings', val: '₹80K', light: 'bg-emerald-50', text: 'text-emerald-600' },
            ].map((kpi, i) => (
              <div key={i} className={`${kpi.light} rounded-2xl p-3`}>
                <div className={`text-[11px] font-semibold ${kpi.text} mb-1`}>{kpi.label}</div>
                <div className="text-[17px] font-extrabold text-slate-800">{kpi.val}</div>
              </div>
            ))}
          </div>
          <div className="bg-slate-50 rounded-2xl p-3 flex items-end gap-1.5 h-14">
            {[40, 60, 45, 80, 55, 90, 70, 50, 85, 65].map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-t-sm"
                style={{
                  height: `${h}%`,
                  background: 'linear-gradient(to top, #0076c0, #6366f1)',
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

      {/* ── Right form panel ─────────────────────────────────────────────── */}
      <div className="w-full lg:w-[52%] flex items-center justify-center p-6 bg-white">
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-[420px]"
        >
          {/* Mobile logo */}
          <Link to="/" className="inline-flex lg:hidden mb-8">
            <img src={grovitLogo} alt="GrovIT" className="h-8 w-auto object-contain" draggable={false} />
          </Link>

          {/* Tab switcher */}
          <LoginTypeTabs active="influencer" />

          {/* Heading */}
          <div className="mb-10">
            <h2 className="text-[32px] font-bold text-slate-900 mb-2">
              Welcome back ⭐
            </h2>
            <p className="text-slate-400 text-[15px]">Sign in to your Influencer portal.</p>
          </div>

          {/* Form */}
          <form className="space-y-5" onSubmit={handleSubmit}>
            <AnimatePresence>
              {error && <AlertBox type="error" message={error} />}
            </AnimatePresence>

            <InputField
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
              icon={Mail}
            />

            <InputField
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              icon={Lock}
            />

            <button
              type="submit"
              disabled={loading}
              className={`${BTN_CLASS} ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="3" strokeOpacity="0.3" />
                    <path d="M12 2a10 10 0 0 1 10 10" stroke="white" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  Signing in...
                </span>
              ) : (
                'Sign In as Influencer'
              )}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
};

export default InfluencerLogin;
