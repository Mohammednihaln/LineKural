# LineKural (லைன்குரல்)
### Hands-Free Tamil-English Voice Fault-Reporting Layer for TNPDCL Field Crews

> **Complements Existing Distribution Systems:** TNPDCL FSMAPP (Field Service Management App) & CCMS (Centralized Consumer Complaint Monitoring System)  
> **Completely Client-Side:** Zero external API keys, zero network latency for recognition, 100% offline capable via localStorage and Web Speech API.

---

## ⚡ Field Context & Target Users

- **Primary Users:** Tamil Nadu Linemen, Wiremen, and Field Assistants wearing **voltage-rated insulating gloves** outdoors in heavy monsoon rain, midday sun glare, vehicular traffic, and high-frequency transformer hum. The smartphone is stored in the chest pocket or toolbelt, paired to a single-ear Bluetooth headset.
- **Dialects Supported:** Colloquial Tamil across **Chennai, Kongu (Coimbatore/Salem), and Madurai** accents heavily code-mixed with English electrical terminology (Tanglish).
- **Secondary Users:** Section Office Dispatchers & Section Officers (AE/AEE) monitoring incoming real-time distribution feeder & DTR tickets on a desktop console across Tamil Nadu.

---

## 🚀 Quick Start & Development

```bash
# Navigate to project directory
cd linekural

# Install dependencies
npm install

# Start Vite development server
npm run dev

# Build for production
npm run build
```

Open `http://localhost:5173/` in Google Chrome or Microsoft Edge (for full Web Speech API and Geolocation support).

---

## 🎙️ Step-by-Step Voice Flow & State Machine

```
   [ Spacebar / Headset Tap ]
               │
               ▼
   Chime + "Sollunga, enna fault?"
               │
               ▼
   [ Lineman speaks Tanglish fault ]
               │
   ┌───────────┴────────────────────────────┐
   │ Check Safety Guardrails (PTW/LC/Isol)  │ ──► [BLOCKED: Alarm buzzer + Voice Alert]
   └───────────┬────────────────────────────┘
               │
   ┌───────────┴────────────────────────────┐
   │ Check Confidence (<70% noise threshold)│ ──► [Attempt 1: Safe-spot retry prompt]
   └───────────┬────────────────────────────┘     [Attempt 2: Flag as "Needs Review"]
               │
   ┌───────────┴────────────────────────────┐
   │ Check Ambiguity (Missing fault)        │ ──► [Prompt: "Note pannitten. Enna fault?"]
   └───────────┬────────────────────────────┘
               │
               ▼
   Extract Strict 10-Field JSON Ticket
               │
               ▼
   Voice Read-Back: "... Confirm-aa?" (Mic pauses during TTS, auto-resumes after)
               │
   ┌───────────┼────────────────────────────┐
   │ "Sari" /  │ "Illa, B-phase"            │ "Cancel" / "Vendaam"
   │ "Confirm" │ (Targeted correction)      │
   ▼           ▼                            ▼
Push to Live   Update field in-place        Discard draft
Dispatch /     Read-back revised line:      "Report cancelled"
Offline Queue  "Ippo confirm-aa?"
```

---

## 📋 Strict 10-Field JSON Schema (Zero Invention Rule)

Every logged ticket adheres strictly to this 10-field specification:

