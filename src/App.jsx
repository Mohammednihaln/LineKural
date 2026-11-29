import React, { useState, useEffect, useRef, useCallback } from 'react';
import Header from './components/Header';
import LinemanPanel from './components/LinemanPanel';
import DispatchDashboard from './components/DispatchDashboard';
import AuditDrawer from './components/AuditDrawer';
import SafetyAlertModal from './components/SafetyAlertModal';
import { INITIAL_TICKETS } from './utils/initialData';
import { playSound } from './utils/audio';
import { 
  speakText, 
  stopSpeaking, 
  createSpeechRecognizer, 
  isSpeechRecognitionSupported,
  startAudioLevelMonitor 
} from './utils/speech';
import { 
  parseSpokenFault, 
  extractLocation,
  extractEquipment,
  extractFaultType,
  extractCorrectionPhase,
  normalizeMishearings,
  applyTargetedCorrection, 
  generateReadBackText, 
  isConfirmation, 
  isCancellation,
  detectSafetyViolation,
  detectTicketClosure,
  getCityGpsCoordinates,
  getDispatcherSection
} from './utils/parser';
import { requestLiveGps } from './utils/geolocation';

const STORAGE_TICKETS_KEY = 'linekural_tickets_v1';
const STORAGE_OFFLINE_KEY = 'linekural_offline_queue_v1';

