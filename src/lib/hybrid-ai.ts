import { getGenerativeModel, InferenceMode, InferenceSource } from "firebase/ai";
import { getFirebaseAI, isFirebaseConfigured } from "./firebase";

export type LocalModelStatus =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable"
  | "unsupported";

export type AppLang = "en" | "tr";

/** Thrown when Firebase env vars are missing (the UI shows a translated message). */
export class FirebaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Firebase is not configured yet. Copy .env.local.example to .env.local and add your Firebase keys."
    );
    this.name = "FirebaseNotConfiguredError";
  }
}

/** Thrown when Chrome's Built-in AI (LanguageModel) API is missing. */
export class LocalModelUnsupportedError extends Error {
  constructor() {
    super("Chrome Built-in AI (LanguageModel.create) is not available.");
    this.name = "LocalModelUnsupportedError";
  }
}

export type HybridModeOption = "PREFER_ON_DEVICE" | "ONLY_ON_DEVICE" | "ONLY_IN_CLOUD";

export interface HybridTelemetry {
  inferenceSource: "ON_DEVICE" | "IN_CLOUD" | "UNKNOWN";
  requestedMode: HybridModeOption;
  latencyMs: number;
  wasOnline: boolean;
  timestamp: string;
}

export interface HybridGenerationResult {
  text: string;
  telemetry: HybridTelemetry;
}

/**
 * Checks Chrome Built-in AI (Gemini Nano / Prompt API) availability on this device.
 */
export async function checkLocalModelStatus(): Promise<{
  status: LocalModelStatus;
  detail: string;
}> {
  if (typeof window === "undefined") {
    return { status: "unsupported", detail: "Server-side environment" };
  }

  const globalAny = globalThis as unknown as {
    LanguageModel?: {
      availability?: () => Promise<string>;
    };
  };

  if (!globalAny.LanguageModel || typeof globalAny.LanguageModel.availability !== "function") {
    return {
      status: "unsupported",
      detail:
        "Chrome Built-in AI (LanguageModel API) not detected. Use Chrome 138+ with Prompt API enabled.",
    };
  }

  try {
    const raw = await globalAny.LanguageModel.availability();
    if (raw === "available" || raw === "readily") {
      return { status: "available", detail: "Gemini Nano is downloaded and ready on-device." };
    }
    if (raw === "downloadable" || raw === "after-download") {
      return {
        status: "downloadable",
        detail: "Gemini Nano is supported and will download on first prompt.",
      };
    }
    if (raw === "downloading") {
      return { status: "downloading", detail: "Gemini Nano is currently downloading..." };
    }
    return { status: "unavailable", detail: `Local model status: ${raw}` };
  } catch (err) {
    return {
      status: "unavailable",
      detail: err instanceof Error ? err.message : "Failed to query local model status.",
    };
  }
}

/**
 * Explicitly triggers Chrome Gemini Nano download and reports progress (0-100).
 */
export async function downloadLocalModel(
  onProgress: (percent: number) => void
): Promise<void> {
  const globalAny = globalThis as unknown as {
    LanguageModel?: {
      create?: (options?: {
        expectedOutputs?: Array<{ type: string; languages: string[] }>;
        monitor?: (m: EventTarget) => void;
      }) => Promise<{ destroy?: () => void }>;
    };
  };

  if (!globalAny.LanguageModel?.create) {
    throw new LocalModelUnsupportedError();
  }

  const session = await globalAny.LanguageModel.create({
    expectedOutputs: [{ type: "text", languages: ["en"] }],
    monitor(m: EventTarget) {
      m.addEventListener("downloadprogress", (e: Event) => {
        const progressEvent = e as unknown as { loaded?: number; total?: number };
        if (typeof progressEvent.loaded === "number") {
          const pct =
            progressEvent.total && progressEvent.total > 0
              ? Math.round((progressEvent.loaded / progressEvent.total) * 100)
              : Math.round(progressEvent.loaded * 100);
          onProgress(Math.min(100, Math.max(0, pct)));
        }
      });
    },
  });

  session.destroy?.();
  onProgress(100);
}

