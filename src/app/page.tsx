"use client";

import { useEffect, useState, type ChangeEvent } from "react";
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
  generateCloudSitRep,
  runEmergencyTriage,
  type HybridModeOption,
  type HybridTelemetry,
  type LocalModelStatus,
} from "@/lib/hybrid-ai";
import { EMERGENCY_PROTOCOLS, type EmergencyProtocol } from "@/data/protocols";
import {
  getDeviceGps,
  speakText,
  startSosWhistle,
  startVoiceDictation,
  stopSosWhistle,
  stopSpeaking,
} from "@/lib/survival-tools";
import {
  loadIncidents,
  loadSurvivors,
  loadTelemetryLog,
  saveIncidents,
  saveSurvivors,
  saveTelemetryLog,
  type IncidentEntry,
  type SurvivorProfile,
  type TriageSeverity,
} from "@/lib/incident-store";
import { RescueQrModal } from "@/components/RescueQrModal";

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
  const [online, setOnline] = useState(true);
  const [lang, setLang] = useState<"en" | "tr">("en");
  const [localStatus, setLocalStatus] = useState<LocalModelStatus>("unsupported");
  const [localDetail, setLocalDetail] = useState("Checking Chrome Built-in AI...");
  const [downloadPct, setDownloadPct] = useState<number | null>(null);

  const [selectedProtocol, setSelectedProtocol] = useState<EmergencyProtocol>(
    EMERGENCY_PROTOCOLS[2]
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
  const [survivors, setSurvivors] = useState<SurvivorProfile[]>([]);
  const [newName, setNewName] = useState("");
  const [newSeverity, setNewSeverity] = useState<TriageSeverity>("YELLOW");
  const [newNote, setNewNote] = useState("");

  // Multimodal Hazard Photo
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoMime, setPhotoMime] = useState<string>("image/jpeg");
  const [photoAssessment, setPhotoAssessment] = useState<string>("");
  const [photoTelemetry, setPhotoTelemetry] = useState<HybridTelemetry | null>(null);
  const [photoLoading, setPhotoLoading] = useState(false);

  // Survival tools & modals
  const [sosPlaying, setSosPlaying] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showInspector, setShowInspector] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  // Persistent offline logs
  const [incidents, setIncidents] = useState<IncidentEntry[]>([]);
  const [telemetryLog, setTelemetryLog] = useState<HybridTelemetry[]>([]);

  // AI outputs
  const [triageOutput, setTriageOutput] = useState<string>("");
  const [triageTelemetry, setTriageTelemetry] = useState<HybridTelemetry | null>(null);
  const [triageLoading, setTriageLoading] = useState(false);

  const [sitRepOutput, setSitRepOutput] = useState<string>("");
  const [sitRepTelemetry, setSitRepTelemetry] = useState<HybridTelemetry | null>(null);
  const [sitRepLoading, setSitRepLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const refreshLocalStatus = () => {
    checkLocalModelStatus().then(({ status, detail }) => {
      setLocalStatus(status);
      setLocalDetail(detail);
    });
  };

  useEffect(() => {
    setOnline(navigator.onLine);
    setIncidents(loadIncidents());
    setTelemetryLog(loadTelemetryLog());
    setSurvivors(loadSurvivors());

    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    refreshLocalStatus();

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      stopSosWhistle();
      stopSpeaking();
    };
  }, []);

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

  function recordTelemetry(t: HybridTelemetry) {
    setTelemetryLog((prev) => {
      const next = [t, ...prev].slice(0, 20);
      saveTelemetryLog(next);
      return next;
    });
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
    setIncidents((prev) => {
      const next = [entry, ...prev];
      saveIncidents(next);
      return next;
    });
  }

  function handleAddSurvivor() {
    if (!newName.trim()) return;
    const item: SurvivorProfile = {
      id: `s-${Date.now()}`,
      name: newName.trim(),
      severity: newSeverity,
      note: newNote.trim(),
    };
    setSurvivors((prev) => {
      const next = [...prev, item];
      saveSurvivors(next);
      return next;
    });
    setNewName("");
    setNewNote("");
  }

  function handleRemoveSurvivor(id: string) {
    setSurvivors((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveSurvivors(next);
      return next;
    });
  }

  function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setPhotoAssessment("");
    setPhotoMime(file.type || "image/jpeg");

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setPhotoPreview(dataUrl);
      const base64 = dataUrl.split(",")[1] || "";
      setPhotoBase64(base64);
    };
    reader.readAsDataURL(file);
  }

  async function handleAnalyzePhoto() {
    if (!online || !photoBase64 || photoLoading) return;
    setPhotoLoading(true);
    setError(null);
    try {
      const res = await analyzeHazardPhotoInCloud({
        base64Data: photoBase64,
        mimeType: photoMime,
        userNote: `${selectedProtocol.titleEn}: ${situation}`,
      });
      setPhotoAssessment(res.text);
      setPhotoTelemetry(res.telemetry);
      recordTelemetry(res.telemetry);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cloud Vision analysis failed.");
    } finally {
      setPhotoLoading(false);
    }
  }

  function clearIncidents() {
    setIncidents([]);
    saveIncidents([]);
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
      setError(err instanceof Error ? err.message : "Could not get GPS coordinates.");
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
      (msg) => setError(msg)
    );
  }

  function handleToggleSpeak() {
    if (!triageOutput) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      speakText(triageOutput, "en-US");
      setSpeaking(true);
    }
  }

  async function handleDownloadNano() {
    setError(null);
    setDownloadPct(0);
    try {
      await downloadLocalModel((pct) => setDownloadPct(pct));
      refreshLocalStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to download Gemini Nano.");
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
      const res = await runEmergencyTriage(situation, selectedProtocol, mode, survivorsSummary);
      setTriageOutput(res.text);
      setTriageTelemetry(res.telemetry);
      recordTelemetry(res.telemetry);
      addIncidentToLog(situation);
      refreshLocalStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Triage inference failed.");
    } finally {
      setTriageLoading(false);
    }
  }

  async function handleSitRep() {
    if (!online || sitRepLoading) return;
    setSitRepLoading(true);
    setError(null);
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
        situation,
        protocolTitle: selectedProtocol.titleEn,
        locationNote,
        peopleCount: `${survivors.length} people`,
        gps: gpsText || undefined,
        timelineSummary: timelineSummary || undefined,
        survivorsSummary: survivorsSummary || undefined,
        photoAssessment: photoAssessment || undefined,
      });
      setSitRepOutput(res.text);
      setSitRepTelemetry(res.telemetry);
      recordTelemetry(res.telemetry);

      setIncidents((prev) => {
        const next = prev.map((e) => ({ ...e, syncedToCloud: true }));
        saveIncidents(next);
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cloud SitRep generation failed.");
    } finally {
      setSitRepLoading(false);
    }
  }

  async function handleCopySitRep() {
    if (!sitRepOutput) return;
    await navigator.clipboard.writeText(sitRepOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const pendingSyncCount = incidents.filter((i) => !i.syncedToCloud).length;
  const onDeviceCalls = telemetryLog.filter((t) => t.inferenceSource === "ON_DEVICE").length;
  const cloudCalls = telemetryLog.filter((t) => t.inferenceSource === "IN_CLOUD").length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Emergency Disclaimer Bar */}
      <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
        <div className="mx-auto flex max-w-6xl items-center gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
          <p>
            <strong>Emergency Disclaimer:</strong> Based on publicly available AFAD &amp; IFRC / Red
            Cross preparedness guides. Does <strong>not</strong> replace official emergency
            services. Always call <strong>112 / 911</strong> when possible.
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
              <p className="text-xs text-slate-500">
                Offline-First Disaster Triage &amp; Multimodal Rescue Command
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Offline Rescue QR */}
            <button
              onClick={() => setShowQrModal(true)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              <QrCode className="h-3.5 w-3.5 text-red-600" />
              Rescue QR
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
              {sosPlaying ? "Stop SOS" : "SOS Whistle"}
            </button>

            <button
              onClick={() => setLang(lang === "en" ? "tr" : "en")}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {lang === "en" ? "Protocols: EN" : "Protokoller: TR"}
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
              Inspector ({telemetryLog.length})
            </button>

            <div
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                online
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {online ? "Online" : "Offline"}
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
                Firebase AI Logic Hybrid Inspector
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 border border-emerald-200">
                  On-Device: {onDeviceCalls}
                </span>
                <span className="rounded-md bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 border border-blue-200">
                  Cloud: {cloudCalls}
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                  Nano: {localStatus}
                </span>
              </div>
            </div>
            {telemetryLog.length === 0 ? (
              <p className="text-xs text-slate-400">
                No hybrid inference calls recorded yet. Run Triage, Vision, or SitRep to inspect
                live routing.
              </p>
            ) : (
              <div className="max-h-40 overflow-y-auto space-y-1.5">
                {telemetryLog.map((t, i) => (
                  <div
                    key={i}
                    className="flex flex-wrap items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          t.inferenceSource === "ON_DEVICE"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {t.inferenceSource}
                      </span>
                      <span className="text-slate-600">{t.requestedMode}</span>
                    </div>
                    <div className="flex items-center gap-3 text-slate-500">
                      <span>{t.latencyMs} ms</span>
                      <span>{t.wasOnline ? "Online" : "Offline"}</span>
                      <span>{t.timestamp}</span>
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
                On-Device Model (Gemini Nano)
              </span>
              {localStatus !== "available" && (
                <button
                  onClick={handleDownloadNano}
                  disabled={downloadPct !== null && downloadPct < 100}
                  className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {downloadPct !== null && downloadPct < 100
                    ? `Downloading ${downloadPct}%`
                    : "Download"}
                </button>
              )}
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900 capitalize">{localStatus}</p>
            <p className="text-xs text-slate-500">{localDetail}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-700" />
                Offline GPS Fix
              </span>
              <button
                onClick={handleCaptureGps}
                disabled={gpsLoading}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
              >
                {gpsLoading ? "Locating..." : "Get GPS"}
              </button>
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {gpsText || "Not captured yet"}
            </p>
            <p className="text-xs text-slate-500">
              Uses device GPS chip (attached to QR &amp; SitRep).
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-slate-700" />
                Offline Incident Queue
              </span>
              {pendingSyncCount > 0 && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  {pendingSyncCount} Pending Sync
                </span>
              )}
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {incidents.length} Logged Event{incidents.length === 1 ? "" : "s"}
            </p>
            <p className="text-xs text-slate-500">
              Stored locally; synced to Cloud Gemini when online.
            </p>
          </div>
        </section>

        {/* Main 2-Column Workspace */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Verified Offline Protocols + Survivor Roster */}
          <section className="lg:col-span-5 space-y-5">
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-800">
                1. Verified Offline Protocols (Interactive)
              </h2>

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
                  <p className="text-xs font-semibold text-red-800">
                    {lang === "en" ? "Critical Do-Nots" : "Kesinlikle Yapma"}
                  </p>
                  {(lang === "en" ? selectedProtocol.doNotEn : selectedProtocol.doNotTr).map(
                    (d, i) => (
                      <p key={i} className="flex items-start gap-1.5 text-xs text-red-700">
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
                        <span>{d}</span>
                      </p>
                    )
                  )}
                </div>

                <p className="text-[11px] text-slate-400">{selectedProtocol.source}</p>
              </div>
            </div>

            {/* Survivor Triage Roster */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                  <Users className="h-4 w-4 text-slate-600" />
                  Survivor Triage Roster ({survivors.length})
                </h2>
                <span className="text-[11px] text-slate-400">Fed into AI &amp; QR</span>
              </div>

              <div className="space-y-1.5">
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
                        {s.severity}
                      </span>
                      <div className="truncate">
                        <span className="font-semibold text-slate-900">{s.name}</span>
                        {s.note && <span className="text-slate-500"> — {s.note}</span>}
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveSurvivor(s.id)}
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
                  placeholder="Name / Age"
                  className="col-span-4 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                />
                <select
                  value={newSeverity}
                  onChange={(e) => setNewSeverity(e.target.value as TriageSeverity)}
                  className="col-span-3 rounded-lg border border-slate-200 px-2 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                >
                  <option value="RED">RED</option>
                  <option value="YELLOW">YELLOW</option>
                  <option value="GREEN">GREEN</option>
                </select>
                <input
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Injury / need"
                  className="col-span-3 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                />
                <button
                  onClick={handleAddSurvivor}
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
                <h2 className="text-sm font-semibold text-slate-800">
                  2. Hands-Free Offline AI Triage
                </h2>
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
                    {listening ? "Listening..." : "Speak"}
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
                        {m === "PREFER_ON_DEVICE"
                          ? "Hybrid"
                          : m === "ONLY_ON_DEVICE"
                          ? "On-Device"
                          : "Cloud"}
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
                placeholder="Speak or type your immediate situation..."
              />

              <div className="flex gap-2">
                <button
                  onClick={handleTriage}
                  disabled={triageLoading}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50 transition"
                >
                  <Send className="h-4 w-4" />
                  {triageLoading ? "Generating Calm Guidance..." : "Get Step-by-Step Guidance"}
                </button>
                <button
                  onClick={() => situation.trim() && addIncidentToLog(situation)}
                  title="Log event offline without running AI"
                  className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-4 w-4" />
                  Log Offline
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
                      Guided Steps ({triageTelemetry?.inferenceSource} •{" "}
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
                      {speaking ? "Stop Audio" : "Read Aloud"}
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
                  3. Multimodal Hazard Photo Analysis (Cloud Vision)
                </h2>
                <span className="text-[11px] text-slate-400">
                  Crack, gas valve, or debris photo
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  Capture / Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>

                {photoPreview && (
                  <button
                    onClick={handleAnalyzePhoto}
                    disabled={!online || photoLoading}
                    className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
                  >
                    <Cloud className="h-3.5 w-3.5" />
                    {photoLoading
                      ? "Analyzing Photo..."
                      : online
                      ? "Analyze Photo (Cloud Gemini Vision)"
                      : "Queued — Will Analyze When Online"}
                  </button>
                )}
              </div>

              {photoPreview && (
                <div className="flex flex-col sm:flex-row gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoPreview}
                    alt="Uploaded hazard"
                    className="h-28 w-28 shrink-0 rounded-lg object-cover border border-slate-200"
                  />
                  <div className="flex-1 text-xs text-slate-700 space-y-1">
                    {photoAssessment ? (
                      <>
                        <p className="font-semibold text-slate-900">
                          Visual Assessment ({photoTelemetry?.inferenceSource} •{" "}
                          {photoTelemetry?.latencyMs} ms)
                        </p>
                        <div className="whitespace-pre-wrap leading-relaxed">{photoAssessment}</div>
                      </>
                    ) : (
                      <p className="text-slate-500">
                        {online
                          ? "Photo ready. Click Analyze Photo to run Cloud Gemini Vision."
                          : "Saved locally while offline. On-Device Gemini Nano handles text triage now; Cloud Vision will analyze this photo once signal returns."}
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
                  4. Offline Timeline &amp; Cloud Rescue SitRep
                </h2>
                {incidents.length > 0 && (
                  <button
                    onClick={clearIncidents}
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear Log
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
                        {ev.syncedToCloud ? "Synced" : "Offline"}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <input
                value={locationNote}
                onChange={(e) => setLocationNote(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                placeholder="Location / Floor / Landmark"
              />

              <button
                onClick={handleSitRep}
                disabled={!online || sitRepLoading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 transition"
              >
                <Cloud className="h-4 w-4" />
                {sitRepLoading
                  ? "Synthesizing Roster, Photo & Timeline in Cloud..."
                  : online
                  ? `Sync ${pendingSyncCount || incidents.length || 1} Event(s) & Generate Bilingual SitRep (Cloud)`
                  : `Offline — ${pendingSyncCount} Event(s) Queued for Cloud Sync`}
              </button>

              {sitRepOutput && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      Structured SitRep + SMS Alert ({sitRepTelemetry?.inferenceSource} •{" "}
                      {sitRepTelemetry?.latencyMs} ms)
                    </span>
                    <button
                      onClick={handleCopySitRep}
                      className="flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-slate-700 hover:bg-slate-100"
                    >
                      <Copy className="h-3 w-3" />
                      {copied ? "Copied!" : "Copy"}
                    </button>
                  </div>
                  <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-800">
                    {sitRepOutput}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      <RescueQrModal open={showQrModal} onClose={() => setShowQrModal(false)} payload={qrPayload} />
    </div>
  );
}
