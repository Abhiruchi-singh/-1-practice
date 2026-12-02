import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { Check, Minus, Info, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import subscriptionService from '../../services/subscriptionService';

export const TABLE_DATA = [
    {
        feature: 'CRM',
        subFeatures: [
            { name: 'Smart Lead Search & Discovery', info: 'Discover new contacts by filtering based on location, radius, and business type' },
            { name: 'Contact Management & Chat', info: 'Manage your client directory and communicate via direct chat' }
        ]
    },
    {
        feature: 'WHATSAPP',
        subFeatures: [
            { name: 'Campaigns & Analytics', info: 'Launch targeted campaigns and track message delivery in real-time' },
            { name: 'Template Management', info: 'Build reusable message templates with custom footer options' },
            { name: 'Intelligent Bot Automation', info: 'Deploy 24/7 automated WhatsApp bots to handle customer inquiries, FAQs, and instant replies' },
            { name: 'Branding & Tools', info: 'Custom QR codes and review card watermarks for brand visibility' }
        ]
    },
    {
        feature: 'INSTAGRAM',
        subFeatures: [
            { name: 'DM, Comment & Story Automations', info: 'Automatically trigger personalized replies and direct messages for Posts, Reels, and Story mentions' },
            { name: 'Content & Ads Sync', info: 'Manage your social posts and integrate Click-to-WhatsApp ads' }
        ]
    },
    {
        feature: 'SMS & EMAIL',
        subFeatures: [
            { name: 'Campaigns & Logs', info: 'Create, schedule, and track the delivery of your marketing campaigns' },
            { name: 'Template Builder', info: 'Design and save reusable templates for faster outreach' }
        ]
    },
    {
        feature: 'ANALYTICS',
        subFeatures: [
            { name: 'Advanced Analytics & Reporting', info: 'Gain deep, actionable insights into campaign performance, booking trends, and overall business growth' }
        ]
    },
    {
        feature: 'BOOKINGS',
        subFeatures: [
            { name: 'Calendar & Slot Management', info: 'Complete control over your availability and time slots' },
            { name: 'Live Sessions & Meetings', info: 'Seamlessly create sessions and auto-generate meeting links' },
            { name: 'Booking Dashboard', info: 'Centralized overview of all your appointments and active bookings' }
        ]
    },
    {
        feature: 'CATALOGUE',
        subFeatures: [
            { name: 'Interactive Catalogue Builder', info: 'Design, customize, and manage beautiful product or service catalogues to showcase your offerings' }
        ]
    },
    {
        feature: 'REVIEWS & REPUTATION',
        subFeatures: [
            { name: 'Review Dashboard & Management', info: 'A centralized hub to monitor, track, and respond to all your customer feedback' },
            { name: 'Automated Review Requests', info: 'Seamlessly trigger automated feedback requests post-service to build your online reputation' },
            { name: 'Review Sharing', info: 'Easily broadcast positive customer reviews across your social channels to build trust' }
        ]
    },
    {
        feature: 'CONTENT STUDIO',
        subFeatures: [
            { name: 'Content Dashboard & Library', info: 'Organize, store, and manage all your digital assets and media in one secure hub' },
            { name: 'Rich Content Editor', info: 'Built-in design tools to create, tweak, and perfect your marketing materials' },
            { name: 'Content Distribution', info: 'Deploy and distribute your approved content across multiple channels with a single click' }
        ]
    },
    {
        feature: 'INFLUENCER',
        subFeatures: [
            { name: 'Referral Management', info: 'Generate and track unique referral codes for your influencer partners' }
        ]
    },
    {
        feature: 'MULTILINGUAL',
        subFeatures: [
            { name: 'Language Support', info: 'Hindi, Portuguese, Spanish' }
        ]
    }
];

const PLAN_COLUMNS = [
    { id: 'basic', name: 'Basic' },
    { id: 'premium', name: 'Premium' },
    { id: 'advanced', name: 'Advanced' },
    { id: 'enterprise', name: 'Enterprise' }
];

// Helper to generate a stable but pseudo-random boolean based on strings
export const getRandomStatus = (str1, str2) => {
    if (str1 === 'INSTAGRAM' && str2.endsWith('basic')) return false;
    const hash = (str1 + str2).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return hash % 3 !== 0; // Roughly 66% true
};

const Tooltip = ({ content, children }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0 });
    const triggerRef = useRef(null);

    useEffect(() => {
        if (isVisible && triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            setCoords({
                left: rect.left + rect.width / 2,
                top: rect.top - 8 // 8px spacing above the trigger
            });
        }
    }, [isVisible]);

    return (
        <div 
            className="inline-flex items-center cursor-pointer"
            ref={triggerRef}
            onMouseEnter={() => setIsVisible(true)}
            onMouseLeave={() => setIsVisible(false)}
            onClick={(e) => {
                e.stopPropagation();
                setIsVisible(!isVisible);
            }}
        >
            {children}
            {isVisible && content && createPortal(
                <div 
                    className="fixed z-[99999] pointer-events-none -translate-x-1/2 -translate-y-full"
                    style={{ left: coords.left, top: coords.top }}
                >
                    <motion.div 
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 5 }}
                        transition={{ duration: 0.15 }}
                        className="w-48 p-2 bg-slate-900 text-white text-[11px] md:text-xs rounded-lg shadow-2xl text-center border border-slate-700"
                    >
                        {content}
                        <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-[1px] border-[6px] border-transparent border-t-slate-900" />
                    </motion.div>
                </div>,
                document.body
            )}
        </div>
    );
};

