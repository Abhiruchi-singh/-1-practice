import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    ChevronDown,
    Menu,
    X
} from 'lucide-react';
import grovitLogo from '../../assets/grovit-logo.png';

const Navbar2 = () => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [activeDropdown, setActiveDropdown] = useState(null);
    const navigate = useNavigate();
    const location = useLocation();

    const navItems = [
        { id: 'home', label: 'Home', path: '/' },
        { id: 'astrologers', label: 'Advisors', path: '/advisor-tools' },
        { id: 'pricing', label: 'Pricing', path: '/pricing' },
        { id: 'contact', label: 'Contact', path: '/contact' }
    ];

    return (
        <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-100/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-20">
                    {/* Logo Section */}
                        <button
                            type="button"
                            onClick={() => navigate('/')}
                            className="flex items-center cursor-pointer"
                            aria-label="Go to home"
                        >
                            <img
                                src={grovitLogo}
                                alt="Grovit"
                                className="h-9 sm:h-10 w-auto object-contain"
                                draggable={false}
                            />
                        </button>

                    {/* Desktop Navigation */}
                    <div className="hidden lg:flex items-center gap-x-8 text-sm font-semibold text-slate-600">
                        {navItems.map((item) => (
                            <div key={item.id} className="relative group">
                                <a
                                    href={item.path}
                                    className={`hover:text-indigo-600 transition-all duration-200 relative py-2 ${location.pathname === item.path ? 'text-indigo-600' : ''}`}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        navigate(item.path);
                                    }}
                                >
                                    {item.label}
                                    {location.pathname === item.path && (
                                        <div className="absolute -bottom-1 left-0 w-full h-0.5 bg-indigo-600 rounded-full"></div>
                                    )}
                                </a>
                            </div>
                        ))}
                    </div>

                    {/* Desktop Actions */}
                    <div className="hidden lg:flex items-center gap-4">
                        <button 
                            className="text-slate-600 hover:text-indigo-600 font-bold text-sm px-4 py-2 transition-colors cursor-pointer"
                            onClick={() => navigate('/login')}
                        >
                            Login
                        </button>
                        <button
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-full font-bold text-sm transition-all shadow-md shadow-indigo-100 hover:shadow-indigo-200 transform hover:-translate-y-0.5"
                            onClick={() => navigate('/contact')}
                        >
                            Book Demo
                        </button>
                    </div>

                    {/* Mobile Menu Toggle */}
                    <div className="lg:hidden">
                        <button 
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            className="p-2 text-slate-600 hover:text-indigo-600 transition-colors"
                        >
                            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Menu Overlay */}
            {isMenuOpen && (
                <div className="lg:hidden absolute top-20 left-0 w-full bg-white border-b border-slate-100 shadow-xl z-50 animate-in fade-in slide-in-from-top-4 duration-200">
                    <div className="px-4 py-6 space-y-4">
                        {navItems.map((item) => (
                            <a
                                key={item.id}
                                href={item.path}
                                className={`block text-base font-semibold py-2 border-b border-slate-50 last:border-0 ${location.pathname === item.path ? 'text-indigo-600' : 'text-slate-700'}`}
                                onClick={(e) => {
                                    e.preventDefault();
                                    navigate(item.path);
                                    setIsMenuOpen(false);
                                }}
                            >
                                {item.label}
                            </a>
                        ))}
                        <div className="pt-4 flex flex-col gap-3">
                            <button 
                                className="w-full text-center py-3 text-slate-700 font-bold border border-slate-200 rounded-xl"
                                onClick={() => {
                                    navigate('/login');
                                    setIsMenuOpen(false);
                                }}
                            >
                                Login
                            </button>
                            <button 
                                className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold shadow-lg shadow-indigo-100"
                                onClick={() => {
                                    navigate('/contact');
                                    setIsMenuOpen(false);
                                }}
                            >
                                Book Demo
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </nav>
    );
};

export default Navbar2;