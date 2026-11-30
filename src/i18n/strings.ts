import type { AppLang, HybridModeOption, LocalModelStatus } from "@/lib/hybrid-ai";
import type { TriageSeverity } from "@/lib/incident-store";

const en = {
  htmlLang: "en",
  speechLang: "en-US",
  langToggle: "Language: EN",

  disclaimerTitle: "Emergency Disclaimer:",
  // Rendered as: body1 <strong>not</strong> body2 <strong>112 / 911</strong> body3
  disclaimerBody1: "Based on publicly available AFAD & IFRC / Red Cross preparedness guides. Does ",
  disclaimerNot: "not",
  disclaimerBody2: " replace official emergency services. Always call ",
  disclaimerBody3: " when possible.",

  appSubtitle: "Offline-First Disaster Triage & Multimodal Rescue Command",
  rescueQr: "Rescue QR",
  sosStart: "SOS Whistle",
  sosStop: "Stop SOS",
  inspector: "Inspector",
  online: "Online",
  offline: "Offline",

  inspectorTitle: "Firebase AI Logic Hybrid Inspector",
  inspectorOnDevice: "On-Device",
  inspectorCloud: "Cloud",
  inspectorEmpty:
    "No hybrid inference calls recorded yet. Run Triage, Vision, or SitRep to inspect live routing.",

  nanoTitle: "On-Device Model (Gemini Nano)",
  nanoDownload: "Download",
  nanoDownloading: (pct: number) => `Downloading ${pct}%`,
  nanoChecking: "Checking Chrome Built-in AI...",
  nanoStatus: {
    available: "Available",
    downloadable: "Downloadable",
    downloading: "Downloading",
    unavailable: "Unavailable",
    unsupported: "Unsupported",
  } satisfies Record<LocalModelStatus, string>,
  nanoDetail: {
    available: "Gemini Nano is downloaded and ready on-device.",
    downloadable: "Gemini Nano is supported and will download on first prompt.",
    downloading: "Gemini Nano is currently downloading...",
    unavailable: "Gemini Nano is not available on this device.",
    unsupported:
      "Chrome Built-in AI (LanguageModel API) not detected. Use Chrome 138+ with Prompt API enabled.",
  } satisfies Record<LocalModelStatus, string>,

  gpsTitle: "Offline GPS Fix",
  gpsGet: "Get GPS",
  gpsLocating: "Locating...",
  gpsNone: "Not captured yet",
  gpsHint: "Uses device GPS chip (attached to QR & SitRep).",

  queueTitle: "Offline Incident Queue",
  pendingSync: (n: number) => `${n} Pending Sync`,
  loggedEvents: (n: number) => `${n} Logged Event${n === 1 ? "" : "s"}`,
  queueHint: "Stored on this device; included in the next Cloud SitRep.",

  protocolsHeading: "1. Verified Offline Protocols (Interactive)",
  doNotsTitle: "Critical Do-Nots",

  rosterTitle: (n: number) => `Survivor Triage Roster (${n})`,
  rosterHint: "Fed into AI & QR",
  rosterEmpty: "No people added. Add everyone present so AI guidance and the QR include them.",
  rosterNamePlaceholder: "Name / Age",
  rosterNotePlaceholder: "Injury / need",
  rosterAdd: "Add person",
  rosterRemove: "Remove",
  severity: { RED: "RED", YELLOW: "YELLOW", GREEN: "GREEN" } satisfies Record<
    TriageSeverity,
    string
  >,

  triageHeading: "2. Hands-Free Offline AI Triage",
  speak: "Speak",
  listening: "Listening...",
  modeLabel: {
    PREFER_ON_DEVICE: "Hybrid",
    ONLY_ON_DEVICE: "On-Device",
    ONLY_IN_CLOUD: "Cloud",
  } satisfies Record<HybridModeOption, string>,
  situationPlaceholder: "Speak or type your immediate situation...",
  triageRun: "Get Step-by-Step Guidance",
  triageLoading: "Generating Calm Guidance...",
  logOffline: "Log Offline",
  logOfflineTitle: "Log event offline without running AI",
  guidedSteps: "Guided Steps",
  readAloud: "Read Aloud",
  stopAudio: "Stop Audio",

  photoHeading: "3. Multimodal Hazard Photo Analysis (Cloud Vision)",
  photoHint: "Crack, gas valve, or debris photo",
  photoUpload: "Capture / Upload Photo",
  photoAlt: "Uploaded hazard",
  photoAnalyze: "Analyze Photo (Cloud Gemini Vision)",
  photoAnalyzing: "Analyzing Photo...",
  photoQueue: "Queue Analysis for When Online",
  photoQueued: "Queued — Analyzes Automatically When Online",
  photoAssessment: "Visual Assessment",
  photoReadyOnline: "Photo saved on this device. Click Analyze Photo to run Cloud Gemini Vision.",
  photoQueuedOffline:
    "Photo saved on this device (survives reload). Cloud Vision will analyze it automatically when the connection returns.",
  photoSavedOffline:
    "Photo saved on this device. Queue it to be analyzed automatically when the connection returns.",

  sitRepHeading: "4. Offline Timeline & Cloud Rescue SitRep",
  clearLog: "Clear Log",
  synced: "Synced",
  notSynced: "Offline",
  locationPlaceholder: "Location / Floor / Landmark",
  sitRepLoading: "Synthesizing Roster, Photo & Timeline in Cloud...",
  sitRepRun: (n: number) => `Sync ${n} Event(s) & Generate Bilingual SitRep (Cloud)`,
  sitRepQueue: (n: number) => `Offline — Queue SitRep for When Online (${n} Event(s))`,
  sitRepQueued: (n: number) =>
    `Offline — SitRep Queued, Generates Automatically When Online (${n} Event(s))`,
  sitRepResult: "Structured SitRep + SMS Alert",
  copy: "Copy",
  copied: "Copied!",

  qrTitle: "Offline Rescue QR Beacon",
  // Rendered as: body1 <strong>offline</strong> body2
  qrBody1: "Works ",
  qrBodyOffline: "100% offline",
  qrBody2:
    ". Rescue responders or nearby devices can scan this QR to immediately read your location, GPS, survivor roster, and hazard status.",
  qrAlt: "Offline Rescue QR Code",
  qrGenerating: "Generating QR...",
  close: "Close",

  errFirebaseNotConfigured:
    "Firebase is not configured yet. Copy .env.local.example to .env.local and add your Firebase keys.",
  errLocalModelUnsupported: "Chrome Built-in AI (Gemini Nano) is not available in this browser.",
  errNanoDownload: "Failed to download Gemini Nano.",
  errTriage: "Triage inference failed.",
  errVision: "Cloud Vision analysis failed.",
  errSitRep: "Cloud SitRep generation failed.",
  errGpsUnsupported: "Geolocation is not supported on this device.",
  errGps: "Could not get GPS coordinates.",
  errVoiceUnsupported: "Voice dictation is not supported in this browser.",
  errVoice: (code: string) => `Voice input error: ${code}`,
  errDetail: (message: string, detail: string) => `${message} (${detail})`,
};

