import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    TrendingUp, Check, CheckCircle, ArrowRight, Sparkles, Zap, Crown, Building2, ChevronRight,
    Calendar, MessageCircle, Users, BarChart2, Mail, Send, Tag, Gift, Languages, Camera
} from 'lucide-react';
import Navbar from '../PrmotoLanding/Home_Page/Navbar';
import subscriptionService from '../../services/subscriptionService';
import CheckoutModal from '../Pricing/CheckoutModal';
import { motion, useMotionValue, useSpring, AnimatePresence } from 'framer-motion';
import { TABLE_DATA, getRandomStatus } from './VisualComparisonTable';
import VisualComparisonTable from './VisualComparisonTable';

const stripWords = [
  "Campaigns",
  "Dashboard",
  "Automation",
  "Chats",
  "Ads",
  "All at one place"
];

const SubNavStrip = () => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % stripWords.length);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{
      width: '100%',
      backgroundColor: '#0f172a',
      color: '#ffffff',
      textAlign: 'center',
      padding: '0.4rem 0',
      fontSize: '0.85rem',
      fontWeight: '600',
      letterSpacing: '0.05em',
      textTransform: 'uppercase',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '36px',
      overflow: 'hidden'
    }}>
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
        >
          {stripWords[index]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

const CTAFooterSection = () => {
    const sectionRef = React.useRef(null);
    const cursorX = useMotionValue(-100);
    const cursorY = useMotionValue(-100);
    
    const springConfig = { damping: 25, stiffness: 300 };
    const cursorXSpring = useSpring(cursorX, springConfig);
    const cursorYSpring = useSpring(cursorY, springConfig);
    
    const [isHovered, setIsHovered] = useState(false);
    const [isButtonHovered, setIsButtonHovered] = useState(false);

    const handleMouseMove = (e) => {
        if (sectionRef.current) {
            const rect = sectionRef.current.getBoundingClientRect();
            cursorX.set(e.clientX - rect.left);
            cursorY.set(e.clientY - rect.top);
        }
    };

    return (
        <section 
            ref={sectionRef}
            className="py-28 bg-slate-900 relative overflow-hidden cursor-none"
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {isHovered && !isButtonHovered && (
                <motion.div
                    className="absolute top-0 left-0 pointer-events-none z-50 flex items-center justify-center"
                    style={{
                        x: cursorXSpring,
                        y: cursorYSpring,
                        translateX: "-50%",
                        translateY: "-50%"
                    }}
                >
                    <div className="relative w-8 h-8 rounded-full border-2 border-white flex items-center justify-center shadow-[0_0_10px_rgba(255,255,255,0.3)]">
                        <div className="w-1.5 h-1.5 bg-white rounded-full shadow-[0_0_5px_rgba(255,255,255,0.8)]"></div>
                    </div>
                </motion.div>
            )}
            
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: `radial-gradient(circle at 1px 1px, #0076c0 1px, transparent 0)`, backgroundSize: '32px 32px' }} />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[300px] bg-[#0076c0]/20 rounded-full blur-[100px]" />
            <div className="max-w-3xl mx-auto px-4 text-center relative z-10">
                <div className="inline-flex items-center gap-2 bg-[#0076c0]/20 border border-[#0076c0]/30 text-blue-300 text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-full mb-8">
                    <Sparkles size={12} />
                    Get Started Today
                </div>
                <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-6 leading-tight">
                    Transform Your<br />Business Growth
                </h2>
                <p className="text-slate-400 text-lg mb-10 leading-relaxed">
                    Join 10+ businesses using GrovIT's AI tools, automated workflows,
                    and WhatsApp marketing to scale faster.
                </p>
                <a 
                    href="/contact" 
                    className="inline-flex items-center gap-2 bg-[#0076c0] text-white px-8 py-4 rounded-2xl font-bold hover:bg-white transition-all shadow-xl shadow-blue-900/50 group cursor-pointer"
                    onMouseEnter={() => setIsButtonHovered(true)}
                    onMouseLeave={() => setIsButtonHovered(false)}
                >
                    <span className="transition-colors duration-200 group-hover:text-[#0076c0]">Contact Sales</span>
                    <ArrowRight size={18} className="transition-all duration-200 group-hover:translate-x-1 group-hover:text-[#0076c0]" />
                </a>
            </div>
        </section>
    );
};

