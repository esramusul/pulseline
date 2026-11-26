# PulseLine — Offline-First Hybrid AI Disaster Assistant

**Built for Google's `#BuildHybridAI 2026` Hackathon**  
**Live Demo:** https://pulseline-hybrid-ai.web.app  
**License:** MIT (see [`LICENSE`](./LICENSE))

> **Emergency Disclaimer:** PulseLine is based on publicly available preparedness guides from AFAD (Turkey Disaster and Emergency Management Presidency) and IFRC / Red Cross. It is **not** officially endorsed by these organizations and does **not** replace official emergency services. Always call **112 / 911** whenever possible.

---

## Why Hybrid AI?

Immediately after a major earthquake, cellular networks and internet connections often fail—precisely when people need calm, actionable guidance the most.

**PulseLine** uses **Firebase AI Logic Hybrid Inference** (`InferenceMode.PREFER_ON_DEVICE`) to deliver a resilient, offline-first disaster assistant:

1. **0 ms Verified Offline Protocols:** Hallucination-free checklists (Earthquake, Trapped Under Debris, Gas Leak, Severe Bleeding) stored locally in English and Turkish.
2. **Offline On-Device Triage (Gemini Nano):** When the network is down, PulseLine runs **on-device** via Chrome Built-in AI (`InferenceSource.ON_DEVICE`) to calmly adapt the selected verified protocol to the user's exact situation—without inventing medical advice.
3. **Cloud Rescue SitRep (Gemini 3.5 Flash Lite):** The moment connectivity returns, PulseLine switches to **Cloud Gemini** (`InferenceSource.IN_CLOUD`) to generate a structured, bilingual (EN/TR) Situation Report (SitRep) ready to copy and send to rescue teams.
4. **Transparent Hybrid Telemetry:** Displays live `ON_DEVICE` vs `IN_CLOUD` routing, latency (ms), and network state directly in the UI.

---

## Architecture

```mermaid
flowchart LR
    U[User in Disaster Zone] --> PWA[PulseLine PWA<br/>Next.js + Service Worker]
    PWA --> P[Verified Static Protocols<br/>0 ms · EN/TR]
    PWA --> SDK[Firebase AI Logic SDK<br/>src/lib/hybrid-ai.ts]
    SDK -->|PREFER_ON_DEVICE<br/>Offline / Low Latency| NANO[Chrome Gemini Nano<br/>On-Device Inference]
    SDK -->|ONLY_IN_CLOUD / Fallback<br/>When Signal Returns| CLOUD[Gemini 3.5 Flash Lite<br/>Cloud SitRep via App Check]
```

---

## Where Firebase AI Logic Is Implemented

- **[`src/lib/firebase.ts`](./src/lib/firebase.ts):** Initializes Firebase App, **Firebase App Check** (`ReCaptchaEnterpriseProvider` + debug token support), and `getAI(app, { backend: new GoogleAIBackend() })`.
- **[`src/lib/hybrid-ai.ts`](./src/lib/hybrid-ai.ts):** Calls `getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE, inCloudParams: { model: "gemini-3.5-flash-lite" } })`, reads `result.response.inferenceSource` (`InferenceSource.ON_DEVICE` / `InferenceSource.IN_CLOUD`), and exposes:
  - `runEmergencyTriage()` — grounded on-device-first triage
  - `generateCloudSitRep()` — cloud bilingual rescue situation report + <160-char SMS/WhatsApp alert
  - `checkLocalModelStatus()` & `downloadLocalModel()` — Chrome Built-in AI readiness & progress
- **[`src/lib/survival-tools.ts`](./src/lib/survival-tools.ts):** 100% offline survival toolkit: 3 kHz acoustic Morse SOS whistle (Web Audio API), hands-free voice input & TTS readout (Web Speech API), and offline GPS coordinate capture.
- **[`src/lib/incident-store.ts`](./src/lib/incident-store.ts):** Persistent local offline incident timeline (`Pending Sync`) and Hybrid Inspector telemetry log.
- **[`src/data/protocols.ts`](./src/data/protocols.ts):** Verified static emergency checklists (EN/TR) with source citations.
- **[`public/sw.js`](./public/sw.js):** Offline-first Service Worker caching the app shell and static assets so PulseLine opens even with Wi-Fi completely off.

---

## Local Setup

### Prerequisites
- Node.js 20+
- Chrome Desktop **138+** with ≥22 GB free disk space and >4 GB VRAM GPU (or ≥16 GB RAM + 4 CPU cores) for on-device Gemini Nano
- A Firebase project with **Firebase AI Logic (Gemini Developer API)** and **App Check** enabled

### Steps
```bash
git clone https://github.com/<your-username>/pulseline.git
cd pulseline
npm install
cp .env.local.example .env.local
# Fill in your Firebase Web config & App Check keys in .env.local
npm run dev
```

Open `http://localhost:3000` in Chrome.

### Build & Deploy to Firebase Hosting
```bash
npm run build
npx firebase-tools deploy --only hosting
```

---

## Public Guidance Sources
- AFAD (Disaster and Emergency Management Presidency) public earthquake & utility safety guides
- IFRC / Red Cross public disaster preparedness and basic first aid guidelines

## License
Distributed under the **MIT License**. See [`LICENSE`](./LICENSE) for details.
