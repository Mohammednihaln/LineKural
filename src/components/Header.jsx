import React from 'react';
import { 
  Headphones, 
  MapPin, 
  Wifi, 
  WifiOff, 
  Volume2, 
  VolumeX, 
  Radio,
  FileSpreadsheet
} from 'lucide-react';

export default function Header({ 
  isOffline, 
  onToggleOffline, 
  offlineQueueCount, 
  voiceEnabled, 
  onToggleVoice, 
  activeTab, 
  onSelectTab,
  pendingReviewCount,
  liveGps = null
}) {
  return (
    <header className="bg-[#0F172A] border-b border-slate-800 text-white sticky top-0 z-40 shadow-xl backdrop-blur-md">
      {/* Top Banner: TNPDCL Official Bar */}
      <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="font-semibold text-amber-400 tracking-wider">TNPDCL / TANGEDCO</span>
            <span className="text-slate-500">|</span>
            <span className="text-slate-300 font-medium">Tamil Nadu Statewide Grid</span>
          </div>
          <span className="hidden md:inline-block px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-800/60 font-mono text-[11px]">
            Edge Zero-Key Mode
          </span>
        </div>

        <div className="flex items-center gap-4 text-slate-300">
          <div className="flex items-center gap-1.5" title="Hands-free voice reporting mode">
            <Headphones className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-[11px] font-mono text-cyan-200">Hands-Free Audio</span>
          </div>

          <div 
            className="flex items-center gap-1.5" 
            title={liveGps?.isLive ? "Browser Live Field GPS Locked via Geolocation API" : "Simulated Statewide TN GPS Locked (4m)"}
          >
            <MapPin className={`w-3.5 h-3.5 ${liveGps?.isLive ? 'text-cyan-400 animate-pulse' : 'text-emerald-400'}`} />
            <span className={`text-[11px] font-mono ${liveGps?.isLive ? 'text-cyan-300 font-bold' : 'text-emerald-300'}`}>
              {liveGps?.isLive ? `Live GPS (${Math.round(liveGps.rawAccuracy || 4)}m)` : 'GPS Lock (4m)'}
            </span>
          </div>

          {/* Simulate Offline Button */}
          <button
            onClick={onToggleOffline}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
              isOffline 
                ? 'bg-rose-950/80 text-rose-300 border border-rose-700 hover:bg-rose-900' 
                : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
            }`}
            title="Toggle network connectivity simulation"
          >
            {isOffline ? (
              <>
                <WifiOff className="w-3.5 h-3.5 text-rose-400" />
                <span>Simulated Offline ({offlineQueueCount})</span>
              </>
            ) : (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span>Online</span>
              </>
            )}
          </button>

          {/* Voice Speech Toggle */}
          <button
            onClick={onToggleVoice}
            className={`p-1.5 rounded transition-colors ${
              voiceEnabled 
                ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/40' 
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
            title={voiceEnabled ? 'Spoken Voice Feedback Active' : 'Spoken Voice Muted'}
          >
            {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>
        </div>
      </div>

      {/* Main Branding Bar */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0">
            <img
              src="/logo.png"
              alt="LineKural logo"
              className="w-10 h-10 rounded-xl object-cover scale-110 border border-amber-400/40 shadow-lg shadow-amber-500/20"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                LineKural
                <span className="text-xs font-normal text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                  லைன்குரல்
                </span>
              </h1>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800/80 text-slate-400 border border-slate-700/80">
                Prototype
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Hands-Free Tamil-English Voice Fault-Reporting Layer for TNPDCL Field Linemen
            </p>
          </div>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="flex lg:hidden bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => onSelectTab('lineman')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
              activeTab === 'lineman' 
                ? 'bg-amber-500 text-slate-950 font-semibold shadow' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            Lineman Voice
          </button>
          <button
            onClick={() => onSelectTab('dispatch')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
              activeTab === 'dispatch' 
                ? 'bg-amber-500 text-slate-950 font-semibold shadow' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Dispatch
            {pendingReviewCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-500 text-white font-bold">
                {pendingReviewCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
