import React from 'react';
import { Video, Users, Calendar, Clock, ChevronRight } from 'lucide-react';

const OnlineConsultations = () => {
  const consultations = [
    { id: 1, client: "John Doe", type: "Natal Chart", time: "10:00 AM", status: "Joined", color: "text-emerald-600 bg-emerald-50" },
    { id: 2, client: "Jane Smith", type: "Relationship", time: "11:30 AM", status: "Waiting", color: "text-amber-600 bg-amber-50" },
    { id: 3, client: "Mike Wilson", type: "Career", time: "02:00 PM", status: "Upcoming", color: "text-blue-600 bg-blue-50" },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto animate-in fade-in duration-500">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900">Online Consultations</h1>
        <p className="text-slate-500 text-xs mt-0.5">Manage and join your virtual sessions.</p>
      </div>

      <div className="grid gap-3">
        {consultations.map((item) => (
          <div key={item.id} className="bg-white p-4.5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between hover:shadow-md transition-all">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
                <Video size={20} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">{item.client}</h3>
                <p className="text-xs text-slate-500">{item.type} • {item.time}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${item.color}`}>
                {item.status}
              </span>
              <button className="bg-blue-600 text-white px-5 py-1.5 rounded-xl font-bold hover:bg-blue-700 transition-all text-xs">
                Join
              </button>
              <button className="text-slate-400 hover:text-slate-900 transition-colors">
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>

  );
};

export default OnlineConsultations;
