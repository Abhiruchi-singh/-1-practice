import React, { useState, useEffect } from 'react';
import { X, CheckCircle, ArrowRight, Loader2, Check, RefreshCcw } from 'lucide-react';
import authService from '../../services/authService';
import tenantService from '../../services/tenantService';
import subscriptionService from '../../services/subscriptionService';
import { getAuthItem, setAuthItem } from '../../utils/authSessionStorage.js';

const fmtMoney = (value) => {
    const n = Number.parseFloat(String(value ?? ''));
    if (!Number.isFinite(n)) return '—';
    return `₹${Math.round(n).toLocaleString('en-IN')}`;
};

const hasPlanDiscount = (pricing) => {
    if (!pricing) return false;
    const type = String(pricing.discount_type || '').toUpperCase();
    const value = Number.parseFloat(pricing.discount_value);
    return type !== 'NONE' && Number.isFinite(value) && value > 0;
};

const getDiscountAmount = (pricing) => {
    const original = Number.parseFloat(pricing?.original_price);
    const subtotal = Number.parseFloat(pricing?.subtotal);
    if (!Number.isFinite(original) || !Number.isFinite(subtotal)) return 0;
    return Math.max(0, original - subtotal);
};

const getDiscountLabel = (pricing) => {
    const type = String(pricing?.discount_type || '').toUpperCase();
    const value = Number.parseFloat(pricing?.discount_value);
    if (type === 'PERCENTAGE' && Number.isFinite(value) && value > 0) {
        return `Discount (${value}%)`;
    }
    if (type !== 'NONE') {
        return 'Discount';
    }
    return 'Discount';
};