const TIER_CONFIG = [
    {
        icon: Zap,
        accentFrom: 'from-[#0076c0]',
        accentTo: 'to-[#005fa3]',
        iconBg: 'bg-blue-50',
        iconColor: 'text-[#0076c0]',
        badgeBg: 'bg-blue-50',
        badgeText: 'text-[#0076c0]',
        checkColor: 'text-[#0076c0]',
        tag: 'Starter',
        isGradient: false,
    },
    {
        icon: Sparkles,
        accentFrom: 'from-[#3b5bdb]',
        accentTo: 'to-[#1a3a8f]',
        iconBg: 'bg-white/15',
        iconColor: 'text-white',
        badgeBg: 'bg-white/15',
        badgeText: 'text-white',
        checkColor: 'text-white',
        tag: 'Most Popular',
        isGradient: true,
    },
    {
        icon: Crown,
        accentFrom: 'from-[#4f46e5]',
        accentTo: 'to-[#3730a3]',
        iconBg: 'bg-indigo-50',
        iconColor: 'text-indigo-600',
        badgeBg: 'bg-indigo-50',
        badgeText: 'text-indigo-600',
        checkColor: 'text-indigo-600',
        tag: 'Advanced',
        isGradient: false,
    },
];

const fmt = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

function attachPlanPricing(planItem, pricingByPlanId) {
    const planId = planItem?.plan?.id;
    const pricing = planId != null ? pricingByPlanId.get(planId) ?? null : null;
    return pricing;
}

const ICON_MAP = {
    'BOOKINGS': Calendar,
    'WHATSAPP': MessageCircle,
    'INSTAGRAM': Camera,
    'EMAIL': Mail,
    'SMS': Send,
    'CATALOG': Tag,
    'CRM': Users,
    'ANALYTICS': BarChart2,
    'INFLUENCER': Gift,
    'MULTILINGUAL': Languages,
    'REVIEWS': Sparkles,
    'CONTENT': Sparkles
};

