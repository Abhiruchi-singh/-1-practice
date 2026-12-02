import React from 'react';
import { ArrowLeft, Save, Send, Play, Smartphone, Settings, Eye, EyeOff, Wifi, Code } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const BuilderTopBar = ({ flowName, isActive, onSave, onPublish, onTest, onImportJson, previewOpen, onTogglePreview, isSaving, isPublishing }) => {
  const navigate = useNavigate();

  return (
    <header className="flex items-center gap-3 px-4 py-2.5 bg-white border-b border-slate-200 z-10 flex-shrink-0" style={{ height: 52 }}>
      {/* Back button */}
      <button
        onClick={() => navigate('/dashboard/chatbot/flows')}
        className="flex items-center gap-1.5 text-slate-500 hover:text-slate-700 text-[12px] font-600 transition-colors group"
      >
        <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
        Flows
      </button>

      <div className="w-px h-5 bg-slate-200 flex-shrink-0" />

      {/* Prmoto logo / brand chip */}
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
          <Wifi size={12} color="#fff" />
        </div>
        <span className="text-[12px] font-700 text-slate-400 uppercase tracking-wider hidden sm:block">Chatbot</span>
      </div>

      <div className="w-px h-5 bg-slate-200 flex-shrink-0" />

      {/* Flow name */}
      <h1 className="text-[14px] font-700 text-slate-800 truncate max-w-[200px]">{flowName || 'Untitled Flow'}</h1>

      {/* Status chip */}
      <span className={`flex items-center gap-1.5 text-[10px] font-700 uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
        isActive
          ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
          : 'bg-slate-100 text-slate-500 border border-slate-200'
      }`}>
        <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
        {isActive ? 'Active' : 'Draft'}
      </span>

      <div className="flex-1" />

      {/* Action buttons */}
      <div className="flex items-center gap-2">
        {/* Import JSON */}
        <button
          onClick={onImportJson}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-600 text-slate-600 hover:bg-slate-100 border border-slate-200 transition-all"
        >
          <Code size={13} />
          <span className="hidden sm:block">Import JSON</span>
        </button>

        {/* Test */}
        <button
          onClick={onTest}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-600 text-slate-600 hover:bg-slate-100 border border-slate-200 transition-all"
        >
          <Play size={13} />
          <span className="hidden sm:block">Test</span>
        </button>

        {/* WA Preview toggle */}
        <button
          onClick={onTogglePreview}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-600 border transition-all ${
            previewOpen
              ? 'bg-green-500 text-white border-green-600 shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 border-slate-200'
          }`}
        >
          <Smartphone size={13} />
          <span className="hidden sm:block">{previewOpen ? 'Hide Preview' : 'Preview'}</span>
        </button>

        {/* Save Draft */}
        <button
          onClick={onSave}
          disabled={isSaving}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-600 text-blue-600 hover:bg-blue-50 border border-blue-200 transition-all disabled:opacity-50"
        >
          <Save size={13} className={isSaving ? 'animate-spin' : ''} />
          <span className="hidden sm:block">{isSaving ? 'Saving...' : 'Save'}</span>
        </button>

        {/* Publish */}
        <button
          onClick={onPublish}
          disabled={isPublishing}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-[12px] font-700 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-200 hover:shadow-blue-300 transition-all disabled:opacity-50 active:scale-95"
        >
          <Send size={13} className={isPublishing ? 'animate-pulse' : ''} />
          <span>{isPublishing ? 'Publishing...' : 'Publish'}</span>
        </button>
      </div>
    </header>
  );
};

export default BuilderTopBar;