const CheckoutModal = ({ isOpen, onClose, plan, allPlans = [], onSelectPlan }) => {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [isPlanDropdownOpen, setIsPlanDropdownOpen] = useState(false);
    const [randomSuffix] = useState(() => Math.floor(100 + Math.random() * 900));

    const [registerForm, setRegisterForm] = useState({
        fullName: '', email: '', mobile: '', password: '', confirmPassword: ''
    });

    const [tenantForm, setTenantForm] = useState({
        tenantCode: '', tenantName: '', legalName: '', email: '', mobile: ''
    });

    const [tenantId, setTenantId] = useState(null);

    useEffect(() => {
        if (isOpen) {
            setError(null);
            const token = getAuthItem('accessToken');
            const businessStr = getAuthItem('business');
            let business = null;
            try { business = businessStr ? JSON.parse(businessStr) : null; } catch (e) { }

            if (token) {
                if (business && business.id) {
                    setTenantId(business.id);
                    setStep(3);
                } else {
                    const userStr = getAuthItem('user');
                    if (userStr) {
                        try {
                            const user = JSON.parse(userStr);
                            setTenantForm(prev => ({ ...prev, email: user.email || '', mobile: user.mobile || '' }));
                        } catch (e) { }
                    }
                    setStep(2);
                }
            } else {
                setStep(1);
            }
        } else {
            setStep(1);
            setLoading(false);
            setError(null);
        }
    }, [isOpen]);

    if (!isOpen || !plan) return null;

    // ── Billing cycle switcher ────────────────────────────────────────────────
    // Finds the same-tier plan in allPlans with the opposite billing cycle and
    // calls onSelectPlan to hot-swap the plan without closing the modal.
    const handleCycleToggle = () => {
        const targetCycle = plan.billingCycle?.toUpperCase() === 'YEARLY' ? 'MONTHLY' : 'YEARLY';
        const sameTierOtherCycle = allPlans.find(
            p => p.title === plan.title && p.billingCycle?.toUpperCase() === targetCycle
        );
        if (sameTierOtherCycle && onSelectPlan) {
            onSelectPlan(sameTierOtherCycle);
        }
    };

    // Check whether a cycle variant actually exists in allPlans (to disable toggle if not)
    const targetCycleForToggle = plan.billingCycle?.toUpperCase() === 'YEARLY' ? 'MONTHLY' : 'YEARLY';
    const otherCycleExists = allPlans.some(
        p => p.title === plan.title && p.billingCycle?.toUpperCase() === targetCycleForToggle
    );

    const handleRegister = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const mobileRegex = /^\d{10}$/;

        if (!registerForm.fullName.trim()) { setError('Please enter your full name.'); setLoading(false); return; }
        if (!emailRegex.test(registerForm.email)) { setError('Please enter a valid email address.'); setLoading(false); return; }
        if (!mobileRegex.test(registerForm.mobile)) { setError('Please enter a valid 10-digit mobile number.'); setLoading(false); return; }
        if (registerForm.password.length < 8) { setError('Password must be at least 8 characters long.'); setLoading(false); return; }
        if (registerForm.password !== registerForm.confirmPassword) { setError('Passwords do not match.'); setLoading(false); return; }

        try {
            await authService.register({
                fullName: registerForm.fullName,
                email: registerForm.email,
                mobile: registerForm.mobile,
                password: registerForm.password
            });
            await authService.login({ email: registerForm.email, password: registerForm.password });
            setTenantForm(prev => ({ ...prev, email: registerForm.email, mobile: registerForm.mobile }));
            setStep(2);
        } catch (err) {
            setError(err.message || 'Registration failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateTenant = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const mobileRegex = /^\d{10}$/;

        if (!tenantForm.tenantName.trim()) { setError('Brand Name is required.'); setLoading(false); return; }
        if (!tenantForm.legalName.trim()) { setError('Legal Entity Name is required.'); setLoading(false); return; }
        if (!emailRegex.test(tenantForm.email)) { setError('Please enter a valid business email.'); setLoading(false); return; }
        if (!mobileRegex.test(tenantForm.mobile)) { setError('Please enter a valid 10-digit business mobile number.'); setLoading(false); return; }

        try {
            const res = await tenantService.onboarding(tenantForm);
            if (res.data && res.data.id) {
                setTenantId(res.data.id);
                setAuthItem('business', JSON.stringify(res.data));
                setStep(3);
            } else {
                const accRes = await tenantService.getBusinessAccount();
                const businessInfo = Array.isArray(accRes.data) ? accRes.data[0] : accRes.data;
                if (businessInfo && businessInfo.id) {
                    setTenantId(businessInfo.id);
                    setAuthItem('business', JSON.stringify(businessInfo));
                    setStep(3);
                } else {
                    throw new Error('Unable to create/retrieve tenant information.');
                }
            }
        } catch (err) {
            setError(err.message || 'Failed to create business account.');
        } finally {
            setLoading(false);
        }
    };

    const handleCheckout = async () => {
        setLoading(true);
        setError(null);
        try {
            const cycleToSubmit = plan.billingCycle || 'MONTHLY';
            const payload = { tenantId, planId: plan.planId, billingCycle: cycleToSubmit.toUpperCase() };
            const response = await subscriptionService.buyPlan(payload);
            const data = response?.data;
            if (data && data.paymentUrl) {
                window.location.href = data.paymentUrl;
            } else {
                throw new Error('Payment URL not provided by the server.');
            }
        } catch (err) {
            setError(err.message || 'Failed to initialize payment.');
            setLoading(false);
        }
    };

    const handleChangeRegister = (e) => {
        const { name, value } = e.target;
        setRegisterForm(prev => ({ ...prev, [name]: value }));
    };

    const handleChangeTenant = (e) => {
        const { name, value } = e.target;
        if (name === 'tenantName') {
            const codeBase = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
            setTenantForm(prev => ({
                ...prev,
                tenantName: value,
                tenantCode: value ? `${codeBase}${randomSuffix}` : ''
            }));
        } else {
            setTenantForm(prev => ({ ...prev, [name]: value }));
        }
    };

    // ── Billing calculations ──────────────────────────────────────────────────
    const isYearly = plan.billingCycle?.toUpperCase() === 'YEARLY';

    const yearlyPrice  = isYearly  ? (plan.rawPrice ?? parseFloat(plan.price?.replace(/[^\d.]/g, '') || 0)) : null;
    const monthlyPrice = !isYearly ? (plan.rawPrice ?? parseFloat(plan.price?.replace(/[^\d.]/g, '') || 0)) : null;

    const monthlyRate = plan.monthlyRawPrice
        ?? (isYearly ? (yearlyPrice / 12) : monthlyPrice);

    const fullYearPrice = Math.round(monthlyRate * 12);
    const actualPrice   = plan.rawPrice ?? parseFloat(plan.price?.replace(/[^\d.]/g, '') || 0);

    const savedAmount  = isYearly ? Math.round(fullYearPrice - actualPrice) : 0;
    const savedPercent = isYearly && fullYearPrice > 0
        ? Math.round((savedAmount / fullYearPrice) * 100)
        : 0;

    const monthlyEquivalent = isYearly ? Math.round(actualPrice / 12) : actualPrice;

    const fmt = fmtMoney;
    const pricing = plan.pricing ?? null;
    const payableTotal = pricing?.total_amount != null
        ? fmtMoney(pricing.total_amount)
        : plan.price;
    const showApiPricing = Boolean(pricing);

    const inputClass = "w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all text-sm text-slate-900 placeholder:text-slate-400";
    const labelClass = "block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide";

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm">
            <div className="min-h-full flex flex-col justify-center p-4 py-12 sm:p-6 md:p-8">
                <div className="bg-white w-full max-w-5xl mx-auto rounded-3xl shadow-2xl relative flex flex-col md:flex-row md:max-h-[90vh]">

                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-5 right-5 z-50 p-2 bg-white border border-slate-200 shadow-sm hover:bg-red-50 hover:border-red-200 rounded-full text-slate-400 hover:text-red-500 transition-all"
                >
                    <X size={18} />
                </button>

                {/* ── Left Section (60%) ─────────────────────────────────── */}
                <div className="w-full md:w-[60%] p-6 md:p-8 md:overflow-y-auto shrink-0 md:shrink">

                    {/* Stepper */}
                    <div className="flex items-center gap-2 mb-8">
                        {[
                            { label: 'Account', n: 1 },
                            { label: 'Business', n: 2 },
                            { label: 'Checkout', n: 3 },
                        ].map(({ label, n }, i, arr) => (
                            <React.Fragment key={n}>
                                <div className={`flex items-center gap-2 text-sm font-semibold ${step >= n ? 'text-indigo-600' : 'text-slate-400'}`}>
                                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                                        step > n
                                            ? 'bg-indigo-600 text-white'
                                            : step === n
                                                ? 'bg-indigo-600 text-white ring-4 ring-indigo-100'
                                                : 'bg-slate-100 text-slate-400'
                                    }`}>
                                        {step > n ? <Check size={12} strokeWidth={3} /> : n}
                                    </div>
                                    <span className="hidden sm:block">{label}</span>
                                </div>
                                {i < arr.length - 1 && (
                                    <div className={`h-[2px] flex-1 rounded-full transition-all ${step > n ? 'bg-indigo-600' : 'bg-slate-100'}`} />
                                )}
                            </React.Fragment>
                        ))}
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm flex items-start gap-2">
                            <X size={16} className="mt-0.5 shrink-0 text-red-500" />
                            {error}
                        </div>
                    )}

                    {/* ── Step 1: Register ── */}
                    {step === 1 && (
                        <div>
                            <h2 className="text-2xl font-extrabold text-slate-900 mb-1">Create your account</h2>
                            <p className="text-slate-500 text-sm mb-8">Enter your details to register and proceed to purchase.</p>
                            <form onSubmit={handleRegister} className="space-y-5">
                                <div>
                                    <label className={labelClass}>Full Name</label>
                                    <input required type="text" name="fullName" value={registerForm.fullName} onChange={handleChangeRegister} className={inputClass} placeholder="John Doe" />
                                </div>
                                <div>
                                    <label className={labelClass}>Email Address</label>
                                    <input required type="email" name="email" value={registerForm.email} onChange={handleChangeRegister} className={inputClass} placeholder="john@example.com" />
                                </div>
                                <div>
                                    <label className={labelClass}>Mobile Number</label>
                                    <input required type="tel" name="mobile" value={registerForm.mobile} onChange={handleChangeRegister} className={inputClass} placeholder="10-digit number" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelClass}>Password</label>
                                        <input required type="password" name="password" value={registerForm.password} onChange={handleChangeRegister} className={inputClass} placeholder="••••••••" />
                                    </div>
                                    <div>
                                        <label className={labelClass}>Confirm</label>
                                        <input required type="password" name="confirmPassword" value={registerForm.confirmPassword} onChange={handleChangeRegister} className={inputClass} placeholder="••••••••" />
                                    </div>
                                </div>
                                <button type="submit" disabled={loading} className="w-full py-3.5 mt-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-60 shadow-lg shadow-indigo-100 text-sm">
                                    {loading ? <><Loader2 className="animate-spin" size={18} /> Processing...</> : <>Proceed to Business Info <ArrowRight size={18} /></>}
                                </button>
                            </form>
                        </div>
                    )}

                    {/* ── Step 2: Tenant ── */}
                    {step === 2 && (
                        <div>
                            <h2 className="text-2xl font-extrabold text-slate-900 mb-1">Business Details</h2>
                            <p className="text-slate-500 text-sm mb-8">Tell us about your organization to set up your workspace.</p>
                            <form onSubmit={handleCreateTenant} className="space-y-5">
                                <div>
                                    <label className={labelClass}>Brand Name</label>
                                    <input required type="text" name="tenantName" value={tenantForm.tenantName} onChange={handleChangeTenant} className={inputClass} placeholder="Your Business Name" />
                                    {tenantForm.tenantCode && (
                                        <p className="mt-1.5 text-[10px] text-slate-400 font-mono">
                                            Workspace code: <span className="text-indigo-400 font-bold">{tenantForm.tenantCode}</span>
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className={labelClass}>Legal Entity Name</label>
                                    <input required type="text" name="legalName" value={tenantForm.legalName} onChange={handleChangeTenant} className={inputClass} placeholder="Full Legal Company Name" />
                                </div>
                                <div>
                                    <label className={labelClass}>Business Email</label>
                                    <input required type="email" name="email" value={tenantForm.email} onChange={handleChangeTenant} className={inputClass} />
                                </div>
                                <div>
                                    <label className={labelClass}>Business Mobile</label>
                                    <input required type="tel" name="mobile" value={tenantForm.mobile} onChange={handleChangeTenant} className={inputClass} />
                                </div>
                                <button type="submit" disabled={loading} className="w-full py-3.5 mt-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-60 shadow-lg shadow-indigo-100 text-sm">
                                    {loading ? <><Loader2 className="animate-spin" size={18} /> Setting up...</> : <>Complete Setup & Finalize <ArrowRight size={18} /></>}
                                </button>
                            </form>
                        </div>
                    )}

                    {/* ── Step 3: Checkout ── */}
                    {step === 3 && (
                        <div>
                            <h2 className="text-2xl font-extrabold text-slate-900 mb-1">Finalize Your Payment</h2>
                            <p className="text-slate-500 text-sm mb-8">You're all set! Proceed to the secure payment gateway to activate your plan.</p>
                            <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl p-4 flex gap-3 mb-8">
                                <CheckCircle className="text-emerald-500 mt-0.5 shrink-0" size={20} />
                                <div>
                                    <h4 className="font-bold text-sm">Account Verified & Ready</h4>
                                    <p className="text-xs mt-0.5 text-emerald-700/80">Your workspace has been allocated successfully.</p>
                                </div>
                            </div>
                            <button
                                onClick={handleCheckout}
                                disabled={loading}
                                className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-extrabold text-base flex items-center justify-center gap-2 transition-all shadow-xl shadow-indigo-200 hover:-translate-y-0.5 hover:shadow-2xl disabled:opacity-60 disabled:hover:translate-y-0"
                            >
                                {loading
                                    ? <><Loader2 className="animate-spin" size={22} /> Redirecting...</>
                                    : <>Pay {payableTotal} <ArrowRight size={20} /></>
                                }
                            </button>
                            <p className="text-center text-xs text-slate-400 mt-4 flex items-center justify-center gap-1.5">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                                Redirects securely to Razorpay gateway
                            </p>
                        </div>
                    )}
                </div>

                {/* ── Right Section (40%) ────────────────────────────────── */}
                <div className="w-full md:w-[40%] bg-slate-50 border-t md:border-l border-slate-100 p-6 md:p-8 flex flex-col justify-between shrink-0 md:shrink rounded-t-3xl md:rounded-t-none md:rounded-r-3xl">
                    <div>
                        <div className="pt-8 mb-5">
                            <span className="text-indigo-600 font-bold text-xs uppercase tracking-widest">Order Summary</span>
                        </div>

                        {/* Plan title + Change Plan dropdown */}
                        <div className="mb-6">
                            <h3 className="text-2xl font-extrabold text-slate-900 mb-2">{plan.title} Plan</h3>
                            <div className="flex items-center flex-wrap gap-2">
                                {allPlans.length > 0 && (
                                    <div className="relative inline-block">
                                        <button
                                            onClick={() => setIsPlanDropdownOpen(!isPlanDropdownOpen)}
                                            className="text-[10px] font-bold text-slate-500 hover:text-indigo-600 flex items-center gap-1.5 transition-colors bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm hover:border-indigo-300 uppercase tracking-tight"
                                        >
                                            <RefreshCcw size={10} /> Change Plan
                                        </button>
                                        {isPlanDropdownOpen && (
                                            <>
                                                <div className="fixed inset-0 z-40" onClick={() => setIsPlanDropdownOpen(false)} />
                                                <div className="absolute left-0 mt-2 w-64 bg-white border border-slate-100 rounded-2xl shadow-xl z-50 overflow-hidden text-sm py-1.5">
                                                    {/* Group plans by title to avoid duplicates */}
                                                    {[...new Map(allPlans.map(p => [p.title, p])).values()].map(p => {
                                                        // Find the variant matching the current billing cycle
                                                        const matchingCyclePlan = allPlans.find(
                                                            ap => ap.title === p.title && ap.billingCycle?.toUpperCase() === plan.billingCycle?.toUpperCase()
                                                        ) || p;
                                                        const isActive = plan.title === matchingCyclePlan.title;
                                                        return (
                                                            <div
                                                                key={matchingCyclePlan.planId}
                                                                onClick={() => {
                                                                    if (onSelectPlan) onSelectPlan(matchingCyclePlan);
                                                                    setIsPlanDropdownOpen(false);
                                                                }}
                                                                className={`px-4 py-2.5 cursor-pointer flex items-center justify-between transition-colors ${
                                                                    isActive
                                                                        ? 'bg-indigo-50 text-indigo-700 font-bold'
                                                                        : 'text-slate-700 hover:bg-slate-50'
                                                                }`}
                                                            >
                                                                <span>{matchingCyclePlan.title}</span>
                                                                <span className={`text-xs font-semibold ${isActive ? 'text-indigo-500' : 'text-slate-400'}`}>
                                                                    {matchingCyclePlan.price}
                                                                    <span className="text-[10px] ml-0.5 opacity-70">{matchingCyclePlan.period}</span>
                                                                </span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                )}

                                {/* Compact Billing Cycle Toggle */}
                                {otherCycleExists && (
                                    <div className="flex items-center gap-1 bg-white p-1 rounded-full border border-slate-200 shadow-sm">
                                        <button
                                            onClick={() => !isYearly ? null : handleCycleToggle()}
                                            className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all duration-200 ${
                                                !isYearly
                                                    ? 'bg-indigo-600 text-white shadow-sm'
                                                    : 'text-slate-400 hover:text-slate-600'
                                            }`}
                                        >
                                            Monthly
                                        </button>
                                        <button
                                            onClick={() => isYearly ? null : handleCycleToggle()}
                                            className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all duration-200 flex items-center gap-1.5 ${
                                                isYearly
                                                    ? 'bg-indigo-600 text-white shadow-sm'
                                                    : 'text-slate-400 hover:text-slate-600'
                                            }`}
                                        >
                                            Yearly
                                            {isYearly && (
                                                <span className="bg-emerald-400 text-[8px] px-1 rounded-sm text-white font-black">
                                                    -20%
                                                </span>
                                            )}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* ── Price Breakdown ── */}
                        <div className="space-y-3 mb-6">
                            {showApiPricing ? (
                                <>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500">Plan price</span>
                                        <span className="font-semibold text-slate-700">
                                            {isYearly ? fmtMoney(monthlyRate * 12) : fmtMoney(pricing.original_price)}
                                        </span>
                                    </div>

                                    {(isYearly || hasPlanDiscount(pricing)) && (
                                        <div className="flex justify-between items-center bg-emerald-50 border border-emerald-100 text-emerald-700 py-2.5 px-3 rounded-xl text-sm">
                                            <span className="font-bold flex items-center gap-1.5">
                                                <CheckCircle size={14} />
                                                {isYearly ? 'Discount (20%)' : getDiscountLabel(pricing)}
                                            </span>
                                            <span className="font-extrabold">
                                                −{isYearly ? fmtMoney(Math.max(0, (monthlyRate * 12) - pricing.subtotal)) : fmtMoney(getDiscountAmount(pricing))}
                                            </span>
                                        </div>
                                    )}

                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500">Subtotal</span>
                                        <span className="font-semibold text-slate-900">
                                            {fmtMoney(pricing.subtotal)}
                                        </span>
                                    </div>

                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500">
                                            {pricing.tax_name || 'Tax'}
                                            {pricing.tax_percentage
                                                ? ` (${Number.parseFloat(pricing.tax_percentage)}%)`
                                                : ''}
                                        </span>
                                        <span className="font-semibold text-slate-900">
                                            {fmtMoney(pricing.tax_amount)}
                                        </span>
                                    </div>
                                </>
                            ) : isYearly ? (
                                <>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500">Monthly rate</span>
                                        <span className="font-medium text-slate-600">{fmt(monthlyRate)}/mo</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500">12 months (without discount)</span>
                                        <span className="font-semibold text-slate-400 line-through">{fmt(fullYearPrice)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500">Annual price (20% off)</span>
                                        <span className="font-bold text-slate-900">{plan.price}</span>
                                    </div>
                                    <div className="flex justify-between items-center bg-emerald-50 border border-emerald-100 text-emerald-700 py-2.5 px-3 rounded-xl text-sm">
                                        <span className="font-bold flex items-center gap-1.5">
                                            <CheckCircle size={14} />
                                            You save {savedPercent}%
                                        </span>
                                        <span className="font-extrabold">{fmt(savedAmount)}</span>
                                    </div>
                                    <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-100 text-indigo-700 py-2.5 px-3 rounded-xl text-xs font-bold">
                                        <span>🎁</span>
                                        That's ~2.4 months free vs monthly billing!
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500">Monthly price</span>
                                        <span className="font-bold text-slate-900">{plan.price}/mo</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500">If billed yearly</span>
                                        <span className="font-semibold text-slate-400 line-through">{fmt(actualPrice * 12)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500">Annual price (save 20%)</span>
                                        <span className="font-bold text-emerald-600">{fmt(Math.round(actualPrice * 12 * 0.8))}</span>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Total */}
                        <div className="pt-4 border-t border-slate-200">
                            <div className="flex justify-between items-end">
                                <div>
                                    <span className="text-slate-900 font-bold text-sm block">Total Due</span>
                                    {showApiPricing ? (
                                        <span className="text-xs text-slate-400">
                                            Inclusive of {pricing.tax_name || 'tax'}
                                        </span>
                                    ) : isYearly ? (
                                        <span className="text-xs text-slate-400">
                                            {fmt(monthlyEquivalent)}/mo × 12 months
                                        </span>
                                    ) : null}
                                </div>
                                <span className="text-3xl font-extrabold text-slate-900">
                                    {showApiPricing ? fmtMoney(pricing.total_amount) : plan.price}
                                </span>
                            </div>
                            {!showApiPricing && (
                                <p className="text-xs text-slate-400 mt-1.5 text-right">Prices exclude GST.</p>
                            )}
                        </div>
                    </div>

                    {/* Trust badges */}
                    <div className="mt-8 space-y-2.5">
                        {[
                            'Product support included',
                            '24x7 Dedicated assistance',
                            'Cancel subscription anytime',
                        ].map((text, i) => (
                            <div key={i} className="flex items-center gap-3">
                                <div className="w-5 h-5 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                                    <Check size={11} strokeWidth={3} />
                                </div>
                                <span className="text-sm text-slate-600 font-medium">{text}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
        </div>
    );
};

export default CheckoutModal;