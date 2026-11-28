import React, { useState, useEffect } from 'react';
import { 
  Mic, 
  MicOff, 
  Volume2, 
  Radio, 
  Check, 
  X, 
  RotateCcw, 
  AlertTriangle, 
  ShieldAlert, 
  Sparkles, 
  Send, 
  WifiOff, 
  Edit3,
  AudioLines,
  HelpCircle,
  Play,
  Zap,
  Activity,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

export default function LinemanPanel({
  // Voice State & Controls
  sessionActive,
  isListening,
  currentTranscript,
  activeDraftTicket,
  confidenceScore,
  flowState, // 'IDLE', 'LISTENING', 'PROCESSING', 'SPEAKING'
  spokenPromptText,
  noiseAttemptCount,
  isOffline,
  recognitionLang = 'en-IN',
  audioLevel = 0,
  clarificationContext = null,
  onLanguageChange,
  onSimulateSecondNoiseAttempt,
  // Actions
  onStartSession,
  onStopSession,
  onConfirmDraft,
  onCancelDraft,
  onApplyCorrection,
  onProvideClarification,
  onRunScenario,
  onManualTextSubmit,
  onUpdateDraftField,
  onForceProcess,
}) {
  const [manualText, setManualText] = useState('');
  const [showReviewerControls, setShowReviewerControls] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  // Spacebar key shortcut: starts hands-free session in IDLE, stops it when active
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore if user is currently typing in an input or textarea
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (sessionActive) {
          onStopSession();
        } else {
          onStartSession();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sessionActive, onStartSession, onStopSession]);

  const handleManualFormSubmit = (e) => {
    e.preventDefault();
    if (manualText.trim()) {
      onManualTextSubmit(manualText.trim());
      setManualText('');
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0F172A] border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
      {/* Panel Header */}
      <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className={`w-3 h-3 rounded-full ${sessionActive ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'}`}></span>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Lineman Hands-Free Voice Terminal
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Usable with Voltage-Rated Gloves, in Traffic Noise &amp; Tanglish Dialects
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 whitespace-nowrap shrink-0">
            Spacebar = {sessionActive ? 'Stop' : 'Start'}
          </span>
        </div>
      </div>

      {/* Main Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
        
        {/* SECTION 1: Giant Animated Mic Touch Area */}
        <div className="relative flex flex-col items-center justify-center py-5 px-4 rounded-2xl bg-gradient-to-b from-slate-900 via-slate-900/80 to-[#0B0F19] border-2 border-slate-800 shadow-inner overflow-hidden">
          {/* Normal-Flow Top Row: Offline Badge (when active) + Language Toggle */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex flex-wrap items-center gap-2">
              {isOffline && (
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-400 bg-rose-950/60 px-2 py-0.5 rounded border border-rose-800/60 flex items-center gap-1 whitespace-nowrap">
                  <WifiOff className="w-3 h-3" /> Offline Queue Active
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Compact en-IN / ta-IN Mic Language Selector */}
              <div className="flex items-center gap-1 bg-slate-950/90 p-1 rounded-xl border border-slate-700/80 text-[11px] font-mono shadow-md">
                <button
                  type="button"
                  onClick={() => onLanguageChange && onLanguageChange('en-IN')}
                  className={`px-2 py-0.5 rounded-lg font-bold transition cursor-pointer ${
                    recognitionLang === 'en-IN'
                      ? 'bg-amber-500 text-slate-950 shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Indian English voice recognition"
                >
                  EN-IN
                </button>
                <button
                  type="button"
                  onClick={() => onLanguageChange && onLanguageChange('ta-IN')}
                  className={`px-2 py-0.5 rounded-lg font-bold transition cursor-pointer ${
                    recognitionLang === 'ta-IN'
                      ? 'bg-amber-500 text-slate-950 shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Tamil voice recognition"
                >
                  TA-IN (தமிழ்)
                </button>
                {recognitionLang === 'en-US' && (
                  <span
                    className="px-2 py-0.5 rounded-lg bg-cyan-500 text-slate-950 font-bold"
                    title="Automatic network fallback language active"
                  >
                    EN-US Fallback
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Oversized Mic Button (simulates Bluetooth headset button or screen tap with thick gloves) */}
          <div className="relative my-3">
            {sessionActive && flowState === 'LISTENING' && (
              <div className="absolute -inset-4 rounded-full bg-cyan-500/25 animate-pulse-ring pointer-events-none"></div>
            )}
            {sessionActive && flowState === 'SPEAKING' && (
              <div className="absolute -inset-4 rounded-full bg-amber-500/20 animate-pulse pointer-events-none"></div>
            )}

            <button
              onClick={sessionActive ? onStopSession : onStartSession}
              className={`w-36 h-36 sm:w-44 sm:h-44 rounded-full flex flex-col items-center justify-center transition-all duration-200 cursor-pointer shadow-2xl relative z-10 active:scale-95 ${
                sessionActive
                  ? flowState === 'SPEAKING'
                    ? 'bg-gradient-to-tr from-amber-600 via-amber-500 to-yellow-400 text-slate-950 border-4 border-amber-300 shadow-amber-500/40'
                    : flowState === 'PROCESSING'
                    ? 'bg-gradient-to-tr from-indigo-700 via-indigo-600 to-blue-500 text-white border-4 border-indigo-300 shadow-indigo-500/40 animate-pulse'
                    : 'bg-gradient-to-tr from-cyan-600 via-cyan-500 to-sky-400 text-slate-950 border-4 border-white shadow-cyan-500/50'
                  : 'bg-gradient-to-tr from-slate-800 via-slate-800 to-slate-700 text-white border-4 border-slate-600 hover:border-amber-400 shadow-slate-950/80 hover:shadow-amber-500/20'
              }`}
              title={sessionActive ? 'Click to stop hands-free session (Spacebar)' : 'Click to start hands-free report (Spacebar)'}
            >
              {sessionActive ? (
                <>
                  {flowState === 'SPEAKING' ? (
                    <>
                      <Volume2 className="w-10 h-10 sm:w-14 sm:h-14 animate-bounce" />
                      <span className="text-[11px] sm:text-xs font-black tracking-wider uppercase mt-1">
                        SPEAKING...
                      </span>
                      <span className="text-[9px] font-mono opacity-80 mt-0.5">
                        TAP TO STOP
                      </span>
                    </>
                  ) : flowState === 'PROCESSING' ? (
                    <>
                      <RotateCcw className="w-10 h-10 sm:w-14 sm:h-14 animate-spin" />
                      <span className="text-[11px] sm:text-xs font-black tracking-wider uppercase mt-1">
                        PROCESSING...
                      </span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-10 h-10 sm:w-14 sm:h-14 animate-bounce text-slate-950" />
                      <span className="text-[11px] sm:text-xs font-black tracking-wider uppercase mt-1 text-slate-950">
                        STOP SESSION
                      </span>
                      <span className="text-[9px] font-mono text-slate-900 mt-0.5 font-bold">
                        HANDS-FREE ACTIVE
                      </span>
                    </>
                  )}
                </>
              ) : (
                <>
                  <Mic className="w-12 h-12 sm:w-16 sm:h-16 text-amber-400" />
                  <span className="text-xs sm:text-sm font-black tracking-wider uppercase mt-1 text-slate-100">
                    TAP TO SPEAK
                  </span>
                  <span className="text-[10px] font-mono text-amber-400/90 mt-0.5">
                    1-CLICK HANDS-FREE
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Real Microphone Sound Level Meter */}
          {sessionActive && (
            <div className="w-full max-w-xs mt-1 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] font-mono flex items-center justify-between gap-2 shadow-inner">
              <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                <span>Mic Level:</span>
              </span>
              <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden flex">
                <div 
                  className={`h-full transition-all duration-75 ${
                    audioLevel > 20 ? 'bg-emerald-400' : audioLevel > 5 ? 'bg-amber-400' : 'bg-slate-700'
                  }`}
                  style={{ width: `${Math.max(4, audioLevel)}%` }}
                />
              </div>
              <span className={`font-bold shrink-0 text-[10px] ${audioLevel > 10 ? 'text-emerald-400' : 'text-slate-400'}`}>
                {audioLevel > 10 ? `${audioLevel}% (Voice Active)` : 'Waiting...'}
              </span>
            </div>
          )}

          {/* Live Status Pill directly below the mic orb */}
          <div className="my-2 flex justify-center">
            {flowState === 'SPEAKING' ? (
              <div className="px-3.5 py-1.5 rounded-full text-xs font-mono font-bold bg-amber-950/90 text-amber-300 border border-amber-500/60 flex items-center gap-2 shadow-lg shadow-amber-950/50 animate-pulse">
                <Volume2 className="w-3.5 h-3.5 text-amber-400 animate-bounce" />
                <span>Speaking in Earpiece... (Mic paused)</span>
              </div>
            ) : flowState === 'PROCESSING' ? (
              <div className="px-3.5 py-1.5 rounded-full text-xs font-mono font-bold bg-indigo-950/90 text-indigo-300 border border-indigo-500/60 flex items-center gap-2 shadow-lg shadow-indigo-950/50 animate-pulse">
                <RotateCcw className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                <span>Processing voice audio...</span>
              </div>
            ) : flowState === 'LISTENING' ? (
              activeDraftTicket ? (
                <div className="px-3.5 py-1.5 rounded-full text-xs font-mono font-bold bg-emerald-950/90 text-emerald-300 border border-emerald-500/60 flex items-center gap-2 shadow-lg shadow-emerald-950/50">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                  <span>Waiting for Confirm: Say "Confirm", "Illa B-phase", or "Cancel"</span>
                </div>
              ) : clarificationContext ? (
                <div className="px-3.5 py-1.5 rounded-full text-xs font-mono font-bold bg-amber-950/90 text-amber-300 border border-amber-500/60 flex items-center gap-2 shadow-lg shadow-amber-950/50 animate-pulse">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping"></span>
                  <span>{clarificationContext.location} noted! Speak fault (fuse, TC, line)...</span>
                </div>
              ) : (
                <div className="px-3.5 py-1.5 rounded-full text-xs font-mono font-bold bg-cyan-950/90 text-cyan-300 border border-cyan-500/60 flex items-center gap-2 shadow-lg shadow-cyan-950/50">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping"></span>
                  <span>Listening... Speak fault details into mic</span>
                </div>
              )
            ) : (
              <div className="px-3.5 py-1 rounded-full text-xs font-mono text-slate-400 bg-slate-950/60 border border-slate-800 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-slate-600"></span>
                <span>Tap once or press Spacebar for hands-free reporting</span>
              </div>
            )}
          </div>

          {/* Equalizer waveform animation when listening */}
          {flowState === 'LISTENING' && (
            <div className="flex items-center gap-1.5 h-6 my-1">
              <span className="w-1 bg-cyan-400 rounded-full animate-audio-bar-1"></span>
              <span className="w-1 bg-cyan-400 rounded-full animate-audio-bar-2"></span>
              <span className="w-1 bg-cyan-300 rounded-full animate-audio-bar-3"></span>
              <span className="w-1 bg-cyan-400 rounded-full animate-audio-bar-4"></span>
              <span className="w-1 bg-cyan-300 rounded-full animate-audio-bar-5"></span>
              <span className="w-1 bg-cyan-400 rounded-full animate-audio-bar-2"></span>
              <span className="w-1 bg-cyan-400 rounded-full animate-audio-bar-1"></span>
            </div>
          )}

          {/* Spoken voice feedback banner */}
          {spokenPromptText && (
            <div className="w-full max-w-lg mt-2 p-3 rounded-xl bg-slate-950/80 border border-cyan-500/30 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 shrink-0">
                <Volume2 className="w-4 h-4 animate-pulse" />
              </div>
              <div className="flex-1 text-xs">
                <span className="text-cyan-400 font-bold font-mono">Spoken in Earpiece:</span>
                <p className="text-white font-medium text-sm mt-0.5">"{spokenPromptText}"</p>
              </div>
            </div>
          )}
        </div>

        {/* SECTION 2: Live Transcript Strip & Confidence Bar */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <AudioLines className="w-3.5 h-3.5 text-amber-400" /> Live Spoken Voice Transcript
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400">
                Confidence: <strong className={confidenceScore >= 0.7 ? 'text-emerald-400' : 'text-rose-400'}>
                  {(confidenceScore * 100).toFixed(0)}%
                </strong>
              </span>
            </div>
          </div>

          {/* Live Transcript text box */}
          <div className="min-h-14 p-3 rounded-lg bg-slate-950 border border-slate-800 text-sm font-mono text-slate-200 flex flex-col justify-between gap-2">
            <div>
              {currentTranscript ? (
                <span className="text-cyan-300 font-semibold">
                  "{currentTranscript}"
                </span>
              ) : (
                <span className="text-slate-500 italic">
                  {sessionActive
                    ? clarificationContext
                      ? `Listening for ${clarificationContext.location} fault... Speak now (e.g., "R-phase fuse pochu", "TC-la oil leak").`
                      : 'Listening... Speak into your microphone now (e.g., "Anna Nagar 3rd St feeder-la R-phase fuse pochu").'
                    : 'Awaiting lineman voice input... (Click mic button or press Spacebar)'}
                </span>
              )}
            </div>

            {/* Quick Process Button if words are captured */}
            {sessionActive && currentTranscript && (
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={onForceProcess}
                  className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1 cursor-pointer transition shadow active:scale-95"
                >
                  <Zap className="w-3.5 h-3.5" /> Process Spoken Voice Now
                </button>
              </div>
            )}
          </div>

          {/* Quick Spoken Voice Sample Chips for Instant Hands-Free Testing (hidden when active draft is open) */}
          {sessionActive && flowState === 'LISTENING' && !activeDraftTicket && (
            <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800 space-y-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                ⚡ Tap to Speak Sample Phrases (Direct Voice Ingestion):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {clarificationContext ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onProvideClarification('line problem, repair pending.')}
                      className="px-2.5 py-1 rounded-md bg-cyan-900/70 hover:bg-cyan-800 text-cyan-200 text-xs font-mono border border-cyan-600 cursor-pointer font-bold"
                    >
                      ⚡ "line problem"
                    </button>
                    <button
                      type="button"
                      onClick={() => onProvideClarification('R-phase fuse pochu, repair pending.')}
                      className="px-2.5 py-1 rounded-md bg-amber-900/70 hover:bg-amber-800 text-amber-200 text-xs font-mono border border-amber-600 cursor-pointer font-bold"
                    >
                      ⚡ "R-phase fuse pochu"
                    </button>
                    <button
                      type="button"
                      onClick={() => onProvideClarification('TC-la oil leak, repair pending.')}
                      className="px-2.5 py-1 rounded-md bg-amber-900/70 hover:bg-amber-800 text-amber-200 text-xs font-mono border border-amber-600 cursor-pointer font-bold"
                    >
                      ⚡ "TC-la oil leak"
                    </button>
                    <button
                      type="button"
                      onClick={() => onProvideClarification('kambi arunthuduchu, current adikkuthu.')}
                      className="px-2.5 py-1 rounded-md bg-rose-900/70 hover:bg-rose-800 text-rose-200 text-xs font-mono border border-rose-600 cursor-pointer font-bold"
                    >
                      ⚡ "kambi arunthuduchu"
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onManualTextSubmit('Anna Nagar third street feeder-la R-phase fuse pochu, repair pending.')}
                      className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-mono border border-slate-700 cursor-pointer"
                    >
                      "Anna Nagar 3rd St fuse pochu"
                    </button>
                    <button
                      type="button"
                      onClick={() => onManualTextSubmit('Madurai Simmakkal TC-la oil leak, repair pending.')}
                      className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-mono border border-slate-700 cursor-pointer"
                    >
                      "Madurai Simmakkal TC oil leak"
                    </button>
                    <button
                      type="button"
                      onClick={() => onManualTextSubmit('Coimbatore Gandhipuram kambi arunthuduchu, current adikkuthu.')}
                      className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-rose-300 text-xs font-mono border border-slate-700 cursor-pointer"
                    >
                      "Gandhipuram kambi cut"
                    </button>
                    <button
                      type="button"
                      onClick={() => onManualTextSubmit('Trichy Thillai Nagar spark adikkuthu, 100 kVA DTR issue.')}
                      className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-mono border border-slate-700 cursor-pointer"
                    >
                      "Trichy Thillai Nagar spark"
                    </button>
                    <button
                      type="button"
                      onClick={() => onManualTextSubmit('Vellore Katpadi TC-la oil leak, repair pending.')}
                      className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-indigo-300 text-xs font-mono border border-slate-700 cursor-pointer"
                    >
                      "Vellore Katpadi TC leak"
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Dynamic Confidence Meter */}
          <div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden flex">
              <div
                className={`h-full transition-all duration-300 ${
                  confidenceScore >= 0.7
                    ? 'bg-emerald-500'
                    : confidenceScore >= 0.5
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(10, confidenceScore * 100))}%` }}
              />
            </div>
            
            {/* Warning when confidence is below 70% */}
            {confidenceScore < 0.7 && confidenceScore > 0 && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-rose-300 mt-2 p-2.5 rounded-xl bg-rose-950/40 border border-rose-800/60 font-medium">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>
                    High background noise detected (attempt {noiseAttemptCount || 1}/2). Auto-submit blocked for safety.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onSimulateSecondNoiseAttempt}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition cursor-pointer shrink-0 shadow-md shadow-rose-700/30 flex items-center gap-1 active:scale-95"
                >
                  Simulate 2nd Noisy Attempt (2/2)
                </button>
              </div>
            )}
          </div>
        </div>

        {/* SECTION 3: Missing / Ambiguous Input Clarification Box */}
        {clarificationContext && !activeDraftTicket && (
          <div className="p-4 rounded-xl bg-amber-950/30 border-2 border-amber-500/60 space-y-3 animate-in fade-in">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-amber-500/20 text-amber-400 rounded-lg shrink-0">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-amber-300">
                  {clarificationContext ? `Location Noted: ${clarificationContext.location}` : 'Hands-Free Fault Capture'}
                </h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  {clarificationContext
                    ? `Speak the fault details for ${clarificationContext.location} into mic (e.g., "R-phase fuse pochu", "TC oil leak") or tap below:`
                    : 'Speak naturally into your earpiece or tap a common category below:'}
                </p>
              </div>
            </div>

            {/* Quick Choice Buttons for Lineman with Gloves */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {[
                { label: 'Blown Fuse (Fuse pochu)', value: 'R-phase fuse pochu' },
                { label: 'TC Problem / Oil Leak', value: 'TC-la oil leak' },
                { label: 'Line Problem (Kambi issue)', value: 'line problem' },
                { label: 'Snapped Wire (Kambi arunthu)', value: 'kambi arunthuduchu' },
              ].map(({ label, value }) => (
                <button
                  key={value}
                  onClick={() => onProvideClarification(value)}
                  className="p-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-200 text-xs font-semibold text-center transition cursor-pointer active:scale-95"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* SECTION 4: Active Structured 10-Field Ticket Card & Confirm Action */}
        {activeDraftTicket && (
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border-2 border-amber-500/50 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-amber-500 text-slate-950">
                  {activeDraftTicket.ticket_id}
                </span>
                <span className="text-xs text-slate-300 font-semibold">Active Spoken Draft</span>
              </div>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                Awaiting Spoken Confirmation
              </span>
            </div>

            {/* 10 Fields Structured Layout */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400 uppercase font-mono text-[10px]">Location</span>
                <input
                  type="text"
                  value={activeDraftTicket.location || ''}
                  onChange={(e) => onUpdateDraftField('location', e.target.value)}
                  className="w-full bg-transparent text-white font-semibold text-sm focus:outline-none border-b border-dashed border-slate-700 focus:border-amber-400 mt-1"
                />
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400 uppercase font-mono text-[10px]">Equipment</span>
                <input
                  type="text"
                  value={activeDraftTicket.equipment || ''}
                  onChange={(e) => onUpdateDraftField('equipment', e.target.value)}
                  className="w-full bg-transparent text-amber-300 font-semibold text-sm focus:outline-none border-b border-dashed border-slate-700 focus:border-amber-400 mt-1"
                />
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400 uppercase font-mono text-[10px]">Phase</span>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-cyan-300 font-mono font-bold text-sm">
                    {activeDraftTicket.phase || <span className="text-slate-500 italic font-normal">— (Unmentioned)</span>}
                  </span>
                  <div className="flex gap-1">
                    {['R-Phase', 'Y-Phase', 'B-Phase'].map((p) => (
                      <button
                        key={p}
                        onClick={() => onUpdateDraftField('phase', p)}
                        className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                          activeDraftTicket.phase === p
                            ? 'bg-cyan-500 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {p[0]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400 uppercase font-mono text-[10px]">Fault Type</span>
                <input
                  type="text"
                  value={activeDraftTicket.fault_type || ''}
                  onChange={(e) => onUpdateDraftField('fault_type', e.target.value)}
                  className="w-full bg-transparent text-white font-bold text-sm focus:outline-none border-b border-dashed border-slate-700 focus:border-amber-400 mt-1"
                />
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 sm:col-span-2">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 uppercase">
                  <span>Field Telemetry (GPS &amp; Time)</span>
                  <span className="text-emerald-400">{activeDraftTicket.status} • {(activeDraftTicket.confidence_score * 100).toFixed(0)}% Conf</span>
                </div>
                <div className="text-[11px] text-slate-300 font-mono mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  <span>GPS: {activeDraftTicket.gps?.lat?.toFixed(4)}°N, {activeDraftTicket.gps?.lng?.toFixed(4)}°E</span>
                  <span>Time: {new Date(activeDraftTicket.timestamp).toLocaleTimeString()}</span>
                </div>
              </div>
            </div>

            {/* Read-Back Prompt Display */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
              <span className="text-amber-400 font-bold block mb-1">Lineman Confirmation Read-Back:</span>
              <p className="text-slate-200 italic font-medium">
                "{activeDraftTicket.location}, {activeDraftTicket.equipment}, {activeDraftTicket.phase ? activeDraftTicket.phase + ', ' : ''}{activeDraftTicket.fault_type}, repair pending. Confirm-aa?"
              </p>
            </div>

            {/* Glove-Friendly Action Buttons: Confirm, Targeted Correction, Cancel */}
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {/* Confirm Button */}
                <button
                  onClick={onConfirmDraft}
                  className="sm:col-span-2 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-700/30 transition cursor-pointer active:scale-95"
                >
                  <Check className="w-5 h-5 stroke-[3]" />
                  <span>Confirm / Sari (சரி) • Or Speak "Confirm"</span>
                </button>

                {/* Cancel Button */}
                <button
                  onClick={onCancelDraft}
                  className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-rose-900/40 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-800 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                >
                  <X className="w-4 h-4" />
                  <span>Cancel (ரத்து)</span>
                </button>
              </div>

              {/* Targeted Correction Quick Bar */}
              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-400 font-mono text-[11px] flex items-center gap-1">
                  <Edit3 className="w-3.5 h-3.5 text-amber-400" /> Spoken Targeted Corrections:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => onApplyCorrection('Illa, B-phase')}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-mono border border-slate-700 cursor-pointer"
                  >
                    "Illa, B-phase"
                  </button>
                  <button
                    onClick={() => onApplyCorrection('TC-la oil leak')}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-mono border border-slate-700 cursor-pointer"
                  >
                    "TC-la oil leak"
                  </button>
                  <button
                    onClick={() => onApplyCorrection('11kV feeder trip')}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[11px] font-mono border border-slate-700 cursor-pointer"
                  >
                    "feeder trip"
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* COLLAPSIBLE CONTAINER: Reviewer Demo Controls (Zero-Mic Testing) */}
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowReviewerControls((prev) => !prev)}
            className="w-full px-4 py-3 flex items-center justify-between gap-3 bg-slate-900/90 hover:bg-slate-800/80 transition cursor-pointer text-left"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                Reviewer Demo Controls (Zero-Mic Testing)
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] font-mono text-slate-400 hidden sm:inline">
                5 Scenarios + Text Input
              </span>
              {showReviewerControls ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </div>
          </button>

          {showReviewerControls && (
            <div className="p-4 space-y-4 border-t border-slate-800">
              {/* SECTION 5: 5 Clickable Test Scenarios Grid (Reviewer One-Click Simulation) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {/* Scenario 1: Normal Tanglish Fault */}
                  <button
                    onClick={() => onRunScenario(1)}
                    className="p-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 hover:border-amber-500 text-left transition cursor-pointer group flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] font-mono text-amber-400 font-bold">Scenario 1</span>
                      <div className="text-xs font-bold text-white group-hover:text-amber-300 mt-0.5">
                        Normal Tanglish Fault
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                        "Anna Nagar third street feeder-la R-phase fuse pochu, repair pending."
                      </div>
                    </div>
                    <div className="mt-2 text-[10px] text-emerald-400 flex items-center gap-1 font-mono">
                      <Play className="w-3 h-3" /> Test Normal Flow
                    </div>
                  </button>

                  {/* Scenario 2: Noisy Audio Simulation */}
                  <button
                    onClick={() => onRunScenario(2)}
                    className="p-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 hover:border-rose-500 text-left transition cursor-pointer group flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] font-mono text-rose-400 font-bold">Scenario 2</span>
                      <div className="text-xs font-bold text-white group-hover:text-rose-300 mt-0.5">
                        Noisy Audio (&lt;70% Conf)
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                        Outdoor rain/traffic hum. Retry prompt -&gt; 2nd attempt flags 'Needs Review'.
                      </div>
                    </div>
                    <div className="mt-2 text-[10px] text-rose-400 flex items-center gap-1 font-mono">
                      <Play className="w-3 h-3" /> Test Noise Threshold
                    </div>
                  </button>

                  {/* Scenario 3: Missing Fault Follow-Up */}
                  <button
                    onClick={() => onRunScenario(3)}
                    className="p-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500 text-left transition cursor-pointer group flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] font-mono text-cyan-400 font-bold">Scenario 3</span>
                      <div className="text-xs font-bold text-white group-hover:text-cyan-300 mt-0.5">
                        Missing Fault Follow-Up
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                        "Anna Nagar third street-la problem" -&gt; Speaks follow-up clarification.
                      </div>
                    </div>
                    <div className="mt-2 text-[10px] text-cyan-400 flex items-center gap-1 font-mono">
                      <Play className="w-3 h-3" /> Test Ambiguity Engine
                    </div>
                  </button>

                  {/* Scenario 4: Blocked "Line Clear" Safety Alert */}
                  <button
                    onClick={() => onRunScenario(4)}
                    className="p-3 rounded-xl bg-red-950/30 hover:bg-red-950/50 border border-red-800/80 hover:border-red-500 text-left transition cursor-pointer group flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] font-mono text-red-400 font-bold">Scenario 4</span>
                      <div className="text-xs font-bold text-red-200 group-hover:text-red-100 mt-0.5">
                        Blocked Safety Guardrail
                      </div>
                      <div className="text-[11px] text-slate-300 mt-1 line-clamp-2">
                        "Line clear venum, 11kV feeder isolation pannunga" -&gt; Safety buzzer &amp; block.
                      </div>
                    </div>
                    <div className="mt-2 text-[10px] text-red-400 flex items-center gap-1 font-mono">
                      <ShieldAlert className="w-3 h-3" /> Test PTW Guardrail
                    </div>
                  </button>

                  {/* Scenario 5: Offline Queue & Sync */}
                  <button
                    onClick={() => onRunScenario(5)}
                    className="p-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 hover:border-teal-500 text-left transition cursor-pointer group sm:col-span-2 lg:col-span-2 flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] font-mono text-teal-400 font-bold">Scenario 5</span>
                      <div className="text-xs font-bold text-white group-hover:text-teal-300 mt-0.5">
                        Offline Storage &amp; Auto-Sync Flow
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        Simulates loss of 4G network, saves confirmed ticket with GPS to localStorage, speaks offline prompt, then reconnects and auto-syncs to dispatch!
                      </div>
                    </div>
                    <div className="mt-2 text-[10px] text-teal-400 flex items-center gap-1 font-mono">
                      <Play className="w-3 h-3" /> Test Offline &amp; Auto-Sync
                    </div>
                  </button>
              </div>

              {/* SECTION 6: Fallback Tanglish Text Input Box */}
              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Fallback Manual Speech Simulator / Text Box:</span>
                  <span className="font-mono text-[11px]">Chennai / Kongu / Madurai Tanglish or தமிழ்</span>
                </div>
                <form onSubmit={handleManualFormSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={manualText}
                    onChange={(e) => setManualText(e.target.value)}
                    placeholder="e.g.: Madurai Simmakkal TC-la oil leak, or அண்ணா நகர் ஃபியூஸ் போச்சு"
                    className="flex-1 bg-slate-950 border border-slate-700 px-3.5 py-2 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-amber-500/20 active:scale-95"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Parse</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