function mapMode(mode: HybridModeOption): InferenceMode {
  switch (mode) {
    case "ONLY_ON_DEVICE":
      return InferenceMode.ONLY_ON_DEVICE;
    case "ONLY_IN_CLOUD":
      return InferenceMode.ONLY_IN_CLOUD;
    case "PREFER_ON_DEVICE":
    default:
      return InferenceMode.PREFER_ON_DEVICE;
  }
}

/**
 * Runs a prompt through Firebase AI Logic Hybrid Inference and returns
 * both the generated text and transparent routing telemetry.
 */
export async function generateHybridResponse(
  prompt: string,
  mode: HybridModeOption = "PREFER_ON_DEVICE"
): Promise<HybridGenerationResult> {
  if (!isFirebaseConfigured()) {
    throw new FirebaseNotConfiguredError();
  }

  const wasOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
  const start = performance.now();

  const ai = getFirebaseAI();
  const model = getGenerativeModel(ai, {
    mode: mapMode(mode),
    inCloudParams: {
      model: "gemini-3.5-flash-lite",
    },
  });

  const result = await model.generateContent(prompt);
  const latencyMs = Math.round(performance.now() - start);
  const response = result.response as unknown as {
    text: () => string;
    inferenceSource?: string;
  };

  const rawSource = response.inferenceSource;
  const inferenceSource: HybridTelemetry["inferenceSource"] =
    rawSource === InferenceSource.ON_DEVICE
      ? "ON_DEVICE"
      : rawSource === InferenceSource.IN_CLOUD
      ? "IN_CLOUD"
      : "UNKNOWN";

  return {
    text: response.text(),
    telemetry: {
      inferenceSource,
      requestedMode: mode,
      latencyMs,
      wasOnline,
      timestamp: new Date().toLocaleTimeString(),
    },
  };
}

/**
 * Constrained Emergency Triage: Uses PREFER_ON_DEVICE so it runs offline on Gemini Nano
 * and strictly grounds the response in the verified static protocol (no invented medical advice).
 */
export async function runEmergencyTriage(
  situation: string,
  protocolContext: {
    titleEn: string;
    stepsEn: string[];
    doNotEn: string[];
    titleTr: string;
    stepsTr: string[];
    doNotTr: string[];
  },
  mode: HybridModeOption = "PREFER_ON_DEVICE",
  survivorsSummary?: string,
  lang: AppLang = "en"
): Promise<HybridGenerationResult> {
  // Ground the model in the protocol text of the same language it must answer in.
  const tr = lang === "tr";
  const groundedPrompt = [
    "You are PulseLine, a calm offline-first disaster guidance assistant.",
    `STRICT SAFETY RULE: Only adapt and present steps from the VERIFIED PROTOCOL below. Do NOT invent new medical procedures or medications. Keep it under 100 words, calm, clear, numbered 1-3, in ${
      tr ? "Turkish (Türkçe)" : "English"
    }.`,
    "",
    `VERIFIED PROTOCOL: ${tr ? protocolContext.titleTr : protocolContext.titleEn}`,
    `STEPS: ${(tr ? protocolContext.stepsTr : protocolContext.stepsEn).join(" | ")}`,
    `DO NOT: ${(tr ? protocolContext.doNotTr : protocolContext.doNotEn).join(" | ")}`,
    survivorsSummary ? `PEOPLE PRESENT: ${survivorsSummary}` : "",
    "",
    `USER SITUATION: ${situation}`,
    "",
    tr
      ? "Respond ONLY in Turkish with 3 short, calm, actionable steps tailored to the people present and their situation:"
      : "Respond with 3 short, calm, actionable steps tailored to the people present and their situation:",
  ]
    .filter(Boolean)
    .join("\n");

  return generateHybridResponse(groundedPrompt, mode);
}

/**
 * Cloud Multimodal Vision Analysis: Uses ONLY_IN_CLOUD (Gemini 3.5 Flash Lite)
 * to inspect a post-earthquake photo (structural crack, gas valve, debris hazard)
 * once connectivity returns.
 */
