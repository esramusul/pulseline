/**
 * 100% Offline Survival Toolkit:
 * - Acoustic SOS Morse Whistle (Web Audio API, ~3000 Hz rescue frequency)
 * - Hands-free Voice Readout (SpeechSynthesis TTS)
 * - Hands-free Voice Input (SpeechRecognition STT)
 * - Offline GPS Coordinate Capture (Geolocation API)
 */

let audioCtx: AudioContext | null = null;
let sosTimer: ReturnType<typeof setTimeout> | null = null;
let sosActive = false;

function playTone(durationMs: number, frequency = 3000) {
  if (typeof window === "undefined") return;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);
  gain.gain.setValueAtTime(0.6, audioCtx.currentTime);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + durationMs / 1000);
}

/**
 * Starts a repeating Morse SOS (... --- ...) rescue whistle at 3 kHz.
 */
export function startSosWhistle(onStateChange?: (active: boolean) => void) {
  if (sosActive) return;
  sosActive = true;
  onStateChange?.(true);

  // Morse timings (ms): dot=160, dash=480, intra-gap=160, letter-gap=400, loop-gap=1400
  const pattern: Array<{ on: boolean; ms: number }> = [
    // S (...)
    { on: true, ms: 160 }, { on: false, ms: 160 },
    { on: true, ms: 160 }, { on: false, ms: 160 },
    { on: true, ms: 160 }, { on: false, ms: 400 },
    // O (---)
    { on: true, ms: 480 }, { on: false, ms: 160 },
    { on: true, ms: 480 }, { on: false, ms: 160 },
    { on: true, ms: 480 }, { on: false, ms: 400 },
    // S (...)
    { on: true, ms: 160 }, { on: false, ms: 160 },
    { on: true, ms: 160 }, { on: false, ms: 160 },
    { on: true, ms: 160 }, { on: false, ms: 1400 },
  ];

  let idx = 0;
  const step = () => {
    if (!sosActive) return;
    const item = pattern[idx];
    if (item.on) {
      playTone(item.ms, 3000);
    }
    idx = (idx + 1) % pattern.length;
    sosTimer = setTimeout(step, item.ms);
  };
  step();
}

export function stopSosWhistle(onStateChange?: (active: boolean) => void) {
  sosActive = false;
  if (sosTimer) {
    clearTimeout(sosTimer);
    sosTimer = null;
  }
  onStateChange?.(false);
}

/**
 * Reads emergency guidance aloud using browser SpeechSynthesis (works offline).
 */
export function speakText(text: string, lang = "en-US", onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const clean = text.replace(/\*\*/g, "").replace(/\*/g, "");
  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = lang;
  // Prefer an installed voice for the language (prefer local voices: they work offline).
  const prefix = lang.split("-")[0].toLowerCase();
  const voices = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith(prefix));
  const voice = voices.find((v) => v.localService) ?? voices[0];
  if (voice) utterance.voice = voice;
  utterance.rate = 0.95; // Slightly slower & calmer for emergency clarity
  // Fires when reading finishes, fails, or is cancelled (stopSpeaking / a new speakText).
  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
}

/** Thrown when the device has no Geolocation API (the UI shows a translated message). */
export class GeolocationUnsupportedError extends Error {
  constructor() {
    super("Geolocation is not supported on this device.");
    this.name = "GeolocationUnsupportedError";
  }
}

/**
 * Captures GPS coordinates from the device's GPS chip (works without cellular internet).
 */
export function getDeviceGps(): Promise<{ lat: number; lng: number; accuracy: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      reject(new GeolocationUnsupportedError());
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          accuracy: Math.round(pos.coords.accuracy),
        });
      },
      (err) => reject(new Error(err.message || "Unable to acquire GPS fix.")),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
}

/**
 * Starts browser SpeechRecognition (if supported) to dictate emergency situation hands-free.
 */
export type VoiceDictationError =
  | { kind: "unsupported" }
  | { kind: "error"; code: string };

export function startVoiceDictation(
  onResult: (transcript: string) => void,
  onEnd: () => void,
  onError: (err: VoiceDictationError) => void,
  lang = "en-US"
) {
  if (typeof window === "undefined") return null;
  const SpeechRec =
    (window as unknown as Record<string, unknown>).SpeechRecognition ||
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

  if (!SpeechRec) {
    onError({ kind: "unsupported" });
    onEnd();
    return null;
  }

  const recognition = new (SpeechRec as new () => {
    lang: string;
    interimResults: boolean;
    maxAlternatives: number;
    onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
    onerror: (e: { error: string }) => void;
    onend: () => void;
    start: () => void;
    stop: () => void;
  })();

  recognition.lang = lang;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    const transcript = event.results[0]?.[0]?.transcript;
    if (transcript) onResult(transcript);
  };
  recognition.onerror = (event) => {
    onError({ kind: "error", code: event.error });
  };
  recognition.onend = onEnd;

  recognition.start();
  return recognition;
}
