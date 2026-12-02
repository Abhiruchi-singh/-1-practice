import React from 'react';
import { 
  Mic, 
  Video, 
  ScreenShare, 
  PhoneOff, 
  MoreHorizontal, 
  Bell, 
  Settings, 
  ChevronRight, 
  Calendar, 
  MapPin, 
  Bold, 
  Italic, 
  List, 
  Sparkles 
} from 'lucide-react';

const LiveSession = () => {
  return (
    <div className="flex flex-col h-full bg-[#f8fafc] overflow-hidden">
      {/* Top Header */}
      <header className="h-20 bg-white border-b border-slate-100 px-10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Live Session</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <div className="flex items-center gap-1.5 px-2 py-0.5 bg-red-50 text-red-600 rounded-md border border-red-100">
                <div className="w-1.5 h-1.5 bg-red-600 rounded-full animate-pulse" />
                <span className="text-[9px] font-bold uppercase tracking-widest">Live</span>
              </div>
              <span className="text-[10px] text-slate-400 font-medium">Natal Chart Reading • Sarah Mitchell</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2 text-slate-700 font-mono text-sm bg-slate-100/50 px-4 py-2 rounded-xl border border-slate-200/50 shadow-sm">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            45:12
          </div>
          <div className="flex items-center gap-3">
            <button className="p-2.5 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all relative">
              <Bell size={20} />
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-blue-500 rounded-full border-2 border-white" />
            </button>
            <button className="p-2.5 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all"><Settings size={20} /></button>
            <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden ml-2 border-2 border-white shadow-md cursor-pointer hover:scale-105 transition-all">
              <img src="https://i.pravatar.cc/150?u=me" alt="Me" />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Video Area (Left) */}
        <div className="flex-1 p-10 flex flex-col gap-8 overflow-y-auto">
          <div className="relative flex-1 bg-slate-900 rounded-[40px] overflow-hidden shadow-2xl border-2 border-white/50">
            {/* Main Video (Client) */}
            <div className="absolute inset-0 flex items-center justify-center">
               <img src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=2000&auto=format&fit=crop" alt="Client" className="w-full h-full object-cover opacity-90 scale-105" />
            </div>
            
            {/* Label */}
            <div className="absolute top-8 left-8 flex items-center gap-2.5 px-4 py-2 bg-black/40 backdrop-blur-xl rounded-xl text-white text-xs border border-white/20 shadow-lg">
              <div className="h-2.5 w-2.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.55)]" />
              Sarah Mitchell (Client)
            </div>

            {/* PIP (Me) */}
            <div className="absolute bottom-8 right-8 w-56 h-36 bg-slate-800 rounded-3xl overflow-hidden border-2 border-white/30 shadow-2xl group cursor-pointer hover:scale-105 transition-all duration-500">
              <img src="https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=500&auto=format&fit=crop" alt="Me" className="w-full h-full object-cover" />
              <div className="absolute bottom-3 left-3 px-2 py-0.5 bg-black/50 backdrop-blur-md text-[9px] font-bold uppercase tracking-wider text-white rounded-md">You</div>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="flex items-center justify-center gap-4 bg-white/80 backdrop-blur-2xl border border-white py-5 px-10 rounded-2xl shadow-2xl shadow-slate-200/60 w-fit mx-auto -mt-6 relative z-10 transition-all hover:shadow-sm/30">
            <button className="p-3.5 bg-slate-100/80 text-slate-600 rounded-2xl hover:bg-blue-50 hover:text-[#1e40af] transition-all">
              <Mic size={22} />
            </button>
            <button className="p-3.5 bg-slate-100/80 text-slate-600 rounded-2xl hover:bg-blue-50 hover:text-[#1e40af] transition-all">
              <Video size={22} />
            </button>
            <button className="px-8 py-3.5 bg-[#1d4ed8] text-white rounded-2xl font-bold flex items-center gap-3 hover:bg-[#1e40af] transition-all shadow-lg shadow-sm">
              <ScreenShare size={20} />
              <span className="text-sm">Share Screen</span>
            </button>
            <button className="px-10 py-3.5 bg-red-500 text-white rounded-2xl font-bold flex items-center gap-3 hover:bg-red-600 transition-all shadow-lg shadow-red-200">
              <PhoneOff size={20} />
              <span className="text-sm">End Session</span>
            </button>
            <button className="p-3.5 bg-slate-100/80 text-slate-600 rounded-2xl hover:bg-blue-50 hover:text-[#1e40af] transition-all">
              <MoreHorizontal size={22} />
            </button>
          </div>
        </div>

        {/* Info Panel (Right) */}
        <div className="w-[420px] border-l border-slate-100 bg-white p-10 flex flex-col space-y-8 overflow-y-auto shrink-0">
          {/* Client Details */}
          <section className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-slate-900">Client Details</h2>
              <span className="px-2 py-1 bg-cyan-50 text-cyan-600 rounded text-[10px] font-bold uppercase tracking-widest">Premium Chart</span>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-100 transition-all hover:bg-white hover:shadow-sm">
                <div className="w-12 h-12 bg-blue-100 text-[#1e40af] rounded-xl flex items-center justify-center shadow-sm">
                  <Calendar size={22} />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Birth Details</p>
                  <p className="text-[13px] font-bold text-slate-900">May 12, 1985 • 04:22 AM</p>
                </div>
              </div>

              <div className="flex items-center gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-100 transition-all hover:bg-white hover:shadow-sm">
                <div className="w-12 h-12 bg-blue-100 text-[#1e40af] rounded-xl flex items-center justify-center shadow-sm">
                  <MapPin size={22} />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Birth Location</p>
                  <p className="text-[13px] font-bold text-slate-900">San Francisco, CA</p>
                </div>
              </div>

              <button className="w-full py-4 border-2 border-slate-100 text-slate-600 rounded-2xl text-xs font-bold hover:bg-slate-50 hover:border-blue-100 transition-all flex items-center justify-center gap-2 group">
                 <Sparkles size={14} className="text-slate-400 group-hover:text-[#1d4ed8] transition-colors" />
                 Open Full Natal Chart
              </button>
            </div>
          </section>

          {/* Session Notes */}
          <section className="flex-1 flex flex-col min-h-[300px]">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-slate-900">Session Notes</h2>
              <div className="flex gap-1">
                 <button className="p-2 text-slate-400 hover:text-slate-900 rounded-lg hover:bg-slate-50"><Bold size={16} /></button>
                 <button className="p-2 text-slate-400 hover:text-slate-900 rounded-lg hover:bg-slate-50"><Italic size={16} /></button>
                 <button className="p-2 text-slate-400 hover:text-slate-900 rounded-lg hover:bg-slate-50"><List size={16} /></button>
              </div>
            </div>
            
            <div className="flex-1 flex flex-col bg-slate-50 rounded-[24px] overflow-hidden border border-slate-100 shadow-inner">
               <textarea 
                placeholder="Type real-time session notes here..." 
                className="flex-1 w-full bg-transparent border-none resize-none focus:ring-0 text-[13px] leading-relaxed p-6 placeholder:text-slate-300"
               />
               <div className="p-4 bg-white/60 backdrop-blur-sm border-t border-slate-100 flex items-center gap-3">
                 <div className="p-1.5 bg-[#1d4ed8] text-white rounded-lg shadow-sm">
                    <Sparkles size={12} />
                 </div>
                 <p className="text-[10px] text-slate-600 italic font-medium">AI-Insight: Client expressed concern regarding Saturn retrograde in 10th house...</p>
               </div>
            </div>
          </section>

          {/* Current Transits */}
          <section className="pt-2">
            <div className="bg-[#1d4ed8] rounded-2xl p-8 text-white shadow-xl shadow-sm relative overflow-hidden group">
               <div className="relative z-10">
                 <div className="flex items-center gap-2 mb-6">
                   <div className="p-1.5 bg-white/20 rounded-lg">
                    <Sparkles size={16} fill="currentColor" />
                   </div>
                   <h2 className="font-bold text-sm tracking-tight text-white/90">Current Transits</h2>
                 </div>
                 
                 <div className="space-y-5">
                    <div className="flex justify-between items-end">
                      <p className="text-xs font-bold">Moon in Leo</p>
                      <p className="text-[10px] font-bold text-white/60 tracking-widest uppercase">Square Pluto</p>
                    </div>
                    <div className="h-2 bg-black/20 rounded-full overflow-hidden">
                      <div className="h-full bg-white w-3/4 rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
                    </div>
                    <p className="text-[11px] leading-relaxed text-blue-50 font-medium">
                      Focus on emotional breakthroughs and intense structural changes in career.
                    </p>
                 </div>
               </div>
               {/* Decorative background circle */}
               <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl group-hover:scale-125 transition-transform duration-700" />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default LiveSession;
