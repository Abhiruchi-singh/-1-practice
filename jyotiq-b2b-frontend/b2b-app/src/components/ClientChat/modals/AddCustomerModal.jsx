import React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';

// ── Add Customer Modal ────────────────────────────────────────────────────────
const AddCustomerModal = ({ isOpen, onClose }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <motion.div 
                initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
            >
                <div className="p-6 border-b border-[#e9edef] flex items-center justify-between">
                    <div>
                        <h3 className="text-base font-bold text-[#111b21]">Add New Client</h3>
                        <p className="text-[10px] text-[#8696a0] font-bold uppercase tracking-widest mt-1">Manual Registry Entry</p>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl text-[#8696a0] hover:text-[#111b21] hover:bg-[#f0f2f5] transition-all"><X size={18} /></button>
                </div>
                <div className="p-8 space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-bold text-[#8696a0] uppercase tracking-widest ml-1">Full Name</label>
                            <input type="text" placeholder="e.g. John Doe" className="w-full px-4 py-2.5 bg-[#f0f2f5] border border-[#e9edef] rounded-xl text-[11px] font-medium focus:bg-white focus:border-[#1d4ed8] outline-none transition-all" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-bold text-[#8696a0] uppercase tracking-widest ml-1">Email Address</label>
                            <input type="email" placeholder="john@example.com" className="w-full px-4 py-2.5 bg-[#f0f2f5] border border-[#e9edef] rounded-xl text-[11px] font-medium focus:bg-white focus:border-[#1d4ed8] outline-none transition-all" />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-[9px] font-bold text-[#8696a0] uppercase tracking-widest ml-1">Mobile Number</label>
                        <div className="flex gap-2">
                            <input type="text" placeholder="+91" className="w-16 px-3 py-2.5 bg-[#f0f2f5] border border-[#e9edef] rounded-xl text-[11px] font-medium text-center outline-none" />
                            <input type="text" placeholder="98765 43210" className="flex-1 px-4 py-2.5 bg-[#f0f2f5] border border-[#e9edef] rounded-xl text-[11px] font-medium focus:bg-white focus:border-[#1d4ed8] outline-none transition-all" />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-bold text-[#8696a0] uppercase tracking-widest ml-1">Category</label>
                            <select className="w-full px-4 py-2.5 bg-[#f0f2f5] border border-[#e9edef] rounded-xl text-[11px] font-medium outline-none">
                                <option>New Discovery</option>
                                <option>Hot Lead</option>
                                <option>Consulted</option>
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-bold text-[#8696a0] uppercase tracking-widest ml-1">Origin</label>
                            <input type="text" placeholder="e.g. Instagram" className="w-full px-4 py-2.5 bg-[#f0f2f5] border border-[#e9edef] rounded-xl text-[11px] font-medium outline-none" />
                        </div>
                    </div>
                    <button className="w-full py-3 bg-[#1d4ed8] text-white rounded-2xl text-[11px] font-bold uppercase tracking-[0.2em] shadow-sm hover:bg-[#1e40af] transition-all mt-4">
                        Register
                    </button>
                </div>
            </motion.div>
        </div>
    );
};

export default AddCustomerModal;

