import React from 'react';
import { motion } from 'framer-motion';
import { X, Mail, Phone, MapPin, Calendar as CalendarIcon, Clock } from 'lucide-react';
import { formatContactPhoneDisplay } from '../../../constants/countryCodes';
import { formatDate, initials, avatarColor } from '../utils/displayHelpers';

// ── User Detail Drawer (Intelligence Node Info) ───────────────────────────────
const UserDrawer = ({ user, bookings, isOpen, onClose }) => {
    if (!isOpen || !user) return null;
    const userBookings = bookings.filter(b => b.user_id === user.user_id);

    return (
        <div className="fixed inset-0 z-50 flex justify-end" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="absolute inset-0 bg-[#111b21]/10 backdrop-blur-[2px]" onClick={onClose} />
            <motion.div
                initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="relative w-full max-w-sm bg-white shadow-2xl flex flex-col h-full overflow-hidden"
            >
                <div className="p-4 border-b border-[#e9edef] flex items-center justify-between shrink-0">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8696a0]">Client Profile</h3>
                    <button onClick={onClose} className="p-1.5 rounded-lg text-[#8696a0] hover:bg-[#f0f2f5] transition-all"><X size={16} /></button>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-6">
                    <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-base font-bold shrink-0 shadow-sm ${avatarColor(user.user_id)}`}>
                            {initials(user.name)}
                        </div>
                        <div>
                            <h4 className="font-bold text-[#111b21] text-sm leading-none">{user.name}</h4>
                            <p className="text-[10px] text-[#8696a0] font-bold uppercase tracking-widest mt-1.5">User ID: {user.user_id}</p>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <p className="text-[9px] font-bold text-[#8696a0] uppercase tracking-widest">Registry Data</p>
                        {[
                            { icon: Mail, label: 'Email', value: user.email },
                            { icon: Phone, label: 'Mobile', value: formatContactPhoneDisplay(user) },
                            { icon: MapPin, label: 'Origin', value: user.birth_place },
                            { icon: CalendarIcon, label: 'Cycle Start', value: formatDate(user.birth_date) },
                            { icon: Clock, label: 'Cycle Time', value: user.birth_time || '—' },
                        ].map(({ icon: Icon, label, value }, i) => (
                            <div key={i} className="flex items-start gap-3">
                                <div className="w-7 h-7 rounded-lg bg-[#f0f2f5] flex items-center justify-center shrink-0 border border-[#e9edef]">
                                    <Icon size={12} className="text-[#8696a0]" strokeWidth={2.5} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[8px] font-bold text-[#8696a0] uppercase tracking-widest leading-none mb-1">{label}</p>
                                    <p className="text-[11px] font-bold text-[#3b4a54] truncate">{value || 'N/A'}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="space-y-3">
                        <p className="text-[9px] font-bold text-[#8696a0] uppercase tracking-widest">History ({userBookings.length})</p>
                        <div className="space-y-2">
                            {userBookings.map((b) => (
                                <div key={b.booking_id} className="bg-[#f0f2f5]/50 rounded-xl p-3 border border-[#e9edef] flex items-center justify-between gap-3 group hover:border-[#93c5fd] transition-all">
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-bold text-[#111b21] truncate group-hover:text-[#1d4ed8] transition-colors">{b.service_name}</p>
                                        <p className="text-[9px] text-[#8696a0] font-bold mt-1 uppercase tracking-tight">{b.scheduled_date} · {b.scheduled_time || 'TBD'}</p>
                                    </div>
                                    <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-widest ${b.is_completed === 'completed' ? 'bg-[#dbeafe] text-[#1e40af]' : 'bg-[#e8f4fb] text-[#1565c0]'}`}>
                                        {b.is_completed}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default UserDrawer;

