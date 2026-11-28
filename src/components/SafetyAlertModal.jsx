import React from 'react';
import { AlertTriangle, ShieldAlert, X, PhoneCall } from 'lucide-react';

export default function SafetyAlertModal({ violationKeyword, onDismiss }) {
  if (!violationKeyword) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#1E1215] border-2 border-red-600 rounded-2xl max-w-xl w-full p-6 shadow-2xl shadow-red-950/80 relative overflow-hidden">
        {/* Caution striped top banner */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-[repeating-linear-gradient(45deg,#dc2626,#dc2626_12px,#000_12px,#000_24px)]" />

        <div className="flex items-start gap-4 mt-2">
          <div className="p-3 bg-red-600/20 border border-red-500 rounded-2xl text-red-400 shrink-0 animate-pulse">
            <ShieldAlert className="w-9 h-9" />
          </div>

          <div className="space-y-3 flex-1">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-bold tracking-wider uppercase">
                High-Voltage Safety Guardrail Active
              </span>
              <button 
                onClick={onDismiss}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
                title="Dismiss Alert"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <h3 className="text-xl font-black text-red-300 tracking-tight leading-snug">
              Automated Voice Logging Blocked
            </h3>

            <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-800/80 text-sm space-y-1.5">
              <p className="text-red-200 font-medium">
                Detected Restrictive Protocol Term:{' '}
                <span className="font-mono bg-red-900/60 text-red-100 px-2 py-0.5 rounded border border-red-700/60 font-bold uppercase">
                  "{violationKeyword}"
                </span>
              </p>
              <p className="text-slate-300 text-xs leading-relaxed">
                Line isolation, Permit-to-Work (PTW), Earthing, Breaker switching, and Line Clear (LC) operations 
                <strong className="text-white"> CANNOT be initiated or logged via voice commands</strong>.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Contact Substation Shift In-Charge / TNPDCL Minnagam 24x7 Helpline:</span>
              </div>
              <span className="font-mono text-amber-300 font-bold bg-amber-950/40 px-2.5 py-1 rounded border border-amber-800/50 shrink-0">
                94987 94987
              </span>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={onDismiss}
                className="w-full sm:w-auto px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold text-sm rounded-xl transition shadow-lg shadow-red-700/30 flex items-center justify-center gap-2"
              >
                <AlertTriangle className="w-4 h-4" />
                Understood • Return to Safe Reporting
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
