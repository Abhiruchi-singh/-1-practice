import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle,
  TrendingUp,
  Users,
  Brain,
  MessageSquare,
  Calendar,
  BarChart3,

  Menu,
  Megaphone,
  Headphones,
  Check,
  MessageCircle,
  Bot,
  Gem,
  ShieldCheck,
  Star,
  Quote,
  ArrowRight,
  ChevronDown,
  FileText,
  PieChart,
  Layout,
  Smartphone,
  BookOpen,
  Shield,
  HelpCircle,
  PhoneCall
} from 'lucide-react';
import Navbar2 from './Navbar2';
const LandingPage = () => {
  const navigate = useNavigate();


  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 selection:bg-indigo-100 selection:text-indigo-800 overflow-x-hidden">



      {/* Navigation */}
      <Navbar2 />

      {/* Hero Section - FIXED BACKGROUND */}
      <section className="relative bg-gradient-to-r from-[#d8d0f3] via-[#eef4ff] to-[#c4d9f4]
 pt-16 pb-20 lg:pt-16 lg:pb-16 overflow-hidden">

        {/* BACKGROUND BLOBS (The Key Fix) */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
          {/* Top Left Purple/Pink Blob */}
          <div className="absolute -top-[10%] -left-[10%] w-[600px] h-[600px] bg-purple-200/40 rounded-full blur-[100px] opacity-70 mix-blend-multiply animate-blob"></div>
          {/* Top Right Blue/Indigo Blob */}
          <div className="absolute top-[10%] -right-[10%] w-[500px] h-[500px] bg-indigo-200/40 rounded-full blur-[100px] opacity-70 mix-blend-multiply animate-blob animation-delay-2000"></div>
          {/* Bottom Center Subtle Blob */}
          <div className="absolute -bottom-[20%] left-[20%] w-[600px] h-[600px] bg-blue-100/40 rounded-full blur-[100px] opacity-70 mix-blend-multiply animate-blob animation-delay-4000"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">

            {/* Left Content */}
            <div className="max-w-2xl text-center lg:text-left mx-auto lg:mx-0">
              <h1 className="text-4xl lg:text-6xl font-extrabold text-slate-900 mb-6 tracking-tight leading-[1.15]">
                AI-Powered Business Growth for <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">Professional Advisors</span>
              </h1>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed lg:pr-10">
                Automate outreach, deliver premium predictions, and scale revenue with Jyotiq AI Agents. Built for the modern mystic.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                {/* <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-full font-semibold transition-all shadow-xl shadow-indigo-200 hover:shadow-indigo-300 flex items-center justify-center gap-2 transform hover:-translate-y-1"
                  onClick={() => navigate('/contact')}>
                  Book a Demo
                </button> */}
                <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-full font-semibold transition-all shadow-xl shadow-indigo-200 hover:shadow-indigo-300 flex items-center justify-center gap-2 transform hover:-translate-y-1"
                  onClick={() => navigate('/contact')}>
                  See How It Works
                </button>
              </div>
            </div>

            {/* Right Image (CSS Mockup of Dashboard) */}
            <div className="relative mt-12 lg:mt-0 perspective-1000">
              {/* Dashboard Container - Made to look more "Glassy" and Premium */}
              <div className="bg-white rounded-2xl shadow-[0_30px_60px_-15px_rgba(0,0,0,0.12)] border-[6px] border-white ring-1 ring-slate-900/5 overflow-hidden relative z-10 transform transition-transform duration-700 hover:scale-[1.02]">

                {/* Dashboard Header */}
                <div className="h-12 border-b border-slate-100 flex items-center px-4 gap-4 bg-white">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-400/80"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-400/80"></div>
                    <div className="w-3 h-3 rounded-full bg-emerald-400/80"></div>
                  </div>
                  <div className="flex-1 bg-slate-50 h-7 rounded-md flex items-center px-3 border border-slate-100">
                    <div className="w-32 h-2 bg-slate-200 rounded-full"></div>
                  </div>
                </div>

                {/* Dashboard Body */}
                <div className="flex h-auto bg-slate-50">
                  {/* Sidebar */}
                  <div className="w-16 bg-slate-900 flex flex-col items-center py-6 gap-6 shrink-0 z-10">
                    <div className="w-8 h-8 rounded-lg bg-indigo-500 text-white flex items-center justify-center font-bold text-sm">J</div>
                    <div className="w-full px-4"><div className="h-px bg-slate-700"></div></div>
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${i === 1 ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}>
                        <div className="w-4 h-4 rounded-sm border-2 border-current opacity-60"></div>
                      </div>
                    ))}
                  </div>

                  {/* Main Content Area */}
                  <div className="flex-1 p-6 relative overflow-visible">
                    <div className="flex flex-col gap-6">
                      {/* Top Section - Quick Actions & Overview */}
                      <div className="w-full bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                        <img src="/dashboard_image_1.png" alt="Platform Overview" className="w-full h-auto block" />
                      </div>

                      {/* Bottom Row - Analytics Graphs */}
                      <div className="grid grid-cols-3 gap-4">
                        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden p-1 hover:shadow-md transition-shadow">
                          <img src="/dashboard_image_2.png" alt="Token Usage" className="w-full h-auto block object-contain" />
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden p-1 hover:shadow-md transition-shadow">
                          <img src="/dashboard_image_3.png" alt="User Growth" className="w-full h-auto block object-contain" />
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden p-1 hover:shadow-md transition-shadow">
                          <img src="/dashboard_image_4.png" alt="Revenue" className="w-full h-auto block object-contain" />
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Logos Section */}
      {/* <section className="py-12 border-y border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto px-4 overflow-hidden">
          <p className="text-center text-xs font-semibold text-slate-400 mb-8 uppercase tracking-widest">Trusted by industry leaders</p>
          <div className="flex flex-wrap justify-center md:justify-around items-center gap-8 grayscale opacity-60 hover:grayscale-0 hover:opacity-100 transition-all duration-500">
           
            <div className="flex items-center gap-2 font-bold text-xl text-slate-700"><div className="w-6 h-6 bg-slate-800 rotate-45 rounded-sm"></div>AstroTech</div>
            <div className="flex items-center gap-2 font-bold text-xl text-slate-700"><div className="w-6 h-6 border-2 border-slate-800 rounded-full"></div>Global Vidya</div>
            <div className="flex items-center gap-2 font-bold text-xl text-slate-700"><div className="w-6 h-6 border-2 border-slate-800 rounded-sm"></div>Orien</div>
            <div className="flex items-center gap-2 font-bold text-xl text-slate-700"><div className="w-6 h-6 bg-slate-800 rounded-full"></div>Ronoon</div>
          </div>
        </div>
      </section> */}

      {/* Stats Section - Updated Cards */}
      {/* <section className="py-24 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { num: "2000+", label: "Professional Astrologers", icon: Users, color: "text-indigo-600", bg: "bg-indigo-50" },
              { num: "99.8%", label: "Satisfaction Rate", icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50" },
              { num: "300%", label: "Avg. Revenue Growth", icon: TrendingUp, color: "text-blue-600", bg: "bg-blue-50" },
            ].map((stat, i) => (
              <div key={i} className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                <div>
                  <div className="text-4xl font-extrabold text-slate-900 mb-1">{stat.num}</div>
                  <div className="text-sm font-medium text-slate-500">{stat.label}</div>
                </div>
                <div className={`w-12 h-12 ${stat.bg} rounded-xl flex items-center justify-center`}>
                  <stat.icon className={stat.color} size={24} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section> */}

      {/* Features Grid */}
      <section className="py-8  bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-indigo-600 font-semibold tracking-wider uppercase text-xs md:text-sm mb-3 block">POWERFUL FEATURES</span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-6 tracking-tight">
              Everything Occult Practitioner Need to{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">
                Scale Their Practice
              </span>
            </h2>
            <p className="text-lg text-slate-600 leading-relaxed">
              Comprehensive solutions that help Occult Practitioners reach more clients, deliver better service, and grow their business exponentially.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Feature 1 */}
            <div className="group relative bg-gradient-to-b from-white to-indigo-100/20 rounded-2xl p-8 border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
              <div className="w-14 h-14 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 mb-6 group-hover:scale-110 transition-transform duration-300">
                <Megaphone size={28} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Unlimited Client Outreach</h3>
              <p className="text-slate-500 mb-6 leading-relaxed text-sm">
                Reach unlimited astrology clients with personalized promotional campaigns that showcase your expertise.
              </p>
              <div className="space-y-3 mb-8">
                {[
                  "Automated acquisition campaigns",
                  "Targeted service promotions",
                  "Premium consultation offers",
                  "Seasonal insights"
                ].map((benefit, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="mt-0.5 w-5 h-5 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
                      <Check className="text-indigo-600" size={12} />
                    </div>
                    <span className="text-sm font-medium text-slate-600">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Feature 2 - WhatsApp */}
            <div className="group relative bg-gradient-to-b from-white to-emerald-100/20 rounded-2xl p-8 border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
              <div className="w-14 h-14 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 mb-6 group-hover:scale-110 transition-transform duration-300">
                <MessageCircle size={28} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">WhatsApp & Instant Messaging</h3>
              <p className="text-slate-500 mb-6 leading-relaxed text-sm">
                Transform client interactions with WhatsApp business tools. Showcase services and share predictions instantly.
              </p>
              <div className="space-y-3 mb-8">
                {[
                  "Professional service catalogues",
                  "Instant horoscope delivery",
                  "Automated booking",
                  "Consultation management"
                ].map((benefit, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="mt-0.5 w-5 h-5 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                      <Check className="text-emerald-600" size={12} />
                    </div>
                    <span className="text-sm font-medium text-slate-600">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Feature 3 - Support */}
            <div className="group relative bg-gradient-to-b from-white to-blue-100/20 rounded-2xl p-8 border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
              <div className="w-14 h-14 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 mb-6 group-hover:scale-110 transition-transform duration-300">
                <Headphones size={28} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">24/7 AI-Powered Support</h3>
              <p className="text-slate-500 mb-6 leading-relaxed text-sm">
                Never miss a client inquiry with our AI support system that handles initial consultations and scheduling.
              </p>
              <div className="space-y-3 mb-8">
                {[
                  "AI initial consultations",
                  "Automated scheduling",
                  "Basic query handling",
                  "Expert escalation system"
                ].map((benefit, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="mt-0.5 w-5 h-5 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                      <Check className="text-blue-600" size={12} />
                    </div>
                    <span className="text-sm font-medium text-slate-600">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Feature 4 - AI Calling */}
            <div className="group relative bg-gradient-to-b from-white to-purple-100/20 rounded-2xl p-8 border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
              <div className="w-14 h-14 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600 mb-6 group-hover:scale-110 transition-transform duration-300">
                <PhoneCall size={28} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">AI Voice Calling</h3>
              <p className="text-slate-500 mb-6 leading-relaxed text-sm">
                Automate appointment confirmations, reminders, and basic consultations with our human-like AI voice agents.
              </p>
              <div className="space-y-3 mb-8">
                {[
                  "Human-like interactions",
                  "Automated reminders",
                  "Seamless transfers",
                  "Multi-language support"
                ].map((benefit, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="mt-0.5 w-5 h-5 rounded-full bg-purple-50 flex items-center justify-center shrink-0">
                      <Check className="text-purple-600" size={12} />
                    </div>
                    <span className="text-sm font-medium text-slate-600">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* NEW SECTION: Performance & Management Split */}
      <section className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Top Row: Chat Demo (Left) vs Process Flow (Right) */}
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 mb-24">

            {/* LEFT: Jyotiq in Action (Chat) */}
            <div className="flex flex-col">
              <div className="mb-10">
                <span className="text-indigo-600 font-semibold tracking-wider uppercase text-xs md:text-sm mb-3 block">JYOTIQ IN ACTION</span>
                <h2 className="text-3xl font-extrabold text-slate-900 mb-4 tracking-tight">
                  10X Your Revenue with{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">Jyotiq Agents</span>
                </h2>
                <p className="text-lg text-slate-600 leading-relaxed">
                  See how Jyotiq AI agents respond to real astrological doubts with expert precision and empathy.
                </p>
              </div>

              {/* Chat Interface */}
              <div className="flex-1 bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden max-w-lg mx-auto lg:mx-0 flex flex-col">
                {/* Chat Header */}
                <div className="bg-slate-50/50 p-4 border-b border-slate-100 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                    <Bot size={20} />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">Jyotiq Career Agent</div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span className="text-xs text-slate-500 font-medium">Online</span>
                    </div>
                  </div>
                </div>

                {/* Chat Messages */}
                <div className="p-6 space-y-6 flex-1 overflow-y-auto bg-white min-h-[400px]">
                  {/* User Msg 1 */}
                  <div className="flex justify-end">
                    <div className="bg-slate-100 text-slate-700 py-3 px-4 rounded-2xl rounded-tr-none max-w-[85%] text-sm">
                      I'm worried about my career prospects this year. Can you help me understand what the stars say?
                      <div className="text-[10px] text-slate-400 mt-1 text-right">2:30 PM</div>
                    </div>
                  </div>

                  {/* Agent Msg 1 */}
                  <div className="flex justify-start">
                    <div className="bg-indigo-50 text-slate-800 py-3 px-4 rounded-2xl rounded-tl-none max-w-[90%] text-sm border border-indigo-100">
                      I'd be happy to help you with your career concerns! Based on your birth details, Jupiter is currently transiting through your 10th house of career, which is very auspicious. This suggests significant growth opportunities in the coming months. Would you like a detailed career reading?
                      <div className="text-[10px] text-indigo-400 mt-1">Jyotiq Career Agent • 2:31 PM</div>
                    </div>
                  </div>

                  {/* User Msg 2 */}
                  <div className="flex justify-end">
                    <div className="bg-slate-100 text-slate-700 py-3 px-4 rounded-2xl rounded-tr-none max-w-[85%] text-sm">
                      Yes, that would be amazing! When should I expect these opportunities?
                      <div className="text-[10px] text-slate-400 mt-1 text-right">2:32 PM</div>
                    </div>
                  </div>

                  {/* Agent Msg 2 */}
                  <div className="flex justify-start">
                    <div className="bg-indigo-50 text-slate-800 py-3 px-4 rounded-2xl rounded-tl-none max-w-[90%] text-sm border border-indigo-100">
                      Perfect! The most favorable period for career advancement will be between March 15th - April 30th. During this time, I recommend: 1) Networking with senior professionals, 2) Applying for leadership roles.
                      <div className="text-[10px] text-indigo-400 mt-1">Jyotiq Career Agent • 2:33 PM</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: How We Manage Everything (Processes) */}
            <div>
              <div className="mb-10 lg:text-right">
                <span className="text-indigo-600 font-semibold tracking-wider uppercase text-xs md:text-sm mb-3 block">HOW WE MANAGE EVERYTHING</span>
                <h2 className="text-3xl font-extrabold text-slate-900 mb-4 tracking-tight">
                  Complete Business Management for{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">Modern Astrologers</span>
                </h2>
                <p className="text-lg text-slate-600 leading-relaxed ml-auto max-w-lg">
                  From client acquisition to premium branding, we handle every aspect of your astrology business.
                </p>
              </div>

              <div className="space-y-6">
                {/* Process 1 */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex gap-6 hover:shadow-lg transition-all duration-300 group">
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200 shrink-0 group-hover:scale-110 transition-transform">
                    <Users size={28} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 mb-2">Client Outreach & Acquisition</h3>
                    <p className="text-slate-600 text-sm mb-3 leading-relaxed">We manage all your client acquisition through targeted campaigns and social media presence.</p>
                    <div className="flex flex-wrap gap-2">
                      {["Lead generation", "Social media", "Referrals"].map((t, i) => (
                        <span key={i} className="px-2.5 py-1 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-full">{t}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Process 2 */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex gap-6 hover:shadow-lg transition-all duration-300 group">
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-400 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-200 shrink-0 group-hover:scale-110 transition-transform">
                    <Bot size={28} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 mb-2">Jyotiq Agents for Premium Predictions</h3>
                    <p className="text-slate-600 text-sm mb-3 leading-relaxed">Our AI agents provide consistent, high-quality astrological insights while you focus on complex cases.</p>
                    <div className="flex flex-wrap gap-2">
                      {["AI consultations", "24/7 availability", "Quality"].map((t, i) => (
                        <span key={i} className="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full">{t}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Process 3 */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex gap-6 hover:shadow-lg transition-all duration-300 group">
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-pink-200 shrink-0 group-hover:scale-110 transition-transform">
                    <Gem size={28} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 mb-2">Premium Branding & Reputation</h3>
                    <p className="text-slate-600 text-sm mb-3 leading-relaxed">We build and maintain your premium astrology brand with professional content and reputation building.</p>
                    <div className="flex flex-wrap gap-2">
                      {["Branding", "Content strategy", "Reputation"].map((t, i) => (
                        <span key={i} className="px-2.5 py-1 bg-pink-50 text-pink-700 text-xs font-semibold rounded-full">{t}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Row: Trust (Left) vs Testimonials (Right) */}
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-stretch">

            {/* LEFT: Trust & Stats */}
            <div className="bg-white rounded-3xl p-8 lg:p-10 border border-slate-200 shadow-xl shadow-slate-200/50 flex flex-col justify-between h-full">
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <ShieldCheck className="text-emerald-500" size={32} />
                  <h3 className="text-2xl font-bold text-slate-900">Trusted by Experts</h3>
                </div>
                <p className="text-slate-600 mb-8 leading-relaxed">
                  Join thousands of successful Advisors who trust Jyotiq to manage their business growth while maintaining the highest standards of astrological practice.
                </p>

                <div className="flex flex-col gap-4 mb-8">
                  {[
                    { num: "2000+", label: "Professional Advisors", icon: Users, color: "text-indigo-600", bg: "bg-indigo-50" },
                    { num: "99.8%", label: "Client Satisfaction Rate", icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50" },
                    { num: "300%", label: "Average Revenue Growth", icon: TrendingUp, color: "text-blue-600", bg: "bg-blue-50" },
                  ].map((stat, i) => (
                    <div key={i} className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 flex items-center justify-between group-hover:bg-white transition-colors">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 ${stat.bg} rounded-lg flex items-center justify-center shrink-0`}>
                          <stat.icon className={stat.color} size={20} />
                        </div>
                        <div>
                          <div className="text-xl font-bold text-slate-900 leading-none mb-1">{stat.num}</div>
                          <div className="text-xs font-medium text-slate-500">{stat.label}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-indigo-200"
                onClick={() => navigate('/contact')}>
                Join Our Network Today
              </button>
            </div>

            {/* RIGHT: Testimonials */}
            <div>
              <h3 className="text-2xl font-bold text-slate-900 mb-8 flex items-center gap-3">
                What Our Occult Practitioners Say
              </h3>
              <div className="space-y-4">
                {[
                  {
                    text: "Jyotiq transformed my practice completely. My client base grew 300% in just 6 months!",
                    author: "Pandit Rajesh Sharma",
                    role: "Vedic Astrologer, Delhi"
                  },
                  {
                    text: "The AI agents handle routine queries perfectly, letting me focus on complex readings.",
                    author: "Dr. Priya Nair",
                    role: "KP Astrologer, Mumbai"
                  },
                  {
                    text: "Professional branding and consistent client flow - exactly what I needed to scale.",
                    author: "Acharya Vikram Singh",
                    role: "Numerologist, Jaipur"
                  }
                ].map((t, i) => (
                  <div key={i} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all">
                    <div className="flex text-amber-400 mb-3">
                      {[1, 2, 3, 4, 5].map(s => <Star key={s} size={16} fill="currentColor" />)}
                    </div>
                    <p className="text-slate-600 mb-4 italic text-sm">"{t.text}"</p>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600 text-sm">
                        {t.author.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{t.author}</div>
                        <div className="text-xs text-slate-500">{t.role}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-slate-900 relative overflow-hidden">
        {/* Background Glows */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-indigo-500/20 rounded-full blur-[100px]"></div>
          <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-purple-500/20 rounded-full blur-[100px]"></div>
        </div>

        <div className="max-w-4xl mx-auto px-4 text-center relative z-10">
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-6 tracking-tight">
            Ready to Transform Your <br />
            <span className="text-indigo-400">Astrology Business?</span>
          </h2>
          <p className="text-slate-300 text-lg mb-10 leading-relaxed max-w-2xl mx-auto">
            Join thousands of astrology professionals who trust Jyotiq to deliver exceptional client experiences while growing their business exponentially.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            {/* <button className="bg-white text-slate-900 px-8 py-4 rounded-full font-bold hover:bg-slate-100 transition-colors shadow-lg shadow-white/10 w-full sm:w-auto">
              Start Free Today
            </button> */}
            <a href="/contact" className="bg-indigo-600 text-white px-8 py-4 rounded-full font-bold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-indigo-900/50 w-full sm:w-auto group">
              Book Demo Call <ArrowRight className="group-hover:translate-x-1 transition-transform" size={20} />
            </a>
          </div>
        </div>
      </section>

    </div>
  );
};

export default LandingPage;