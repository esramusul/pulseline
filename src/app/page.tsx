"use client";

import { useEffect, useEffectEvent, useRef, useState, type ChangeEvent } from "react";
import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Circle,
  Clock,
  Cloud,
  Copy,
  Cpu,
  FileText,
  Flame,
  HeartPulse,
  MapPin,
  Mic,
  MicOff,
  Plus,
  QrCode,
  Radio,
  Send,
  ShieldAlert,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
  XCircle,
} from "lucide-react";
import {
  analyzeHazardPhotoInCloud,
  checkLocalModelStatus,
  downloadLocalModel,
  FirebaseNotConfiguredError,
  generateCloudSitRep,
  LocalModelUnsupportedError,
  runEmergencyTriage,
  type AppLang,
  type HybridModeOption,
  type HybridTelemetry,
  type LocalModelStatus,
} from "@/lib/hybrid-ai";
import { EMERGENCY_PROTOCOLS, type EmergencyProtocol } from "@/data/protocols";
import {
  GeolocationUnsupportedError,
  getDeviceGps,
  speakText,
  startSosWhistle,
  startVoiceDictation,
  stopSosWhistle,
  stopSpeaking,
} from "@/lib/survival-tools";
import {
  incidentsStore,
  survivorsStore,
  telemetryStore,
  type IncidentEntry,
  type SurvivorProfile,
  type TriageSeverity,
} from "@/lib/incident-store";
import {
  createPersistentStore,
  useOnlineStatus,
  usePersistentStore,
} from "@/lib/use-persistent-store";
import {
  loadQueuedPhoto,
  loadQueuedSitRep,
  saveQueuedPhoto,
  saveQueuedSitRep,
  type QueuedPhoto,
  type QueuedSitRep,
  type SitRepRequest,
} from "@/lib/offline-queue";
import { STRINGS, type Strings } from "@/i18n/strings";
import { RescueQrModal } from "@/components/RescueQrModal";

const EMPTY_SITREP: QueuedSitRep = { pending: null, output: "", telemetry: null };

/** Matches the default demo situation (gas smell after the quake). */
const DEFAULT_PROTOCOL_ID = "gas_leak";

const LANG_KEY = "pulseline_lang_v1";
const langStore = createPersistentStore<AppLang>({
  load: () => {
    try {
      return localStorage.getItem(LANG_KEY) === "tr" ? "tr" : "en";
    } catch {
      return "en";
    }
  },
  save: (value) => {
    try {
      localStorage.setItem(LANG_KEY, value);
    } catch {
      // ignore storage errors
    }
  },
  serverValue: "en",
});

/** Maps an error to a message in the current UI language. */
function describeError(err: unknown, fallback: string, t: Strings): string {
  if (err instanceof FirebaseNotConfiguredError) return t.errFirebaseNotConfigured;
  if (err instanceof LocalModelUnsupportedError) return t.errLocalModelUnsupported;
  if (err instanceof GeolocationUnsupportedError) return t.errGpsUnsupported;
  if (err instanceof Error && err.message) return t.errDetail(fallback, err.message);
  return fallback;
}

function getCategoryIcon(category: EmergencyProtocol["category"]) {
  switch (category) {
    case "seismic":
      return <Activity className="h-4 w-4 text-amber-600" />;
    case "trapped":
      return <Radio className="h-4 w-4 text-red-600" />;
    case "hazard":
      return <Flame className="h-4 w-4 text-orange-600" />;
    case "medical":
      return <HeartPulse className="h-4 w-4 text-rose-600" />;
  }
}

function getSeverityStyle(sev: TriageSeverity) {
  switch (sev) {
    case "RED":
      return "bg-red-100 text-red-800 border-red-200";
    case "YELLOW":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "GREEN":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
  }
}

