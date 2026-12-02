import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, User, Mail, Phone, Lock, CheckCircle2 } from 'lucide-react';
import authService from '../../services/authService';
import grovitLogo from '../../assets/grovit-logo.png';

const PERKS = [
  { icon: '⚡', title: 'WhatsApp Automation', desc: 'Engage customers 24/7' },
  { icon: '📊', title: 'Campaign Analytics', desc: 'Real-time growth insights' },
  { icon: '📅', title: 'Booking Management', desc: 'Seamless scheduling' },
  { icon: '⭐', title: 'Review Management', desc: 'Build trust at scale' },
];

const PasswordStrength = ({ password }) => {
  const checks = [
    { label: '8+ characters', pass: password.length >= 8 },
    { label: 'Uppercase', pass: /[A-Z]/.test(password) },
    { label: 'Number', pass: /[0-9]/.test(password) },
    { label: 'Symbol', pass: /[^A-Za-z0-9]/.test(password) },
  ];
  const score = checks.filter(c => c.pass).length;
  const colors = ['bg-red-400', 'bg-orange-400', 'bg-yellow-400', 'bg-emerald-400'];
  const labels = ['Weak', 'Fair', 'Good', 'Strong'];

  if (!password) return null;

  return (
    <div className="mt-2 space-y-2">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-all duration-300 ${i < score ? colors[score - 1] : 'bg-slate-100'}`} />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <div className="flex gap-3 flex-wrap">
          {checks.map((c, i) => (
            <span key={i} className={`text-[11px] font-medium flex items-center gap-1 ${c.pass ? 'text-emerald-600' : 'text-slate-400'}`}>
              <span>{c.pass ? '✓' : '·'}</span>{c.label}
            </span>
          ))}
        </div>
        {score > 0 && (
          <span className={`text-[11px] font-bold ${colors[score - 1].replace('bg-', 'text-')}`}>
            {labels[score - 1]}
          </span>
        )}
      </div>
    </div>
  );
};

const InputField = ({ label, type = 'text', name, value, onChange, placeholder, required, icon: Icon, prefix }) => {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (show ? 'text' : 'password') : type;

  return (
    <div className="space-y-2">
      <label className="text-[13px] font-semibold text-slate-500 uppercase tracking-wider block">
        {label}
      </label>
      <div className="relative flex">
        {prefix && (
          <div className="flex items-center justify-center px-4 bg-slate-100 border border-r-0 border-slate-200 rounded-l-lg text-[13px] font-bold text-slate-500 shrink-0">
            {prefix}
          </div>
        )}
        {Icon && !prefix && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
            <Icon size={16} />
          </div>
        )}
        <input
          type={inputType}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          className={`w-full ${Icon && !prefix ? 'pl-11' : 'pl-4'} ${isPassword ? 'pr-12' : 'pr-4'} py-3.5
            bg-slate-50 border border-slate-200
            ${prefix ? 'rounded-r-lg rounded-l-none' : 'rounded-lg'}
            focus:ring-2 focus:ring-[#0076c0]/30 focus:border-[#0076c0]
            transition-all outline-none placeholder:text-slate-300 text-[15px] text-slate-800`}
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
      </div>
    </div>
  );
};

const Register = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '', email: '', mobile: '', password: '', confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const mobileRegex = /^\d{10}$/;

    if (!formData.fullName.trim()) { setError('Please enter your full name.'); setLoading(false); return; }
    if (!emailRegex.test(formData.email)) { setError('Please enter a valid email address.'); setLoading(false); return; }
    if (!mobileRegex.test(formData.mobile)) { setError('Please enter a valid 10-digit mobile number.'); setLoading(false); return; }
    if (formData.password.length < 8) { setError('Password must be at least 8 characters.'); setLoading(false); return; }
    if (formData.password !== formData.confirmPassword) { setError('Passwords do not match.'); setLoading(false); return; }

    try {
      await authService.register(formData);
      navigate('/login', { state: { message: 'Registration successful! Please login.' } });
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white" style={{ fontFamily: 'var(--font-primary)' }}>

      {/* ── Left Panel ──────────────────────────────────────────────── */}
      <div
        className="hidden lg:flex w-[48%] flex-col justify-start p-12 relative overflow-hidden"
        style={{ background: 'linear-gradient(145deg, #f0f6ff 0%, #e8f0fe 50%, #ede9fe 100%)' }}
      >
        {/* Grid */}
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
        <div className="relative z-10 mb-3">
          <Link to="/">
            <img src={grovitLogo} alt="GrovIT" className="h-9 w-auto object-contain" draggable={false} />
          </Link>
        </div>

        {/* Hero content */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="relative z-10"
        >
          <div className="inline-flex items-center gap-2 bg-white/70 border border-blue-100 text-[#0076c0] text-xs font-bold uppercase tracking-widest px-3.5 py-1.5 rounded-full mb-7 shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0076c0] animate-pulse" />
            Join 10+ Businesses
          </div>

          <h1 className="text-[40px] font-bold text-slate-900 leading-[1.1] mb-5">
            Everything you need <br /> to{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0076c0] to-[#6366f1]">
              grow faster
            </span>
          </h1>

          <p className="text-slate-500 text-[15px] leading-relaxed max-w-[320px] mb-10">
            One platform for WhatsApp automation, campaigns, bookings, and reviews.
          </p>

          {/* Feature perks */}
          <div className="grid grid-cols-2 gap-3">
            {PERKS.map((perk, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.15 + i * 0.08 }}
                className="bg-white/70 backdrop-blur-sm rounded-2xl p-4 border border-white/80 shadow-sm"
              >
                <div className="text-xl mb-2">{perk.icon}</div>
                <div className="text-[13px] font-bold text-slate-800 mb-0.5">{perk.title}</div>
                <div className="text-[11px] text-slate-400">{perk.desc}</div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Footer */}
        <div className="relative z-10">
          <p className="text-slate-400 text-[12px] font-medium">© 2026 GrovIT</p>
        </div>
      </div>

      {/* ── Right Panel ─────────────────────────────────────────────── */}
      <div className="w-full lg:w-[52%] flex items-center justify-center p-6 bg-white overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-[440px] py-8"
        >
          {/* Mobile logo */}
          <Link to="/" className="inline-flex lg:hidden mb-3">
            <img src={grovitLogo} alt="GrovIT" className="h-8 w-auto object-contain" draggable={false} />
          </Link>

          <div className="mb-10">
            <h2 className="text-[32px] font-bold text-slate-900 mb-2">Create your account 🚀</h2>
            <p className="text-slate-400 text-[15px]">Start growing your business today. Free to sign up.</p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="bg-red-50 text-red-600 p-4 rounded-2xl text-sm font-medium border border-red-100 flex items-start gap-3"
                >
                  <span className="mt-0.5 shrink-0">✕</span>
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Full Name */}
            <InputField
              label="Full Name"
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              placeholder="John Doe"
              required
              icon={User}
            />

            {/* Email */}
            <InputField
              label="Email Address"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="name@company.com"
              required
              icon={Mail}
            />

            {/* Mobile */}
            <div className="space-y-2">
              <label className="text-[13px] font-semibold text-slate-500 uppercase tracking-wider block">
                Mobile Number
              </label>
              <div className="flex">
                <div className="flex items-center justify-center px-4 bg-slate-100 border border-r-0 border-slate-200 rounded-l-lg text-[13px] font-bold text-slate-500 shrink-0 gap-1.5">
                  🇮🇳 +91
                </div>
                <input
                  type="text"
                  name="mobile"
                  value={formData.mobile}
                  onChange={handleChange}
                  placeholder="9876543210"
                  maxLength={10}
                  required
                  className="flex-1 px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-r-lg focus:ring-2 focus:ring-[#0076c0]/30 focus:border-[#0076c0] transition-all outline-none placeholder:text-slate-300 text-[15px] text-slate-800"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1">
              <InputField
                label="Password"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Min. 8 characters"
                required
                icon={Lock}
              />
              <PasswordStrength password={formData.password} />
            </div>

            {/* Confirm Password */}
            <div className="space-y-2">
              <InputField
                label="Confirm Password"
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Repeat your password"
                required
                icon={Lock}
              />
              {formData.confirmPassword && (
                <div className={`flex items-center gap-1.5 text-[12px] font-medium mt-1 ${formData.password === formData.confirmPassword ? 'text-emerald-600' : 'text-red-400'}`}>
                  {formData.password === formData.confirmPassword ? (
                    <><CheckCircle2 size={13} /> Passwords match</>
                  ) : (
                    <><span>✕</span> Passwords do not match</>
                  )}
                </div>
              )}
            </div>

            {/* Terms */}
            <p className="text-[12px] text-slate-400 leading-relaxed pt-1">
              By creating an account, you agree to our{' '}
              <Link to="/terms-and-conditions" className="text-[#0076c0] font-semibold hover:underline">Terms of Service</Link>
              {' '}and{' '}
              <Link to="/privacy-policy" className="text-[#0076c0] font-semibold hover:underline">Privacy Policy</Link>.
            </p>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-4 rounded-lg font-bold text-[16px] text-white transition-all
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
                  Creating Account...
                </span>
              ) : 'Create Account'}
            </button>
          </form>

          <p className="mt-8 text-center text-slate-400 text-[14px]">
            Already have an account?{' '}
            <Link to="/login" className="text-[#0076c0] font-bold hover:underline">Sign in</Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Register;