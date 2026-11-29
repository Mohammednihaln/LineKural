# LineKural (லைன்குரல்)
### Hands-Free Tamil-English Voice Fault-Reporting Layer for TNPDCL Field Crews

> **Complements Existing Distribution Systems:** Exports structured JSON for TNPDCL FSMAPP (Field Service Management App) & CCMS (Centralized Consumer Complaint Monitoring System).  
> **Edge Zero-Key Mode:** 100% client-side deterministic parsing and browser Speech/Audio/GPS APIs—zero `.env` files, zero external API keys, and offline-capable via `localStorage`.

---

## 🚀 Quick Start (Under 60 Seconds)

### Option 1: One-Command Docker Boot (Recommended for Evaluators)
```bash
docker compose up --build
```
Open **`http://localhost:3000`** in Google Chrome or Microsoft Edge (Edge Zero-Key Mode—no `.env` or API keys required).

### Option 2: Local Development Fallback
```bash
npm install && npm run dev
```
Open **`http://localhost:5173/`** in Chrome or Edge.

---

## 🧭 Note for Non-Tamil Reviewers

- **Zero-Mic Evaluation:** Expand **Reviewer Demo Controls (Zero-Mic Testing)** in the left panel to trigger all **5 one-click test scenarios** or type any fault phrase into the **Fallback Manual Speech Simulator / Text Box** without granting microphone access.
- **English vs. Tamil Modes:**
  - **`EN-IN` (Default):** Accepts plain English *and* Tanglish inputs (e.g., `"Madurai Simmakkal transformer oil leak"` → `"Confirm"`) and responds in concise English.
  - **`TA-IN (தமிழ்)`:** Localizes the **Lineman Voice Terminal** for Tamil/Tanglish speech while keeping the **Section Dispatch Console** in standardized English for control-room dispatchers.
- **Mini Tanglish Field Glossary:**
  - `Sari` = OK / Confirm
  - `Illa` = No / Correct field
  - `Vendaam` = Cancel
  - `TC` = Distribution Transformer
  - `Kambi` = Overhead Wire

---

## ⚡ Field Context & Target Users

- **Primary Users:** Tamil Nadu Linemen, Wiremen, and Field Assistants wearing **voltage-rated insulating gloves** outdoors in rain, glare, traffic noise, and transformer hum.
- **Dialects & ASR Repair:** Handles colloquial Tamil (`ta-IN`) and Chennai, Kongu, and Madurai Tanglish code-mixed speech, including automatic phonetic repair for common Web Speech API mishearings.
- **Secondary Users:** Section Office Dispatchers & Assistant Engineers (AE) tracking live distribution tickets in the **Section Dispatch Console**.

---

## 🎙️ Step-by-Step Voice Flow & State Machine

```
   [ Spacebar / Mic Orb Tap ]
               │
               ▼
   Chime + Greeting:
     • EN-IN: "Tell me the location and fault."
     • TA-IN: "Sollunga, enga, enna fault?"
               │
               ▼
   [ Lineman speaks English, Tanglish, or தமிழ் ]
               │
   ┌───────────┴─────────────────────────────┐
   │ Check Safety Guardrails (PTW/LC/Isol)   │ ──► [BLOCKED: Alarm buzzer + Voice Alert]
   └───────────┬─────────────────────────────┘
               │
   ┌───────────┴─────────────────────────────┐
   │ Check Confidence (<70% EN / <50% TA)    │ ──► [Attempt 1: Safe-spot retry prompt]
   └───────────┬─────────────────────────────┘     [Attempt 2: Flag as "Needs Review"]
               │
   ┌───────────┴─────────────────────────────┐
   │ Bidirectional Ambiguity Check           │
   │  • Missing Fault ──► Prompt for fault   │
   │  • Missing Loc   ──► Prompt for street  │
   └───────────┬─────────────────────────────┘
               │
               ▼
   Extract Strict 10-Field JSON Ticket
               │
               ▼
   Voice Read-Back ("... Confirm?" / "... Confirm-aa?")
   (Mic pauses during TTS + 550ms echo-settling delay)
               │
   ┌───────────┼─────────────────────────────┐
   │ "Sari" /  │ "Illa, B-phase"             │ "Cancel" / "Vendaam"
   │ "Confirm" │ (Targeted correction)       │
   ▼           ▼                             ▼
Log to Live    Update field in-place         Discard draft
Dispatch /     Read back revised line:       Speak cancellation
Offline Queue  "Confirm?" / "Ippo confirm-aa?"
```

---

## 📋 Strict 10-Field JSON Schema (Zero Invention Rule)

Every logged ticket adheres strictly to this 10-field specification:

| Field | Type | Description / Example |
|---|---|---|
| `ticket_id` | `string` | Unique identifier, e.g. `TNPDCL-2026-104` |
| `location` | `string` | Spoken distribution locality, e.g. `Anna Nagar 3rd Street`, `Madurai Simmakkal`, `Vellore` |
| `equipment` | `string` | Normalized equipment: `Distribution Transformer`, `11kV Feeder`, `LT Distribution Line`, `Distribution Pole` |
| `phase` | `string \| null` | `R-Phase`, `Y-Phase`, `B-Phase`, `3-Phase`, or `null` if unmentioned (**Never invent unmentioned fields**) |
| `fault_type` | `string` | Normalized taxonomy: `Blown Fuse`, `Snapped Overhead Line`, `Phase Loss`, `Ground Fault`, `Oil Leakage`, `Feeder Tripped`, `Feeder Fault` |
| `status` | `string` | `Pending`, `Needs Review`, `Offline Synced`, or `Closed` |
| `confidence_score` | `number` | Float between `0.0` and `1.0` |
| `raw_transcript` | `string` | Exact verbatim speech captured |
| `gps` | `object` | `{ lat, lng, accuracy, subdivision }` (Live browser GPS or statewide TN fallback) |
| `timestamp` | `string` | ISO-8601 timestamp |

---

## 🛡️ Critical Safety Guardrail

If spoken speech (English, Tanglish, or Tamil Unicode) mentions **Permit-to-Work (PTW)**, **Line Clear (LC)**, **Line Isolation**, **Earthing**, or **Breaker Switching**:
- Automated voice logging is **immediately blocked**.
- A high-visibility warning modal appears displaying the **TNPDCL Minnagam 24x7 Helpline (`94987 94987`)**.
- App speaks a language-aware safety alert blocking voice clearance.

---

## 🏗️ Production ASR Upgrade Path

Docker ships with the browser **Web Speech API (`SpeechRecognition` + `SpeechSynthesis`)** paired with a deterministic edge parser for **zero-key reproducibility** (no `.env` or external credentials). All audio capture and speech synthesis sit behind the clean adapter boundary in [`src/utils/speech.js`](src/utils/speech.js), designed to plug into **Sarvam AI (Saaras v4)** in 4G/5G coverage zones and on-device **AI4Bharat (IndicConformer)** for zero-network rural substations.

---

## 🧪 Verification & Tests

```bash
# Run deterministic statewide GPS, Tamil Unicode, ASR & clarification tests
node scratch/test-statewide-gps.mjs

# Lint and production build
npm run lint
npm run build
```