export type Strings = typeof en;

const tr: Strings = {
  htmlLang: "tr",
  speechLang: "tr-TR",
  langToggle: "Dil: TR",

  disclaimerTitle: "Acil Durum Uyarısı:",
  disclaimerBody1:
    "AFAD ve IFRC / Kızılhaç'ın kamuya açık hazırlık rehberlerine dayanır. Resmî acil yardım hizmetlerinin ",
  disclaimerNot: "yerini tutmaz",
  disclaimerBody2: ". Mümkün olduğunda her zaman ",
  disclaimerBody3: " numarasını arayın.",

  appSubtitle: "Önce Çevrimdışı Afet Triyajı ve Çok Modlu Kurtarma Merkezi",
  rescueQr: "Kurtarma QR",
  sosStart: "SOS Düdüğü",
  sosStop: "SOS'u Durdur",
  inspector: "Denetçi",
  online: "Çevrimiçi",
  offline: "Çevrimdışı",

  inspectorTitle: "Firebase AI Logic Hibrit Denetçisi",
  inspectorOnDevice: "Cihazda",
  inspectorCloud: "Bulut",
  inspectorEmpty:
    "Henüz hibrit çıkarım çağrısı yok. Canlı yönlendirmeyi görmek için Triyaj, Görüntü Analizi veya Durum Raporu çalıştırın.",

  nanoTitle: "Cihaz Üstü Model (Gemini Nano)",
  nanoDownload: "İndir",
  nanoDownloading: (pct: number) => `İndiriliyor %${pct}`,
  nanoChecking: "Chrome Yerleşik Yapay Zekâ kontrol ediliyor...",
  nanoStatus: {
    available: "Hazır",
    downloadable: "İndirilebilir",
    downloading: "İndiriliyor",
    unavailable: "Kullanılamıyor",
    unsupported: "Desteklenmiyor",
  },
  nanoDetail: {
    available: "Gemini Nano indirildi ve cihazda kullanıma hazır.",
    downloadable: "Gemini Nano destekleniyor; ilk istekte indirilecek.",
    downloading: "Gemini Nano şu anda indiriliyor...",
    unavailable: "Gemini Nano bu cihazda kullanılamıyor.",
    unsupported:
      "Chrome Yerleşik Yapay Zekâ (LanguageModel API) bulunamadı. Prompt API etkin Chrome 138+ kullanın.",
  },

  gpsTitle: "Çevrimdışı GPS Konumu",
  gpsGet: "GPS Al",
  gpsLocating: "Konum alınıyor...",
  gpsNone: "Henüz alınmadı",
  gpsHint: "Cihazın GPS çipini kullanır (QR ve Durum Raporuna eklenir).",

  queueTitle: "Çevrimdışı Olay Kuyruğu",
  pendingSync: (n: number) => `${n} Senkronizasyon Bekliyor`,
  loggedEvents: (n: number) => `${n} Kayıtlı Olay`,
  queueHint: "Bu cihazda saklanır; bir sonraki Bulut Durum Raporuna eklenir.",

  protocolsHeading: "1. Doğrulanmış Çevrimdışı Protokoller (Etkileşimli)",
  doNotsTitle: "Kesinlikle Yapma",

  rosterTitle: (n: number) => `Kazazede Triyaj Listesi (${n})`,
  rosterHint: "Yapay zekâya ve QR'a eklenir",
  rosterEmpty:
    "Kimse eklenmedi. Yapay zekâ yönlendirmesi ve QR'ın onları içermesi için oradaki herkesi ekleyin.",
  rosterNamePlaceholder: "Ad / Yaş",
  rosterNotePlaceholder: "Yaralanma / ihtiyaç",
  rosterAdd: "Kişi ekle",
  rosterRemove: "Kaldır",
  severity: { RED: "KIRMIZI", YELLOW: "SARI", GREEN: "YEŞİL" },

  triageHeading: "2. Eller Serbest Çevrimdışı Yapay Zekâ Triyajı",
  speak: "Konuş",
  listening: "Dinleniyor...",
  modeLabel: {
    PREFER_ON_DEVICE: "Hibrit",
    ONLY_ON_DEVICE: "Cihazda",
    ONLY_IN_CLOUD: "Bulut",
  },
  situationPlaceholder: "Anlık durumunuzu söyleyin veya yazın...",
  triageRun: "Adım Adım Yönlendirme Al",
  triageLoading: "Sakin yönlendirme hazırlanıyor...",
  logOffline: "Çevrimdışı Kaydet",
  logOfflineTitle: "Yapay zekâ çalıştırmadan olayı çevrimdışı kaydet",
  guidedSteps: "Yönlendirme Adımları",
  readAloud: "Sesli Oku",
  stopAudio: "Sesi Durdur",

  photoHeading: "3. Çok Modlu Tehlike Fotoğrafı Analizi (Bulut Görüntü)",
  photoHint: "Çatlak, gaz vanası veya enkaz fotoğrafı",
  photoUpload: "Fotoğraf Çek / Yükle",
  photoAlt: "Yüklenen tehlike fotoğrafı",
  photoAnalyze: "Fotoğrafı Analiz Et (Bulut Gemini Görüntü)",
  photoAnalyzing: "Fotoğraf analiz ediliyor...",
  photoQueue: "Çevrimiçi Olunca Analiz İçin Kuyruğa Al",
  photoQueued: "Kuyrukta — Çevrimiçi Olunca Otomatik Analiz Edilecek",
  photoAssessment: "Görsel Değerlendirme",
  photoReadyOnline:
    "Fotoğraf bu cihazda kaydedildi. Bulut Gemini Görüntü analizi için Fotoğrafı Analiz Et'e tıklayın.",
  photoQueuedOffline:
    "Fotoğraf bu cihazda kaydedildi (sayfa yenilense de kaybolmaz). Bağlantı gelince Bulut Görüntü otomatik analiz edecek.",
  photoSavedOffline:
    "Fotoğraf bu cihazda kaydedildi. Bağlantı gelince otomatik analiz edilmesi için kuyruğa alın.",

  sitRepHeading: "4. Çevrimdışı Zaman Çizelgesi ve Bulut Kurtarma Durum Raporu",
  clearLog: "Kaydı Temizle",
  synced: "Senkronize",
  notSynced: "Çevrimdışı",
  locationPlaceholder: "Konum / Kat / Yer işareti",
  sitRepLoading: "Liste, fotoğraf ve zaman çizelgesi bulutta birleştiriliyor...",
  sitRepRun: (n: number) => `${n} Olayı Senkronize Et ve İki Dilli Durum Raporu Oluştur (Bulut)`,
  sitRepQueue: (n: number) => `Çevrimdışı — Durum Raporunu Çevrimiçi Olunca Oluştur (${n} Olay)`,
  sitRepQueued: (n: number) =>
    `Çevrimdışı — Durum Raporu Kuyrukta, Çevrimiçi Olunca Otomatik Oluşturulacak (${n} Olay)`,
  sitRepResult: "Yapılandırılmış Durum Raporu + SMS Uyarısı",
  copy: "Kopyala",
  copied: "Kopyalandı!",

  qrTitle: "Çevrimdışı Kurtarma QR İşareti",
  qrBody1: "",
  qrBodyOffline: "Tamamen çevrimdışı",
  qrBody2:
    " çalışır. Kurtarma ekipleri veya yakındaki cihazlar bu QR'ı tarayarak konumunuzu, GPS'inizi, kazazede listenizi ve tehlike durumunu anında görebilir.",
  qrAlt: "Çevrimdışı Kurtarma QR Kodu",
  qrGenerating: "QR oluşturuluyor...",
  close: "Kapat",

  errFirebaseNotConfigured:
    "Firebase henüz yapılandırılmadı. .env.local.example dosyasını .env.local olarak kopyalayıp Firebase anahtarlarınızı ekleyin.",
  errLocalModelUnsupported: "Chrome Yerleşik Yapay Zekâ (Gemini Nano) bu tarayıcıda kullanılamıyor.",
  errNanoDownload: "Gemini Nano indirilemedi.",
  errTriage: "Triyaj çıkarımı başarısız oldu.",
  errVision: "Bulut görüntü analizi başarısız oldu.",
  errSitRep: "Bulut durum raporu oluşturulamadı.",
  errGpsUnsupported: "Bu cihaz konum (Geolocation) desteklemiyor.",
  errGps: "GPS koordinatları alınamadı.",
  errVoiceUnsupported: "Bu tarayıcı sesli yazdırmayı desteklemiyor.",
  errVoice: (code: string) => `Sesli giriş hatası: ${code}`,
  errDetail: (message: string, detail: string) => `${message} (${detail})`,
};

export const STRINGS: Record<AppLang, Strings> = { en, tr };