export default function Home() {
  const online = useOnlineStatus();
  const [lang, setLang] = usePersistentStore(langStore);
  const t = STRINGS[lang];
  // null = still checking Chrome Built-in AI availability
  const [localStatus, setLocalStatus] = useState<LocalModelStatus | null>(null);
  const [downloadPct, setDownloadPct] = useState<number | null>(null);

  const [selectedProtocol, setSelectedProtocol] = useState<EmergencyProtocol>(
    () => EMERGENCY_PROTOCOLS.find((p) => p.id === DEFAULT_PROTOCOL_ID) ?? EMERGENCY_PROTOCOLS[0]
  );
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [mode, setMode] = useState<HybridModeOption>("PREFER_ON_DEVICE");
  const [situation, setSituation] = useState(
    "Earthquake just stopped, I smell gas in the kitchen and my elderly mother is in the living room."
  );
  const [locationNote, setLocationNote] = useState("Kadikoy, Istanbul — 3rd floor, Apt 6");
  const [gpsText, setGpsText] = useState<string>("");
  const [gpsLoading, setGpsLoading] = useState(false);

  // Survivor Roster
  const [survivors, setSurvivors] = usePersistentStore(survivorsStore);
  const [newName, setNewName] = useState("");
  const [newSeverity, setNewSeverity] = useState<TriageSeverity>("YELLOW");
  const [newNote, setNewNote] = useState("");

  // Multimodal Hazard Photo + Cloud SitRep (durable offline queue in IndexedDB)
  const [photo, setPhotoState] = useState<QueuedPhoto | null>(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [sitRep, setSitRepState] = useState<QueuedSitRep>(EMPTY_SITREP);
  const [queueLoaded, setQueueLoaded] = useState(false);
  const currentPhotoIdRef = useRef<string | null>(null);
  const processingQueueRef = useRef(false);

  // Survival tools & modals
  const [sosPlaying, setSosPlaying] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showInspector, setShowInspector] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  // Persistent offline logs
  const [incidents, setIncidents] = usePersistentStore(incidentsStore);
  const [telemetryLog, setTelemetryLog] = usePersistentStore(telemetryStore);

  // AI outputs
  const [triageOutput, setTriageOutput] = useState<string>("");
  const [triageTelemetry, setTriageTelemetry] = useState<HybridTelemetry | null>(null);
  const [triageLoading, setTriageLoading] = useState(false);

  const [sitRepLoading, setSitRepLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const refreshLocalStatus = () => {
    checkLocalModelStatus().then(({ status }) => setLocalStatus(status));
  };

  useEffect(() => {
    refreshLocalStatus();
    return () => {
      stopSosWhistle();
      stopSpeaking();
    };
  }, []);

  // Keep <html lang> in sync with the selected language (screen readers, hyphenation).
  useEffect(() => {
    document.documentElement.lang = t.htmlLang;
  }, [t.htmlLang]);

  // Restore the queued photo / SitRep after a reload.
  useEffect(() => {
    let cancelled = false;
    Promise.all([loadQueuedPhoto(), loadQueuedSitRep()]).then(([storedPhoto, storedSitRep]) => {
      if (cancelled) return;
      currentPhotoIdRef.current = storedPhoto?.id ?? null;
      setPhotoState(storedPhoto);
      if (storedSitRep) setSitRepState(storedSitRep);
      setQueueLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // When the network returns (or on load while online), run whatever was queued offline.
  const processQueue = useEffectEvent(async () => {
    if (processingQueueRef.current || !navigator.onLine) return;
    processingQueueRef.current = true;
    try {
      let assessment = photo?.assessment ?? "";
      if (photo && photo.analysisRequested && !photo.assessment) {
        assessment = (await runPhotoAnalysis(photo)) ?? "";
      }
      if (sitRep.pending) {
        await runSitRep(sitRep.pending, assessment);
      }
    } finally {
      processingQueueRef.current = false;
    }
  });

  useEffect(() => {
    if (online && queueLoaded) void processQueue();
  }, [online, queueLoaded]);

  function setPhoto(next: QueuedPhoto | null) {
    currentPhotoIdRef.current = next?.id ?? null;
    setPhotoState(next);
    void saveQueuedPhoto(next);
  }

  function setSitRep(next: QueuedSitRep) {
    setSitRepState(next);
    void saveQueuedSitRep(next);
  }

  const survivorsSummary = survivors
    .map((s) => `${s.name} [${s.severity}]${s.note ? `: ${s.note}` : ""}`)
    .join("; ");

  const qrMessageBody = [
    "PULSELINE SOS",
    `LOC: ${locationNote || "Unknown"}`,
    `GPS: ${gpsText || "None"}`,
    `HAZARD: ${selectedProtocol.titleEn}`,
    `PEOPLE (${survivors.length}): ${survivorsSummary || "None"}`,
    `NOTE: ${situation.slice(0, 100)}`,
  ].join(" | ");

  const qrPayload = `SMSTO:112:${qrMessageBody}`;

  function recordTelemetry(entry: HybridTelemetry) {
    setTelemetryLog((prev) => [entry, ...prev].slice(0, 20));
  }

  function addIncidentToLog(noteText: string) {
    const entry: IncidentEntry = {
      id: `${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      protocolId: selectedProtocol.id,
      protocolTitle: selectedProtocol.titleEn,
      note: noteText.trim(),
      location: locationNote,
      peopleCount: `${survivors.length} people`,
      gps: gpsText || undefined,
      syncedToCloud: false,
    };
    setIncidents((prev) => [entry, ...prev]);
  }

  function handleAddSurvivor() {
    if (!newName.trim()) return;
    const item: SurvivorProfile = {
      id: `s-${Date.now()}`,
      name: newName.trim(),
      severity: newSeverity,
      note: newNote.trim(),
    };
    setSurvivors((prev) => [...prev, item]);
    setNewName("");
    setNewNote("");
  }

  function handleRemoveSurvivor(id: string) {
    setSurvivors((prev) => prev.filter((s) => s.id !== id));
  }

  function currentPhotoNote() {
    return `${selectedProtocol.titleEn}: ${situation}`;
  }

  function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const mimeType = file.type || "image/jpeg";
    const userNote = currentPhotoNote();

    const reader = new FileReader();
    reader.onload = () => {
      setPhoto({
        id: `p-${Date.now()}`,
        dataUrl: reader.result as string,
        mimeType,
        userNote,
        // Taken while offline → queue analysis automatically for when signal returns.
        analysisRequested: !navigator.onLine,
        assessment: "",
        telemetry: null,
      });
    };
    reader.readAsDataURL(file);
  }

  /** Runs Cloud Vision on the photo; returns the assessment, or null on failure. */
  async function runPhotoAnalysis(target: QueuedPhoto): Promise<string | null> {
    setPhotoLoading(true);
    setError(null);
    try {
      const res = await analyzeHazardPhotoInCloud({
        base64Data: target.dataUrl.split(",")[1] || "",
        mimeType: target.mimeType,
        userNote: target.userNote,
        lang,
      });
      recordTelemetry(res.telemetry);
      // The user may have replaced the photo while the request was in flight.
      if (currentPhotoIdRef.current !== target.id) return null;
      setPhoto({
        ...target,
        analysisRequested: false,
        assessment: res.text,
        telemetry: res.telemetry,
      });
      return res.text;
    } catch (err) {
      setError(describeError(err, t.errVision, t));
      return null;
    } finally {
      setPhotoLoading(false);
    }
  }

  function handleAnalyzePhoto() {
    if (!photo || photoLoading) return;
    const target = { ...photo, userNote: currentPhotoNote() };
    if (!online) {
      setPhoto({ ...target, analysisRequested: true });
      return;
    }
    void runPhotoAnalysis(target);
  }

  function clearIncidents() {
    setIncidents([]);
  }

  function toggleStep(stepKey: string) {
    setCheckedSteps((prev) => ({ ...prev, [stepKey]: !prev[stepKey] }));
  }

  function handleToggleSos() {
    if (sosPlaying) {
      stopSosWhistle(setSosPlaying);
    } else {
      startSosWhistle(setSosPlaying);
    }
  }

  async function handleCaptureGps() {
    setGpsLoading(true);
    setError(null);
    try {
      const coords = await getDeviceGps();
      setGpsText(`${coords.lat}, ${coords.lng} (±${coords.accuracy}m)`);
    } catch (err) {
      setError(describeError(err, t.errGps, t));
    } finally {
      setGpsLoading(false);
    }
  }

  function handleVoiceInput() {
    if (listening) return;
    setError(null);
    setListening(true);
    startVoiceDictation(
      (transcript) => setSituation(transcript),
      () => setListening(false),
      (err) => setError(err.kind === "unsupported" ? t.errVoiceUnsupported : t.errVoice(err.code)),
      t.speechLang
    );
  }

  function handleToggleSpeak() {
    if (!triageOutput) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      setSpeaking(true);
      speakText(triageOutput, t.speechLang, () => setSpeaking(false));
    }
  }

  async function handleDownloadNano() {
    setError(null);
    setDownloadPct(0);
    try {
      await downloadLocalModel((pct) => setDownloadPct(pct));
      refreshLocalStatus();
    } catch (err) {
      setError(describeError(err, t.errNanoDownload, t));
      setDownloadPct(null);
    }
  }

  async function handleTriage() {
    if (!situation.trim() || triageLoading) return;
    setTriageLoading(true);
    setError(null);
    stopSpeaking();
    setSpeaking(false);
    try {
      const res = await runEmergencyTriage(
        situation,
        selectedProtocol,
        mode,
        survivorsSummary,
        lang
      );
      setTriageOutput(res.text);
      setTriageTelemetry(res.telemetry);
      recordTelemetry(res.telemetry);
      addIncidentToLog(situation);
      refreshLocalStatus();
    } catch (err) {
      setError(describeError(err, t.errTriage, t));
    } finally {
      setTriageLoading(false);
    }
  }

  function buildSitRepRequest(): SitRepRequest {
    return {
      situation,
      protocolTitle: selectedProtocol.titleEn,
      locationNote,
      peopleCount: `${survivors.length} people`,
      gps: gpsText || undefined,
      survivorsSummary: survivorsSummary || undefined,
    };
  }

  async function runSitRep(request: SitRepRequest, assessment: string) {
    setSitRepLoading(true);
    setError(null);
    // Only the events actually sent in this request may be marked as synced; events
    // logged while the request is in flight stay pending for the next SitRep.
    const sentIds = new Set(incidents.map((item) => item.id));
    try {
      const timelineSummary = incidents
        .map(
          (item) =>
            `- [${item.timestamp}] (${item.protocolTitle}) ${item.note}${
              item.gps ? ` [GPS: ${item.gps}]` : ""
            }`
        )
        .join("\n");

      const res = await generateCloudSitRep({
        ...request,
        timelineSummary: timelineSummary || undefined,
        photoAssessment: assessment || undefined,
      });
      setSitRep({ pending: null, output: res.text, telemetry: res.telemetry });
      recordTelemetry(res.telemetry);

      setIncidents((prev) =>
        prev.map((e) => (sentIds.has(e.id) ? { ...e, syncedToCloud: true } : e))
      );
    } catch (err) {
      // A queued request stays queued and is retried the next time the network returns.
      setError(describeError(err, t.errSitRep, t));
    } finally {
      setSitRepLoading(false);
    }
  }

  function handleSitRep() {
    if (sitRepLoading) return;
    const request = buildSitRepRequest();
    if (!online) {
      setSitRep({ ...sitRep, pending: request });
      return;
    }
    void runSitRep(request, photo?.assessment ?? "");
  }

  async function handleCopySitRep() {
    if (!sitRep.output) return;
    await navigator.clipboard.writeText(sitRep.output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const pendingSyncCount = incidents.filter((i) => !i.syncedToCloud).length;
  const onDeviceCalls = telemetryLog.filter((e) => e.inferenceSource === "ON_DEVICE").length;
  const cloudCalls = telemetryLog.filter((e) => e.inferenceSource === "IN_CLOUD").length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Emergency Disclaimer Bar */}
      <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
        <div className="mx-auto flex max-w-6xl items-center gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
          <p>
            <strong>{t.disclaimerTitle}</strong> {t.disclaimerBody1}
            <strong>{t.disclaimerNot}</strong>
            {t.disclaimerBody2}
            <strong>112 / 911</strong>
            {t.disclaimerBody3}
          </p>
        </div>
      </div>

      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 text-white font-bold text-sm">
              PL
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">PulseLine</h1>
              <p className="text-xs text-slate-500">{t.appSubtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Offline Rescue QR */}
            <button
              onClick={() => setShowQrModal(true)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              <QrCode className="h-3.5 w-3.5 text-red-600" />
              {t.rescueQr}
            </button>

            {/* Offline Acoustic SOS Whistle */}
            <button
              onClick={handleToggleSos}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                sosPlaying
                  ? "border-red-600 bg-red-600 text-white animate-pulse"
                  : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              {sosPlaying ? t.sosStop : t.sosStart}
            </button>

            <button
              onClick={() => setLang(lang === "en" ? "tr" : "en")}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.langToggle}
            </button>

            <button
              onClick={() => setShowInspector((v) => !v)}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                showInspector
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              {t.inspector} ({telemetryLog.length})
            </button>

            <div
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                online
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {online ? t.online : t.offline}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-5">
        {/* Optional Hybrid Inspector Drawer */}
        {showInspector && (
          <section className="rounded-xl border border-slate-300 bg-white p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <Cpu className="h-4 w-4 text-slate-700" />
                {t.inspectorTitle}
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 border border-emerald-200">
                  {t.inspectorOnDevice}: {onDeviceCalls}
                </span>
                <span className="rounded-md bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 border border-blue-200">
                  {t.inspectorCloud}: {cloudCalls}
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                  Nano: {localStatus ? t.nanoStatus[localStatus] : "…"}
                </span>
              </div>
            </div>
            {telemetryLog.length === 0 ? (
              <p className="text-xs text-slate-400">{t.inspectorEmpty}</p>
            ) : (
              <div className="max-h-40 overflow-y-auto space-y-1.5">
                {telemetryLog.map((entry, i) => (
                  <div
                    key={i}
                    className="flex flex-wrap items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          entry.inferenceSource === "ON_DEVICE"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {entry.inferenceSource}
                      </span>
                      <span className="text-slate-600">{entry.requestedMode}</span>
                    </div>
                    <div className="flex items-center gap-3 text-slate-500">
                      <span>{entry.latencyMs} ms</span>
                      <span>{entry.wasOnline ? t.online : t.offline}</span>
                      <span>{entry.timestamp}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Compact Status Strip */}
        <section className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <Cpu className="h-4 w-4 text-slate-700" />
                {t.nanoTitle}
              </span>
              {localStatus !== null && localStatus !== "available" && (
                <button
                  onClick={handleDownloadNano}
                  disabled={downloadPct !== null && downloadPct < 100}
                  className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {downloadPct !== null && downloadPct < 100
                    ? t.nanoDownloading(downloadPct)
                    : t.nanoDownload}
                </button>
              )}
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {localStatus ? t.nanoStatus[localStatus] : "…"}
            </p>
            <p className="text-xs text-slate-500">
              {localStatus ? t.nanoDetail[localStatus] : t.nanoChecking}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-700" />
                {t.gpsTitle}
              </span>
              <button
                onClick={handleCaptureGps}
                disabled={gpsLoading}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
              >
                {gpsLoading ? t.gpsLocating : t.gpsGet}
              </button>
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">{gpsText || t.gpsNone}</p>
            <p className="text-xs text-slate-500">{t.gpsHint}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-slate-700" />
                {t.queueTitle}
              </span>
              {pendingSyncCount > 0 && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  {t.pendingSync(pendingSyncCount)}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {t.loggedEvents(incidents.length)}
            </p>
            <p className="text-xs text-slate-500">{t.queueHint}</p>
          </div>
        </section>

        {/* Main 2-Column Workspace */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Verified Offline Protocols + Survivor Roster */}
          <section className="lg:col-span-5 space-y-5">
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-800">{t.protocolsHeading}</h2>

              <div className="grid grid-cols-2 gap-2">
                {EMERGENCY_PROTOCOLS.map((p) => {
                  const active = p.id === selectedProtocol.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setSelectedProtocol(p)}
                      className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-red-600 bg-red-50/70 text-slate-900"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      {getCategoryIcon(p.category)}
                      <span className="text-xs font-semibold leading-snug">
                        {lang === "en" ? p.titleEn : p.titleTr}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {lang === "en" ? selectedProtocol.titleEn : selectedProtocol.titleTr}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {lang === "en" ? selectedProtocol.summaryEn : selectedProtocol.summaryTr}
                  </p>
                </div>

                <ul className="space-y-1.5 text-xs text-slate-700">
                  {(lang === "en" ? selectedProtocol.stepsEn : selectedProtocol.stepsTr).map(
                    (step, i) => {
                      const key = `${selectedProtocol.id}-${i}`;
                      const done = Boolean(checkedSteps[key]);
                      return (
                        <li key={key}>
                          <button
                            onClick={() => toggleStep(key)}
                            className={`flex w-full items-start gap-2 rounded-lg p-1.5 text-left transition hover:bg-slate-50 ${
                              done ? "text-slate-400 line-through" : "text-slate-800"
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            ) : (
                              <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                            )}
                            <span className="leading-relaxed">{step}</span>
                          </button>
                        </li>
                      );
                    }
                  )}
                </ul>

                <div className="rounded-lg border border-red-200 bg-red-50 p-3 space-y-1.5">
                  <p className="text-xs font-semibold text-red-800">{t.doNotsTitle}</p>
                  {(lang === "en" ? selectedProtocol.doNotEn : selectedProtocol.doNotTr).map(
                    (d, i) => (
                      <p key={i} className="flex items-start gap-1.5 text-xs text-red-700">
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
                        <span>{d}</span>
                      </p>
                    )
                  )}
                </div>

                <p className="text-[11px] text-slate-400">
                  {lang === "en" ? selectedProtocol.source : selectedProtocol.sourceTr}
                </p>
              </div>
            </div>

            {/* Survivor Triage Roster */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                  <Users className="h-4 w-4 text-slate-600" />
                  {t.rosterTitle(survivors.length)}
                </h2>
                <span className="text-[11px] text-slate-400">{t.rosterHint}</span>
              </div>

              <div className="space-y-1.5">
                {survivors.length === 0 && (
                  <p className="text-xs text-slate-400">{t.rosterEmpty}</p>
                )}
                {survivors.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold ${getSeverityStyle(
                          s.severity
                        )}`}
                      >
                        {t.severity[s.severity]}
                      </span>
                      <div className="truncate">
                        <span className="font-semibold text-slate-900">{s.name}</span>
                        {s.note && <span className="text-slate-500"> — {s.note}</span>}
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveSurvivor(s.id)}
                      aria-label={t.rosterRemove}
                      title={t.rosterRemove}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-12 gap-1.5 pt-1">
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={t.rosterNamePlaceholder}
                  className="col-span-4 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                />
                <select
                  value={newSeverity}
                  onChange={(e) => setNewSeverity(e.target.value as TriageSeverity)}
                  className="col-span-3 rounded-lg border border-slate-200 px-2 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                >
                  <option value="RED">{t.severity.RED}</option>
                  <option value="YELLOW">{t.severity.YELLOW}</option>
                  <option value="GREEN">{t.severity.GREEN}</option>
                </select>
                <input
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder={t.rosterNotePlaceholder}
                  className="col-span-3 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                />
                <button
                  onClick={handleAddSurvivor}
                  aria-label={t.rosterAdd}
                  title={t.rosterAdd}
                  className="col-span-2 flex items-center justify-center rounded-lg bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </section>

          {/* Right Column: Voice Triage + Multimodal Hazard Vision + Cloud SitRep */}
          <section className="lg:col-span-7 space-y-5">
            {/* Guided AI Triage */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-800">{t.triageHeading}</h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleVoiceInput}
                    className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      listening
                        ? "border-red-500 bg-red-50 text-red-700 animate-pulse"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                    {listening ? t.listening : t.speak}
                  </button>
                  <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
                    {(
                      ["PREFER_ON_DEVICE", "ONLY_ON_DEVICE", "ONLY_IN_CLOUD"] as HybridModeOption[]
                    ).map((m) => (
                      <button
                        key={m}
                        onClick={() => setMode(m)}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                          mode === m
                            ? "bg-white text-slate-900 shadow-2xs"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        {t.modeLabel[m]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <textarea
                value={situation}
                onChange={(e) => setSituation(e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-slate-300 bg-slate-50/50 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:bg-white focus:outline-none"
                placeholder={t.situationPlaceholder}
              />

              <div className="flex gap-2">
                <button
                  onClick={handleTriage}
                  disabled={triageLoading}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50 transition"
                >
                  <Send className="h-4 w-4" />
                  {triageLoading ? t.triageLoading : t.triageRun}
                </button>
                <button
                  onClick={() => situation.trim() && addIncidentToLog(situation)}
                  title={t.logOfflineTitle}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-4 w-4" />
                  {t.logOffline}
                </button>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
                  <p>{error}</p>
                </div>
              )}

              {triageOutput && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-slate-800">
                      {t.guidedSteps} ({triageTelemetry?.inferenceSource} •{" "}
                      {triageTelemetry?.latencyMs} ms)
                    </span>
                    <button
                      onClick={handleToggleSpeak}
                      className="flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-slate-700 hover:bg-slate-100"
                    >
                      {speaking ? (
                        <VolumeX className="h-3.5 w-3.5 text-red-600" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 text-slate-700" />
                      )}
                      {speaking ? t.stopAudio : t.readAloud}
                    </button>
                  </div>
                  <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                    {triageOutput}
                  </div>
                </div>
              )}
            </div>

            {/* Multimodal Hazard Photo Analysis (Cloud Vision) */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <Camera className="h-4 w-4 text-slate-600" />
                  {t.photoHeading}
                </h2>
                <span className="text-[11px] text-slate-400">{t.photoHint}</span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  {t.photoUpload}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>

                {photo && !photo.assessment && (
                  <button
                    onClick={handleAnalyzePhoto}
                    disabled={photoLoading || (!online && photo.analysisRequested)}
                    className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
                  >
                    <Cloud className="h-3.5 w-3.5" />
                    {photoLoading
                      ? t.photoAnalyzing
                      : online
                      ? t.photoAnalyze
                      : photo.analysisRequested
                      ? t.photoQueued
                      : t.photoQueue}
                  </button>
                )}
              </div>

              {photo && (
                <div className="flex flex-col sm:flex-row gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.dataUrl}
                    alt={t.photoAlt}
                    className="h-28 w-28 shrink-0 rounded-lg object-cover border border-slate-200"
                  />
                  <div className="flex-1 text-xs text-slate-700 space-y-1">
                    {photo.assessment ? (
                      <>
                        <p className="font-semibold text-slate-900">
                          {t.photoAssessment} ({photo.telemetry?.inferenceSource} •{" "}
                          {photo.telemetry?.latencyMs} ms)
                        </p>
                        <div className="whitespace-pre-wrap leading-relaxed">{photo.assessment}</div>
                      </>
                    ) : (
                      <p className="text-slate-500">
                        {online
                          ? t.photoReadyOnline
                          : photo.analysisRequested
                          ? t.photoQueuedOffline
                          : t.photoSavedOffline}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Persistent Offline Timeline + Cloud Rescue SitRep */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <FileText className="h-4 w-4 text-slate-600" />
                  {t.sitRepHeading}
                </h2>
                {incidents.length > 0 && (
                  <button
                    onClick={clearIncidents}
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t.clearLog}
                  </button>
                )}
              </div>

              {incidents.length > 0 && (
                <div className="max-h-32 overflow-y-auto space-y-1.5 rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                  {incidents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-start justify-between gap-2 text-xs text-slate-700"
                    >
                      <span>
                        <strong className="text-slate-900">[{ev.timestamp}]</strong> {ev.note}
                      </span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          ev.syncedToCloud
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {ev.syncedToCloud ? t.synced : t.notSynced}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <input
                value={locationNote}
                onChange={(e) => setLocationNote(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                placeholder={t.locationPlaceholder}
              />

              <button
                onClick={handleSitRep}
                disabled={sitRepLoading || (!online && sitRep.pending !== null)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 transition"
              >
                <Cloud className="h-4 w-4" />
                {sitRepLoading
                  ? t.sitRepLoading
                  : online
                  ? t.sitRepRun(pendingSyncCount || incidents.length || 1)
                  : sitRep.pending
                  ? t.sitRepQueued(pendingSyncCount)
                  : t.sitRepQueue(pendingSyncCount)}
              </button>

              {sitRep.output && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      {t.sitRepResult} ({sitRep.telemetry?.inferenceSource} •{" "}
                      {sitRep.telemetry?.latencyMs} ms)
                    </span>
                    <button
                      onClick={handleCopySitRep}
                      className="flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-slate-700 hover:bg-slate-100"
                    >
                      <Copy className="h-3 w-3" />
                      {copied ? t.copied : t.copy}
                    </button>
                  </div>
                  <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-800">
                    {sitRep.output}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      <RescueQrModal
        open={showQrModal}
        onClose={() => setShowQrModal(false)}
        payload={qrPayload}
        strings={t}
      />
    </div>
  );
}
