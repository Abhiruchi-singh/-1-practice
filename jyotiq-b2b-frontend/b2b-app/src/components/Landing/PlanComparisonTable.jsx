import React, { useMemo, useState, useEffect, useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

import { Check, ArrowRight, Sparkles, Minus, ChevronDown, Layers } from 'lucide-react';
import { getPlanMatrix } from '../../services/pricingService.js';

const fmt = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

function isIncludedFlag(value) {
    return String(value ?? '').toUpperCase() === 'Y';
}

function getBillingCycleFromPlanName(planName = '') {
    const name = String(planName).toUpperCase();
    if (name.includes('YEARLY')) return 'YEARLY';
    if (name.includes('MONTHLY')) return 'MONTHLY';
    return null;
}

function getPlanTitleFromName(planName = '') {
    return String(planName)
        .replace(/\s*Monthly\s*/i, ' ')
        .replace(/\s*Yearly\s*/i, ' ')
        .trim();
}

function buildApiPlanLookup(apiPlans = []) {
    const lookup = new Map();
    apiPlans.forEach((item) => {
        const plan = item?.plan;
        if (!plan?.id) return;
        lookup.set(Number(plan.id), {
            basePrice: Number.parseFloat(plan.base_price),
            description: plan.description || '',
        });
    });
    return lookup;
}

/**
 * Unique plans from plan-matrix feature.plans[], filtered by billing cycle.
 * Order follows plan_id ascending (Basic → Premium → Advance).
 */
function extractPlanColumns(planMatrix, billingCycle, apiPlans, pricingByPlanId) {
    const planMap = new Map();
    const modules = Array.isArray(planMatrix?.modules) ? planMatrix.modules : [];

    modules.forEach((mod) => {
        (mod.features || []).forEach((feature) => {
            (feature.plans || []).forEach((plan) => {
                const planId = Number(plan.plan_id ?? plan.planId);
                if (!Number.isFinite(planId) || planMap.has(planId)) return;

                const planName = plan.plan_name || plan.planName || '';
                const cycle = getBillingCycleFromPlanName(planName);
                if (!cycle) return;

                planMap.set(planId, {
                    planId,
                    planName,
                    billingCycle: cycle,
                    title: getPlanTitleFromName(planName),
                });
            });
        });
    });

    const apiLookup = buildApiPlanLookup(apiPlans);

    return Array.from(planMap.values())
        .filter((plan) => plan.billingCycle === billingCycle)
        .sort((a, b) => a.planId - b.planId)
        .map((plan) => {
            const fromApi = apiLookup.get(plan.planId);
            const pricing = pricingByPlanId?.get(plan.planId) ?? null;
            const pricedFromPricing = Number.parseFloat(
                pricing?.total_amount ??
                    pricing?.totalAmount ??
                    pricing?.base_amount ??
                    pricing?.baseAmount,
            );
            const priced = Number.isFinite(pricedFromPricing)
                ? pricedFromPricing
                : fromApi?.basePrice;

            return {
                ...plan,
                basePrice: Number.isFinite(priced) ? priced : null,
                description: fromApi?.description || '',
                pricing,
            };
        });
}

/**
 * Map every module (including features: null) into compare sections.
 */
function buildSectionsFromPlanMatrix(planMatrix) {
    const modules = Array.isArray(planMatrix?.modules) ? planMatrix.modules : [];

    return modules.map((mod) => {
        const moduleCode = mod.module_code || mod.moduleCode;
        const moduleName = mod.module_name || mod.moduleName;
        const features = Array.isArray(mod.features) ? mod.features : [];

        if (features.length === 0) {
            return {
                name: moduleName,
                moduleCode,
                description: mod.description || '',
                addonPrice: mod.addon_price ?? mod.addonPrice ?? null,
                rows: [
                    {
                        key: `${moduleCode}_access`,
                        name: `${moduleName} Access`,
                        type: 'module',
                        moduleCode,
                        description: mod.description || '',
                        addonPrice: mod.addon_price ?? mod.addonPrice ?? null,
                        inclusionByPlanId: {},
                    },
                ],
            };
        }

        const rows = features.map((feature) => {
            const inclusionByPlanId = {};
            (feature.plans || []).forEach((plan) => {
                const planId = Number(plan.plan_id ?? plan.planId);
                if (!Number.isFinite(planId)) return;
                inclusionByPlanId[planId] = isIncludedFlag(
                    plan.feature_included ?? plan.featureIncluded,
                );
            });

            return {
                key: feature.feature_code || feature.featureCode,
                name: feature.feature_name || feature.featureName,
                type: 'feature',
                moduleCode,
                description: feature.description || '',
                addonPrice: feature.addon_price ?? feature.addonPrice ?? null,
                inclusionByPlanId,
            };
        });

        return {
            name: moduleName,
            moduleCode,
            description: mod.description || '',
            addonPrice: mod.addon_price ?? mod.addonPrice ?? null,
            rows,
        };
    });
}

function buildComparisonMatrix(planMatrix, billingCycle, apiPlans, pricingByPlanId) {
    const planColumns = extractPlanColumns(
        planMatrix,
        billingCycle,
        apiPlans,
        pricingByPlanId,
    );
    const sections = buildSectionsFromPlanMatrix(planMatrix);
    return { planColumns, sections };
}

function rowIsIncluded(planColumn, row) {
    if (!planColumn || !row?.inclusionByPlanId) return false;
    const planId = Number(planColumn.planId);
    if (!Number.isFinite(planId)) return false;
    return Boolean(row.inclusionByPlanId[planId]);
}

const StatusBadge = ({ included, size = 'md' }) => {
    const dim = size === 'sm' ? 'w-6 h-6' : 'w-7 h-7';
    const iconSize = size === 'sm' ? 13 : 15;

    if (included) {
        return (
            <span className={`inline-flex items-center justify-center ${dim} rounded-full bg-emerald-50 ring-1 ring-emerald-100 shrink-0`}>
                <Check size={iconSize} strokeWidth={2.5} className="text-emerald-600" />
            </span>
        );
    }
    return (
        <span className={`inline-flex items-center justify-center ${dim} rounded-full bg-slate-50 ring-1 ring-slate-100 shrink-0`}>
            <Minus size={iconSize - 1} strokeWidth={2} className="text-slate-300" />
        </span>
    );
};

const MobileStatusRow = ({ label, included }) => (
    <div className="flex items-center justify-between gap-3 py-3 border-b border-slate-100 last:border-b-0">
        <span className="text-sm text-slate-700 leading-snug">{label}</span>
        <div className="flex items-center gap-2 shrink-0">
            <StatusBadge included={included} size="sm" />
            <span className={`text-xs font-semibold ${included ? 'text-emerald-600' : 'text-slate-400'}`}>
                {included ? 'Included' : 'Not included'}
            </span>
        </div>
    </div>
);



const MobileComparisonView = ({
    planColumns,
    sections,
    formatPlanForSelect,
    onSelectPlan,
    onContactSales,
}) => {
    const [selectedIdx, setSelectedIdx] = useState(0);
    const [expandedSections, setExpandedSections] = useState(() => new Set());

    const isEnterprise = selectedIdx === planColumns.length;
    const activePlan = isEnterprise ? null : planColumns[selectedIdx];
    const isFeatured = selectedIdx === 1 || (planColumns.length === 1 && selectedIdx === 0);

    useEffect(() => {
        setExpandedSections(new Set(sections.map((s) => s.moduleCode)));
    }, [sections, selectedIdx]);

    useEffect(() => {
        if (selectedIdx > planColumns.length) setSelectedIdx(0);
    }, [planColumns.length, selectedIdx]);

    const toggleSection = (code) => {
        setExpandedSections((prev) => {
            const next = new Set(prev);
            if (next.has(code)) next.delete(code);
            else next.add(code);
            return next;
        });
    };

    const selectedTitle = isEnterprise ? 'Enterprise' : activePlan?.title;
    const selectedPrice =
        !isEnterprise && activePlan?.basePrice != null
            ? {
                  amount: fmt(activePlan.basePrice),
                  period: activePlan.billingCycle === 'MONTHLY' ? 'mo' : 'yr',
              }
            : null;

    return (
        <div className="lg:hidden relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
                    Select a plan to compare
                </p>
                <div className="grid grid-cols-2 gap-2">
                    {planColumns.map((planColumn, idx) => {
                        const isActive = selectedIdx === idx;

                        return (
                            <button
                                key={planColumn.planId}
                                type="button"
                                onClick={() => setSelectedIdx(idx)}
                                className={`px-3 py-2.5 rounded-xl text-center transition-all duration-200 border
                                    ${isActive
                                        ? 'bg-white border-[#0076c0] ring-2 ring-[#0076c0]/20 text-slate-900'
                                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                                    }`}
                            >
                                <span className="text-sm font-bold leading-none">{planColumn.title}</span>
                            </button>
                        );
                    })}
                    <button
                        type="button"
                        onClick={() => setSelectedIdx(planColumns.length)}
                        className={`px-3 py-2.5 rounded-xl text-center transition-all duration-200 border
                            ${isEnterprise
                                ? 'bg-white border-slate-500 ring-2 ring-slate-300/40 text-slate-900'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                            }`}
                    >
                        <span className="text-sm font-bold leading-none">Enterprise</span>
                    </button>
                </div>
            </div>

            <div className={`px-4 py-5 border-b border-slate-100 ${isFeatured && !isEnterprise ? 'bg-gradient-to-r from-[#3b5bdb]/10 to-white' : 'bg-white'}`}>
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h3 className="text-lg font-extrabold text-slate-900">{selectedTitle}</h3>
                        {selectedPrice ? (
                            <div className="flex items-baseline gap-1 mt-1">
                                <span className="text-2xl font-black text-slate-900">{selectedPrice.amount}</span>
                                <span className="text-sm text-slate-400 font-medium">/{selectedPrice.period}</span>
                            </div>
                        ) : (
                            <p className="text-sm text-slate-500 mt-1">
                                {isEnterprise ? 'Tailored pricing for your team' : activePlan?.planName}
                            </p>
                        )}
                    </div>
                    {!isEnterprise && isFeatured && (
                        <span className="inline-flex items-center gap-1 bg-gradient-to-r from-[#3b5bdb] to-[#1a3a8f] text-white text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full shrink-0 shadow-sm whitespace-nowrap">
                            <Sparkles size={9} />
                            Popular
                        </span>
                    )}
                </div>
                <button
                    type="button"
                    onClick={() =>
                        isEnterprise
                            ? onContactSales()
                            : onSelectPlan(formatPlanForSelect(activePlan))
                    }
                    className={`w-full mt-4 py-3 rounded-2xl text-sm font-bold transition-all flex items-center justify-center gap-2 group
                        ${isEnterprise
                            ? 'bg-white border-2 border-slate-200 text-slate-700 hover:bg-slate-50'
                            : isFeatured
                              ? 'bg-gradient-to-r from-[#3b5bdb] to-[#1a3a8f] text-white hover:opacity-90 shadow-lg shadow-blue-400/30'
                              : 'bg-white border-2 border-blue-100 text-[#0076c0] hover:border-[#0076c0] hover:bg-blue-50'
                        }`}
                >
                    {isEnterprise ? 'Talk to sales' : 'Get started'}
                    <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
                </button>
            </div>

            <div className="flex items-center justify-center gap-5 px-4 py-3 bg-slate-50/80 border-b border-slate-100 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                    <StatusBadge included size="sm" />
                    Included
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <StatusBadge included={false} size="sm" />
                    Not included
                </span>
            </div>

            {sections.map((section) => {
                const isOpen = expandedSections.has(section.moduleCode);
                const includedCount = section.rows.filter((row) =>
                    isEnterprise ? true : rowIsIncluded(activePlan, row),
                ).length;

                return (
                    <div key={section.moduleCode} className="border-b border-slate-100 last:border-b-0">
                        <button
                            type="button"
                            onClick={() => toggleSection(section.moduleCode)}
                            className="w-full flex items-center justify-between gap-3 px-4 py-4 bg-white hover:bg-slate-50/80 transition-colors text-left"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-1 h-5 rounded-full bg-[#0076c0] shrink-0" />
                                <div className="min-w-0">
                                    <span className="block text-sm font-bold text-slate-900">{section.name}</span>
                                    <span className="block text-xs text-slate-400 mt-0.5">
                                        {includedCount} of {section.rows.length} included
                                    </span>
                                </div>
                            </div>
                            <ChevronDown
                                size={18}
                                className={`shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                            />
                        </button>

                        {isOpen && (
                            <div className="px-4 pb-2 bg-slate-50/40">
                                {section.rows.map((row) => {
                                    const included = isEnterprise || rowIsIncluded(activePlan, row);
                                    return (
                                        <MobileStatusRow
                                            key={row.key}
                                            label={row.name}
                                            included={included}
                                        />
                                    );
                                })}
                            </div>
                        )}
                    </div>
                );
            })}
            
            <p className="text-center text-xs text-slate-400 mt-4 pb-4 font-medium px-4">
                All plans include secure hosting, regular updates, and email support.
            </p>
        </div>
    );
};

const DesktopComparisonTable = ({
    planColumns,
    sections,
    formatPlanForSelect,
    onSelectPlan,
    onContactSales,
}) => {
    const targetRef = useRef(null);
    const trackRef = useRef(null);
    const boxRef = useRef(null);
    const allFeatures = useMemo(() => {
        return sections.flatMap(section => 
            section.rows.map(row => ({
                ...row,
                moduleName: section.name
            }))
        );
    }, [sections]);

    // SYNCHRONOUSLY calculate trackWidth based on number of columns to prevent jump
    const trackWidth = allFeatures.length * 160;
    const [viewportWidth, setViewportWidth] = useState(0);

    const { scrollYProgress } = useScroll({
        target: targetRef,
        offset: ["start 80px", "end end"],
    });

    useEffect(() => {
        const updateWidths = () => {
            if (boxRef.current) {
                // trackWidth is synchronous, we only need to measure the available viewport width
                setViewportWidth(boxRef.current.clientWidth - 280); 
            }
        };
        updateWidths();
        window.addEventListener('resize', updateWidths);
        return () => window.removeEventListener('resize', updateWidths);
    }, []);

    const maxScroll = Math.max(0, trackWidth - viewportWidth);
    const x = useTransform(scrollYProgress, [0, 1], [0, -maxScroll]);

    const rows = useMemo(() => {
        const standardRows = planColumns.map((planColumn, idx) => ({
            id: planColumn.planId,
            type: 'standard',
            title: planColumn.title,
            isFeatured: idx === 1 || (planColumns.length === 1 && idx === 0),
            basePrice: planColumn.basePrice,
            planName: planColumn.planName,
            period: planColumn.billingCycle === 'MONTHLY' ? 'mo' : 'yr',
            planColumn: planColumn
        }));
        
        standardRows.push({
            id: 'enterprise',
            type: 'enterprise',
            title: 'Enterprise',
            isFeatured: false,
            basePrice: null,
            planName: 'Enterprise',
            period: null
        });
        return standardRows;
    }, [planColumns]);

    const tableHeight = 90 + (rows.length * 130);
    const containerHeight = maxScroll > 0 ? `calc(100vh + ${maxScroll}px)` : '100vh';

    return (
        <div ref={targetRef} className="hidden lg:block relative w-full" style={{ height: containerHeight }}>
            <div className="sticky top-[80px] h-[calc(100vh-80px)] w-full flex flex-col items-center justify-center bg-[#f0f2ff]">
                
                {/* Header INSIDE sticky container so it stays with the table */}
                <div className="text-center w-full max-w-2xl mx-auto mb-8 px-4 flex-shrink-0">
                    <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
                        Compare Plans
                    </h2>
                    <p className="text-slate-500 text-lg">
                        Scroll to explore all features side-by-side
                    </p>
                </div>

                <div 
                    className="w-full bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden relative flex-shrink-0"
                    style={{ height: tableHeight, maxHeight: 'calc(100vh - 220px)' }}
                >
                    <div ref={boxRef} className="w-full h-full relative">
                        <div className="flex w-max min-w-full h-full">
                            
                            {/* Sticky Left Column: Tiers */}
                            <div className="w-[280px] shrink-0 border-r border-slate-200 bg-white sticky left-0 z-20 flex flex-col shadow-[4px_0_15px_-3px_rgba(0,0,0,0.05)]">
                                <div className="h-[90px] shrink-0 px-6 py-4 flex items-center bg-slate-50/80 border-b border-slate-100">
                                    <h3 className="font-bold text-slate-700 text-[15px] uppercase tracking-wider">Features</h3>
                                </div>
                                
                                {rows.map(row => (
                                    <div key={row.id} className={`h-[130px] shrink-0 px-6 py-4 flex flex-col justify-center border-b border-slate-100 bg-white last:border-b-0 ${row.isFeatured ? 'bg-blue-50/20 relative' : ''}`}>
                                        {row.isFeatured && (
                                            <div className="absolute top-0 left-0 w-1 h-full bg-[#3b5bdb]" />
                                        )}
                                        
                                        <div className="flex items-center justify-between mb-1">
                                            <h4 className="text-sm font-bold text-slate-900">{row.title}</h4>
                                            {row.isFeatured && (
                                                <span className="inline-flex items-center gap-1 bg-gradient-to-r from-[#3b5bdb] to-[#1a3a8f] text-white text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full">
                                                    <Sparkles size={8} /> Popular
                                                </span>
                                            )}
                                        </div>
                                        
                                        <div className="flex items-baseline gap-0.5 mb-3 h-7">
                                            {row.type === 'standard' && row.basePrice != null ? (
                                                <>
                                                    <span className="text-xl font-extrabold text-slate-900 leading-none">
                                                        {fmt(row.basePrice)}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 font-medium leading-none">/{row.period}</span>
                                                </>
                                            ) : row.type === 'enterprise' ? (
                                                <span className="text-xl font-extrabold text-slate-900 leading-none">Custom</span>
                                            ) : (
                                                <span className="text-xs text-slate-400 font-medium">{row.planName}</span>
                                            )}
                                        </div>
                                        
                                        <button
                                            onClick={() => row.type === 'enterprise' ? onContactSales() : onSelectPlan(formatPlanForSelect(row.planColumn))}
                                            className={`w-full py-2 rounded-xl text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 group ${row.isFeatured ? 'bg-gradient-to-r from-[#3b5bdb] to-[#1a3a8f] text-white hover:opacity-90 shadow-md shadow-blue-400/20' : 'bg-white border-2 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'}`}
                                        >
                                            {row.type === 'enterprise' ? 'Talk to sales' : 'Get started'}
                                            <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            {/* Scrolling Features Track */}
                            <motion.div 
                                ref={trackRef}
                                style={{ x }} 
                                className="flex h-full min-w-max bg-slate-50/30 will-change-transform"
                            >
                                {allFeatures.map((feature, idx) => (
                                    <div key={`${feature.key}-${idx}`} className="w-[160px] shrink-0 border-r border-slate-100 flex flex-col">
                                        <div className="h-[90px] shrink-0 px-3 py-3 bg-white flex flex-col justify-center text-center border-b border-slate-100">
                                            <span className="text-[9px] uppercase font-bold text-[#0076c0] tracking-widest mb-1.5 line-clamp-1">{feature.moduleName}</span>
                                            <span className="text-xs font-semibold text-slate-700 leading-tight line-clamp-2">{feature.name}</span>
                                        </div>
                                        
                                        {rows.map((row, rIdx) => {
                                            let included = false;
                                            if (row.type === 'enterprise') included = true;
                                            else included = rowIsIncluded(row.planColumn, feature);
                                            
                                            const isAlt = rIdx % 2 === 1;
                                            return (
                                                <div key={`${row.id}-${feature.key}`} className={`h-[130px] shrink-0 flex items-center justify-center border-b border-slate-100 last:border-b-0 ${row.isFeatured ? 'bg-blue-50/10' : (isAlt ? 'bg-slate-50/50' : 'bg-transparent')}`}>
                                                    <StatusBadge included={included} />
                                                </div>
                                            );
                                        })}
                                    </div>
                                ))}
                            </motion.div>
                        </div>
                    </div>
                </div>
                
                <p className="text-center text-xs text-slate-400 mt-6 font-medium px-4 flex-shrink-0">
                    All plans include secure hosting, regular updates, and email support.
                </p>
            </div>
        </div>
    );
};

const PlanComparisonTable = ({
    apiPlans = [],
    billingCycle,
    loading = false,
    onSelectPlan,
    onContactSales,
    pricingByPlanId,
}) => {
    const [planMatrix, setPlanMatrix] = useState(null);
    const [matrixLoading, setMatrixLoading] = useState(true);
    const [matrixError, setMatrixError] = useState(null);

    useEffect(() => {
        let cancelled = false;

        const fetchMatrix = async () => {
            try {
                setMatrixLoading(true);
                setMatrixError(null);
                const data = await getPlanMatrix();
                if (!cancelled) setPlanMatrix(data);
            } catch (err) {
                console.error('Failed to load plan comparison matrix:', err);
                if (!cancelled) {
                    setPlanMatrix(null);
                    setMatrixError(err?.message || 'Failed to load comparison matrix.');
                }
            } finally {
                if (!cancelled) setMatrixLoading(false);
            }
        };

        fetchMatrix();
        return () => {
            cancelled = true;
        };
    }, []);

    const { planColumns, sections } = useMemo(
        () => buildComparisonMatrix(planMatrix, billingCycle, apiPlans, pricingByPlanId),
        [planMatrix, billingCycle, apiPlans, pricingByPlanId],
    );

    const isLoading = matrixLoading;

    const formatPlanForSelect = (planColumn) => {
        const isMonthly = planColumn.billingCycle === 'MONTHLY';
        const displayPrice = planColumn.basePrice;
        const ownFeatures = sections.flatMap((section) =>
            section.rows
                .filter((row) => rowIsIncluded(planColumn, row))
                .map((row) => row.name),
        );

        return {
            title: planColumn.title,
            subtitle: planColumn.description || planColumn.planName,
            price: displayPrice != null ? fmt(displayPrice) : planColumn.planName,
            rawPrice: displayPrice ?? 0,
            period: isMonthly ? '/month' : '/year',
            billingCycle: planColumn.billingCycle,
            ownFeatures,
            planId: planColumn.planId,
            buttonText: 'Get Started',
            pricing: planColumn.pricing ?? pricingByPlanId?.get(planColumn.planId) ?? null,
        };
    };

    if (isLoading) {
        return (
            <section className="relative pb-14 sm:pb-20 lg:pb-24 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white to-white -z-10" />
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4">
                    <div className="text-center mb-6 sm:mb-10">
                        <div className="h-7 w-36 bg-slate-100 rounded-full animate-pulse mx-auto mb-4" />
                        <div className="h-10 w-72 sm:w-80 bg-slate-100 rounded-xl animate-pulse mx-auto mb-3" />
                        <div className="h-4 w-full max-w-sm bg-slate-100 rounded animate-pulse mx-auto" />
                    </div>
                    <div className="h-80 sm:h-[480px] bg-white/80 rounded-2xl sm:rounded-3xl border border-slate-200 animate-pulse" />
                </div>
            </section>
        );
    }

    if (matrixError && (!planMatrix || planColumns.length === 0)) {
        return (
            <section className="relative pb-14 sm:pb-20 lg:pb-24 overflow-hidden">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4">
                    <div className="text-center rounded-2xl border border-slate-200 bg-white px-6 py-12">
                        <p className="text-sm font-medium text-slate-500">
                            Unable to load plan comparison right now. Please try again later.
                        </p>
                    </div>
                </div>
            </section>
        );
    }

    if (planColumns.length === 0) return null;

    return (
        <section className="relative pb-14 sm:pb-20 lg:pb-24 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white to-white -z-10" />
            <div
                className="absolute inset-0 -z-10 opacity-40"
                style={{
                    backgroundImage: 'radial-gradient(circle at 1px 1px, #c7d2fe 1px, transparent 0)',
                    backgroundSize: '32px 32px',
                }}
            />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4">
                <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200 bg-white shadow-sm">
                    <MobileComparisonView
                        planColumns={planColumns}
                        sections={sections}
                        formatPlanForSelect={formatPlanForSelect}
                        onSelectPlan={onSelectPlan}
                        onContactSales={onContactSales}
                    />

                    <DesktopComparisonTable
                        planColumns={planColumns}
                        sections={sections}
                        formatPlanForSelect={formatPlanForSelect}
                        onSelectPlan={onSelectPlan}
                        onContactSales={onContactSales}
                    />
                </div>

                <p className="text-center text-xs text-slate-400 mt-6 sm:mt-8 font-medium px-4">
                    All plans include secure hosting, regular updates, and email support.
                </p>
            </div>
        </section>
    );
};

export default PlanComparisonTable;