| Field | Type | Description / Example |
|---|---|---|
| `ticket_id` | `string` | Unique identifier, e.g. `TNPDCL-2026-104` |
| `location` | `string` | Spoken distribution locality, e.g. `Anna Nagar 3rd Street`, `Madurai Simmakkal`, `Vellore Katpadi` |
| `equipment` | `string` | Normalized equipment: `Distribution Transformer`, `11kV Feeder`, `LT Distribution Line`, `Distribution Pole` |
| `phase` | `string \| null` | `R-Phase`, `Y-Phase`, `B-Phase`, `3-Phase`, or `null` if unmentioned (**Never invent unmentioned fields**) |
| `fault_type` | `string` | Normalized engineering taxonomy: `Blown Fuse`, `Snapped Overhead Line`, `Phase Loss`, `Ground Fault`, `Oil Leakage`, `Feeder Tripped` |
| `status` | `string` | `Pending`, `Needs Review`, `Offline Synced`, or `Closed` |
| `confidence_score` | `number` | Float between `0.0` and `1.0` (e.g. `0.94`) |
| `raw_transcript` | `string` | Exact verbatim speech captured from Bluetooth earpiece |
| `gps` | `object` | `{ lat: 13.085, lng: 80.210, accuracy: "4m Live GPS", subdivision: "Anna Nagar Sec IV" }` |
| `timestamp` | `string` | ISO-8601 timestamp |

---

## 🗺️ Statewide Tamil Nadu GPS & Dynamic Dispatcher Acknowledgment

1. **Hardware Browser Geolocation:** Uses `navigator.geolocation.getCurrentPosition` with `enableHighAccuracy: true` when permission is granted. Real GPS coordinates attach to new tickets with live accuracy readings.
2. **Tamil Nadu 8-Region Fallback:** If GPS is denied or unavailable, falls back to realistic DISCOM section coordinates:
   - **Chennai:** Anna Nagar (`13.0850, 80.2100`), T. Nagar (`13.0418, 80.2341`), Guindy, Central
   - **Madurai:** Simmakkal (`9.9280, 78.1210`), Goripalayam, Mattuthavani
   - **Coimbatore:** Gandhipuram (`11.0185, 76.9660`), RS Puram, Peelamedu
   - **Trichy:** Thillai Nagar (`10.7905, 78.7047`), Srirangam
   - **Salem:** Salem Central (`11.6643, 78.1460`), Hasthampatti
   - **Tirunelveli:** Palayamkottai (`8.7180, 77.7400`), Vannarpettai
   - **Erode:** Perundurai (`11.2750, 77.5850`), Bhavani
   - **Vellore:** Katpadi (`12.9780, 79.1380`), Sathuvachari
   - **Arbitrary Localities:** Any spoken locality (e.g. *Kamarajar Salai*, *Station Road*) is cleanly extracted and assigned Tamil Nadu coordinates without defaulting to Anna Nagar.
3. **Dynamic Dispatcher Acknowledgment:** Automatically resolves the AE section officer based on the ticket's detected location (e.g., `AE/Distribution/Madurai Simmakkal`, `AE/Distribution/Coimbatore Gandhipuram`, `AE/Distribution/Vellore Katpadi`).

---

## 🛡️ Critical Safety Guardrail

If spoken speech mentions **Permit-to-Work (PTW)**, **Line Clear (LC)**, **Line Isolation**, **Earthing**, or **Breaker Switching**:
- Automated voice logging is **immediately blocked**.
- A high-visibility flashing warning banner appears.
- App speaks: *"Safety alert: Line isolation and Permit-to-Work must follow authorised TNPDCL procedures, not voice."*

---

## 🧪 5 Clickable Reviewer Test Scenarios

The prototype includes 5 interactive buttons for instant evaluation without microphone access:
1. **Normal Tanglish Fault:** `"Anna Nagar third street feeder-la R-phase fuse pochu, repair pending."`
2. **Noisy Audio (<70% Confidence):** Demonstrates safety threshold retry prompt on attempt 1, followed by automated fallback to `Needs Review` on attempt 2.
3. **Missing Fault Follow-Up:** `"Anna Nagar third street-la problem"` -> triggers targeted clarification prompt.
4. **Blocked "Line Clear" Safety Alert:** `"Line clear venum, 11kV feeder isolation pannunga"` -> triggers safety block and audible alarm.
5. **Offline Queue & Auto-Sync:** Simulates loss of signal, saves ticket to `localStorage` with GPS & timestamp, then reconnects after 3s and auto-syncs to Dispatch.
