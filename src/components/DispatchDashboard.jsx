import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  FileText, 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  CheckCheck, 
  ExternalLink, 
  RefreshCw,
  Radio,
  WifiOff,
  Flame,
  ShieldCheck,
  Building2,
  Copy,
  Check
} from 'lucide-react';

export default function DispatchDashboard({ 
  tickets, 
  onAcknowledge, 
  onCloseTicket, 
  onViewAudit 
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [equipmentFilter, setEquipmentFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedExport, setCopiedExport] = useState(false);

  // Status Filter options
  const filterOptions = ['All', 'Pending', 'Needs Review', 'Offline Synced', 'Closed'];

  // Calculate KPIs
  const stats = useMemo(() => {
    return {
      total: tickets.length,
      pending: tickets.filter(t => t.status === 'Pending').length,
      needsReview: tickets.filter(t => t.status === 'Needs Review').length,
      offlineSynced: tickets.filter(t => t.status === 'Offline Synced').length,
      closed: tickets.filter(t => t.status === 'Closed').length,
      critical: tickets.filter(t => 
        t.status !== 'Closed' && 
        (t.fault_type?.includes('Snapped') || t.fault_type?.includes('Ground') || t.fault_type?.includes('Tripped') || t.fault_type?.includes('Spark'))
      ).length,
    };
  }, [tickets]);

  // Filtered tickets
  const filteredTickets = useMemo(() => {
    return tickets.filter(t => {
      // Status match
      if (statusFilter !== 'All' && t.status !== statusFilter) {
        return false;
      }
      // Equipment match
      if (equipmentFilter !== 'All' && !t.equipment?.toLowerCase().includes(equipmentFilter.toLowerCase())) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesLoc = t.location?.toLowerCase().includes(q);
        const matchesId = t.ticket_id?.toLowerCase().includes(q);
        const matchesFault = t.fault_type?.toLowerCase().includes(q);
        const matchesEq = t.equipment?.toLowerCase().includes(q);
        const matchesTranscript = t.raw_transcript?.toLowerCase().includes(q);
        return matchesLoc || matchesId || matchesFault || matchesEq || matchesTranscript;
      }
      return true;
    });
  }, [tickets, statusFilter, equipmentFilter, searchQuery]);

  // Export FSMAPP / CCMS JSON
  const handleExportFsmappJson = () => {
    const exportData = {
      agency: 'Tamil Nadu Power Distribution Corporation Limited (TNPDCL)',
      platform: 'LineKural Field Speech Layer -> FSMAPP / CCMS Sync',
      section: 'Tamil Nadu Statewide EDC Operations Network',
      export_timestamp: new Date().toISOString(),
      ticket_count: tickets.length,
      tickets: tickets.map(t => ({
        ticket_id: t.ticket_id,
        location: t.location,
        equipment: t.equipment,
        phase: t.phase || 'Unspecified',
        fault_type: t.fault_type,
        status: t.status,
        confidence_score: t.confidence_score,
        raw_transcript: t.raw_transcript,
        gps: t.gps,
        timestamp: t.timestamp,
        fsmapp_payload_standard: 'TNPDCL-DISCOM-JSON-V2',
      })),
    };

    const jsonStr = JSON.stringify(exportData, null, 2);
    
    // Copy to clipboard
    navigator.clipboard.writeText(jsonStr);
    setCopiedExport(true);
    setTimeout(() => setCopiedExport(false), 2500);

    // Trigger file download
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `TNPDCL_FSMAPP_SYNC_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
            <Clock className="w-3 h-3 text-amber-400" /> Pending Dispatch
          </span>
        );
      case 'Needs Review':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/50 animate-pulse">
            <AlertTriangle className="w-3 h-3 text-rose-400" /> Needs Review
          </span>
        );
      case 'Offline Synced':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
            <CheckCheck className="w-3 h-3 text-cyan-400" /> Offline Synced
          </span>
        );
      case 'Closed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle className="w-3 h-3" /> Closed
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs bg-slate-800 text-slate-300">
            {status}
          </span>
        );
    }
  };

  const getSeverityBadge = (faultType) => {
    if (!faultType) return null;
    const lower = faultType.toLowerCase();
    if (lower.includes('snapped') || lower.includes('ground') || lower.includes('spark') || lower.includes('trip')) {
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-red-950 text-red-300 border border-red-800 inline-flex items-center gap-1">
          <Flame className="w-3 h-3 text-red-400" /> Critical
        </span>
      );
    }
    if (lower.includes('oil') || lower.includes('pole') || lower.includes('tree') || lower.includes('loss')) {
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-950 text-amber-300 border border-amber-800">
          High
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
        Medium
      </span>
    );
  };

  return (
    <div className="flex flex-col h-full bg-[#0F172A] border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
      {/* Top Header & Section Info */}
      <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-900/90 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-amber-400" />
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Section Dispatch Console
            </h2>
            <span className="text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium">
              Live Feed
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time feed for Section Officers &amp; Control Room • Syncs to FSMAPP &amp; CCMS
          </p>
        </div>

        {/* Action Button: Export FSMAPP JSON */}
        <button
          onClick={handleExportFsmappJson}
          className="flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold rounded-xl text-xs sm:text-sm shadow-lg shadow-amber-500/20 transition cursor-pointer active:scale-95"
          title="Download & Copy formatted FSMAPP distribution JSON"
        >
          {copiedExport ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
          <span>{copiedExport ? 'Copied & Downloaded' : 'Export FSMAPP JSON'}</span>
        </button>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-3 sm:p-4 bg-slate-900/50 border-b border-slate-800">
        <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60">
          <div className="text-[11px] font-medium text-slate-400">Total Logged</div>
          <div className="text-xl font-black text-white mt-0.5">{stats.total}</div>
        </div>

        <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-800/40">
          <div className="text-[11px] font-medium text-amber-400">Pending Action</div>
          <div className="text-xl font-black text-amber-300 mt-0.5">{stats.pending}</div>
        </div>

        <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-800/60">
          <div className="text-[11px] font-medium text-rose-300 flex items-center justify-between">
            <span>Needs Review</span>
            {stats.needsReview > 0 && <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>}
          </div>
          <div className="text-xl font-black text-rose-300 mt-0.5">{stats.needsReview}</div>
        </div>

        <div className="p-2.5 rounded-xl bg-cyan-950/30 border border-cyan-800/40">
          <div className="text-[11px] font-medium text-cyan-400">Offline Synced</div>
          <div className="text-xl font-black text-cyan-300 mt-0.5">{stats.offlineSynced}</div>
        </div>

        <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-800/40 col-span-2 sm:col-span-1">
          <div className="text-[11px] font-medium text-emerald-400">Closed / Cleared</div>
          <div className="text-xl font-black text-emerald-300 mt-0.5">{stats.closed}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3 sm:p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/40">
        {/* Status Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none w-full sm:w-auto">
          {filterOptions.map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                statusFilter === status
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {status}
              {status === 'Needs Review' && stats.needsReview > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                  {stats.needsReview}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative flex-1 sm:w-64 max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              const val = e.target.value;
              setSearchQuery(val);
              if (val.trim() && statusFilter !== 'All') {
                setStatusFilter('All');
              }
            }}
            placeholder="Search ticket, location, fault..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
          />
        </div>
      </div>

      {/* Tickets Feed Table / List */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
        {filteredTickets.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-xl border border-dashed border-slate-800 text-slate-400">
            <Radio className="w-8 h-8 mx-auto text-slate-600 mb-2 opacity-50" />
            <p className="text-sm font-medium">No tickets match current filters</p>
            <p className="text-xs text-slate-500 mt-1">
              Speak a new fault or switch filter to 'All'
            </p>
            {statusFilter !== 'All' && (
              <button
                onClick={() => setStatusFilter('All')}
                className="mt-3 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow-md cursor-pointer"
              >
                Search all tickets (Clear '{statusFilter}' filter)
              </button>
            )}
          </div>
        ) : (
          filteredTickets.map((ticket) => (
            <div
              key={ticket.ticket_id}
              className={`p-4 rounded-xl border transition-all ${
                ticket.status === 'Needs Review'
                  ? 'bg-rose-950/20 border-rose-800/80 hover:border-rose-600'
                  : ticket.status === 'Closed'
                  ? 'bg-slate-900/40 border-slate-800/60 opacity-80'
                  : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
              }`}
            >
              {/* Ticket Row Top Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-amber-300 border border-slate-700">
                    {ticket.ticket_id}
                  </span>
                  {getStatusBadge(ticket.status)}
                  {getSeverityBadge(ticket.fault_type)}
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                  <span>
                    {new Date(ticket.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="text-slate-300 font-sans">
                    {(ticket.confidence_score * 100).toFixed(0)}% Conf.
                  </span>
                </div>
              </div>

              {/* Main Ticket Info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-3 text-xs">
                <div>
                  <div className="text-slate-400 text-[11px] uppercase tracking-wider font-mono">Location</div>
                  <div className="text-white font-medium mt-0.5 text-sm">{ticket.location}</div>
                  <div className="text-[11px] text-emerald-400 font-mono mt-0.5">
                    {typeof ticket.gps === 'object' ? `${ticket.gps.lat.toFixed(4)}°N, ${ticket.gps.lng.toFixed(4)}°E` : 'Live GPS'}
                  </div>
                </div>

                <div>
                  <div className="text-slate-400 text-[11px] uppercase tracking-wider font-mono">Equipment &amp; Phase</div>
                  <div className="text-amber-200 font-semibold mt-0.5">{ticket.equipment}</div>
                  <div className="text-slate-300 mt-0.5">
                    {ticket.phase ? (
                      <span className="font-mono px-1.5 py-0.2 rounded bg-slate-800 text-cyan-300 border border-slate-700">
                        {ticket.phase}
                      </span>
                    ) : (
                      <span className="text-slate-500 italic">Phase Unmentioned</span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-slate-400 text-[11px] uppercase tracking-wider font-mono">Normalized Fault</div>
                  <div className="text-white font-bold text-sm mt-0.5">{ticket.fault_type}</div>
                  {ticket.reviewReason && (
                    <div className="text-rose-400 text-[11px] mt-0.5 font-medium">
                      ⚠️ {ticket.reviewReason}
                    </div>
                  )}
                </div>
              </div>

              {/* Spoken Tanglish Voice Transcript preview */}
              <div className="bg-slate-950/70 p-2.5 rounded-lg border border-slate-800 text-xs font-mono text-slate-300 mb-3">
                <span className="text-cyan-400 font-bold mr-1.5">Lineman Audio:</span>
                "{ticket.raw_transcript}"
              </div>

              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/60">
                <div className="text-[11px] text-slate-400">
                  {ticket.status === 'Closed' ? (
                    <span className="text-cyan-400 flex items-center gap-1 font-medium">
                      <CheckCircle className="w-3.5 h-3.5 text-cyan-400" /> Closed &amp; Verified by Field Crew
                    </span>
                  ) : ticket.acknowledgedBy ? (
                    <span className="text-emerald-400 flex items-center gap-1 font-medium">
                      <ShieldCheck className="w-3.5 h-3.5" /> Acknowledged by {ticket.acknowledgedBy}
                    </span>
                  ) : (
                    <span className="text-amber-400/80">Pending dispatcher acknowledgment</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {/* Acknowledge Button */}
                  {!ticket.acknowledgedBy && ticket.status !== 'Closed' && (
                    <button
                      onClick={() => onAcknowledge(ticket)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-700/20"
                      title="Speak Dispatch Acknowledgment to Lineman"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" /> Acknowledge
                    </button>
                  )}

                  {/* Close Ticket Button */}
                  {ticket.status !== 'Closed' && (
                    <button
                      onClick={() => onCloseTicket(ticket.ticket_id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition cursor-pointer"
                    >
                      Mark Closed
                    </button>
                  )}

                  {/* Audit Diff Drawer Button */}
                  <button
                    onClick={() => onViewAudit(ticket)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-medium border border-slate-700 transition flex items-center gap-1 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Audit Diff
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
