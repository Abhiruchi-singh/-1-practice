import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Calculator,
    Calendar,
    Sparkles,
    BarChart,
    MapPin,
    Globe,
    CheckCircle,
    ArrowRight,
    Download,
    Smartphone,
    Monitor,
    TrendingUp,
    Heart,
    Star,
    Menu,

    ChevronDown,
    Brain,
    FileText,
    Users,
    PieChart,
    Shield,
    BookOpen
} from 'lucide-react';
import Navbar2 from './Navbar2';

const AstrologerToolsPage2 = () => {
    const navigate = useNavigate();

    const tools = [
        {
            icon: Calculator,
            title: "Advanced Chart Calculator",
            description: "Precise calculations for birth charts, divisional charts (D1-D60), and various house systems.",
            features: ["Vedic & Western systems", "Automatic timezone detection", "Retrograde planet detection", "Custom Ayanamsa"],
            color: "blue"
        },
        {
            icon: TrendingUp,
            title: "Dasha & Transit Analyzer",
            description: "Comprehensive analysis of planetary periods and current transit effects with predictive alerts.",
            features: ["Vimshottari, Yogini, Ashtottari", "Real-time transit tracking", "Dasha-transit correlation", "Predictive timeline"],
            color: "purple"
        },
        {
            icon: Star,
            title: "Muhurat & Panchang",
            description: "Find auspicious timings and daily panchang details for any global location instantly.",
            features: ["Marriage & Business Muhurat", "Daily Tithi, Nakshatra", "Rahu Kaal & Yamaganda", "Automatic location lookup"],
            color: "amber"
        },
        {
            icon: Heart,
            title: "Compatibility Calculator",
            description: "Multi-dimensional relationship compatibility analysis tools for in-depth matching.",
            features: ["Ashtakoot Guna Milan", "Manglik dosha check", "Synastry chart overlay", "Relationship timing"],
            color: "rose"
        },
        {
            icon: Sparkles,
            title: "Remedial Measures",
            description: "AI-powered recommendations for gemstones, mantras, and rituals based on chart analysis.",
            features: ["Gemstone suggestions", "Mantra prescriptions", "Yantra guidance", "Customized rituals"],
            color: "emerald"
        },
        {
            icon: Calendar,
            title: "Personal Calendar",
            description: "Track important dates, transits, and client appointments in one synchronized view.",
            features: ["Transit notifications", "Appointment scheduling", "Festival alerts", "Recurring events"],
            color: "indigo"
        }
    ];

    const platforms = [
        { icon: Monitor, name: "Web Platform", desc: "Full-featured desktop experience." },
        { icon: Smartphone, name: "Mobile Apps", desc: "iOS and Android apps for on-the-go." },
        { icon: Download, name: "Offline Mode", desc: "Works without internet connection." }
    ];

    const stats = [
        { value: "99.9%", label: "Accuracy", sub: "Swiss Ephemeris Standard" },
        { value: "16+", label: "Chart Types", sub: "Divisional & Specialty" },
        { value: "15+", label: "Languages", sub: "Global Support" },
        { value: "24/7", label: "Cloud Access", sub: "Anytime, Anywhere" }
    ];

    return (
        <div className="min-h-screen bg-white font-sans text-slate-900 selection:bg-pink-100 selection:text-pink-800 overflow-x-hidden">


            {/* Navigation */}
            <Navbar2 />

            {/* Hero Section */}
            <section className="relative bg-gradient-to-r from-pink-200 via-rose-200 to-white pt-12 pb-16 overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10">
                    <div className="absolute top-10 right-20 w-80 h-80 bg-orange-200/40 rounded-full blur-[100px] opacity-70 mix-blend-multiply animate-blob"></div>
                    <div className="absolute bottom-10 left-20 w-80 h-80 bg-pink-200/40 rounded-full blur-[100px]"></div>
                </div>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-50 border border-pink-100 text-pink-700 text-xs font-bold uppercase tracking-wider mb-6">
                        <Star size={14} />
                        <span>Professional Toolkit</span>
                    </div>
                    <h1 className="text-4xl lg:text-6xl font-extrabold text-slate-900 mb-6 tracking-tight leading-tight">
                        Power Your Practice with <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-orange-500">Precision Tools</span>
                    </h1>
                    <p className="text-lg text-slate-600 mb-10 leading-relaxed max-w-2xl mx-auto">
                        Calculations, analysis, and compatibility checks—built with Swiss Ephemeris precision for the discerning astrologer.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <button
                            onClick={() => navigate('/contact')}
                            className="bg-pink-500 text-white px-8 py-4 rounded-full font-bold hover:bg-pink-600 transition-all shadow-lg shadow-pink-200 flex items-center justify-center gap-2"
                        >
                            Book Demo <ArrowRight size={18} />
                        </button>
                        <button className="px-8 py-4 rounded-full font-bold text-slate-700 border-2 border-slate-200 hover:border-pink-500 hover:text-pink-500 transition-all">
                            View Features
                        </button>
                    </div>
                </div>
            </section>

            {/* Tools Grid */}
            <section className="py-24 bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center max-w-3xl mx-auto mb-16">
                        <h2 className="text-3xl font-extrabold text-slate-900 mb-4">Complete Astrological Suite</h2>
                        <p className="text-slate-600">Everything you need for accurate calculations and deep insights.</p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {tools.map((tool, index) => (
                            <div key={index} className="bg-white p-8 rounded-2xl border border-slate-200 hover:border-pink-200 hover:shadow-xl hover:shadow-pink-50 transition-all group">
                                <div className={`w-14 h-14 rounded-xl bg-${tool.color}-50 flex items-center justify-center text-${tool.color}-600 mb-6 group-hover:scale-110 transition-transform`}>
                                    <tool.icon size={28} />
                                </div>
                                <h3 className="text-xl font-bold text-slate-900 mb-3">{tool.title}</h3>
                                <p className="text-slate-600 text-sm mb-6 leading-relaxed min-h-[60px]">
                                    {tool.description}
                                </p>
                                <div className="space-y-3">
                                    {tool.features.map((f, i) => (
                                        <div key={i} className="flex items-center gap-2 text-sm text-slate-600">
                                            <CheckCircle size={14} className={`text-${tool.color}-500`} />
                                            {f}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Calculations & Precision */}
            <section className="py-24 bg-slate-900 text-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid lg:grid-cols-2 gap-16 items-center">
                        <div>
                            <h2 className="text-3xl font-extrabold mb-6">Swiss Ephemeris Precision</h2>
                            <p className="text-slate-400 mb-8 leading-relaxed">
                                We don't compromise on accuracy. Our engine supports dates from 3000 BCE to 3000 CE with second-level precision, powered by the industry-standard Swiss Ephemeris.
                            </p>

                            <div className="grid grid-cols-2 gap-6">
                                <div className="bg-white/5 p-6 rounded-2xl">
                                    <h4 className="font-bold text-pink-400 mb-2">Chart Types</h4>
                                    <p className="text-sm text-slate-400">natal, navamsa, Dashamsa, Trimsamsa, Shastiamsa etc</p>
                                </div>
                                <div className="bg-white/5 p-6 rounded-2xl">
                                    <h4 className="font-bold text-orange-400 mb-2">Ayanamsas</h4>
                                    <p className="text-sm text-slate-400">Lahiri</p>
                                </div>
                            </div>
                        </div>
                        <div>
                            <div className="grid grid-cols-2 gap-4">
                                {stats.map((s, i) => (
                                    <div key={i} className="bg-white/10 backdrop-blur-sm p-6 rounded-2xl text-center hover:bg-white/20 transition-all">
                                        <div className="text-3xl font-bold text-white mb-2">{s.value}</div>
                                        <div className="text-sm font-semibold text-pink-200">{s.label}</div>
                                        <div className="text-xs text-slate-400 mt-1">{s.sub}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Platform & Integrations */}
            <section className="py-24 bg-slate-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-extrabold text-slate-900 mb-4">Available Everywhere</h2>
                        <p className="text-slate-600">Seamlessly access your data across devices.</p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto mb-16">
                        {platforms.map((p, i) => (
                            <div key={i} className="bg-white p-8 rounded-2xl border border-slate-200 text-center shadow-sm">
                                <div className="w-16 h-16 bg-pink-50 rounded-full flex items-center justify-center text-pink-600 mx-auto mb-6">
                                    <p.icon size={32} />
                                </div>
                                <h4 className="font-bold text-slate-900 mb-2">{p.name}</h4>
                                <p className="text-slate-500 text-sm">{p.desc}</p>
                            </div>
                        ))}
                    </div>

                    <div className="text-center">
                        <p className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-8">Works with your favorite tools</p>
                        <div className="flex flex-wrap justify-center gap-4 opacity-60">
                            {["Zoom", "Google Calendar", "WhatsApp", "Stripe", "PayPal", "Mailchimp"].map((brand, i) => (
                                <span key={i} className="px-6 py-2 bg-white rounded-full border border-slate-200 font-semibold text-slate-500 text-sm">{brand}</span>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="py-24 bg-white border-t border-slate-100">
                <div className="max-w-4xl mx-auto px-4 text-center">
                    <h2 className="text-3xl font-bold text-slate-900 mb-6">Elevate Your Practice Today</h2>
                    <p className="text-slate-600 text-lg mb-10 max-w-2xl mx-auto">
                        Join thousands of professional astrologers using our tools daily.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                        <button
                            onClick={() => navigate('/pricing')}
                            className="bg-white text-pink-600 border-2 border-pink-100 px-8 py-4 rounded-full font-bold hover:border-pink-200 hover:bg-pink-50 transition-colors w-full sm:w-auto"
                        >
                            See Pricing
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default AstrologerToolsPage2;
