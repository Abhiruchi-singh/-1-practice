import React, { useRef, useState } from 'react';
import {
    Mail, Phone, MapPin, MessageSquare, HelpCircle, Clock
} from 'lucide-react';
import Navbar from '../PrmotoLanding/Home_Page/Navbar';
import ContactSalesForm from '../shared/ContactSalesForm.jsx';

const ContactPage2 = () => {
    const formRef = useRef(null);
    const [isPopping, setIsPopping] = useState(false);

    const scrollToForm = () => {
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setIsPopping(true);
        setTimeout(() => setIsPopping(false), 600);
    };

    const contactInfo = [
        {
            icon: Mail, label: 'Email',
            value: 'support@grovit.ai',
            action: () => window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=support@grovit.ai&su=${encodeURIComponent('Enquiry from JYOTIQ')}`, '_blank')
        },
        {
            icon: Phone, label: 'Phone',
            value: '+91 9211225862',
            action: () => window.open('tel:+919211225862')
        },
        {
            icon: MapPin, label: 'Location',
            value: 'Noida Sector 62, India',
            action: null
        },
        {
            icon: Clock, label: 'Hours',
            value: '24/7 Email · 9–6 Phone',
            action: null
        },
    ];

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900 overflow-x-hidden">
            <Navbar />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">

                {/* ── Page Header ── */}
                <div className="mb-8 text-center">
                    <div
                        onClick={scrollToForm}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 text-[10px] font-black uppercase tracking-widest mb-3 cursor-pointer hover:bg-indigo-100 transition-colors"
                    >
                        <MessageSquare size={11} /> Get in touch
                    </div>
                    <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                        Let's Connect —{' '}
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">
                            Tailored Solutions
                        </span>
                    </h1>
                    <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto leading-relaxed">
                        Transform your astrology business with AI. We're here to help.
                    </p>
                </div>

                {/* ── Main Grid ── */}
                <div className="grid lg:grid-cols-5 gap-5 items-start">

                    {/* ── Left: Info + FAQ ── */}
                    <div className="lg:col-span-2 space-y-4">

                        {/* Contact Info Cards */}
                        <div className="grid grid-cols-2 gap-2.5">
                            {contactInfo.map((info, i) => (
                                <div
                                    key={i}
                                    onClick={info.action || undefined}
                                    className={`bg-white rounded-xl border border-slate-100 shadow-sm p-3.5 flex flex-col gap-1.5 transition-all ${info.action ? 'cursor-pointer hover:border-indigo-200 hover:shadow-md' : ''}`}
                                >
                                    <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-500 flex items-center justify-center shrink-0">
                                        <info.icon size={14} />
                                    </div>
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{info.label}</p>
                                    <p className="text-[11px] font-bold text-slate-800 leading-snug">{info.value}</p>
                                </div>
                            ))}
                        </div>

                        {/* FAQ */}
                        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
                            <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-3">
                                <HelpCircle size={12} className="text-indigo-500" /> Quick Help
                            </h3>
                            <div className="space-y-3">
                                {[
                                    { q: 'Support hours?', a: 'Email 24/7 · Phone Mon–Fri, 9am–6pm EST.' },
                                    { q: 'Response time?', a: 'Usually within a few business hours.' },
                                    { q: 'Demo available?', a: 'Yes — select "Request Demo" in the form.' },
                                ].map((faq, i) => (
                                    <div key={i}>
                                        {i > 0 && <div className="h-px bg-slate-50 mb-3" />}
                                        <p className="text-[11px] font-bold text-slate-800 mb-0.5">{faq.q}</p>
                                        <p className="text-[11px] text-slate-500 leading-relaxed">{faq.a}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Trust Badge */}
                        <div className="bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl p-4 text-white">
                            <p className="text-[10px] font-black uppercase tracking-widest text-indigo-200 mb-1">Trusted by</p>
                            <p className="text-xl font-extrabold">10+ Advisors</p>
                            <p className="text-[11px] text-indigo-200 mt-1 leading-relaxed">
                                Across India using AI-powered astrology tools.
                            </p>
                        </div>
                    </div>

                    {/* ── Right: Form ── */}
                    <div
                        ref={formRef}
                        className={`lg:col-span-3 bg-white rounded-2xl border border-slate-100 shadow-sm p-6 transition-all duration-300 ${isPopping ? 'ring-2 ring-indigo-400/40 scale-[1.01]' : ''}`}
                    >
                        <div className="mb-5">
                            <h2 className="text-base font-extrabold text-slate-900">Send us a message</h2>
                            <p className="text-[11px] text-slate-400 mt-0.5">We typically reply within 24 hours.</p>
                        </div>

                        <ContactSalesForm />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContactPage2;
