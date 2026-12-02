import React, { useState } from 'react';
import { 
  ChevronRight, 
  Search, 
  Info, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  MoreHorizontal,
  Sparkles,
  Download,
  Plus
} from 'lucide-react';

const CreateSession = () => {
  const [mode, setMode] = useState('Online');
  const [status, setStatus] = useState('Confirmed');

  return (
    <div className="p-8 max-w-[1400px] mx-auto animate-in fade-in duration-700">
      {/* Breadcrumb & Header */}
      <nav className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">
        <span>Bookings</span>
        <ChevronRight size={12} />
        <span className="text-slate-600">Manual Creation</span>
      </nav>

      <div className="flex justify-between items-center mb-10">
        <h1 className="text-4xl font-black text-slate-900 tracking-tight">New Session</h1>
        <div className="px-4 py-1.5 bg-cyan-100 text-cyan-700 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
          <div className="w-1.5 h-1.5 bg-cyan-600 rounded-full" />
          Internal Client
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Column (Forms) */}
        <div className="lg:col-span-8 space-y-10">
          {/* Client Details Section */}
          <section className="bg-white p-10 rounded-2xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2.5 bg-[#dbeafe] text-[#1e40af] rounded-xl">
                 <Search size={20} />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Client Details</h2>
            </div>
            
            <div className="space-y-8">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Client Name</label>
                <div className="relative group">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#1d4ed8] transition-colors" size={18} />
                  <input 
                    type="text" 
                    placeholder="Search or type full name..." 
                    className="w-full bg-slate-50 border-2 border-transparent rounded-[20px] p-5 pl-14 text-sm font-medium focus:ring-4 ring-blue-500/10 focus:bg-white focus:border-blue-100 transition-all outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Contact Phone</label>
                  <input 
                    type="tel" 
                    placeholder="+1 (555) 000-0000" 
                    className="w-full bg-slate-50 border-2 border-transparent rounded-[20px] p-5 text-sm font-medium focus:ring-4 ring-blue-500/10 focus:bg-white focus:border-blue-100 transition-all outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Contact Email</label>
                  <input 
                    type="email" 
                    placeholder="client@example.com" 
                    className="w-full bg-slate-50 border-2 border-transparent rounded-[20px] p-5 text-sm font-medium focus:ring-4 ring-blue-500/10 focus:bg-white focus:border-blue-100 transition-all outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Session Information Section */}
          <section className="bg-white p-10 rounded-2xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                 <Sparkles size={20} />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Session Information</h2>
            </div>

            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Session Type</label>
                  <select className="w-full bg-slate-50 border-2 border-transparent rounded-[20px] p-5 text-sm font-semibold focus:ring-4 ring-blue-500/10 focus:bg-white focus:border-blue-100 transition-all outline-none appearance-none">
                    <option>Natal Chart Reading</option>
                    <option>PLR Session</option>
                    <option>Transit Analysis</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Mode</label>
                  <div className="bg-slate-100 p-1.5 rounded-[20px] flex gap-2 h-full items-center">
                    <button 
                      onClick={() => setMode('Online')}
                      className={`flex-1 py-3 text-sm font-bold rounded-[14px] transition-all ${mode === 'Online' ? 'bg-white text-[#1e40af] shadow-sm shadow-slate-200' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      Online
                    </button>
                    <button 
                      onClick={() => setMode('In-Person')}
                      className={`flex-1 py-3 text-sm font-bold rounded-[14px] transition-all ${mode === 'In-Person' ? 'bg-white text-[#1e40af] shadow-sm shadow-slate-200' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      In-Person
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Date</label>
                  <div className="relative group">
                    <Calendar className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#1d4ed8] transition-colors" size={18} />
                    <input 
                      type="text" 
                      placeholder="mm/dd/yyyy"
                      className="w-full bg-slate-50 border-2 border-transparent rounded-[20px] p-5 pl-14 text-sm font-medium focus:ring-4 ring-blue-500/10 focus:bg-white focus:border-blue-100 transition-all outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Time</label>
                  <div className="relative group">
                    <Clock className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#1d4ed8] transition-colors" size={18} />
                    <input 
                      type="text" 
                      placeholder="-- : -- --"
                      className="w-full bg-slate-50 border-2 border-transparent rounded-[20px] p-5 pl-14 text-sm font-medium focus:ring-4 ring-blue-500/10 focus:bg-white focus:border-blue-100 transition-all outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Initial Notes</label>
                <textarea 
                  placeholder="Mention any specific concerns or transit focuses..."
                  className="w-full bg-slate-50 border-2 border-transparent rounded-[24px] p-6 text-sm font-medium min-h-[160px] focus:ring-4 ring-blue-500/10 focus:bg-white focus:border-blue-100 transition-all outline-none resize-none leading-relaxed"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column (Status & Actions) */}
        <div className="lg:col-span-4 space-y-10">
          {/* Booking Status Section */}
          <section className="bg-white p-10 rounded-2xl border border-slate-100 shadow-sm">
            <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-8">Booking Status</h2>
            <div className="space-y-4">
              <button 
                onClick={() => setStatus('Confirmed')}
                className={`w-full flex items-center justify-between p-6 rounded-[24px] border-2 transition-all ${status === 'Confirmed' ? 'bg-blue-50/30 border-blue-500' : 'border-slate-50 bg-slate-50/50 hover:bg-white hover:border-slate-100'}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`p-1.5 rounded-full ${status === 'Confirmed' ? 'text-[#1e40af]' : 'text-slate-300'}`}>
                    <CheckCircle2 size={24} fill={status === 'Confirmed' ? 'currentColor' : 'none'} className={status === 'Confirmed' ? 'fill-blue-100' : ''} />
                  </div>
                  <div className="text-left">
                    <p className={`text-sm font-bold ${status === 'Confirmed' ? 'text-slate-900' : 'text-slate-500'}`}>Confirmed</p>
                    <p className="text-[10px] text-slate-400">Ready to schedule</p>
                  </div>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${status === 'Confirmed' ? 'border-blue-600' : 'border-slate-300'}`}>
                  {status === 'Confirmed' && <div className="w-2.5 h-2.5 bg-[#1d4ed8] rounded-full" />}
                </div>
              </button>

              <button 
                onClick={() => setStatus('Tentative')}
                className={`w-full flex items-center justify-between p-6 rounded-[24px] border-2 transition-all ${status === 'Tentative' ? 'bg-blue-50/30 border-blue-500' : 'border-slate-50 bg-slate-50/50 hover:bg-white hover:border-slate-100'}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`p-1.5 rounded-full ${status === 'Tentative' ? 'text-indigo-600' : 'text-slate-300'}`}>
                    <MoreHorizontal size={24} />
                  </div>
                  <div className="text-left">
                    <p className={`text-sm font-bold ${status === 'Tentative' ? 'text-slate-900' : 'text-slate-500'}`}>Tentative</p>
                    <p className="text-[10px] text-slate-400">Waiting for payment</p>
                  </div>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${status === 'Tentative' ? 'border-blue-600' : 'border-slate-300'}`}>
                  {status === 'Tentative' && <div className="w-2.5 h-2.5 bg-[#1d4ed8] rounded-full" />}
                </div>
              </button>
            </div>
          </section>

          {/* Info Card */}
          <div className="bg-[#1d4ed8] rounded-2xl p-10 text-white relative overflow-hidden group shadow-xl shadow-sm">
             <div className="relative z-10 flex flex-col h-full">
                <div className="bg-white/20 p-2 w-fit rounded-lg mb-6">
                  <Info size={18} />
                </div>
                <p className="text-sm font-medium leading-relaxed mb-10">
                  Manual bookings are instantly added to your dashboard and sync with your AI calendar for conflict checks.
                </p>
                <div className="mt-auto pointer-events-none opacity-20 absolute -right-4 -bottom-4 rotate-12 group-hover:rotate-0 transition-transform duration-700">
                   <Calendar size={120} fill="currentColor" />
                </div>
             </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-4">
            <button className="w-full bg-[#1d4ed8] hover:bg-[#1e40af] text-white p-6 rounded-[24px] font-bold flex items-center justify-center gap-3 shadow-lg shadow-sm transition-all active:scale-[0.98]">
              <div className="p-1 rounded bg-white/20">
                <CheckCircle2 size={16} />
              </div>
              Create Booking
            </button>
            <button className="w-full bg-white border-2 border-slate-100 text-slate-600 p-6 rounded-[24px] font-bold hover:bg-slate-50 transition-all">
              Save as Draft
            </button>
          </div>

          {/* Decorative Image Card */}
          <div className="rounded-2xl overflow-hidden aspect-[4/3] bg-slate-900 border border-slate-100 shadow-sm relative group">
             <img src="https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=1000&auto=format&fit=crop" alt="Cosmos" className="w-full h-full object-cover opacity-60 group-hover:scale-110 transition-transform duration-1000" />
             <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-80" />
             <div className="absolute bottom-6 left-6">
                <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Astro Intelligence</p>
                <h4 className="text-white font-bold leading-tight mt-1">Ready for the stars?</h4>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateSession;
