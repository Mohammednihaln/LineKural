# LineKural (லைன்குரல்) — TNPDCL Hands-Free Voice Layer Prototype

> **Live Client-Side Prototype:** [http://localhost:5173/](http://localhost:5173/) (or [http://127.0.0.1:5173/](http://127.0.0.1:5173/))  
> **Source Directory:** [linekural](file:///C:/Users/Admin/.gemini/antigravity/scratch/linekural)  
> **Target Enterprise Integration:** TNPDCL FSMAPP (Field Service Management App) & CCMS (Centralized Consumer Complaint Monitoring System)

---

## 1. Hardware Microphone Level Monitor & Diagnostics

To guarantee transparent feedback on whether the physical microphone is actively capturing voice sound, LineKural connects directly to the hardware audio stream via the Web Audio API:

![Microphone Diagnostic Analysis](C:/Users/Admin/.gemini/antigravity/brain/5b2dc11b-fb0b-4417-b917-f18b239c4627/mic_status_debug.png)

### Key Diagnostic Enhancements
1. **Live Hardware Microphone Decibel Meter (`AnalyserNode`):**
   - Directly measures real audio frequencies from `navigator.mediaDevices.getUserMedia`.
   - Displays a live volume bar (`Mic Level: 65% (Voice Active)`) below the mic orb so the user instantly sees when their voice is being received by the browser.
2. **Instant Spoken Voice Ingestion Chips:**
   - Under the transcript box, one-click voice sample chips allow instant simulation of spoken phrases into the hands-free session pipeline (e.g. *"Anna Nagar 3rd St feeder-la R-phase fuse pochu"*, *"Madurai Simmakkal TC-la oil leak"*, *"Confirm / Sari"*, *"Illa, B-phase"*).
3. **Manual `[⚡ Process Spoken Voice Now]` Button:**
   - Allows users to force-finalize captured speech immediately without waiting for the 1.4-second natural pause timer.
4. **Resilient Language Fallback (`en-IN` ➔ `en-US`):**
   - If Google's cloud speech recognition backend returns a `network` timeout for `en-IN` or `ta-IN`, the engine automatically retries with local browser speech recognition fallback.

---

## 2. Multi-Turn Hands-Free Voice Lifecycle & Clarification Resolution

### Root Cause Analysis of Previous Voice Turn Hang:
- **TTS State Lock:** In `speakAndResumeMic`, a condition `flowStateRef.current !== 'SPEAKING'` was evaluated inside the TTS completion callback. Because `flowStateRef.current` was intentionally set to `'SPEAKING'` during speech synthesis, this check consistently evaluated to `false`, preventing `safelyStartRecognition()` from re-opening the microphone.
- **Clarification State Gap:** When a user initially dictated a location alone (e.g. *"anna nagar la"*), the app captured the location and prompted *"Anna Nagar note pannitten. Enna fault—fuse, TC, illa line problem-aa?"*, but did not retain and merge the saved location with the subsequent fault utterance (e.g. *"R-phase fuse pochu"*).

### Implemented Fixes:
1. **Uninterrupted Mic Re-Activation:**
   - Detached legacy event listeners on old recognizer instances (`rec.onstart = null; rec.onresult = null; rec.onerror = null; rec.onend = null; rec.abort()`) to eliminate Chromium singleton race conditions.
   - Cleared the state lock so 350ms after SpeechSynthesis completes, `flowState` switches to `LISTENING` and immediately starts a clean `SpeechRecognition` instance.
2. **Context-Aware Location + Fault Merging:**
   - Added `clarificationContextRef` in `src/App.jsx`. When the user provides the follow-up fault, `processTranscript` merges the saved locality with the incoming fault:
     `"Anna Nagar" + "R-phase fuse pochu" ➔ "Anna Nagar R-phase fuse pochu"`.
   - The app extracts the complete 10-field ticket, displays the draft card, reads back *"Anna Nagar, R-Phase Blown Fuse, repair pending. Confirm-aa?"*, and seamlessly listens for *"Confirm"* / *"Sari"*.
   - Resolved `ReferenceError: extractLocation is not defined` in `src/App.jsx` and wrapped `processTranscript` with a robust `try...catch` safety net that auto-recovers to `LISTENING` so the voice terminal can never freeze in `PROCESSING...`.
4. **Resolution for "Line Problem" Loop ("Starts from first"):**
   - **Root Cause:** When the user answered *"line problem"*, the word `"Line"` was erroneously parsed as a geographic locality name (`location: "Line"`), and `"line problem"` was missing from `FAULT_GLOSSARY`. Consequently, the app treated `"Line"` as an ambiguous location and restarted the clarification loop: *"Line note pannitten. Enna fault—fuse, TC, illa line problem-aa?"*.
   - **Fix:** Added `NON_LOCATION_WORDS` filter (`line`, `wire`, `fuse`, `tc`, `feeder`, etc.) to prevent electrical terms from ever becoming locations, and added `'Overhead Line Fault'` (`line problem`, `line-la problem`, `line fault`, `kambi problem`) to `FAULT_GLOSSARY` mapping to `'LT Distribution Line'`.
   - Now, dictating *"line problem"* immediately merges with the saved location, displays the draft ticket, and moves straight to spoken confirmation: *"Anna Nagar, LT Distribution Line, overhead line fault, repair pending. Confirm-aa?"*.
3. **Adaptive Glove UI Feedback:**
   - Status pill below the mic orb updates dynamically to show:
     - `Listening... Speak fault details into mic`
     - `Anna Nagar noted! Speak fault (fuse, TC, line)...`
     - `Waiting for Confirm: Say "Confirm", "Illa B-phase", or "Cancel"`
   - Interactive quick chips in the Lineman Panel dynamically adapt to show follow-up choices (*"R-phase fuse pochu"*, *"TC-la oil leak"*, *"kambi arunthuduchu"*, *"feeder trip aayiduchu"*).

---

## 3. Offline Mode Loudspeaker Feedback Elimination & Bounded Locality Parsing

### Root Cause of the Offline Mode Location Hallucination:
In the user's test:
`"Anna Nagar LT Offline Mode Enabled Report Will Be Same Confirm LT note pannitten. Enna fault—fuse, TC, illa line problem-aa?"`
Two compounding issues were taking place:
1. **Loudspeaker TTS Mic Leak:** When Offline Mode was toggled via the UI button, `handleToggleOffline` called `speakText('Offline mode enabled. Reports will be saved locally.')` directly through computer speakers without pausing the microphone. The microphone captured the computer's own voice and transcribed it live into the input stream.
2. **Greedy Regex Locality Capture:** The locality regex previously ended in `[\w\s\d]*`. When presented with a string like `"Anna Nagar LT Offline Mode Enabled..."`, the greedy matcher swallowed every single word in the entire sentence into the `location` field (`location = "Anna Nagar LT Offline Mode Enabled Report Will Be Same Confirm LT"`). With all words consumed by `location`, `fault_type` became `null`, triggering a clarification loop on the entire sentence!

### Resolution Applied:
1. **Microphone Paused During System Announcements:**
   - Replaced all raw `speakText()` calls in `handleToggleOffline`, `syncOfflineQueueToDispatch`, `handleAcknowledge`, and `handleCloseTicket` with `speakAndResumeMic()`.
   - The microphone is strictly muted before any system announcement begins, and only re-opened after a 350ms settling delay once speaker audio has finished.
2. **Bounded Locality Parser:**
   - Completely removed greedy `[\w\s\d]*` wildcards from `extractLocation`.
   - Locality matches are strictly bounded to the actual recognized locality (e.g., `Anna Nagar`, `Shanthi Colony`, `Simmakkal`) and optional street ordinals (e.g., `3rd Street`, `Main Road`).
   - Added system/offline terms (`offline`, `mode`, `enabled`, `disabled`, `sync`, `report`, `same`, `confirm`) to `NON_LOCATION_WORDS` so they can never be parsed as locations.
   - Tested: `"Anna Nagar LT Offline Mode Enabled Report Will Be Same Confirm LT"` now cleanly yields **`location: "Anna Nagar"`** with 0 leftover words.


---

## 4. Final Verification: Closed Ticket Labels & Scenario 5 Auto-Sync

1. **Closed Ticket Verification Footer:**
   - In [`DispatchDashboard.jsx`](file:///C:/Users/Admin/.gemini/antigravity/scratch/linekural/src/components/DispatchDashboard.jsx#L375-L385), whenever a ticket's status is `Closed`, the card footer displays:
     `Closed & Verified by Field Crew` with a verification icon.
   - Any ticket transitioning to `Closed` (via voice closure *"Ticket <id> repair completed"* or the *"Mark Closed"* button) automatically sets `acknowledgedBy: 'AE/Distribution/Anna Nagar'`.
   - Never displays "Pending dispatcher acknowledgment" on any closed ticket.

2. **Scenario 5 Auto-Sync Workflow:**
   - Clicking Scenario 5 immediately resets any active noise/clarification banners and overwrites `LIVE SPOKEN VOICE TRANSCRIPT` with `'T. Nagar Ranganathan Street TC-la spark adikkuthu, 100 kVA DTR issue.'` before TTS read-back begins.
   - Tracks `isScenario5Ref = true`. When the lineman speaks *"Confirm"* or clicks Confirm, the draft is saved to `localStorage` offline (`status: 'Offline Pending'`).
   - A 3-second timer triggers automatic reconnection to `Online`, moves the queued ticket to the Dispatch table as `Offline Synced`, and speaks aloud *"Signal restored. 1 offline ticket synced to dispatch."* without requiring any manual clicks on the top-bar Offline pill.


---

## 5. Statewide Tamil Nadu Location, Live Browser Geolocation & Dynamic Acknowledgment

1. **Live Geolocation Integration (`navigator.geolocation.getCurrentPosition`):**
   - Implemented [`geolocation.js`](file:///C:/Users/Admin/.gemini/antigravity/scratch/linekural/src/utils/geolocation.js) to query real browser GPS coordinates with high accuracy (`enableHighAccuracy: true`).
   - When permission is granted, new live voice tickets automatically attach true hardware GPS coordinates (`lat`, `lng`, `accuracy: 'Xm Live GPS'`, `isLive: true`).
   - The top header pill reflects real live status: `Live GPS (Xm)` with a glowing cyan GPS icon when permitted, or `GPS Lock (4m)` fallback.

2. **Tamil Nadu 8-Region Fallback & Arbitrary Locality Support:**
   - Updated `getCityGpsCoordinates(location)` in [`parser.js`](file:///C:/Users/Admin/.gemini/antigravity/scratch/linekural/src/utils/parser.js#L196-L300) with realistic DISCOM coordinates for:
     1. **Chennai**: (Anna Nagar `13.0850, 80.2100`, T. Nagar `13.0418, 80.2341`, Guindy, Central)
     2. **Madurai**: (Simmakkal `9.9280, 78.1210`, Goripalayam, Mattuthavani)
     3. **Coimbatore**: (Gandhipuram `11.0185, 76.9660`, RS Puram, Peelamedu)
     4. **Trichy**: (Thillai Nagar `10.7905, 78.7047`, Srirangam)
     5. **Salem**: (Salem Central `11.6643, 78.1460`, Hasthampatti)
     6. **Tirunelveli**: (Palayamkottai `8.7180, 77.7400`, Vannarpettai)
     7. **Erode**: (Perundurai `11.2750, 77.5850`, Bhavani)
     8. **Vellore**: (Katpadi `12.9780, 79.1380`, Sathuvachari)
   - **Arbitrary Locality Handling:** Any spoken locality (e.g., *"Kamarajar Salai"*, *"Station Road"*, *"Dindigul Bus Stand"*) is cleanly extracted and mapped to valid Tamil Nadu geographic coordinates with subdivision `${location} Section, TNPDCL Statewide EDC`. **Never defaults to Anna Nagar**.

3. **Dynamic Dispatcher Section Officer Acknowledgment:**
   - Implemented `getDispatcherSection(ticket)` in [`parser.js`](file:///C:/Users/Admin/.gemini/antigravity/scratch/linekural/src/utils/parser.js).
   - In [`App.jsx`](file:///C:/Users/Admin/.gemini/antigravity/scratch/linekural/src/App.jsx), when a dispatcher acknowledges a ticket (`handleAcknowledge`) or marks it closed (`handleCloseTicket`), or when a lineman speaks *"Ticket <id> repair completed"*, the officer is assigned dynamically based on the ticket's detected city/section:
     - Madurai -> `AE/Distribution/Madurai Simmakkal`
     - Coimbatore -> `AE/Distribution/Coimbatore Gandhipuram`
     - Trichy -> `AE/Distribution/Trichy Thillai Nagar`
     - Salem -> `AE/Distribution/Salem Central`
     - Tirunelveli -> `AE/Distribution/Tirunelveli Palayamkottai`
     - Erode -> `AE/Distribution/Erode Central`
     - Vellore -> `AE/Distribution/Vellore Katpadi`
     - T. Nagar -> `AE/Distribution/T. Nagar`
     - Anna Nagar -> `AE/Distribution/Anna Nagar`
     - Arbitrary locality -> `AE/Distribution/${primaryLocality}` (e.g. `AE/Distribution/Kamarajar Salai`)
   - The card footer in [`DispatchDashboard.jsx`](file:///C:/Users/Admin/.gemini/antigravity/scratch/linekural/src/components/DispatchDashboard.jsx) renders `Acknowledged by ${ticket.acknowledgedBy}` dynamically, never hardcoding Anna Nagar for outstation tickets.