const FeatureGroup = React.memo(({ data, defaultOpen = false, planLookup = {} }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <div className="border-b border-slate-200 last:border-0">
            {/* Group Header - Square Layout Style */}
            <div 
                className="flex items-stretch cursor-pointer hover:bg-slate-50 transition-colors bg-white border-b border-slate-100 group"
                onClick={() => setIsOpen(!isOpen)}
            >
                <div className="flex-1 md:flex-none md:flex-[1.5] md:min-w-[280px] px-4 md:px-6 py-4 md:py-5 font-extrabold text-slate-900 text-[13px] sm:text-[14px] md:text-[15px] tracking-tight bg-white md:sticky md:left-0 z-20 flex items-center md:shadow-[1px_0_0_0_rgba(0,0,0,0.04)] group-hover:bg-slate-50 transition-colors">
                    {data.feature}
                </div>
                <div className="hidden md:flex md:flex-[2] md:min-w-[500px] justify-end items-center px-4 md:px-6 py-4 md:py-5">
                    <div className="text-slate-900 md:sticky md:right-4 z-20 bg-white/0">
                        <ChevronDown 
                            size={22} 
                            strokeWidth={2.5} 
                            className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                        />
                    </div>
                </div>
                {/* Mobile icon */}
                <div className="md:hidden flex items-center pr-4 text-slate-900 bg-white">
                    <ChevronDown 
                        size={18} 
                        strokeWidth={2.5} 
                        className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                    />
                </div>
            </div>

            {/* Sub Features */}
            <AnimatePresence initial={false}>
                {isOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        className="overflow-hidden bg-slate-50/30"
                    >
                        {data.subFeatures.map((sub, idx) => (
                            <div key={idx} className="flex flex-col md:flex-row md:items-stretch border-t border-slate-100 hover:bg-white transition-colors">
                                {/* Feature Name Column */}
                                <div className="w-full md:w-auto md:flex-[1.5] md:min-w-[280px] p-3 md:p-4 pl-4 md:pl-6 text-[13px] sm:text-[14px] md:text-[15px] font-medium text-slate-800 flex items-center justify-start md:justify-between gap-2 border-b md:border-b-0 md:border-r border-slate-100 bg-slate-50/50 md:bg-white md:sticky md:left-0 md:z-10 hover:z-[60] md:shadow-[1px_0_0_0_rgba(0,0,0,0.04)]">
                                    <span>{sub.name}</span>
                                    {sub.info && (
                                        <Tooltip content={sub.info}>
                                            <Info size={14} className="text-slate-400 hover:text-[#0076c0] transition-colors cursor-help md:w-[15px] md:h-[15px]" />
                                        </Tooltip>
                                    )}
                                </div>
                                
                                {/* Plan Status Columns */}
                                <div className="w-full md:w-auto flex-1 md:flex-[2] grid grid-cols-4 md:min-w-[500px]">
                                    {PLAN_COLUMNS.map((plan, planIdx) => {
                                        const planKey = plan.id.toLowerCase();
                                        const planFeatures = planLookup[planKey] || new Set();
                                        const groupFeatures = sub.underlyingFeatures || new Set();
                                        
                                        let hasCount = 0;
                                        for (const gf of groupFeatures) {
                                            if (planFeatures.has(gf)) hasCount++;
                                        }

                                        let isAll = false;
                                        let isSome = false;
                                        if (groupFeatures.size > 0) {
                                            isAll = hasCount === groupFeatures.size;
                                            isSome = hasCount > 0 && hasCount < groupFeatures.size;
                                        }
                                        
                                        const isPopular = plan.id === 'premium';
                                        
                                        return (
                                            <div key={plan.id} className={`p-2 sm:p-3 md:p-4 flex items-center justify-center border-r border-slate-100 last:border-r-0 ${isPopular ? 'bg-[#3b5bdb]/5' : ''}`}>
                                                {isAll ? (
                                                    <span className="inline-flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 rounded-full bg-emerald-50 ring-1 ring-emerald-100">
                                                        <Check size={12} className="text-emerald-600 md:w-[14px] md:h-[14px]" strokeWidth={2.5} />
                                                    </span>
                                                ) : isSome ? (
                                                    <span className="inline-flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 rounded-full bg-amber-50 ring-1 ring-amber-200">
                                                        <Minus size={12} className="text-amber-500 md:w-[14px] md:h-[14px]" strokeWidth={2.5} />
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 rounded-full bg-slate-50 ring-1 ring-slate-100">
                                                        <Minus size={12} className="text-slate-300 md:w-[14px] md:h-[14px]" strokeWidth={2.5} />
                                                    </span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
});

const VisualComparisonTable = ({ onPlanSelect, stickyTop = 116 }) => {
    const navigate = useNavigate();
    const [planLookup, setPlanLookup] = useState({});
    const [groupedData, setGroupedData] = useState([]);

    useEffect(() => {
        subscriptionService.getPlans().then(res => {
            if (res?.data) {
                const lookup = {};
                const categoryMap = new Map();
                
                res.data.forEach(item => {
                    if (!item.plan?.plan_name) return;
                    let planKey = item.plan.plan_name.replace('Monthly', '').replace('Yearly', '').trim().toLowerCase();
                    // Fix mismatch between API 'advance' and frontend 'advanced'
                    if (planKey === 'advance') planKey = 'advanced';
                    
                    if (!lookup[planKey]) lookup[planKey] = new Set();
                    
                    (item.modules || []).forEach(mod => {
                        (mod.features || []).forEach(f => {
                            if (f.feature_name) {
                                lookup[planKey].add(f.feature_name.trim().toLowerCase());
                            }
                            
                            // Build categories dynamically
                            if (f.display_category && f.display_group) {
                                if (!categoryMap.has(f.display_category)) {
                                    categoryMap.set(f.display_category, new Map());
                                }
                                const groupMap = categoryMap.get(f.display_category);
                                if (!groupMap.has(f.display_group)) {
                                    groupMap.set(f.display_group, {
                                        name: f.display_group,
                                        info: f.tooltip || '',
                                        underlyingFeatures: new Set(),
                                        order: f.display_order || 999
                                    });
                                }
                                groupMap.get(f.display_group).underlyingFeatures.add(f.feature_name.trim().toLowerCase());
                            }
                        });
                    });
                });
                
                // -- Enterprise-only categories: ensure they exist in categoryMap --
                // These modules are not assigned to any DB plan, so they won't
                // come from the API.  We inject fallback rows so they always
                // appear in the comparison table.
                const ENTERPRISE_ONLY_FALLBACKS = [
                    {
                        category: 'MULTILINGUAL',
                        groups: [
                            { name: 'Language Support', info: 'Hindi, Portuguese, Spanish', order: 170, features: ['hindi', 'portuguese', 'spanish'] }
                        ]
                    },
                    {
                        category: 'ANALYTICS',
                        groups: [
                            { name: 'Advanced Analytics & Reporting', info: 'Gain deep, actionable insights into campaign performance, booking trends, and overall business growth', order: 1, features: ['advanced analytics & reporting'] }
                        ]
                    }
                ];

                for (const fb of ENTERPRISE_ONLY_FALLBACKS) {
                    if (!categoryMap.has(fb.category)) {
                        categoryMap.set(fb.category, new Map());
                    }
                    const groupMap = categoryMap.get(fb.category);
                    for (const g of fb.groups) {
                        if (!groupMap.has(g.name)) {
                            groupMap.set(g.name, {
                                name: g.name,
                                info: g.info,
                                underlyingFeatures: new Set(g.features),
                                order: g.order
                            });
                        }
                    }
                }

                const ENTERPRISE_ONLY_CATEGORIES = ['MULTILINGUAL', 'ANALYTICS'];
                // -- Categories that should NOT appear for Basic plan --
                const NOT_BASIC_CATEGORIES = ['SMS & EMAIL'];

                // Collect all feature names belonging to enterprise-only categories
                const enterpriseOnlyFeatures = new Set();
                for (const cat of ENTERPRISE_ONLY_CATEGORIES) {
                    const groupMap = categoryMap.get(cat);
                    if (groupMap) {
                        for (const group of groupMap.values()) {
                            for (const f of group.underlyingFeatures) {
                                enterpriseOnlyFeatures.add(f);
                            }
                        }
                    }
                }

                // Collect all feature names belonging to not-basic categories
                const notBasicFeatures = new Set();
                for (const cat of NOT_BASIC_CATEGORIES) {
                    const groupMap = categoryMap.get(cat);
                    if (groupMap) {
                        for (const group of groupMap.values()) {
                            for (const f of group.underlyingFeatures) {
                                notBasicFeatures.add(f);
                            }
                        }
                    }
                }

                // Build enterprise lookup: everything from advanced + enterprise-only features
                const advancedFeatures = lookup['advanced'] || new Set();
                lookup['enterprise'] = new Set([...advancedFeatures, ...enterpriseOnlyFeatures]);

                // Remove enterprise-only features from basic, premium, advanced
                for (const planKey of ['basic', 'premium', 'advanced']) {
                    if (lookup[planKey]) {
                        for (const f of enterpriseOnlyFeatures) {
                            lookup[planKey].delete(f);
                        }
                    }
                }

                // Remove not-basic features from basic plan
                if (lookup['basic']) {
                    for (const f of notBasicFeatures) {
                        lookup['basic'].delete(f);
                    }
                }

                // Convert Map to array format and sort by display_order
                const dynamicTableData = Array.from(categoryMap.entries()).map(([catName, groupMap]) => {
                    const subFeatures = Array.from(groupMap.values()).sort((a, b) => a.order - b.order);
                    const minOrder = Math.min(...subFeatures.map(s => s.order));
                    return {
                        feature: catName,
                        subFeatures,
                        order: minOrder
                    };
                }).sort((a, b) => a.order - b.order);

                setPlanLookup(lookup);
                setGroupedData(dynamicTableData);
            }
        }).catch(console.error);
    }, []);
    
    return (
        <div className="max-w-6xl mx-auto px-0 sm:px-6 lg:px-8">
            <div className="bg-white sm:rounded-2xl md:rounded-3xl shadow-sm border-y sm:border border-slate-200">
                <div className="md:min-w-[800px] w-full">
                    {/* Header Row - Sticky below Navbar + SubNavStrip */}
                    <div 
                        className="flex items-stretch border-b-2 border-slate-200 bg-white/60 backdrop-blur-md sticky z-30 transition-all duration-300"
                        style={{ top: `${stickyTop}px` }}
                    >
                        <div 
                            className="hidden md:flex flex-[1.5] min-w-[280px] p-4 font-extrabold text-slate-900 sticky left-0 bg-white/60 backdrop-blur-md z-40 flex-col justify-end shadow-[1px_0_0_0_rgba(0,0,0,0.04)]"
                        >
                            <span className="text-xl">Features Overview</span>
                            <span className="text-[10px] text-slate-500 font-medium mt-1">Anything that isn't included can be purchased later as an add-on.</span>
                        </div>
                        <div className="w-full md:w-auto flex-1 md:flex-[2] grid grid-cols-4 md:min-w-[500px]">
                            {PLAN_COLUMNS.map((plan) => {
                                const isPopular = plan.id === 'premium';
                                const isEnterprise = plan.id === 'enterprise';
                                return (
                                    <div key={plan.id} className={`p-2 pb-2 md:p-3 md:pb-3 text-center border-r border-slate-100 last:border-r-0 relative flex flex-col items-center justify-end ${isPopular ? 'bg-blue-50/50' : ''}`}>
                                        {isPopular && (
                                            <div className="absolute top-0 inset-x-0 h-1 bg-[#3b5bdb]" />
                                        )}
                                        {isPopular && (
                                            <span className="absolute top-1 bg-gradient-to-r from-[#3b5bdb] to-[#1a3a8f] text-white text-[8px] md:text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full shadow-md shadow-blue-900/20 whitespace-nowrap">
                                                Most Popular
                                            </span>
                                        )}
                                        <h3 className="text-[11px] sm:text-sm md:text-[15px] font-bold text-slate-900 mt-4 md:mt-5 truncate w-full">{plan.name}</h3>
                                        <button
                                            onClick={() => {
                                                if (isEnterprise) {
                                                    navigate('/contact');
                                                } else if (onPlanSelect) {
                                                    onPlanSelect(plan.name);
                                                } else {
                                                    navigate('/pricing');
                                                }
                                            }}
                                            className={`mt-1.5 md:mt-2 px-2 py-1 md:px-3 md:py-1.5 rounded-lg text-[9px] sm:text-[10px] md:text-xs font-bold transition-all w-full max-w-[120px] mx-auto
                                                ${isPopular
                                                    ? 'bg-gradient-to-r from-[#4f46e5] to-[#0076c0] text-white hover:opacity-90 shadow-sm shadow-blue-200'
                                                    : isEnterprise
                                                        ? 'bg-slate-900 text-white hover:bg-slate-800 shadow-sm'
                                                        : 'bg-white border border-blue-100 text-[#0076c0] hover:bg-blue-50'
                                                }`}
                                        >
                                            {isEnterprise ? 'Contact Sales' : 'Select Plan'}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Table Body */}
                    <div className="bg-white">
                        {groupedData.length > 0 ? groupedData.map((group, idx) => (
                            <FeatureGroup key={idx} data={group} defaultOpen={true} planLookup={planLookup} />
                        )) : (
                            <div className="p-8 text-center text-slate-500">Loading features...</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VisualComparisonTable;
