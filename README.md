<div align="center">

# PulseLine — Offline-First Hybrid AI Disaster Assistant

**Resilient earthquake & disaster triage powered by Firebase AI Logic Hybrid Inference**  
*On-Device Gemini Nano when networks collapse • Cloud Gemini Vision & Bilingual SitRep when signal returns*

[![BuildHybridAI 2026](https://img.shields.io/badge/%23BuildHybridAI-2026-dc2626?style=for-the-badge)](https://buildhybridai2026.devpost.com)
[![Live Demo](https://img.shields.io/badge/Live_Demo-Firebase_Hosting-0f172a?style=for-the-badge&logo=firebase)](https://pulseline-hybrid-ai.web.app)
[![Demo Video](https://img.shields.io/badge/Demo_Video-YouTube-ef4444?style=for-the-badge&logo=youtube)](https://youtu.be/RerBmY0gob8)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](./LICENSE)
[![PWA Ready](https://img.shields.io/badge/PWA-Offline_First-2563eb?style=for-the-badge)](./public/sw.js)

</div>

> **Emergency Disclaimer:** PulseLine is based on publicly available preparedness guides from **AFAD** (Turkey Disaster and Emergency Management Presidency) and **IFRC / Red Cross**. It is **not** officially endorsed by these organizations and does **not** replace official emergency services. Always call **112 / 911** whenever possible.

---

## Why Hybrid AI Matters Here

Immediately after a major earthquake, cellular networks and internet connections often fail within seconds—precisely when people are panicked and need calm, actionable guidance the most. Cloud-only AI apps fail at the exact moment they are needed.

**PulseLine** uses **Firebase AI Logic Hybrid Inference** (`InferenceMode.PREFER_ON_DEVICE`) to split disaster response cleanly across **on-device** and **cloud** intelligence:

| Capability | Offline (Network Blackout) | Online (Signal Returns) |
| :--- | :--- | :--- |
| **Verified Protocols (EN/TR)** | 0 ms local checklists + Do-Nots | 0 ms local checklists + Do-Nots |
| **Calm Step-by-Step Triage** | **On-Device Gemini Nano** (`ON_DEVICE`) | Automatic fallback to Cloud if Nano unavailable |
| **Survivor Triage Roster** | Stored locally (`RED` / `YELLOW` / `GREEN`) | Included in Cloud SitRep & SMS Alert |
| **Survival Toolkit** | 3 kHz Morse SOS Whistle, Offline GPS, Voice TTS, **`SMSTO:112:` Rescue QR** | Full toolkit + Cloud sync |
| **Multimodal Photo Analysis** | Photo queued locally (`Pending Cloud Vision`) | **Cloud Gemini Vision** (`IN_CLOUD`) structural/hazard assessment |
| **Rescue Situation Report** | Events queued locally (`Pending Sync`) | **Cloud Gemini** (`IN_CLOUD`) bilingual EN/TR SitRep + <160-char SMS |

---

## Key Features

- **0 ms Verified Offline Protocols (EN/TR):** Interactive, hallucination-free safety checklists (Earthquake, Trapped Under Debris, Gas Leak, Severe Bleeding) with Critical Do-Nots.
- **Hands-Free Grounded On-Device Triage:** Uses **Firebase AI Logic (`InferenceMode.PREFER_ON_DEVICE`)** with Chrome Built-in AI (**Gemini Nano**). Strictly grounded in verified protocols—never invents medical procedures—with voice input (Mic) and calm audio readout (TTS).
- **Multimodal Hazard Photo Analysis (Cloud Vision):** Upload or capture a photo of a structural wall crack, gas valve, or debris. Queues locally while offline; runs **Cloud Gemini Vision (`gemini-3.5-flash-lite`)** when online and feeds the hazard level into the rescue report.
- **Offline `SMSTO:112:` Rescue QR Beacon:** Generates a scannable QR code **100% offline** encoding location, GPS coordinates, survivor roster, and hazard status. Scanning it with any iOS/Android camera opens the native SMS app pre-addressed to `112` with the full rescue card ready to send.
- **Survivor Triage Roster:** Color-coded (`RED` / `YELLOW` / `GREEN`) profiles for people present (e.g., elderly or injured family members), automatically fed into On-Device Triage, Cloud SitRep, and the Rescue QR.
- **3 kHz Acoustic SOS Morse Whistle:** Web Audio API rescue beacon broadcasting repeating Morse SOS (`... --- ...`) at 3000 Hz so trapped survivors can signal rescuers without exhausting oxygen.
- **Transparent Hybrid Inspector:** Live telemetry drawer showing `ON_DEVICE` vs `IN_CLOUD` call counts, latency (ms), network status, and routing history.

---

## Architecture

```mermaid
flowchart LR
    U[User in Disaster Zone] --> PWA[PulseLine PWA<br/>Next.js 16 + Service Worker]
    PWA --> STATIC[Verified Protocols & Survival Toolkit<br/>0 ms · SOS Whistle · SMSTO:112 QR · Roster]
    PWA --> SDK[Firebase AI Logic SDK<br/>src/lib/hybrid-ai.ts]
    SDK -->|PREFER_ON_DEVICE<br/>Offline / Low Latency| NANO[Chrome Gemini Nano<br/>On-Device Grounded Triage]
    SDK -->|ONLY_IN_CLOUD / Fallback<br/>App Check Enforced| CLOUD[Gemini 3.5 Flash Lite<br/>Multimodal Vision & Bilingual SitRep]
```

---

## Where Firebase AI Logic Is Implemented

- **[`src/lib/firebase.ts`](./src/lib/firebase.ts):** Initializes Firebase App, **Firebase App Check** (`ReCaptchaEnterpriseProvider` + localhost debug token support), and `getAI(app, { backend: new GoogleAIBackend() })`.
- **[`src/lib/hybrid-ai.ts`](./src/lib/hybrid-ai.ts):** Core hybrid inference engine using `getGenerativeModel`, `InferenceMode.PREFER_ON_DEVICE`, `InferenceMode.ONLY_IN_CLOUD`, and `result.response.inferenceSource` (`InferenceSource.ON_DEVICE` / `InferenceSource.IN_CLOUD`):
  ```ts
  const ai = getFirebaseAI();
  const model = getGenerativeModel(ai, {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: { model: "gemini-3.5-flash-lite" },
  });
  const result = await model.generateContent(prompt);
  // Transparent routing telemetry: result.response.inferenceSource
  ```
- **[`src/lib/survival-tools.ts`](./src/lib/survival-tools.ts):** 3 kHz Web Audio Morse SOS whistle, Web Speech API voice input & TTS readout, and Geolocation GPS capture.
- **[`src/lib/incident-store.ts`](./src/lib/incident-store.ts):** Persistent local offline incident timeline (`Pending Sync`), Survivor Roster, and Hybrid Inspector telemetry log.
- **[`src/components/RescueQrModal.tsx`](./src/components/RescueQrModal.tsx):** Offline `SMSTO:112:` QR generator (`qrcode`).
- **[`public/sw.js`](./public/sw.js):** Offline-first Service Worker caching the app shell and static chunks so the live HTTPS app loads even with Wi-Fi completely turned off.

---

## How to Verify Offline Hybrid AI (30-Second Judge Test)

1. Open **https://pulseline-hybrid-ai.web.app** in **Chrome Desktop 138+** (with Gemini Nano downloaded/available).
2. Confirm **On-Device Model (Gemini Nano)** shows `Available` (if `Downloadable`, click **Download** once).
3. **Turn off Wi-Fi completely** and refresh (`F5`) — the live HTTPS PWA still opens cleanly in **Offline** mode.
4. Click **Get Step-by-Step Guidance** — observe `ON_DEVICE` in **Hybrid Inspector** and test **Read Aloud** & **Rescue QR**.
5. **Turn Wi-Fi back on**, upload [`public/demo-wall-crack.jpg`](./public/demo-wall-crack.jpg), and click **Analyze Photo (Cloud Gemini Vision)** and **Sync & Generate Bilingual SitRep (Cloud)** — observe `IN_CLOUD` in **Hybrid Inspector**.

---

## Local Setup

### Prerequisites
- Node.js 20+
- Chrome Desktop **138+** (≥22 GB free disk space, >4 GB VRAM GPU or ≥16 GB RAM + 4 CPU cores for on-device Gemini Nano)
- A Firebase project with **Firebase AI Logic (Gemini Developer API)** and **App Check (reCAPTCHA Enterprise)** enabled

### Run Locally
```bash
git clone https://github.com/esramusul/pulseline.git
cd pulseline
npm install
cp .env.local.example .env.local
# Add your Firebase Web config & App Check keys to .env.local
npm run dev
```

### Build & Deploy to Firebase Hosting
```bash
npm run build
npx firebase-tools deploy --only hosting
```

---

## Public Guidance Sources
- **AFAD** (Disaster and Emergency Management Presidency) — public earthquake, debris, and post-quake utility safety guides
- **IFRC / Red Cross** — public disaster preparedness and basic first aid guidelines

## License
Distributed under the **MIT License**. See [`LICENSE`](./LICENSE) for details.