const FeatureAccordion = ({ bundle, isGradient, checkColor }) => {
    const [open, setOpen] = useState(false);
    const BundleIcon = bundle.icon;
    return (
        <div className={`rounded-xl mb-1 overflow-hidden border transition-colors ${isGradient ? 'border-white/10 bg-white/5' : 'border-slate-100 bg-slate-50'}`}>
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    setOpen(o => !o);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-left transition-colors
                    ${isGradient ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}
            >
                <div className="flex items-center gap-2">
                    <BundleIcon size={14} className={isGradient ? 'text-blue-200' : checkColor} />
                    <span className={`text-xs font-bold ${isGradient ? 'text-white' : 'text-slate-700'}`}>
                        {bundle.name}
                    </span>
                </div>
                <ChevronRight
                    size={14}
                    className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-90' : ''} ${isGradient ? 'text-blue-300' : 'text-slate-400'}`}
                />
            </button>
            {open && (
                <div className={`px-3 pb-2 space-y-1 border-t ${isGradient ? 'border-white/10' : 'border-slate-100'}`}>
                    {bundle.features.map((f, i) => (
                        <div key={i} className="flex items-start gap-1 py-0.5">
                            <Check size={12} strokeWidth={2.5} className={`mt-0.5 shrink-0 ${isGradient ? 'text-blue-300' : 'text-slate-400'}`} />
                            <span className={`text-[10px] leading-relaxed ${isGradient ? 'text-blue-100' : 'text-slate-500'}`}>{f}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

/* ─── Inherited features accordion ───────────────────────── */
const InheritedAccordion = ({ prevTitle, isGradient }) => {
    return (
        <div className={`rounded-xl mb-2 px-3 py-2.5 flex items-center gap-2 border ${isGradient ? 'border-white/10 bg-white/10' : 'border-blue-100 bg-blue-50/50'}`}>
            <Sparkles size={14} className={isGradient ? 'text-blue-300' : 'text-blue-600'} />
            <span className={`text-xs font-bold ${isGradient ? 'text-blue-100' : 'text-slate-700'}`}>
                Everything in {prevTitle}
            </span>
        </div>
    );
};

const PricingPage2 = () => {
    const [apiPlans, setApiPlans] = useState([]);
    const [pricingByPlanId, setPricingByPlanId] = useState(() => new Map());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedPlan, setSelectedPlan] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [billingCycle, setBillingCycle] = useState('YEARLY');
    const [expandedPlans, setExpandedPlans] = useState({});
    const navigate = useNavigate();

    const headerRef = useRef(null);
    const [headerHeight, setHeaderHeight] = useState(116);

    useEffect(() => {
        if (headerRef.current) {
            setHeaderHeight(headerRef.current.offsetHeight);
        }
        
        const handleResize = () => {
            if (headerRef.current) setHeaderHeight(headerRef.current.offsetHeight);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);


    const scrollToTable = () => {
        const tableEl = document.getElementById('comparison-table');
        if (tableEl) {
            tableEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const toggleExpand = (index) => {
        setExpandedPlans(prev => ({
            ...prev,
            [index]: !prev[index]
        }));
    };

    useEffect(() => {
        const fetchPlans = async () => {
            try {
                setLoading(true);
                const [plansResult, pricingResult] = await Promise.allSettled([
                    subscriptionService.getPlans(),
                    subscriptionService.getSubscriptionPlans('IN'),
                ]);

                if (plansResult.status === 'fulfilled' && plansResult.value?.data) {
                    setApiPlans(plansResult.value.data);
                } else if (plansResult.status === 'rejected') {
                    throw plansResult.reason;
                }

                if (pricingResult.status === 'fulfilled' && Array.isArray(pricingResult.value?.data)) {
                    setPricingByPlanId(new Map(pricingResult.value.data.map((item) => [item.id, item])));
                } else if (pricingResult.status === 'rejected') {
                    console.warn('Subscription pricing unavailable:', pricingResult.reason);
                }
            } catch (err) {
                setError('Failed to load plans');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchPlans();
    }, []);

    const plansByGroup = apiPlans
        .filter(item => item.plan && (
            item.plan.billing_cycle?.toUpperCase() === 'MONTHLY' ||
            item.plan.billing_cycle?.toUpperCase() === 'YEARLY'
        ))
        .reduce((acc, item) => {
            const name = item.plan.plan_name.split(' ')[0];
            if (!acc[name]) acc[name] = { monthly: null, yearly: null };
            if (item.plan.billing_cycle?.toUpperCase() === 'MONTHLY') acc[name].monthly = item;
            else acc[name].yearly = item;
            return acc;
        }, {});

    const rawPlans = Object.values(plansByGroup).map((group, idx) => {
        const isMonthly = billingCycle === 'MONTHLY';
        const activeItem = isMonthly ? (group.monthly || group.yearly) : (group.yearly || group.monthly);
        const { plan, modules } = activeItem;
        const displayPrice = parseFloat(plan.base_price);
        const monthlyBasePrice = group.monthly ? parseFloat(group.monthly.plan.base_price) : null;
        const ownFeatures = (modules || []).reduce((acc, mod) => {
            return [...acc, ...(mod.features || []).map(f => ({ ...f, module_name: mod.module_name }))];
        }, []);
        return {
            title: plan.plan_name.replace('Monthly', '').replace('Yearly', '').trim(),
            subtitle: plan.description,
            price: fmt(displayPrice),
            rawPrice: displayPrice,
            monthlyRawPrice: monthlyBasePrice,
            period: isMonthly ? '/month' : '/year',
            billingCycle,
            ownFeatures,
            buttonText: 'Get Started',
            isPopular: idx === 1,
            planId: plan.id,
            pricing: attachPlanPricing(activeItem, pricingByPlanId),
        };
    });

    const plans = rawPlans.map((plan, idx) => {
        const inheritedFeatures = rawPlans.slice(0, idx).flatMap(p => p.ownFeatures.map(f => f.feature_name?.toLowerCase().trim()));
        const inheritedSet = new Set(inheritedFeatures);
        const newFeatures = plan.ownFeatures.filter(f => !inheritedSet.has(f.feature_name?.toLowerCase().trim()));
        return { ...plan, newFeatures, inheritedFeatures, inheritedCount: inheritedFeatures.length };
    });

    const allFormattedPlans = Object.values(plansByGroup).flatMap((group) => {
        return [group.monthly, group.yearly].filter(Boolean).map(item => {
            const { plan, modules } = item;
            const isMonthly = plan.billing_cycle?.toUpperCase() === 'MONTHLY';
            const displayPrice = parseFloat(plan.base_price);
            const monthlyBasePrice = group.monthly ? parseFloat(group.monthly.plan.base_price) : null;
            const ownFeatures = (modules || []).reduce((acc, mod) => {
                return [...acc, ...(mod.features || []).map(f => f.feature_name)];
            }, []);
            return {
                title: plan.plan_name.replace('Monthly', '').replace('Yearly', '').trim(),
                subtitle: plan.description,
                price: fmt(displayPrice),
                rawPrice: displayPrice,
                monthlyRawPrice: monthlyBasePrice,
                period: isMonthly ? '/month' : '/year',
                billingCycle: plan.billing_cycle?.toUpperCase(),
                ownFeatures,
                planId: plan.id,
                pricing: attachPlanPricing(item, pricingByPlanId),
            };
        });
    });

    const handlePlanSelect = (plan) => {
        setSelectedPlan(plan);
        setIsModalOpen(true);
    };

    // Reset scroll to top on mount
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, []);

    return (
        <div className="min-h-screen bg-[#f0f2ff] font-sans text-slate-900 overflow-x-clip">
            <div ref={headerRef} className="sticky top-0 z-50 flex flex-col w-full shadow-sm">
                <Navbar />
                <SubNavStrip />
            </div>

            {/* ── Hero ─────────────────────────────────────────────────────── */}
            <section className="relative pt-14 pb-10 overflow-hidden">
                <div
                    className="absolute inset-0 -z-10"
                    style={{
                        backgroundImage: `radial-gradient(circle at 1px 1px, #c7d2fe 1px, transparent 0)`,
                        backgroundSize: '36px 36px',
                        opacity: 0.5,
                    }}
                />
                <div className="absolute -top-32 -left-32 w-[500px] h-[500px] bg-blue-200/40 rounded-full blur-[120px] -z-10" />
                <div className="absolute -bottom-20 -right-20 w-[400px] h-[400px] bg-indigo-200/30 rounded-full blur-[100px] -z-10" />

                <div className="max-w-4xl mx-auto px-4 text-center">
                    <div className="inline-flex items-center gap-2 bg-white border border-blue-200 text-[#0076c0] text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-full shadow-sm mb-8">
                        <Sparkles size={12} />
                        GrovIT Solutions — Pricing
                    </div>
                    <h1 className="text-4xl lg:text-6xl font-extrabold text-slate-900 mb-6 tracking-tight leading-[1.1]">
                        Scale Your Business with{' '}
                        <span className="relative inline-block">
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0076c0] via-[#3b5bdb] to-[#4f46e5]">
                                GrovIT
                            </span>
                            <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 12" fill="none">
                                <path d="M2 9 Q75 2 150 9 Q225 16 298 9" stroke="url(#uGrad)" strokeWidth="3" strokeLinecap="round" />
                                <defs>
                                    <linearGradient id="uGrad" x1="0" y1="0" x2="1" y2="0">
                                        <stop offset="0%" stopColor="#0076c0" />
                                        <stop offset="100%" stopColor="#4f46e5" />
                                    </linearGradient>
                                </defs>
                            </svg>
                        </span>
                    </h1>
                    <p className="text-lg text-slate-500 max-w-2xl mx-auto leading-relaxed">
                        Complete platform with WhatsApp automation, campaign management, catalogue operations,
                        review management, and booking tools — all in one place.
                    </p>
                </div>
            </section>

            {/* ── Pricing Section ──────────────────────────────────────────── */}
            <section className="pb-8 relative">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                    {/* Billing toggle */}
                    <div className="flex items-center justify-center gap-4 mb-12">
                        <span className={`text-sm font-bold ${billingCycle === 'MONTHLY' ? 'text-slate-900' : 'text-slate-400'}`}>
                            Monthly
                        </span>
                        <button
                            onClick={() => setBillingCycle(b => b === 'MONTHLY' ? 'YEARLY' : 'MONTHLY')}
                            className={`relative w-14 h-7 rounded-full transition-colors duration-300 ${billingCycle === 'YEARLY' ? 'bg-[#0076c0]' : 'bg-slate-200'}`}
                        >
                            <div className={`absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow transition-transform duration-300 ${billingCycle === 'YEARLY' ? 'translate-x-7' : 'translate-x-0'}`} />
                        </button>
                        <div className="flex items-center gap-2">
                            <span className={`text-sm font-bold ${billingCycle === 'YEARLY' ? 'text-slate-900' : 'text-slate-400'}`}>
                                Yearly
                            </span>
                            <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full transition-all ${billingCycle === 'YEARLY' ? 'bg-blue-100 text-[#0076c0]' : 'bg-slate-100 text-slate-400'}`}>
                                Save 20%
                            </span>
                        </div>
                    </div>

                    {/* Cards grid */}
                                        <div className="grid lg:grid-cols-3 gap-4 items-stretch mb-8">
                        {loading ? (
                            <>
                                {/* Render 3 Shimmer Cards for main tiers */}
                                {[1, 2, 3].map((item) => (
                                    <div key={item} className="bg-white rounded-3xl p-6 md:p-8 border-2 border-slate-100 shadow-xl relative overflow-hidden h-full flex flex-col">
                                        {/* Shimmer overlay */}
                                        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-slate-100/50 to-transparent z-10" />
                                        
                                        <div className="flex items-center gap-3 mb-6">
                                            <div className="w-12 h-12 bg-slate-200 rounded-2xl animate-pulse" />
                                            <div className="w-24 h-6 bg-slate-200 rounded-md animate-pulse" />
                                        </div>
                                        
                                        <div className="space-y-3 mb-8">
                                            <div className="w-full h-4 bg-slate-200 rounded-md animate-pulse" />
                                            <div className="w-3/4 h-4 bg-slate-200 rounded-md animate-pulse" />
                                        </div>
                                        
                                        <div className="mb-8">
                                            <div className="w-32 h-10 bg-slate-200 rounded-md animate-pulse" />
                                        </div>
                                        
                                        <div className="w-full h-12 bg-slate-200 rounded-xl mb-8 animate-pulse" />
                                        
                                        <div className="space-y-4 flex-1">
                                            <div className="w-full h-6 bg-slate-200 rounded-md animate-pulse mb-6" />
                                            {[1, 2, 3, 4, 5].map((line) => (
                                                <div key={line} className="flex gap-3 items-center">
                                                    <div className="w-5 h-5 bg-slate-200 rounded-full shrink-0 animate-pulse" />
                                                    <div className="w-full h-4 bg-slate-200 rounded-md animate-pulse" />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </>
                        ) : plans.length === 0 ? (
                            <div className="col-span-full py-20 text-center bg-white rounded-3xl border-2 border-dashed border-slate-200">
                                <p className="text-slate-400 font-medium">No plans available at the moment.</p>
                            </div>
                        ) : (
                            <>
                                {plans.filter(p => !p.title.toLowerCase().includes('enterprise')).map((plan, i) => {
                                    const cfg = TIER_CONFIG[i] ?? TIER_CONFIG[0];
                                    const TierIcon = cfg.icon;
                                    const isGradient = cfg.isGradient;
                                    const isYearly = billingCycle === 'YEARLY';
                                    const monthlyTotal = plan.monthlyRawPrice ? plan.monthlyRawPrice * 12 : null;
                                    const yearlySaving = isYearly && monthlyTotal
                                        ? Math.round(monthlyTotal - plan.rawPrice)
                                        : null;

                                    return (
                                        <div
                                            key={i}
                                            onClick={scrollToTable}
                                            className={`relative rounded-3xl flex flex-col overflow-hidden transition-all duration-300 cursor-pointer
                                                ${isGradient
                                                    ? `bg-gradient-to-b ${cfg.accentFrom} ${cfg.accentTo} shadow-2xl shadow-blue-400/30 z-10`
                                                    : 'bg-white border border-slate-200/80 shadow-md hover:shadow-xl hover:-translate-y-1'
                                                }`}
                                        >
                                            {!isGradient && (
                                                <div className={`h-1 w-full bg-gradient-to-r ${cfg.accentFrom} ${cfg.accentTo}`} />
                                            )}

                                            <div className="p-4 flex flex-col">
                                                {/* Icon + Badge row */}
                                                <div className="flex items-center justify-between mb-3">
                                                    <div className={`w-7 h-7 rounded-xl flex items-center justify-center ${cfg.iconBg}`}>
                                                        <TierIcon size={14} className={cfg.iconColor} />
                                                    </div>
                                                    <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full ${cfg.badgeBg} ${cfg.badgeText}`}>
                                                        {cfg.tag}
                                                    </span>
                                                </div>

                                                {/* Title + Subtitle */}
                                                <h3 className={`text-xl font-extrabold mb-1 ${isGradient ? 'text-white' : 'text-slate-900'}`}>
                                                    {plan.title}
                                                </h3>
                                                <p className={`text-xs mb-3 leading-relaxed ${isGradient ? 'text-blue-200' : 'text-slate-400'}`}>
                                                    {plan.subtitle}
                                                </p>

                                                {/* Price */}
                                                <div className="mb-3">
                                                    <div className="flex items-baseline gap-1">
                                                        <span className={`text-3xl font-black tracking-tight ${isGradient ? 'text-white' : 'text-slate-900'}`}>
                                                            {plan.price}
                                                        </span>
                                                        <span className={`text-sm font-medium ${isGradient ? 'text-blue-300' : 'text-slate-400'}`}>
                                                            {plan.period}
                                                        </span>
                                                    </div>

                                                    {isYearly && plan.monthlyRawPrice && (
                                                        <div className="mt-2 flex flex-wrap items-center gap-2">
                                                            <span className={`text-xs ${isGradient ? 'text-blue-300' : 'text-slate-400'}`}>
                                                                {fmt(Math.round(plan.rawPrice / 12))}/mo
                                                            </span>
                                                            {yearlySaving > 0 && (
                                                                <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${isGradient ? 'bg-emerald-400/20 text-emerald-300' : 'bg-emerald-100 text-emerald-600'}`}>
                                                                    Save {fmt(yearlySaving)}/yr
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                    {!isYearly && plan.monthlyRawPrice && (
                                                        <p className={`text-[11px] mt-1.5 ${isGradient ? 'text-blue-300' : 'text-slate-400'}`}>
                                                            or {fmt(Math.round(plan.rawPrice * 12 * 0.8))}/yr with annual plan
                                                        </p>
                                                    )}
                                                </div>

                                                {/* CTA Button — placed right after price */}
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handlePlanSelect(plan);
                                                    }}
                                                    className={`w-full py-2 rounded-xl text-xs font-bold transition-all duration-200 flex items-center justify-center gap-2 group mb-3
                                                        ${isGradient
                                                            ? 'bg-white text-[#1a3a8f] hover:bg-blue-50 shadow-lg'
                                                            : i === 2
                                                                ? 'bg-gradient-to-r from-[#4f46e5] to-[#0076c0] text-white hover:opacity-90 shadow-md shadow-indigo-200'
                                                                : 'bg-white border-2 border-blue-100 text-[#0076c0] hover:border-[#0076c0] hover:bg-blue-50'
                                                        }`}
                                                >
                                                    {plan.buttonText}
                                                    <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
                                                </button>

                                                {/* Inherited badge */}
                                                {i > 0 && (
                                                    <InheritedAccordion
                                                        prevTitle={plans[i - 1]?.title}
                                                        isGradient={isGradient}
                                                    />
                                                )}

                                                {/* New features based on API Data */}
                                                <div className="mt-2">
                                                    {(() => {
                                                        // Group by display_category or module_name
                                                        const grouped = new Map();
                                                        plan.newFeatures.forEach(f => {
                                                            const catName = f.display_category || f.display_group || f.module_name || 'Features';
                                                            if (!grouped.has(catName)) {
                                                                grouped.set(catName, {
                                                                    name: catName,
                                                                    icon: ICON_MAP[catName.toUpperCase()] || Sparkles,
                                                                    features: new Set()
                                                                });
                                                            }
                                                            grouped.get(catName).features.add(f.feature_name);
                                                        });
                                                        
                                                        return Array.from(grouped.values()).map((bundle, idx) => (
                                                            <FeatureAccordion
                                                                key={idx}
                                                                bundle={{...bundle, features: Array.from(bundle.features)}}
                                                                isGradient={isGradient}
                                                                checkColor={cfg.checkColor}
                                                            />
                                                        ));
                                                    })()}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </>
                        )}
                    </div>

                    {/* Enterprise Card (Full Width) */}
                    {!loading && plans.length > 0 && (
                        <div 
                            onClick={scrollToTable}
                            className="relative w-full bg-white rounded-3xl flex flex-col md:flex-row items-center overflow-hidden border border-slate-200/80 shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer"
                        >
                            {/* Top/Left gradient bar */}
                            <div className="h-2 md:h-full md:w-2 bg-gradient-to-b from-slate-400 to-slate-600 self-stretch" />

                            <div className="p-8 md:p-10 flex flex-col md:flex-row w-full gap-8 md:gap-12 items-center md:items-start justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
                                            <Building2 size={24} className="text-slate-500" />
                                        </div>
                                        <div>
                                            <h3 className="text-3xl font-extrabold text-slate-900 mb-1">Enterprise</h3>
                                            <p className="text-sm text-slate-500 leading-relaxed max-w-xl mb-6">
                                                For established businesses and franchises needing custom workflows, full control, and dedicated onboarding support.
                                            </p>
                                            
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
                                                {[
                                                    'Unlimited AI Agents',
                                                    'Complete Framework Library',
                                                    'Full Marketing Suite',
                                                    'Dedicated Account Manager',
                                                    'Whitelabel Options',
                                                    'API Integration'
                                                ].map((feature, i) => (
                                                    <div key={i} className="flex items-center gap-2">
                                                        <div className="mt-0.5 w-4 h-4 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                                                            <Check size={10} strokeWidth={3} />
                                                        </div>
                                                        <span className="text-sm text-slate-700 font-medium">{feature}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex-1 md:text-right w-full md:w-auto mt-6 md:mt-0">
                                    <div className="mb-6 md:mb-4">
                                        <span className="text-4xl font-black tracking-tight text-slate-900">Custom</span>
                                    </div>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            navigate('/contact');
                                        }}
                                        className="w-full md:w-auto py-3 px-8 rounded-2xl text-sm font-bold bg-slate-900 text-white hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center gap-2 group md:ml-auto"
                                    >
                                        Talk to our team
                                        <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Enterprise Shimmer Card (Full Width) */}
                    {loading && (
                        <div className="relative w-full bg-white rounded-3xl flex flex-col md:flex-row items-center overflow-hidden border border-slate-200/80 shadow-md">
                            {/* Shimmer overlay */}
                            <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-slate-100/50 to-transparent z-10" />
                            
                            <div className="h-2 md:h-full md:w-2 bg-slate-200 self-stretch animate-pulse" />

                            <div className="p-8 md:p-10 flex flex-col md:flex-row w-full gap-8 md:gap-12 items-center md:items-start justify-between">
                                <div className="flex-1 w-full">
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className="w-12 h-12 rounded-2xl bg-slate-200 animate-pulse" />
                                        <div className="w-32 h-8 bg-slate-200 rounded-md animate-pulse" />
                                    </div>
                                    <div className="w-3/4 h-4 bg-slate-200 rounded-md mb-6 animate-pulse" />
                                    
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
                                        {[1, 2, 3, 4, 5, 6].map((item) => (
                                            <div key={item} className="flex items-center gap-2">
                                                <div className="w-4 h-4 rounded-full bg-slate-200 animate-pulse shrink-0" />
                                                <div className="w-32 h-4 bg-slate-200 rounded-md animate-pulse" />
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex-1 md:text-right w-full md:w-auto mt-6 md:mt-0">
                                    <div className="mb-6 md:mb-4 flex md:justify-end">
                                        <div className="w-24 h-10 bg-slate-200 rounded-md animate-pulse" />
                                    </div>
                                    <div className="w-full md:w-40 h-12 bg-slate-200 rounded-2xl animate-pulse md:ml-auto" />
                                </div>
                            </div>
                        </div>
                    )}


                    {/* Trust strip */}
                    <div className="mt-10 flex flex-wrap items-center justify-center gap-6 sm:gap-8 text-slate-400 text-xs font-semibold uppercase tracking-widest">
                        {['No setup fees', 'Cancel anytime', 'Data encrypted', '24/7 support'].map((t, i) => (
                            <div key={i} className="flex items-center gap-2">
                                <CheckCircle size={13} className="text-[#0076c0]" />
                                {t}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── Feature Comparison Section ───────────────────────────────────────── */}
            <div id="comparison-table" className="pt-16 pb-20 bg-slate-50/50 border-t border-slate-100">
                <div className="text-center mb-16 px-4">
                    <div className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-blue-50 border border-blue-100 mb-6">
                        <Sparkles className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-bold tracking-wide text-blue-700 uppercase">
                            Deep Dive
                        </span>
                    </div>
                    
                    <h2 className="text-4xl md:text-5xl font-black text-slate-900 mb-6 tracking-tight flex items-center justify-center gap-3">
                        <span className="text-4xl sm:text-5xl lg:text-[54px] animate-[spin_6s_linear_infinite] inline-block">
                            ⭐
                        </span>
                        Comprehensive Feature Matrix
                    </h2>
                    <p className="text-xl text-slate-500 max-w-2xl mx-auto leading-relaxed">
                        Missing a capability in your chosen plan? No worries—you can always grab individual features as add-ons later whenever your business needs them.
                    </p>
                </div>
                
                <VisualComparisonTable onPlanSelect={handlePlanSelect} stickyTop={headerHeight} />
            </div>

            {/* ── FAQ ──────────────────────────────────────────────────────── */}
            <section className="pt-10 pb-24 bg-white">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-14">
                        <span className="text-[#0076c0] font-bold uppercase tracking-widest text-xs mb-3 block">FAQ</span>
                        <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
                            Frequently Asked Questions
                        </h2>
                    </div>
                    <div className="grid md:grid-cols-2 gap-5">
                        {[
                            { q: 'Can I upgrade my plan later?', a: 'Yes, upgrade anytime. All your data will be preserved seamlessly.' },
                            { q: 'Do you provide training?', a: 'Yes! Comprehensive training sessions and documentation included.' },
                            { q: 'How accurate are the AI tools?', a: 'Our AI achieves 95%+ accuracy trained on real business feedback.' },
                            { q: 'Can I customize the AI?', a: 'Train AI agents with your specific workflow approach and style.' },
                            { q: "What's included in support?", a: 'Setup assistance, template creation, and ongoing marketing support.' },
                            { q: 'Is my data secure?', a: 'Enterprise-grade security with end-to-end encryption for all data.' },
                        ].map((faq, i) => (
                            <div key={i} className="group bg-slate-50 hover:bg-blue-50/60 p-6 rounded-2xl border border-slate-100 hover:border-blue-200 transition-all duration-200">
                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5 w-5 h-5 rounded-full bg-blue-100 text-[#0076c0] flex items-center justify-center shrink-0">
                                        <Check size={11} strokeWidth={3} />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900 mb-1.5 text-sm">{faq.q}</h4>
                                        <p className="text-slate-500 text-sm leading-relaxed">{faq.a}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── CTA Footer ───────────────────────────────────────────────── */}
            <CTAFooterSection />

            <CheckoutModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                plan={selectedPlan}
                allPlans={allFormattedPlans}
                onSelectPlan={setSelectedPlan}
            />
        </div>
    );
};

export default PricingPage2;
