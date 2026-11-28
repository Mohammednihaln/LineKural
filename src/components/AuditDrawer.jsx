import React, { useState } from 'react';
import { X, CheckCircle2, AlertCircle, Copy, Check, Terminal, ExternalLink } from 'lucide-react';

export default function AuditDrawer({ ticket, isOpen, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !ticket) return null;

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(ticket, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // 10 Strict Fields Breakdown
  const fields = [
    { key: 'ticket_id', label: 'Ticket ID', value: ticket.ticket_id },
    { key: 'location', label: 'Location', value: ticket.location },
    { key: 'equipment', label: 'Equipment', value: ticket.equipment },
    { key: 'phase', label: 'Phase', value: ticket.phase || '— (Unmentioned)' },
    { key: 'fault_type', label: 'Fault Type', value: ticket.fault_type },
    { key: 'status', label: 'Status', value: ticket.status },
    { key: 'confidence_score', label: 'Confidence Score', value: `${(ticket.confidence_score * 100).toFixed(0)}%` },
    { key: 'raw_transcript', label: 'Raw Transcript', value: ticket.raw_transcript },
    { 
      key: 'gps', 
      label: 'GPS Coordinates', 
      value: typeof ticket.gps === 'object' ? `${ticket.gps.lat.toFixed(4)}°N, ${ticket.gps.lng.toFixed(4)}°E (${ticket.gps.accuracy || '4m'})` : ticket.gps 
    },
    { key: 'timestamp', label: 'Timestamp (ISO-8601)', value: ticket.timestamp },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-[#0F172A] border-l border-slate-800 h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                {ticket.ticket_id}
              </span>
              <span className="text-xs text-slate-400">Audit &amp; Dispatch Verification</span>
            </div>
            <h2 className="text-lg font-bold text-white mt-1">Raw Transcript vs. Extracted 10-Field Ticket</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Section 1: Spoken Speech Comparison */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5" /> Field Spoken Voice (Tanglish Transcript)
              </span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                ticket.confidence_score >= 0.7 
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' 
                  : 'bg-rose-950 text-rose-400 border border-rose-800'
              }`}>
                {(ticket.confidence_score * 100).toFixed(0)}% Audio Confidence
              </span>
            </div>
            <p className="text-sm font-mono text-slate-200 bg-slate-950/70 p-3 rounded-lg border border-slate-800 italic">
              "{ticket.raw_transcript}"
            </p>
          </div>

          {/* Section 2: 10-Field Extraction Table */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Strict 10-Field Schema Mapping (Deterministic Normalized)
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {fields.map(({ key, label, value }) => (
                <div key={key} className="p-3 rounded-xl bg-slate-900/50 border border-slate-800/90 hover:border-slate-700 transition">
                  <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">{label}</div>
                  <div className="text-sm font-medium text-slate-100 mt-1 break-words">
                    {value || <span className="text-slate-500 italic">Null (Unspecified)</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Clean JSON payload for FSMAPP / CCMS */}
          <div className="space-y-2">
            <div className="px-3 py-2 rounded-lg bg-emerald-950/30 border border-emerald-800/50 text-[11px] font-mono text-emerald-300">
              Engine: Deterministic Edge Parser (Zero-Key Active) • Optional Cloud ASR/LLM (Sarvam AI): Key Not Set (Offline-Safe Fallback)
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                TNPDCL FSMAPP / CCMS Ingestion Payload
              </span>
              <button
                onClick={handleCopyJson}
                className="text-xs px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded flex items-center gap-1.5 transition"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied JSON' : 'Copy JSON'}
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-[#080B11] border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto max-h-56 leading-relaxed">
              {JSON.stringify(ticket, null, 2)}
            </pre>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/60 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-semibold transition"
          >
            Close Audit View
          </button>
        </div>
      </div>
    </div>
  );
}
