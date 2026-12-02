import React, { useState, useEffect } from 'react';
import { Bell, User, Calendar, MessageSquare, ChevronDown, LogOut, Settings, Video, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import bookingService from '../../services/bookingService';
import chatService from '../../services/chatService';
import { clearAuthSession, getAuthItem } from '../../utils/authSessionStorage.js';

const Navbar = () => {
    const navigate = useNavigate();
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [notifications, setNotifications] = useState(0);
    const [upcomingSession, setUpcomingSession] = useState(null);
    const [userData, setUserData] = useState(() => {
        try {
            const stored = getAuthItem('user');
            return stored ? JSON.parse(stored) : null;
        } catch (e) { return null; }
    });

    useEffect(() => {
        // Load user from tab session storage
        const storedUser = getAuthItem('user');
        if (storedUser) {
            try {
                setUserData(JSON.parse(storedUser));
            } catch (e) {
                console.error("Failed to parse user data", e);
            }
        }

        const fetchData = async () => {
            try {
                // Fetch Bookings
                const bookingsRes = await bookingService.fetchAppointments();
                if (bookingsRes.status === 0) {
                    const bookings = bookingsRes.data?.bookings?.web_consultation_bookings || [];
                    const nextSession = bookings.find(b => b.is_completed === 'pending');
                    if (nextSession) {
                        setUpcomingSession({
                            clientName: nextSession.name,
                            time: nextSession.scheduled_time || 'TBD',
                            id: nextSession.booking_id
                        });
                    }
                }

                // Fetch Contacts for Notification Count
                // We'll count contacts that might have unread messages if the API supports it
                // For now, we'll try to fetch contacts and see if there's any unread indicator
                const contactsRes = await chatService.fetchContacts(1, 10);
                if (contactsRes?.response?.data) {
                    // Logic for unread messages if available, otherwise mock a small number for UI
                    // Many chat APIs include an unread_count or similar
                    const unreadCount = contactsRes.response.data.filter(c => c.unread_count > 0).length;
                    setNotifications(unreadCount > 0 ? unreadCount : 0);
                }
            } catch (err) {
                console.error("Navbar data fetch failed", err);
            }
        };

        fetchData();
        // Refresh every minute
        const interval = setInterval(fetchData, 60000);
        return () => clearInterval(interval);
    }, []);

    // Close dropdown on click outside
    useEffect(() => {
        const handleClick = () => setIsProfileOpen(false);
        window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, []);

    const handleLogout = () => {
        clearAuthSession();
        navigate('/login');
    };

    return (
        <header className="h-12 px-6 bg-white/80 backdrop-blur-md border-b border-slate-100 flex items-center justify-between sticky top-0 z-40 transition-all">
            {/* Left side empty */}
            <div className="flex items-center gap-4">
            </div>

            {/* Right side tools */}
            <div className="flex items-center gap-5">
                
                {/* Upcoming Session - Subtle Version */}
                {/* <AnimatePresence>
                    {upcomingSession && (
                        <motion.div 
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="hidden md:flex items-center gap-2.5 px-3.5 py-1.5 bg-blue-50/60 border border-blue-100 rounded-xl cursor-pointer hover:bg-blue-100/60 transition-all group shadow-sm shadow-blue-50"
                            onClick={() => navigate('/dashboard/live')}
                        >
                            <div className="relative">
                                <Video size={14} className="text-blue-600" />
                                <span className="absolute -top-0.5 -right-0.5 flex h-1.5 w-1.5">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-600"></span>
                                </span>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-[8px] font-black text-blue-600/70 uppercase tracking-widest leading-none mb-0.5">Next Session</span>
                                <span className="text-[10px] font-bold text-slate-900 leading-none">{upcomingSession.clientName} · {upcomingSession.time}</span>
                            </div>
                            <ChevronRight size={12} className="text-blue-400 group-hover:translate-x-0.5 transition-all" />
                        </motion.div>
                    )}
                </AnimatePresence> */}

                <div className="flex items-center gap-4">
                    {/* Notifications - Icon Style */}
                    <button 
                        onClick={() => navigate('/dashboard/client-chat')}
                        className="p-1.5 text-slate-400 hover:text-blue-600 transition-all relative"
                    >
                        <Bell size={22} strokeWidth={1.5} />
                        {notifications > 0 && (
                            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
                        )}
                    </button>

                    {/* Settings Gear */}
                    <button 
                        onClick={() => navigate('/dashboard/profile')}
                        className="p-1.5 text-slate-400 hover:text-blue-600 transition-all"
                    >
                        <Settings size={22} strokeWidth={1.5} />
                    </button>

                    {/* Profile Initials Avatar */}
                    <div className="relative ml-2" onClick={(e) => e.stopPropagation()}>
                        <button 
                            onClick={() => setIsProfileOpen(!isProfileOpen)}
                            className="w-10 h-10 rounded-full border-[3px] border-blue-50 flex items-center justify-center bg-[#1389B5] text-white shadow-sm hover:scale-105 transition-all active:scale-95 transition-transform"
                        >
                            <span className="text-[13px] font-bold tracking-tight">
                                {(() => {
                                    const displayName = userData?.fullName || userData?.full_name || userData?.name || 'User';
                                    return displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
                                })()}
                            </span>
                        </button>

                    <AnimatePresence>
                        {isProfileOpen && (
                            <motion.div 
                                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                                className="absolute top-full right-0 mt-2.5 w-52 bg-white rounded-2xl shadow-[0_10px_30px_-5px_rgba(0,0,0,0.1)] border border-slate-100 p-1.5 z-50"
                            >
                                <div className="px-3 py-3 border-b border-slate-50 mb-1 flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-[#1389B5] text-white shrink-0 shadow-sm border border-blue-50/50">
                                        <span className="text-[12px] font-bold tracking-tight">
                                            {(() => {
                                                const displayName = userData?.fullName || userData?.full_name || userData?.name || 'User';
                                                return displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
                                            })()}
                                        </span>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-bold text-slate-900 truncate">{userData?.fullName || userData?.full_name || userData?.name}</p>
                                        <p className="text-[9px] text-slate-400 font-medium truncate">{userData?.email}</p>
                                    </div>
                                </div>

                                {/* Stats Card inside Dropdown */}
                                <div className="px-1.5 py-1">
                                    <div className="bg-slate-50/80 rounded-xl p-2.5 border border-slate-100 flex items-center justify-between gap-2">
                                        <div className="flex flex-col">
                                            <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest">Active Users</span>
                                            <span className="text-[11px] font-bold text-slate-700">01 Member</span>
                                        </div>
                                        <div className="h-6 w-px bg-slate-200/60" />
                                        <div className="flex flex-col items-end">
                                            <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest text-right">Current Plan</span>
                                            {(() => {
                                                const business = JSON.parse(getAuthItem('business') || '{}');
                                                const plan = business?.package_name || business?.plan_name || 'Standard';
                                                return (
                                                    <span className="text-[10px] font-bold text-blue-600 truncate max-w-[80px]">{plan}</span>
                                                );
                                            })()}
                                        </div>
                                    </div>
                                </div>
                                
                                <button 
                                    onClick={() => navigate('/dashboard/users')}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-slate-50 transition-all text-left mt-1"
                                >
                                    <Settings size={14} className="text-slate-400" />
                                    <span className="text-[11px] font-bold text-slate-700">Users</span>
                                </button>
                                <div className="h-px bg-slate-50 my-1 mx-1.5" />
                                <button 
                                    onClick={handleLogout}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-rose-50 transition-all text-left group"
                                >
                                    <LogOut size={14} className="text-slate-400 group-hover:text-rose-600 transition-colors" />
                                    <span className="text-[11px] font-bold text-slate-700 group-hover:text-rose-600">Logout</span>
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    </header>
    );
};

export default Navbar;