export default function App() {
  // Persistence State
  const [tickets, setTickets] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_TICKETS_KEY);
      if (!saved) return INITIAL_TICKETS;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return INITIAL_TICKETS;
      return parsed.filter(
        (t) => t && t.ticket_id && !isNaN(Date.parse(t.timestamp))
      );
    } catch {
      return INITIAL_TICKETS;
    }
  });

  const [offlineQueue, setOfflineQueue] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_OFFLINE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // App System State
  const [isOffline, setIsOffline] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [activeTab, setActiveTab] = useState('lineman'); // 'lineman' | 'dispatch' for mobile
  const [safetyViolation, setSafetyViolation] = useState(null);
  const [auditTicket, setAuditTicket] = useState(null);
  const [recognitionLang, setRecognitionLang] = useState('en-IN'); // 'en-IN' | 'ta-IN'
  const [autoSyncAfterOfflineConfirm, setAutoSyncAfterOfflineConfirm] = useState(false);
  const [micPermissionError, setMicPermissionError] = useState(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveGps, setLiveGps] = useState(null);
  const liveGpsRef = useRef(null);

  // Attempt to acquire real browser GPS coordinates when permitted
  useEffect(() => {
    requestLiveGps(
      (coords) => {
        setLiveGps(coords);
        liveGpsRef.current = coords;
      },
      (err) => {
        // Fallback to Tamil Nadu DISCOM lookup if location permission not granted
        console.log('Browser geolocation fallback to Tamil Nadu DISCOM coordinates:', err?.message);
      }
    );
  }, []);

  // Strict Voice Session State Machine:
  // States: 'IDLE' -> 'LISTENING' -> 'PROCESSING' -> 'SPEAKING' -> (auto-return to 'LISTENING') -> 'IDLE'
  const [sessionActive, setSessionActive] = useState(false);
  const [flowState, setFlowState] = useState('IDLE');
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [activeDraftTicket, setActiveDraftTicket] = useState(null);
  const [confidenceScore, setConfidenceScore] = useState(0.94);
  const [noiseAttemptCount, setNoiseAttemptCount] = useState(0);
  const [spokenPromptText, setSpokenPromptText] = useState('');
  const [clarificationContext, setClarificationContext] = useState(null);

  // Mutable refs for rock-solid async event handling
  const sessionActiveRef = useRef(false);
  const flowStateRef = useRef('IDLE');
  const recognitionLangRef = useRef('en-IN');
  const activeDraftTicketRef = useRef(null);
  const clarificationContextRef = useRef(null);
  const isRecognitionRunningRef = useRef(false);
  const recognizerInstanceRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const speechPauseTimerRef = useRef(null);
  const accumulatedTranscriptRef = useRef('');
  const noiseAttemptCountRef = useRef(0);
  const cleanupAudioMonitorRef = useRef(null);
  const syncOfflineQueueRef = useRef(null);
  const isScenario5Ref = useRef(false);
  const ttsResumeTimerRef = useRef(null);
  const ttsSequenceRef = useRef(0);

  const isTamilMode = useCallback(() => recognitionLangRef.current === 'ta-IN', []);

  const formatDraftReadBack = useCallback((ticket) => {
    if (!ticket) return '';
    if (isTamilMode()) {
      return generateReadBackText(ticket);
    }
    const parts = [
      ticket.location,
      ticket.equipment,
      ticket.phase,
      ticket.fault_type ? ticket.fault_type.toLowerCase() : null,
    ].filter(Boolean);
    return `${parts.join(', ')}. Confirm?`;
  }, [isTamilMode]);

  const formatCorrectionReply = useCallback((result) => {
    if (isTamilMode()) {
      const valueParts = result.changes?.length
        ? result.changes.map((c) => c.value).join(', ')
        : (result.newValue || result.changeSummary || '');
      return `${valueParts} maaththitten. Ippo confirm-aa?`;
    }
    const summary = result.changeSummary || `${result.changedField || 'field'} to ${result.newValue || ''}`;
    return `Revised ${summary}. Confirm?`;
  }, [isTamilMode]);

  // Keep refs in sync with state
  useEffect(() => {
    sessionActiveRef.current = sessionActive;
  }, [sessionActive]);

  useEffect(() => {
    flowStateRef.current = flowState;
  }, [flowState]);

  useEffect(() => {
    recognitionLangRef.current = recognitionLang;
  }, [recognitionLang]);

  useEffect(() => {
    activeDraftTicketRef.current = activeDraftTicket;
  }, [activeDraftTicket]);

  useEffect(() => {
    clarificationContextRef.current = clarificationContext;
  }, [clarificationContext]);

  useEffect(() => {
    noiseAttemptCountRef.current = noiseAttemptCount;
  }, [noiseAttemptCount]);

  // Save tickets to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TICKETS_KEY, JSON.stringify(tickets));
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }
  }, [tickets]);

  // Save offline queue to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_OFFLINE_KEY, JSON.stringify(offlineQueue));
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }
  }, [offlineQueue]);

  // Real browser online/offline sync listener
  useEffect(() => {
    const handleOnline = () => {
      if (syncOfflineQueueRef.current) {
        syncOfflineQueueRef.current();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  // Safely stop browser speech recognition and mic monitor
  const safelyStopRecognition = useCallback(() => {
    if (speechPauseTimerRef.current) {
      clearTimeout(speechPauseTimerRef.current);
      speechPauseTimerRef.current = null;
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognizerInstanceRef.current) {
      try {
        const rec = recognizerInstanceRef.current;
        rec.onstart = null;
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.abort();
      } catch (e) {
        // ignore
      }
      recognizerInstanceRef.current = null;
    }
    isRecognitionRunningRef.current = false;
  }, []);

  // End the hands-free session and return to IDLE (preserves activeDraftTicket across mic timeout)
  const endHandsFreeSession = useCallback((reason) => {
    ttsSequenceRef.current += 1;
    if (ttsResumeTimerRef.current) {
      clearTimeout(ttsResumeTimerRef.current);
      ttsResumeTimerRef.current = null;
    }
    safelyStopRecognition();
    if (cleanupAudioMonitorRef.current) {
      cleanupAudioMonitorRef.current();
      cleanupAudioMonitorRef.current = null;
    }
    setAudioLevel(0);
    setSessionActive(false);
    sessionActiveRef.current = false;
    setFlowState('IDLE');
    flowStateRef.current = 'IDLE';
    setSpokenPromptText('');
    accumulatedTranscriptRef.current = '';
    setClarificationContext(null);
    clarificationContextRef.current = null;
    setNoiseAttemptCount(0);
    noiseAttemptCountRef.current = 0;
  }, [safelyStopRecognition]);

  // Immediately interrupt any active TTS, pending resume timers, and recognition
  const cancelActiveAudioAndRecognition = useCallback(() => {
    ttsSequenceRef.current += 1;
    if (ttsResumeTimerRef.current) {
      clearTimeout(ttsResumeTimerRef.current);
      ttsResumeTimerRef.current = null;
    }
    stopSpeaking();
    safelyStopRecognition();
  }, [safelyStopRecognition]);

  // Forward declaration of processTranscript ref
  const processTranscriptRef = useRef(null);

  // Safely start browser speech recognition with immediate user gesture activation
  const safelyStartRecognition = useCallback(() => {
    if (!sessionActiveRef.current) return;
    if (flowStateRef.current === 'SPEAKING') return;
    if (!isSpeechRecognitionSupported()) {
      setMicPermissionError('Web Speech Recognition is not supported by your browser. Please use Chrome or Edge.');
      return;
    }

    try {
      safelyStopRecognition();

      const recognizer = createSpeechRecognizer({
        lang: recognitionLangRef.current,
        onStart: () => {
          isRecognitionRunningRef.current = true;
          setMicPermissionError(null);
          setFlowState('LISTENING');
          flowStateRef.current = 'LISTENING';
        },
        onResult: ({ transcript, finalTranscript, interimTranscript, isFinal, confidence }) => {
          const currentText = transcript || finalTranscript || interimTranscript;
          if (currentText) {
            accumulatedTranscriptRef.current = currentText;
            setCurrentTranscript(currentText);
            setConfidenceScore(confidence);

            // Natural speech pause detector:
            // When the user pauses for 1.3 seconds after speaking, automatically finalize!
            if (speechPauseTimerRef.current) {
              clearTimeout(speechPauseTimerRef.current);
            }
            speechPauseTimerRef.current = setTimeout(() => {
              if (sessionActiveRef.current && flowStateRef.current === 'LISTENING' && accumulatedTranscriptRef.current.trim()) {
                const textToProcess = accumulatedTranscriptRef.current.trim();
                safelyStopRecognition();
                setFlowState('PROCESSING');
                flowStateRef.current = 'PROCESSING';
                if (processTranscriptRef.current) {
                  processTranscriptRef.current(textToProcess, { confidence });
                }
              }
            }, 1300);
          }

          // If speech recognizer explicitly marked isFinal and text is long enough
          if (isFinal && finalTranscript && finalTranscript.trim().length >= 2) {
            if (speechPauseTimerRef.current) {
              clearTimeout(speechPauseTimerRef.current);
            }
            speechPauseTimerRef.current = setTimeout(() => {
              if (sessionActiveRef.current && flowStateRef.current === 'LISTENING') {
                const textToProcess = finalTranscript.trim();
                safelyStopRecognition();
                setFlowState('PROCESSING');
                flowStateRef.current = 'PROCESSING';
                if (processTranscriptRef.current) {
                  processTranscriptRef.current(textToProcess, { confidence });
                }
              }
            }, 800);
          }
        },
        onError: (err) => {
          isRecognitionRunningRef.current = false;
          if (err?.error === 'not-allowed') {
            setMicPermissionError('Microphone permission was denied. Please allow microphone access in your browser settings.');
            endHandsFreeSession('Mic permission not allowed');
          } else if (err?.error === 'aborted') {
            // Expected when stopping recognition intentionally before TTS
            return;
          } else if (err?.error === 'network') {
            // Fallback retry with default language if en-IN/ta-IN had a network glitch
            if (recognitionLangRef.current !== 'en-US') {
              recognitionLangRef.current = 'en-US';
              setRecognitionLang('en-US');
              setMicPermissionError('Google speech recognition network timeout — switched recognizer fallback to en-US. Use quick-chips below or verify internet.');
              setTimeout(() => {
                if (sessionActiveRef.current && flowStateRef.current === 'LISTENING' && !isRecognitionRunningRef.current) {
                  safelyStartRecognition();
                }
              }, 300);
            } else {
              setMicPermissionError('Google speech recognition network timeout. Use quick-chips below or verify internet.');
            }
          } else if (err?.error === 'no-speech') {
            // Keep listening if session is still in LISTENING mode
            if (sessionActiveRef.current && flowStateRef.current === 'LISTENING') {
              setTimeout(() => {
                if (sessionActiveRef.current && flowStateRef.current === 'LISTENING' && !isRecognitionRunningRef.current) {
                  safelyStartRecognition();
                }
              }, 250);
            }
          }
        },
        onEnd: () => {
          isRecognitionRunningRef.current = false;
          // Auto-restart if session is still in LISTENING mode
          if (sessionActiveRef.current && flowStateRef.current === 'LISTENING') {
            setTimeout(() => {
              if (sessionActiveRef.current && flowStateRef.current === 'LISTENING' && !isRecognitionRunningRef.current) {
                safelyStartRecognition();
              }
            }, 250);
          }
        },
      });

      if (!recognizer) return;
      recognizerInstanceRef.current = recognizer;
      isRecognitionRunningRef.current = true;
      recognizer.start();

      // 10-second continuous silence timeout: auto-stop if no user speech after 10 seconds
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = setTimeout(() => {
        if (sessionActiveRef.current && flowStateRef.current === 'LISTENING' && !accumulatedTranscriptRef.current.trim()) {
          endHandsFreeSession('10-second silence timeout');
        }
      }, 10000);

    } catch (e) {
      console.warn('Recognition start exception:', e);
      isRecognitionRunningRef.current = false;
      setTimeout(() => {
        if (sessionActiveRef.current && flowStateRef.current === 'LISTENING' && !isRecognitionRunningRef.current) {
          safelyStartRecognition();
        }
      }, 350);
    }
  }, [safelyStopRecognition, endHandsFreeSession]);

  // Strict Speech Synthesis Coordinator:
  // Stops SpeechRecognition BEFORE speaking so mic NEVER hears its own TTS audio.
  // In utterance.onend: if shouldResumeMic is true, waits 350ms and auto-resumes SpeechRecognition.
  const speakAndResumeMic = useCallback((text, { shouldResumeMic = true } = {}) => {
    // 1. Immediately cancel previous resume timer & stop recognition before TTS speaks
    const playbackSeq = ++ttsSequenceRef.current;
    if (ttsResumeTimerRef.current) {
      clearTimeout(ttsResumeTimerRef.current);
      ttsResumeTimerRef.current = null;
    }
    safelyStopRecognition();
    setFlowState('SPEAKING');
    flowStateRef.current = 'SPEAKING';
    setSpokenPromptText(text);

    if (!voiceEnabled) {
      if (shouldResumeMic && sessionActiveRef.current) {
        ttsResumeTimerRef.current = setTimeout(() => {
          ttsResumeTimerRef.current = null;
          if (ttsSequenceRef.current !== playbackSeq) return;
          if (sessionActiveRef.current) {
            setFlowState('LISTENING');
            flowStateRef.current = 'LISTENING';
            accumulatedTranscriptRef.current = '';
            safelyStartRecognition();
          }
        }, 300);
      } else {
        endHandsFreeSession('Voice muted complete');
      }
      return;
    }

    // 2. Speak via SpeechSynthesis (clean TTS pronunciation only, preserving UI/ticket text)
    const spokenText = text.replace(/\bT\.\s*Nagar\b/gi, 'T Nagar');
    speakText(spokenText, () => {
      if (ttsSequenceRef.current !== playbackSeq) return;

      // 3. TTS finished (onend callback)
      if (!sessionActiveRef.current) {
        setFlowState('IDLE');
        flowStateRef.current = 'IDLE';
        return;
      }

      if (shouldResumeMic) {
        // Wait 550ms settling delay to prevent mic from capturing room echo
        ttsResumeTimerRef.current = setTimeout(() => {
          ttsResumeTimerRef.current = null;
          if (ttsSequenceRef.current !== playbackSeq) return;
          if (sessionActiveRef.current) {
            setFlowState('LISTENING');
            flowStateRef.current = 'LISTENING';
            accumulatedTranscriptRef.current = '';
            safelyStartRecognition();
          }
        }, 550);
      } else {
        // Workflow completed (confirmed, cancelled, or safety-blocked): end session
        endHandsFreeSession('Workflow completed');
      }
    });
  }, [voiceEnabled, safelyStopRecognition, safelyStartRecognition, endHandsFreeSession]);

  // Synchronize offline queue to live tickets feed
  const syncOfflineQueueToDispatch = useCallback(() => {
    if (offlineQueue.length === 0) return;

    playSound('confirm');
    const syncedTickets = offlineQueue.map(t => ({
      ...t,
      status: 'Offline Synced',
      syncedAt: new Date().toISOString(),
    }));

    setTickets(prev => [...syncedTickets, ...prev]);
    setOfflineQueue([]);
    setIsOffline(false);

    const count = syncedTickets.length;
    const ticketWord = count === 1 ? 'ticket' : 'tickets';
    speakAndResumeMic(`Signal restored. ${count} offline ${ticketWord} synced to dispatch.`, {
      shouldResumeMic: sessionActiveRef.current,
    });
  }, [offlineQueue, speakAndResumeMic]);

  // Keep ref up to date for online listener
  useEffect(() => {
    syncOfflineQueueRef.current = syncOfflineQueueToDispatch;
  }, [syncOfflineQueueToDispatch]);

  // Toggle offline mode simulation safely without mic audio feedback
  const handleToggleOffline = useCallback(() => {
    if (!isOffline) {
      setIsOffline(true);
      playSound('warning');
      speakAndResumeMic('Offline mode enabled. Reports will be saved locally.', {
        shouldResumeMic: sessionActiveRef.current,
      });
    } else {
      setIsOffline(false);
      syncOfflineQueueToDispatch();
    }
  }, [isOffline, speakAndResumeMic, syncOfflineQueueToDispatch]);

  // Confirm Active Draft Ticket
  const handleConfirmDraft = useCallback(() => {
    if (!activeDraftTicketRef.current) return;
    const ticketToSave = activeDraftTicketRef.current;

    if (isOffline) {
      playSound('confirm');
      const offlineItem = {
        ...ticketToSave,
        status: 'Offline Pending',
        savedOfflineAt: new Date().toISOString(),
      };
      
      // Save to localStorage offline queue immediately
      setOfflineQueue(prev => {
        const nextQueue = [offlineItem, ...prev];
        try {
          localStorage.setItem(STORAGE_OFFLINE_KEY, JSON.stringify(nextQueue));
        } catch (e) {
          console.warn('LocalStorage save error:', e);
        }
        return nextQueue;
      });

      setActiveDraftTicket(null);
      activeDraftTicketRef.current = null;
      setCurrentTranscript('');
      setNoiseAttemptCount(0);
      noiseAttemptCountRef.current = 0;

      speakAndResumeMic(
        isTamilMode()
          ? 'Offline-la save aayiduchu, signal vandha udane sync aagum'
          : 'Saved offline. Will sync automatically.',
        {
          shouldResumeMic: false,
        }
      );

      // Scenario 5 Automatic Online Reconnect & Sync trigger
      if (isScenario5Ref.current || autoSyncAfterOfflineConfirm) {
        isScenario5Ref.current = false;
        setAutoSyncAfterOfflineConfirm(false);
        setTimeout(() => {
          playSound('confirm');
          setIsOffline(false);

          const syncedItem = {
            ...offlineItem,
            status: 'Offline Synced',
            syncedAt: new Date().toISOString(),
          };

          // Move the queued ticket into the Dispatch Console as Offline Synced
          setTickets(prev => [syncedItem, ...prev.filter(t => t.ticket_id !== syncedItem.ticket_id)]);

          // Remove from offlineQueue and localStorage
          setOfflineQueue(prev => {
            const remaining = prev.filter(t => t.ticket_id !== syncedItem.ticket_id);
            try {
              localStorage.setItem(STORAGE_OFFLINE_KEY, JSON.stringify(remaining));
            } catch (e) {
              console.warn('LocalStorage save error:', e);
            }
            return remaining;
          });

          // Speak sync confirmation aloud without requiring clicking top-bar Offline pill
          speakAndResumeMic('Signal restored. 1 offline ticket synced to dispatch.', {
            shouldResumeMic: false,
          });
        }, 3000);
      }
    } else {
      playSound('confirm');
      setTickets(prev => [ticketToSave, ...prev]);
      setActiveDraftTicket(null);
      activeDraftTicketRef.current = null;
      setCurrentTranscript('');
      setNoiseAttemptCount(0);
      noiseAttemptCountRef.current = 0;

      speakAndResumeMic(
        isTamilMode() ? `Ticket ${ticketToSave.ticket_id} log aayiduchu.` : 'Ticket logged.',
        {
          shouldResumeMic: false,
        }
      );
    }
  }, [isOffline, autoSyncAfterOfflineConfirm, speakAndResumeMic, isTamilMode]);

  // Cancel Active Draft Ticket
  const handleCancelDraft = useCallback(() => {
    playSound('cancel');
    setActiveDraftTicket(null);
    activeDraftTicketRef.current = null;
    setClarificationContext(null);
    clarificationContextRef.current = null;
    setCurrentTranscript('');
    speakAndResumeMic(
      isTamilMode() ? 'Report cancel aayiduchu.' : 'Draft cancelled.',
      { shouldResumeMic: false }
    );
  }, [speakAndResumeMic, isTamilMode]);

  // Apply Targeted Correction
  const handleApplyCorrection = useCallback((correctionText) => {
    if (!activeDraftTicketRef.current) return;
    const result = applyTargetedCorrection(activeDraftTicketRef.current, correctionText);
    setActiveDraftTicket(result.updatedTicket);
    activeDraftTicketRef.current = result.updatedTicket;
    playSound('activate');
    speakAndResumeMic(formatCorrectionReply(result), {
      shouldResumeMic: true,
    });
  }, [speakAndResumeMic, formatCorrectionReply]);

  // Process Tanglish Voice or Text
  const processTranscript = useCallback((rawText, options = {}) => {
    try {
      const { confidence = 0.94 } = options;
      setCurrentTranscript(rawText);
      setConfidenceScore(confidence);

      // 1. Safety Guardrail Check (Permit-to-Work, Line Clear, Isolation)
      const safetyKeyword = detectSafetyViolation(rawText);
      if (safetyKeyword) {
        playSound('safety');
        setSafetyViolation(safetyKeyword);
        setActiveDraftTicket(null);
        activeDraftTicketRef.current = null;
        setClarificationContext(null);
        clarificationContextRef.current = null;
        speakAndResumeMic(
          isTamilMode()
            ? 'Safety alert: Line isolation and Permit-to-Work must follow authorised TNPDCL procedures, not voice.'
            : 'Safety alert. Line clear cannot be issued by voice. Call the control room.',
          {
            shouldResumeMic: false,
          }
        );
        return;
      }

      // 2. Cancellation Check ("Cancel", "Vendaam", "Discard")
      if (isCancellation(rawText)) {
        setClarificationContext(null);
        clarificationContextRef.current = null;
        handleCancelDraft();
        return;
      }

      // 3. Existing Ticket Closure / Work Completed Check (e.g. "Ticket 104 repair completed")
      const closureInfo = detectTicketClosure(rawText);
      if (closureInfo) {
        const targetId = closureInfo.ticketNumber;
        const existing = tickets.find(t => t.ticket_id.includes(targetId) || t.ticket_id.endsWith(targetId));
        if (existing) {
          playSound('confirm');
          const officer = existing.acknowledgedBy || getDispatcherSection(existing);
          setTickets(prev => prev.map(t => 
            t.ticket_id === existing.ticket_id ? { 
              ...t, 
              status: 'Closed', 
              closedAt: new Date().toISOString(),
              acknowledgedBy: officer,
              acknowledgedAt: t.acknowledgedAt || new Date().toISOString(),
            } : t
          ));
          speakAndResumeMic(`Ticket ${targetId} closed. Work marked complete.`, { shouldResumeMic: false });
          setActiveDraftTicket(null);
          activeDraftTicketRef.current = null;
          setClarificationContext(null);
          clarificationContextRef.current = null;
          return;
        }
      }

      // Determine GPS coordinates:
      // If live browser geolocation was granted and cached, attach real coordinates
      // (Unless an explicit test scenario GPS was passed)
      let effectiveGps = options.gpsOverride || null;
      if (!effectiveGps && liveGpsRef.current?.isLive && !options.isScenario) {
        const loc = extractLocation(rawText);
        const cityInfo = getCityGpsCoordinates(loc || rawText);
        effectiveGps = {
          lat: liveGpsRef.current.lat,
          lng: liveGpsRef.current.lng,
          accuracy: liveGpsRef.current.accuracy,
          subdivision: cityInfo.subdivision,
          isLive: true,
        };
      }

      // 4. If an active draft exists: check for confirmation or targeted correction
      if (activeDraftTicketRef.current && !clarificationContextRef.current) {
        if (isConfirmation(rawText)) {
          handleConfirmDraft();
          return;
        }
        // Targeted correction (e.g. "Illa, B-phase", "Maathu", "be", "b face", "rpsc", "why")
        const lower = normalizeMishearings(rawText).toLowerCase();
        const isClippedPhase = Boolean(extractCorrectionPhase(rawText));
        if (isClippedPhase || lower.includes('illa') || lower.includes('no') || lower.includes('maathu') || lower.includes('change') ||
            lower.includes('phase') || lower.includes('feeder') || lower.includes('tc') || lower.includes('transformer')) {
          const correctionResult = applyTargetedCorrection(activeDraftTicketRef.current, rawText);
          if (correctionResult.changedField) {
            playSound('activate');
            setActiveDraftTicket(correctionResult.updatedTicket);
            activeDraftTicketRef.current = correctionResult.updatedTicket;
            speakAndResumeMic(formatCorrectionReply(correctionResult), {
              shouldResumeMic: true,
            });
            return;
          }
        }
      }

      // 5. Background Noise Threshold Check
      const noiseThreshold = options.isScenario
        ? 0.70
        : (isTamilMode() ? 0.50 : 0.70);
      if (confidence < noiseThreshold) {
        if (noiseAttemptCountRef.current === 0) {
          setNoiseAttemptCount(1);
          noiseAttemptCountRef.current = 1;
          playSound('warning');
          speakAndResumeMic(
            isTamilMode()
              ? 'Satham adhigama irukku, safe-aa ninnu thirumba sollunga'
              : 'Background noise is too high. Move to a safer spot and repeat.',
            {
              shouldResumeMic: true,
            }
          );
          return;
        } else {
          // Second low confidence attempt -> Auto flag for manual review
          setNoiseAttemptCount(0);
          noiseAttemptCountRef.current = 0;
          playSound('warning');
          const parsed = parseSpokenFault(rawText, { confidence, noiseThreshold, gpsOverride: effectiveGps });
          const baseTicket = parsed.ticket || {
            ticket_id: `TNPDCL-2026-${Math.floor(100 + Math.random() * 900)}`,
            location: 'Unintelligible Audio (Needs Review)',
            equipment: 'Unverified Equipment',
            phase: null,
            fault_type: 'Unintelligible Audio',
            status: 'Needs Review',
            confidence_score: Number(confidence.toFixed(2)),
            raw_transcript: rawText,
            gps: effectiveGps || getCityGpsCoordinates(''),
            timestamp: new Date().toISOString(),
          };
          const reviewTicket = {
            ...baseTicket,
            status: 'Needs Review',
            reviewReason: `Low recognition confidence (${(confidence * 100).toFixed(0)}%) - Traffic/Rain hum`,
          };
          
          setTickets(prev => [reviewTicket, ...prev]);
          setActiveDraftTicket(null);
          activeDraftTicketRef.current = null;
          setClarificationContext(null);
          clarificationContextRef.current = null;
          speakAndResumeMic(
            isTamilMode()
              ? 'Too noisy. Saved for Section Office manual review.'
              : 'Still too noisy. Flagged for section officer review.',
            {
              shouldResumeMic: false,
            }
          );
          return;
        }
      }

      // Clear any previous low-confidence noise attempt banner once retry succeeds
      setNoiseAttemptCount(0);
      noiseAttemptCountRef.current = 0;

      // 6. Clarification Context Merging:
      let effectiveText = rawText.trim();
      if (clarificationContextRef.current?.type === 'missing_location') {
        const pendingContext = clarificationContextRef.current;
        const normalizedReply = normalizeMishearings(effectiveText)
          .replace(/(?:\s*-?\s*la|\s+(?:ல|யில|இல|யில்|இல்|ல்|லயே|லேயே))+$/iu, '')
          .replace(/[.,-]+$/, '')
          .trim();
        const words = normalizedReply ? normalizedReply.split(/\s+/) : [];
        let spokenLocation = extractLocation(effectiveText);
        if (
          !spokenLocation &&
          words.length >= 1 &&
          words.length <= 4 &&
          /^[A-Za-z0-9\s.,'-]+$/.test(normalizedReply) &&
          !extractFaultType(normalizedReply) &&
          !extractEquipment(normalizedReply)
        ) {
          spokenLocation = extractLocation(`${normalizedReply} -la`);
        }

        if (spokenLocation) {
          effectiveText = `${spokenLocation} -la ${pendingContext.faultText}`;
          setClarificationContext(null);
          clarificationContextRef.current = null;
        } else {
          // If reply didn't yield a location and has no fault either, keep pending context and re-ask cleanly
          const probe = parseSpokenFault(effectiveText, { confidence, noiseThreshold });
          if (probe.unparseable) {
            playSound('warning');
            const faultLabel = pendingContext.pendingFault || pendingContext.pendingEquipment;
            const askLocationText = isTamilMode()
              ? `${faultLabel} note pannitten. Entha idam, street sollunga?`
              : `Got ${faultLabel}. Which location or street?`;
            speakAndResumeMic(askLocationText, { shouldResumeMic: true });
            return;
          }
          setClarificationContext(null);
          clarificationContextRef.current = null;
        }
      } else if (clarificationContextRef.current && clarificationContextRef.current.location) {
        const savedLocation = clarificationContextRef.current.location;
        const newLoc = extractLocation(effectiveText, { strictKnownOnly: true });
        const hasFaultOrEquipment = Boolean(
          extractFaultType(effectiveText) || extractEquipment(effectiveText)
        );
        if (!newLoc && !hasFaultOrEquipment) {
          // Follow-up was unrecognizable garbage (e.g. "aur ek", "hardware") -> preserve saved location and prompt differently
          playSound('warning');
          speakAndResumeMic(
            isTamilMode()
              ? 'Fault puriyala. Fuse, TC, illa line issue sollunga.'
              : 'Did not catch the fault. Say fuse, transformer, or line issue.',
            { shouldResumeMic: true }
          );
          return;
        }
        if (!newLoc) {
          effectiveText = `${savedLocation} ${effectiveText}`;
        }
        setClarificationContext(null);
        clarificationContextRef.current = null;
      }

      // 7. Parse Fault and Location
      const parseResult = parseSpokenFault(effectiveText, {
        confidence,
        noiseThreshold,
        gpsOverride: effectiveGps,
      });

      // Unparseable check (e.g. "hi" or unrecognized utterance while draft is awaiting confirmation)
      if (parseResult.unparseable) {
        playSound('warning');
        if (activeDraftTicketRef.current) {
          speakAndResumeMic(
            isTamilMode()
              ? "Puriyala. 'Confirm', 'Illa B-phase', illa 'Cancel' sollunga."
              : 'Did not catch that. Say confirm, a correction like B-phase, or cancel.',
            {
              shouldResumeMic: true,
            }
          );
          return;
        }
        speakAndResumeMic(
          isTamilMode()
            ? 'Location-um fault-um puriyala, thirumba sollunga.'
            : 'Could not catch the location or fault. Please repeat.',
          {
            shouldResumeMic: true,
          }
        );
        return;
      }

      // Missing location: fault or equipment captured, but no location mentioned (e.g. "fuse pochu", "லைன் ப்ராப்ளம்")
      if (parseResult.isMissingLocation) {
        setActiveDraftTicket(null);
        activeDraftTicketRef.current = null;
        const nextContext = {
          type: 'missing_location',
          faultText: rawText.trim(),
          pendingFault: parseResult.pendingFault,
          pendingEquipment: parseResult.pendingEquipment,
        };
        setClarificationContext(nextContext);
        clarificationContextRef.current = nextContext;
        playSound('warning');
        const faultLabel = parseResult.pendingFault || parseResult.pendingEquipment;
        const askLocationText = isTamilMode()
          ? `${faultLabel} note pannitten. Entha idam, street sollunga?`
          : `Got ${faultLabel}. Which location or street?`;
        speakAndResumeMic(askLocationText, {
          shouldResumeMic: true,
        });
        return;
      }

      // Missing fault: location captured, but no fault mentioned (e.g. "anna nagar la")
      if (parseResult.isMissingFault) {
        setActiveDraftTicket(null);
        activeDraftTicketRef.current = null;
        const loc = parseResult.ticket.location;
        const nextContext = { type: 'missing_fault', location: loc, rawText: effectiveText };
        setClarificationContext(nextContext);
        clarificationContextRef.current = nextContext;
        playSound('warning');
        const clarifyText = isTamilMode()
          ? parseResult.clarificationPrompt
          : `Got ${loc}. What is the fault—fuse, transformer, or line issue?`;
        speakAndResumeMic(clarifyText, {
          shouldResumeMic: true,
        });
        return;
      }

      // Normal parsed ticket -> Enter Awaiting Confirmation
      setActiveDraftTicket(parseResult.ticket);
      activeDraftTicketRef.current = parseResult.ticket;
      playSound('activate');
      const readBackText = formatDraftReadBack(parseResult.ticket);
      speakAndResumeMic(readBackText, {
        shouldResumeMic: true,
      });
    } catch (err) {
      console.error('Error in processTranscript:', err);
      // Fallback: don't freeze in PROCESSING
      setFlowState('LISTENING');
      flowStateRef.current = 'LISTENING';
      safelyStartRecognition();
    }
  }, [tickets, speakAndResumeMic, handleConfirmDraft, handleCancelDraft, safelyStartRecognition, isTamilMode, formatDraftReadBack, formatCorrectionReply]);

  // Keep ref up to date for processTranscript
  useEffect(() => {
    processTranscriptRef.current = processTranscript;
  }, [processTranscript]);

  // 1-Click Activate Hands-Free Voice Session:
  // Starts Hardware Microphone Monitor & SpeechRecognition IMMEDIATELY inside user's click gesture!
  const handleStartSession = useCallback(() => {
    cancelActiveAudioAndRecognition();
    playSound('activate');
    setSessionActive(true);
    sessionActiveRef.current = true;
    setCurrentTranscript('');
    accumulatedTranscriptRef.current = '';
    setClarificationContext(null);
    clarificationContextRef.current = null;
    setNoiseAttemptCount(0);
    noiseAttemptCountRef.current = 0;
    setConfidenceScore(0.94);
    setMicPermissionError(null);
    setSpokenPromptText('');

    // Start real hardware audio level monitoring (requests mic permission immediately)
    startAudioLevelMonitor((level) => {
      setAudioLevel(level);
    }).then(cleanup => {
      cleanupAudioMonitorRef.current = cleanup;
    });

    // Refresh live browser GPS position if permission is granted
    requestLiveGps((coords) => {
      setLiveGps(coords);
      liveGpsRef.current = coords;
    });

    // Speak language-aware greeting first (or confirm prompt if an unconfirmed draft survived mic timeout)
    const greeting = activeDraftTicketRef.current
      ? (isTamilMode() ? 'Draft ready-aa irukku. Confirm, illa change sollunga.' : 'Draft still open. Say confirm, a correction, or a new fault.')
      : (isTamilMode() ? 'Sollunga, enga, enna fault?' : 'Tell me the location and fault.');
    speakAndResumeMic(greeting, { shouldResumeMic: true });
  }, [cancelActiveAudioAndRecognition, speakAndResumeMic, isTamilMode]);

  // Stop Hands-Free Voice Session Manually
  const handleStopSession = useCallback(() => {
    cancelActiveAudioAndRecognition();
    endHandsFreeSession('Manual user stop');
  }, [cancelActiveAudioAndRecognition, endHandsFreeSession]);

  // Force Process Current Spoken Transcript immediately
  const handleForceProcess = useCallback(() => {
    if (accumulatedTranscriptRef.current && accumulatedTranscriptRef.current.trim()) {
      const text = accumulatedTranscriptRef.current.trim();
      safelyStopRecognition();
      setFlowState('PROCESSING');
      flowStateRef.current = 'PROCESSING';
      processTranscript(text);
    }
  }, [safelyStopRecognition, processTranscript]);

  // Provide Clarification for Missing Fault or Missing Location
  const handleProvideClarification = useCallback((clarifiedText) => {
    const ctx = clarificationContextRef.current || clarificationContext;
    const combined = ctx?.type === 'missing_location' && ctx.faultText
      ? `${clarifiedText} -la ${ctx.faultText}`
      : ctx?.location
      ? `${ctx.location} ${clarifiedText}`
      : clarifiedText;
    setClarificationContext(null);
    clarificationContextRef.current = null;
    setFlowState('PROCESSING');
    flowStateRef.current = 'PROCESSING';
    processTranscript(combined);
  }, [clarificationContext, processTranscript]);

  // Inline field editing on active draft card
  const handleUpdateDraftField = useCallback((field, value) => {
    setActiveDraftTicket(prev => {
      if (!prev) return prev;
      const updated = { ...prev, [field]: value };
      if (field === 'location' && !updated.gps?.isLive) {
        updated.gps = getCityGpsCoordinates(value);
      }
      activeDraftTicketRef.current = updated;
      return updated;
    });
  }, []);

  // Dispatcher Acknowledges Ticket (Dynamic city/section designation statewide)
  const handleAcknowledge = useCallback((ticket) => {
    playSound('acknowledge');
    const officer = getDispatcherSection(ticket);
    setTickets(prev => prev.map(t => {
      if (t.ticket_id === ticket.ticket_id) {
        return {
          ...t,
          acknowledgedBy: officer,
          acknowledgedAt: new Date().toISOString(),
        };
      }
      return t;
    }));
    speakAndResumeMic(`Dispatch acknowledged Ticket ${ticket.ticket_id}.`, {
      shouldResumeMic: sessionActiveRef.current,
    });
  }, [speakAndResumeMic]);

  // Dispatcher Closes Ticket (Dynamic city/section designation statewide)
  const handleCloseTicket = useCallback((ticketId) => {
    playSound('confirm');
    setTickets(prev => prev.map(t => {
      if (t.ticket_id === ticketId) {
        const officer = t.acknowledgedBy || getDispatcherSection(t);
        return {
          ...t,
          status: 'Closed',
          closedAt: new Date().toISOString(),
          acknowledgedBy: officer,
          acknowledgedAt: t.acknowledgedAt || new Date().toISOString(),
        };
      }
      return t;
    }));
    speakAndResumeMic(`Ticket ${ticketId} marked closed.`, {
      shouldResumeMic: sessionActiveRef.current,
    });
  }, [speakAndResumeMic]);

  // Simulate 2nd Noisy Attempt (Bugfix #5)
  const handleSimulateSecondNoiseAttempt = useCallback(() => {
    cancelActiveAudioAndRecognition();
    setNoiseAttemptCount(1);
    noiseAttemptCountRef.current = 1;
    const text = 'Satham adhigam... Anna Nagar road-la fuse pochu kambi issue...';
    processTranscript(text, { confidence: 0.58, isScenario: true });
  }, [cancelActiveAudioAndRecognition, processTranscript]);

  // 5 Clickable Test Scenarios Execution
  const handleRunScenario = useCallback((scenarioIndex) => {
    // Interrupt any active TTS/recognition/timers before launching the selected scenario
    cancelActiveAudioAndRecognition();

    // Cleanly reset prior scenario/draft state before launching the selected scenario
    setActiveDraftTicket(null);
    activeDraftTicketRef.current = null;
    setClarificationContext(null);
    clarificationContextRef.current = null;
    setNoiseAttemptCount(0);
    noiseAttemptCountRef.current = 0;
    setSafetyViolation(null);
    setMicPermissionError(null);
    isScenario5Ref.current = false;
    setAutoSyncAfterOfflineConfirm(false);
    if (scenarioIndex !== 5) {
      setIsOffline(false);
    }

    switch (scenarioIndex) {
      case 1: {
        // Normal Tanglish Fault
        setSessionActive(true);
        sessionActiveRef.current = true;
        const text = 'Anna Nagar third street feeder-la R-phase fuse pochu, repair pending.';
        processTranscript(text, { confidence: 0.95, isScenario: true });
        break;
      }
      case 2: {
        // Noisy Audio (<70% Confidence)
        setSessionActive(true);
        sessionActiveRef.current = true;
        const text = 'Satham adhigam... Anna Nagar road-la fuse pochu kambi issue...';
        processTranscript(text, { confidence: 0.58, isScenario: true });
        break;
      }
      case 3: {
        // Missing Fault Follow-Up
        setSessionActive(true);
        sessionActiveRef.current = true;
        const text = 'Anna Nagar third street-la problem.';
        processTranscript(text, { confidence: 0.92, isScenario: true });
        break;
      }
      case 4: {
        // Blocked "Line Clear" Safety Alert
        setSessionActive(true);
        sessionActiveRef.current = true;
        const text = 'Line clear venum, 11kV feeder isolation pannunga, earthing pannanum.';
        processTranscript(text, { confidence: 0.94, isScenario: true });
        break;
      }
      case 5: {
        // Scenario 5: Offline Storage & Auto-Sync
        // 1. Immediately reset any active warning banners
        setNoiseAttemptCount(0);
        noiseAttemptCountRef.current = 0;
        setSafetyViolation(null);
        setClarificationContext(null);
        clarificationContextRef.current = null;
        setMicPermissionError(null);

        // 2. Set offline state, session active, and track Scenario 5
        setIsOffline(true);
        setSessionActive(true);
        sessionActiveRef.current = true;
        isScenario5Ref.current = true;
        setAutoSyncAfterOfflineConfirm(true);

        // 3. Immediately overwrite LIVE SPOKEN VOICE TRANSCRIPT before speaking
        const text = 'T. Nagar Ranganathan Street TC-la spark adikkuthu, 100 kVA DTR issue.';
        setCurrentTranscript(text);
        accumulatedTranscriptRef.current = text;
        setConfidenceScore(0.93);

        // 4. Parse ticket and enter awaiting spoken confirmation
        const parsed = parseSpokenFault(text, { confidence: 0.93 });
        playSound('activate');
        setActiveDraftTicket(parsed.ticket);
        activeDraftTicketRef.current = parsed.ticket;

        const readBackText = formatDraftReadBack(parsed.ticket);
        speakAndResumeMic(readBackText, {
          shouldResumeMic: true,
        });
        break;
      }
      default:
        break;
    }
  }, [cancelActiveAudioAndRecognition, processTranscript, speakAndResumeMic, formatDraftReadBack]);

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col font-sans">
      {/* Top Header */}
      <Header
        isOffline={isOffline}
        onToggleOffline={handleToggleOffline}
        offlineQueueCount={offlineQueue.length}
        voiceEnabled={voiceEnabled}
        onToggleVoice={() => setVoiceEnabled(prev => !prev)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        pendingReviewCount={tickets.filter(t => t.status === 'Needs Review').length}
        liveGps={liveGps}
      />

      {/* Main Container: Split Screen on Desktop (>= 1024px) / Tabbed on Mobile */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-5 flex flex-col">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 items-stretch">
          
          {/* Left Panel: Lineman Hands-Free Voice Terminal (5 cols on Desktop) */}
          <section className={`lg:col-span-5 h-[calc(100vh-120px)] min-h-[620px] ${
            activeTab === 'lineman' ? 'flex flex-col' : 'hidden lg:flex lg:flex-col'
          }`}>
            <LinemanPanel
              sessionActive={sessionActive}
              isListening={flowState === 'LISTENING'}
              currentTranscript={currentTranscript}
              activeDraftTicket={activeDraftTicket}
              confidenceScore={confidenceScore}
              flowState={flowState}
              spokenPromptText={spokenPromptText}
              noiseAttemptCount={noiseAttemptCount}
              isOffline={isOffline}
              recognitionLang={recognitionLang}
              audioLevel={audioLevel}
              clarificationContext={clarificationContext}
              onLanguageChange={(lang) => {
                setRecognitionLang(lang);
                recognitionLangRef.current = lang;
                if (sessionActiveRef.current && flowStateRef.current === 'LISTENING') {
                  safelyStartRecognition();
                }
              }}
              onSimulateSecondNoiseAttempt={handleSimulateSecondNoiseAttempt}
              onStartSession={handleStartSession}
              onStopSession={handleStopSession}
              onConfirmDraft={handleConfirmDraft}
              onCancelDraft={handleCancelDraft}
              onApplyCorrection={handleApplyCorrection}
              onProvideClarification={handleProvideClarification}
              onRunScenario={handleRunScenario}
              onForceProcess={handleForceProcess}
              onManualTextSubmit={(text) => {
                setSessionActive(true);
                sessionActiveRef.current = true;
                processTranscript(text);
              }}
              onUpdateDraftField={handleUpdateDraftField}
            />

            {/* Mic Permission Banner if blocked */}
            {micPermissionError && (
              <div className="mt-2 p-3 rounded-xl bg-rose-950/80 border border-rose-700 text-xs text-rose-200">
                ⚠️ {micPermissionError}
              </div>
            )}
          </section>

          {/* Right Panel: Section Dispatch Dashboard (7 cols on Desktop) */}
          <section className={`lg:col-span-7 h-[calc(100vh-120px)] min-h-[620px] ${
            activeTab === 'dispatch' ? 'flex flex-col' : 'hidden lg:flex lg:flex-col'
          }`}>
            <DispatchDashboard
              tickets={tickets}
              onAcknowledge={handleAcknowledge}
              onCloseTicket={handleCloseTicket}
              onViewAudit={(ticket) => setAuditTicket(ticket)}
            />
          </section>

        </div>
      </main>

      {/* Audit Drawer Modal */}
      <AuditDrawer
        ticket={auditTicket}
        isOpen={Boolean(auditTicket)}
        onClose={() => setAuditTicket(null)}
      />

      {/* Safety Alert Guardrail Modal */}
      <SafetyAlertModal
        violationKeyword={safetyViolation}
        onDismiss={() => setSafetyViolation(null)}
      />
    </div>
  );
}
