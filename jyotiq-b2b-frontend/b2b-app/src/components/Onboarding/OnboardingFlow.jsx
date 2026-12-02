import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, ShieldCheck, Mail, Phone, User, Fingerprint, CreditCard, HelpCircle, UserCircle } from 'lucide-react';
import tenantService from '../../services/tenantService';

const OnboardingFlow = ({ onComplete }) => {
  const [step, setStep] = useState(1);
  const totalSteps = 4;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Form State
  const [formData, setFormData] = useState({
    legalName: '',
    mobile: '',
    email: '',
    panCard: '',
    aadhaarCard: '',
    tenantName: '', // Required for API
    tenantCode: ''   // Required for API
  });

  const handleOnboard = async () => {
    setLoading(true);
    setError('');
    
    try {
      // For now, using legalName as tenantName and creating a code if empty
      const apiData = {
        tenantCode: formData.tenantCode || `TNT-${Date.now()}`,
        tenantName: formData.tenantName || formData.legalName,
        legalName: formData.legalName,
        email: formData.email,
        mobile: formData.mobile
      };
      
      await tenantService.onboarding(apiData);
      onComplete(); // Move to success page
    } catch (err) {
      setError(err.message || 'Onboarding failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch(step) {
      case 1:
        return (
          <BusinessProfileStep 
            formData={formData} 
            setFormData={setFormData}
            onNext={handleOnboard} 
            loading={loading}
            error={error}
          />
        );
      default:
        return <div className="p-12 text-center text-slate-500 font-medium">Coming soon...</div>;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col" style={{ fontFamily: 'var(--font-primary)' }}>
      {/* Header */}
      <header className="px-10 py-5 bg-white border-b border-slate-100 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-10">
          <div className="flex items-center gap-1.5">
            <span className="text-[20px] font-extrabold text-[#0F172A] tracking-tight">Jyotiq</span>
            <span className="text-[20px] font-extrabold text-[#3B82F6] tracking-tight">B2B</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="text-[13px] font-bold text-[#3B82F6] uppercase tracking-wider">
              Step {step} of {totalSteps}
            </div>
            <div className="w-[120px] h-[3px] bg-slate-100 rounded-full">
              <motion.div 
                className="h-full bg-[#3B82F6] rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${(step / totalSteps) * 100}%` }}
              />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-5">
          <button className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
            <HelpCircle size={22} strokeWidth={2.5} />
          </button>
          <div className="w-9 h-9 bg-slate-100 rounded-full flex items-center justify-center text-slate-500">
            <UserCircle size={24} />
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 flex flex-col items-center pt-20 pb-12 px-8 relative overflow-hidden">
        <div className="w-full max-w-[720px] z-10">
          <div className="text-center mb-12">
            <span className="text-[11px] uppercase tracking-[0.25em] font-extrabold text-[#3B82F6] mb-3 block opacity-80">Account Setup</span>
            <h1 className="text-[38px] font-bold text-[#0F172A] mb-3.5 leading-tight">Complete Your Business Profile</h1>
            <p className="text-[#64748B] text-[16px] max-w-[480px] mx-auto leading-relaxed">
              Set up your account to start managing your astrology services
            </p>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="bg-white rounded-[32px] p-12 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.06)] border border-[#F1F5F9]"
            >
              {renderStep()}
            </motion.div>
          </AnimatePresence>

          <div className="mt-12 flex justify-center items-center gap-6 text-[12px] font-bold text-[#94A3B8]">
            <a href="#" className="hover:text-[#64748B] transition-colors">Privacy Policy</a>
            <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
            <a href="#" className="hover:text-[#64748B] transition-colors">Business Terms</a>
            <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
            <a href="#" className="hover:text-[#64748B] transition-colors">Contact Support</a>
          </div>
        </div>

        {/* Floating Auto-fill toast */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="fixed bottom-10 right-10 bg-white rounded-2xl p-4 shadow-[0_20px_50px_rgba(0,0,0,0.12)] border border-[#F1F5F9] flex gap-4 max-w-[300px] items-center"
        >
          <div className="w-10 h-10 rounded-full bg-[#EFF6FF] flex items-center justify-center text-[#3B82F6]">
            <HelpCircle size={20} strokeWidth={2.5} />
          </div>
          <div>
            <h4 className="text-[13px] font-bold text-[#0F172A] mb-0.5">Auto-fill active</h4>
            <p className="text-[11px] text-[#64748B] leading-tight font-medium">We've pre-filled some details from your registration.</p>
          </div>
        </motion.div>
      </main>

      <footer className="px-10 py-8 flex justify-between items-center text-[12px] text-[#94A3B8] font-bold border-t border-slate-50">
        <p>© 2024 GrovIT. All rights reserved.</p>
        <div className="flex gap-6">
          <a href="#" className="hover:text-[#64748B] transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-[#64748B] transition-colors">Terms of Service</a>
          <a href="#" className="hover:text-[#64748B] transition-colors">Support</a>
        </div>
      </footer>
    </div>
  );
};
const BusinessProfileStep = ({ formData, setFormData, onNext, loading, error }) => {
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="space-y-9">
      {error && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-50 text-red-600 p-4 rounded-xl text-sm font-medium border border-red-100"
        >
          {error}
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
        <div className="space-y-3">
          <label className="text-[14px] font-bold text-[#334155] flex items-center gap-1.5">
            Legal Name <span className="text-[#EF4444]">*</span>
          </label>
          <input 
            type="text" 
            name="legalName"
            value={formData.legalName}
            onChange={handleChange}
            placeholder="As per official documents"
            className="w-full px-6 py-4 bg-[#F1F5F9] border-none rounded-2xl focus:ring-2 focus:ring-[#3B82F6] transition-all outline-none text-[15px] font-medium placeholder:text-[#94A3B8]"
            required
          />
        </div>
        <div className="space-y-3">
          <label className="text-[14px] font-bold text-[#334155] flex items-center gap-1.5">
            Business (Tenant) Name <span className="text-[#EF4444]">*</span>
          </label>
          <input 
            type="text" 
            name="tenantName"
            value={formData.tenantName}
            onChange={handleChange}
            placeholder="e.g. Astroraaga AI"
            className="w-full px-6 py-4 bg-[#F1F5F9] border-none rounded-2xl focus:ring-2 focus:ring-[#3B82F6] transition-all outline-none text-[15px] font-medium placeholder:text-[#94A3B8]"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
        <div className="space-y-3">
          <label className="text-[14px] font-bold text-[#334155] flex items-center gap-1.5">
            Mobile Number <span className="text-[#EF4444]">*</span>
          </label>
          <div className="flex gap-3">
            <div className="w-16 flex items-center justify-center bg-[#F1F5F9] rounded-2xl text-[#94A3B8] text-[15px] font-bold border-none">+91</div>
            <input 
              type="text" 
              name="mobile"
              value={formData.mobile}
              onChange={handleChange}
              placeholder="+91 9211225862"
              className="flex-1 px-6 py-4 bg-[#F1F5F9] border-none rounded-2xl focus:ring-2 focus:ring-[#3B82F6] transition-all outline-none text-[15px] font-medium placeholder:text-[#94A3B8]"
              required
            />
          </div>
        </div>
        <div className="space-y-3">
          <label className="text-[14px] font-bold text-[#334155] flex items-center gap-1.5">
            Email ID <span className="text-[#EF4444]">*</span>
          </label>
          <input 
            type="email" 
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="support@grovit.ai"
            className="w-full px-6 py-4 bg-[#F1F5F9] border-none rounded-2xl focus:ring-2 focus:ring-[#3B82F6] transition-all outline-none text-[15px] font-medium placeholder:text-[#94A3B8]"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
        <div className="space-y-3">
          <label className="text-[14px] font-bold text-[#334155] flex items-center gap-1.5">
            PAN Card <span className="text-[#EF4444]">*</span>
          </label>
          <input 
            type="text" 
            name="panCard"
            value={formData.panCard}
            onChange={handleChange}
            placeholder="ABCCA8038Q"
            className="w-full px-6 py-4 bg-[#F1F5F9] border-none rounded-2xl focus:ring-2 focus:ring-[#3B82F6] transition-all outline-none text-[15px] font-bold placeholder:text-[#94A3B8] uppercase"
            required
          />
        </div>
        <div className="space-y-3">
          <label className="text-[14px] font-bold text-[#334155] flex items-center gap-1.5">
            Tenant Code <span className="text-[#EF4444]">*</span>
          </label>
          <input 
            type="text" 
            name="tenantCode"
            value={formData.tenantCode}
            onChange={handleChange}
            placeholder="PRMOTO-B2B-001"
            className="w-full px-6 py-4 bg-[#F1F5F9] border-none rounded-2xl focus:ring-2 focus:ring-[#3B82F6] transition-all outline-none text-[15px] font-medium placeholder:text-[#94A3B8]"
            required
          />
        </div>
      </div>

      <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="flex items-center gap-2.5 text-[#94A3B8] text-[12px] font-bold">
          <ShieldCheck size={18} strokeWidth={2.5} className="text-[#CBD5E1]" />
          <span>Your data is secured with AES-256 encryption.</span>
        </div>
        <button 
          onClick={onNext}
          disabled={loading}
          className={`w-full md:w-auto px-12 py-4.5 bg-[#0061FF] text-white rounded-2xl font-bold text-[16px] flex items-center justify-center gap-2.5 transition-all shadow-[0_12px_24px_-8px_rgba(0,97,255,0.4)] group ${loading ? 'opacity-70 cursor-not-allowed' : 'hover:bg-blue-700'}`}
        >
          {loading ? 'Processing...' : 'Continue'}
          {!loading && <ChevronRight size={22} strokeWidth={3} className="group-hover:translate-x-1 transition-transform" />}
        </button>
      </div>
    </div>
  );
};


export default OnboardingFlow;
