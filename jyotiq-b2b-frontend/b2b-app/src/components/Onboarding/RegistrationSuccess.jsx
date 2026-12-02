import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Rocket, ShieldCheck, ChevronRight } from 'lucide-react';

const RegistrationSuccess = ({ onContinue }) => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center pt-16 px-8 relative overflow-hidden" style={{ fontFamily: 'var(--font-primary)' }}>
      {/* Background Decorations */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[600px] bg-[#EEF2FF]/50 rounded-full blur-[120px] -mt-[300px]"></div>
      
      <div className="z-10 w-full max-w-[580px] text-center">
        <div className="mb-14 flex justify-center">
          <div className="flex items-center gap-1.5 bg-white px-4 py-2 rounded-xl shadow-[0_4px_12px_rgba(0,0,0,0.03)] border border-slate-50">
            <div className="w-5 h-5 bg-[#2563EB] rounded-[4px] flex items-center justify-center">
              <span className="text-white text-[9px] transform -rotate-45 font-bold">✦</span>
            </div>
            <span className="text-[15px] font-extrabold text-[#0F172A] tracking-tight">Jyotiq</span>
            <span className="text-[15px] font-extrabold text-[#3B82F6] tracking-tight">B2B</span>
          </div>
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="bg-white rounded-[40px] p-14 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.08)] border border-slate-50 flex flex-col items-center mb-10 relative"
        >
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", damping: 15, stiffness: 200, delay: 0.2 }}
            className="w-16 h-16 bg-[#EFF6FF] text-[#3B82F6] rounded-full flex items-center justify-center mb-10 shadow-[0_8px_20px_rgba(59,130,246,0.1)]"
          >
            <CheckCircle2 size={32} strokeWidth={2.5} />
          </motion.div>

          <h1 className="text-[36px] font-bold text-[#0F172A] mb-3 leading-tight">Your Account is Ready</h1>
          <p className="text-[#64748B] text-[16px] max-w-[320px] mx-auto mb-10 leading-relaxed font-medium">
            Your GrovIT workspace has been successfully created.
          </p>

          <button 
            onClick={onContinue}
            className="w-full bg-[#0061FF] text-white py-5 rounded-2xl font-bold text-[17px] hover:bg-blue-700 transition-all shadow-[0_12px_32px_-8px_rgba(0,97,255,0.45)] flex items-center justify-center gap-2.5 group"
          >
            Continue to Plans
            <ChevronRight size={22} strokeWidth={3} className="group-hover:translate-x-1 transition-transform" />
          </button>

          <p className="mt-8 text-[14px] font-bold text-[#94A3B8]">
            Need help? <a href="#" className="font-bold text-[#3B82F6] hover:underline">Contact Sales Support</a>
          </p>
        </motion.div>

        <div className="grid grid-cols-2 gap-7 px-2">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white/40 backdrop-blur-md rounded-[28px] p-7 border border-white text-left shadow-[0_8px_24px_rgba(0,0,0,0.02)]"
          >
            <div className="w-12 h-12 bg-white text-[#3B82F6] rounded-2xl flex items-center justify-center mb-5 shadow-sm">
              <Rocket size={24} strokeWidth={2.5} />
            </div>
            <h4 className="text-[15px] font-bold text-[#0F172A] mb-2.5 tracking-tight">Quick Start</h4>
            <p className="text-[12px] text-[#64748B] leading-[1.6] font-medium">
              Configure your company profile and invite your first team members to the workspace.
            </p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white/40 backdrop-blur-md rounded-[28px] p-7 border border-white text-left shadow-[0_8px_24px_rgba(0,0,0,0.02)]"
          >
            <div className="w-12 h-12 bg-white text-[#3B82F6] rounded-2xl flex items-center justify-center mb-5 shadow-sm">
              <ShieldCheck size={24} strokeWidth={2.5} />
            </div>
            <h4 className="text-[15px] font-bold text-[#0F172A] mb-2.5 tracking-tight">Secure Access</h4>
            <p className="text-[12px] text-[#64748B] leading-[1.6] font-medium">
              Enterprise-grade encryption and 2FA settings are ready for your initial setup.
            </p>
          </motion.div>
        </div>

        <div className="mt-20 flex justify-center gap-6 opacity-20 grayscale">
          <div className="w-10 h-10 bg-slate-300 rounded-lg"></div>
          <div className="w-10 h-10 bg-slate-300 rounded-lg"></div>
          <div className="w-10 h-10 bg-slate-300 rounded-lg"></div>
        </div>

        <p className="mt-12 mb-12 text-[12px] text-[#94A3B8] font-bold">
          © 2026 GrovIT Technologies. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default RegistrationSuccess;