export async function analyzeHazardPhotoInCloud(params: {
  base64Data: string;
  mimeType: string;
  userNote: string;
  lang?: AppLang;
}): Promise<HybridGenerationResult> {
  if (!isFirebaseConfigured()) {
    throw new FirebaseNotConfiguredError();
  }

  const wasOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
  const start = performance.now();

  const ai = getFirebaseAI();
  const model = getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_IN_CLOUD,
    inCloudParams: {
      model: "gemini-3.5-flash-lite",
    },
  });

  const prompt = [
    "You are a post-earthquake safety visual triage assistant.",
    "Analyze this photo cautiously. Do NOT claim structural engineering certification; advise evacuating and calling 112 if any doubt exists.",
    ...(params.lang === "tr"
      ? [
          "Return a concise assessment ONLY in Turkish (under 90 words) with:",
          "- Görsel Tehlike Seviyesi: YÜKSEK / ORTA / DÜŞÜK",
          "- Görülen: 1 cümle",
          "- Acil Güvenlik Adımı: 1-2 kısa adım",
        ]
      : [
          "Return a concise assessment (under 90 words) with:",
          "- Visual Hazard Level: HIGH / MEDIUM / LOW",
          "- What Is Visible: 1 sentence",
          "- Immediate Safety Action: 1-2 short steps",
        ]),
    params.userNote ? `User context: ${params.userNote}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const result = await model.generateContent([
    prompt,
    {
      type: "inlineData",
      inlineData: {
        data: params.base64Data,
        mimeType: params.mimeType,
      },
    },
  ]);

  const latencyMs = Math.round(performance.now() - start);
  const response = result.response as unknown as {
    text: () => string;
    inferenceSource?: string;
  };

  const rawSource = response.inferenceSource;
  const inferenceSource: HybridTelemetry["inferenceSource"] =
    rawSource === InferenceSource.ON_DEVICE
      ? "ON_DEVICE"
      : rawSource === InferenceSource.IN_CLOUD
      ? "IN_CLOUD"
      : "IN_CLOUD";

  return {
    text: response.text(),
    telemetry: {
      inferenceSource,
      requestedMode: "ONLY_IN_CLOUD",
      latencyMs,
      wasOnline,
      timestamp: new Date().toLocaleTimeString(),
    },
  };
}

/**
 * Cloud-Enhanced Situation Report (SitRep): Uses ONLY_IN_CLOUD (Gemini 3.5 Flash Lite)
 * when connectivity returns to produce a structured bilingual rescue report.
 */
export async function generateCloudSitRep(params: {
  situation: string;
  protocolTitle: string;
  locationNote: string;
  peopleCount: string;
  gps?: string;
  timelineSummary?: string;
  survivorsSummary?: string;
  photoAssessment?: string;
}): Promise<HybridGenerationResult> {
  const sitRepPrompt = [
    "You are an emergency dispatch assistant creating a concise, structured Situation Report (SitRep) for rescue teams.",
    "Output in clean plain text with three short sections: [1. ENGLISH SITREP], [2. TURKISH SUMMARY / TÜRKÇE ÖZET], and [3. SHORT SMS / WHATSAPP ALERT (under 160 chars)].",
    "Include: Priority Level (HIGH/MEDIUM), Incident Type, Location & GPS, People Affected, Immediate Hazards, and Recommended Responder Action.",
    "",
    `Protocol Selected: ${params.protocolTitle}`,
    `Location Note: ${params.locationNote || "Not provided"}`,
    `GPS Coordinates: ${params.gps || "Unavailable"}`,
    `People Affected: ${params.peopleCount || "Unknown"}`,
    params.survivorsSummary ? `Survivor Roster:\n${params.survivorsSummary}` : "",
    `Latest Report: ${params.situation}`,
    params.photoAssessment ? `Cloud Visual Hazard Assessment:\n${params.photoAssessment}` : "",
    params.timelineSummary ? `Offline Event Timeline:\n${params.timelineSummary}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return generateHybridResponse(sitRepPrompt, "ONLY_IN_CLOUD");
}
