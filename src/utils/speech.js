// Web Speech API Wrapper for LineKural: TTS (Synthesis) and STT (Recognition)
// Includes real hardware microphone volume monitoring via Web Audio AnalyserNode

let activeUtterance = null;
let watchdogTimer = null;

export function isSpeechRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isSpeechSynthesisSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.speechSynthesis);
}

/**
 * Phonetic pre-processing for SpeechSynthesis
 * Fixes mispronunciations:
 * - "LT" spoken as "Low Tension" (never "Lieutenant")
 * - "HT" spoken as "High Tension"
 * - "TC" spoken as "T C"
 * - Grammar: "1 offline tickets" -> "1 offline ticket"
 */
export function sanitizeTextForTTS(text) {
  if (!text) return '';
  return text
    .replace(/\bLT\s*Distribution\s*Line\b/gi, 'Low Tension Distribution Line')
    .replace(/\bLT\s*line\b/gi, 'Low Tension line')
    .replace(/\bLT\b/g, 'Low Tension')
    .replace(/\bHT\b/g, 'High Tension')
    .replace(/\bTC-la\b/gi, 'T C la')
    .replace(/\bTC\b/g, 'T C')
    .replace(/\bDTR\b/gi, 'D T R')
    .replace(/\bT\.\s*Nagar\b/gi, 'T Nagar')
    .replace(/\b1\s+offline\s+tickets\b/gi, '1 offline ticket');
}

/**
 * High-clarity TTS for outdoor single-ear Bluetooth earpieces
 * Protected with watchdog timer against Chromium speech synthesis hangs
 */
export function speakText(text, onEnd) {
  if (!isSpeechSynthesisSupported()) {
    console.warn('SpeechSynthesis not supported on this browser');
    if (onEnd) onEnd();
    return;
  }

  try {
    if (watchdogTimer) {
      clearTimeout(watchdogTimer);
      watchdogTimer = null;
    }

    // Unpause / resume synthesis in case Chromium suspended it
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    window.speechSynthesis.cancel(); // Stop any pending speech

    const sanitized = sanitizeTextForTTS(text);
    const utterance = new SpeechSynthesisUtterance(sanitized);
    activeUtterance = utterance; // Prevent garbage collection bug in Chromium

    // Pick best available voice (Prefer ta-IN, then en-IN, then standard)
    const voices = window.speechSynthesis.getVoices();
    let preferredVoice = voices.find(v => v.lang === 'ta-IN' || v.lang.startsWith('ta'));
    if (!preferredVoice) {
      preferredVoice = voices.find(v => v.lang === 'en-IN' || v.name.toLowerCase().includes('india'));
    }
    if (!preferredVoice) {
      preferredVoice = voices.find(v => v.lang.startsWith('en'));
    }

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.rate = 1.0;
    utterance.pitch = 1.02;
    utterance.volume = 1.0;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      activeUtterance = null;
      if (onEnd) onEnd();
    };

    utterance.onstart = () => {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    };

    utterance.onend = () => {
      finish();
    };

    utterance.onerror = (e) => {
      console.warn('SpeechSynthesis error:', e);
      finish();
    };

    // Watchdog timer: guard against stalled synthesis onend events without cutting off active speech
    const estimatedMs = Math.max(4000, Math.min(16000, sanitized.length * 140));
    const startTime = Date.now();
    const checkWatchdog = () => {
      if (finished) return;
      const elapsed = Date.now() - startTime;
      if (window.speechSynthesis.speaking && elapsed < 18000) {
        watchdogTimer = setTimeout(checkWatchdog, 500);
        return;
      }
      console.warn('SpeechSynthesis watchdog triggered for:', sanitized.slice(0, 30));
      finish();
    };
    watchdogTimer = setTimeout(checkWatchdog, estimatedMs);

    window.speechSynthesis.speak(utterance);
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch (err) {
    console.warn('SpeechSynthesis exception:', err);
    activeUtterance = null;
    if (onEnd) onEnd();
  }
}

export function stopSpeaking() {
  if (watchdogTimer) {
    clearTimeout(watchdogTimer);
    watchdogTimer = null;
  }
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch (e) {
      // ignore
    }
    activeUtterance = null;
  }
}

/**
 * Creates and initializes SpeechRecognition instance with continuous dictation support
 */
export function createSpeechRecognizer({ onResult, onError, onStart, onEnd, lang = 'en-IN' }) {
  const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognitionClass) {
    return null;
  }

  const recognition = new SpeechRecognitionClass();
  // Enable continuous mode for hands-free uninterrupted speaking
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;
  recognition.lang = lang; // 'en-IN' or 'ta-IN'

  recognition.onstart = () => {
    if (onStart) onStart();
  };

  recognition.onresult = (event) => {
    let interimTranscript = '';
    let finalTranscript = '';
    let confidence = 0.94;

    for (let i = 0; i < event.results.length; ++i) {
      const res = event.results[i];
      if (res.isFinal) {
        finalTranscript += (finalTranscript ? ' ' : '') + res[0].transcript;
        if (res[0].confidence && res[0].confidence > 0) {
          confidence = res[0].confidence;
        }
      } else {
        interimTranscript += (interimTranscript ? ' ' : '') + res[0].transcript;
      }
    }

    const fullTranscript = (finalTranscript + ' ' + interimTranscript).trim();

    if (onResult) {
      onResult({
        finalTranscript: finalTranscript.trim(),
        interimTranscript: interimTranscript.trim(),
        transcript: fullTranscript,
        isFinal: Boolean(finalTranscript.trim()),
        confidence: Number(confidence.toFixed(2)),
      });
    }
  };

  recognition.onerror = (event) => {
    console.warn('SpeechRecognition error event:', event.error);
    if (onError) onError(event);
  };

  recognition.onend = () => {
    if (onEnd) onEnd();
  };

  return recognition;
}

/**
 * Live Hardware Microphone Level Monitor via Web Audio AnalyserNode
 * Verifies that the user's physical microphone is active and transmitting sound waves.
 */
export async function startAudioLevelMonitor(onLevel) {
  try {
    if (typeof window === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return null;
    }

    const stream = await navigator.mediaDevices.getUserMedia({ 
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      } 
    });

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioContextClass();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.4;
    source.connect(analyser);

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    let animFrame = null;

    const poll = () => {
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i];
      }
      const avg = sum / bufferLength;
      // Calculate normalized 0 to 100 level
      const normalized = Math.min(100, Math.round((avg / 64) * 100));
      if (onLevel) onLevel(normalized);
      animFrame = requestAnimationFrame(poll);
    };

    poll();

    // Cleanup function
    return () => {
      if (animFrame) cancelAnimationFrame(animFrame);
      try {
        stream.getTracks().forEach(t => t.stop());
      } catch (e) {}
      try {
        if (audioCtx.state !== 'closed') audioCtx.close();
      } catch (e) {}
    };
  } catch (err) {
    console.warn('Microphone hardware access warning:', err);
    return null;
  }
}
