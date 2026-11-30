export interface EmergencyProtocol {
  id: string;
  category: "seismic" | "trapped" | "hazard" | "medical";
  titleEn: string;
  titleTr: string;
  summaryEn: string;
  summaryTr: string;
  stepsEn: string[];
  stepsTr: string[];
  doNotEn: string[];
  doNotTr: string[];
  source: string;
  sourceTr: string;
}

/**
 * Verified static emergency checklists based on publicly available
 * AFAD (Turkey Disaster and Emergency Management Presidency) and
 * IFRC / Red Cross public disaster preparedness guides.
 * Note: Not officially endorsed; for informational support only.
 */
export const EMERGENCY_PROTOCOLS: EmergencyProtocol[] = [
  {
    id: "earthquake_immediate",
    category: "seismic",
    titleEn: "Earthquake: Drop, Cover & Hold On",
    titleTr: "Deprem: Çök, Kapan, Tutun",
    summaryEn: "Immediate protective actions during shaking and first 5 minutes after.",
    summaryTr: "Sarsıntı anında ve hemen sonrasındaki ilk 5 dakikada yapılacaklar.",
    stepsEn: [
      "DROP onto your hands and knees next to a sturdy, low piece of furniture (life triangle) away from windows.",
      "COVER your head and neck with your arms and hands.",
      "HOLD ON until the shaking completely stops. Expect aftershocks.",
      "After shaking stops, check yourself and others for injuries, put on sturdy shoes, and evacuate calmly via stairs.",
    ],
    stepsTr: [
      "Pencerelerden uzak, sağlam ve alçak bir eşyanın yanında dizlerinin üzerine ÇÖK (yaşam üçgeni).",
      "Başını ve enseni kollarınla KAPANARAK koru.",
      "Sarsıntı tamamen durana kadar TUTUN. Artçı sarsıntılara hazır ol.",
      "Sarsıntı bitince yaralanma kontrolü yap, sağlam ayakkabı giy ve merdivenlerden sakin şekilde tahliye ol.",
    ],
    doNotEn: [
      "Do NOT use elevators or run onto balconies.",
      "Do NOT light matches or lighters before checking for gas leaks.",
    ],
    doNotTr: [
      "Asansör kullanma ve balkona çıkma.",
      "Gaz kaçağı kontrolü yapmadan kibrit/çakmak yakma.",
    ],
    source: "Based on public AFAD & IFRC Earthquake Safety Guides",
    sourceTr: "AFAD ve IFRC'nin kamuya açık deprem güvenliği rehberlerine dayanır",
  },
  {
    id: "trapped_debris",
    category: "trapped",
    titleEn: "Trapped Under Debris",
    titleTr: "Enkaz Altında Kalma",
    summaryEn: "Conserving oxygen, energy, and signaling rescuers when trapped.",
    summaryTr: "Enkaz altında oksijen ve enerji koruma, kurtarma ekiplerine sinyal verme.",
    stepsEn: [
      "Stay calm and breathe slowly through your nose to conserve oxygen and energy.",
      "Cover your mouth and nose with clothing or a cloth to filter dust.",
      "Tap rhythmically on pipes, walls, or hard surfaces—or blow a whistle—so rescuers can locate you.",
      "Conserve phone battery: dim screen, enable airplane mode if no signal, and check briefly every 30 minutes.",
    ],
    stepsTr: [
      "Sakin kal; oksijen ve enerjini korumak için burnundan yavaş nefes al.",
      "Toz solumamak için ağzını ve burnunu kıyafetinle veya bir bezle kapat.",
      "Kurtarma ekiplerinin seni bulması için borulara, duvarlara ritmik vur veya düdük çal.",
      "Telefon pilini koru: ekran parlaklığını kıs, şebeke yoksa uçak moduna al ve 30 dakikada bir kontrol et.",
    ],
    doNotEn: [
      "Do NOT shout continuously—only shout as a last resort to avoid inhaling dust and exhausting oxygen.",
      "Do NOT ignite flames or move heavy debris above you.",
    ],
    doNotTr: [
      "Sürekli bağırma—toz yutmamak ve enerjini tüketmemek için sadece son çare olarak bağır.",
      "Ateş yakma ve üzerindeki ağır molozları oynatma.",
    ],
    source: "Based on public AFAD & Red Cross Search-and-Rescue Preparedness Guides",
    sourceTr: "AFAD ve Kızılhaç'ın kamuya açık arama-kurtarma hazırlık rehberlerine dayanır",
  },
  {
    id: "gas_leak",
    category: "hazard",
    titleEn: "Suspected Gas Leak",
    titleTr: "Gaz Kaçağı Şüphesi",
    summaryEn: "Preventing ignition and evacuating safely when smelling gas after a quake.",
    summaryTr: "Deprem sonrası gaz kokusu alındığında patlama riskini önleme ve tahliye.",
    stepsEn: [
      "Leave the building immediately and move everyone to an open, upwind area.",
      "Open doors and windows on your way out ONLY if it does not delay evacuation.",
      "If safely accessible outside, shut off the main gas valve.",
      "Call 112 / emergency services and the gas utility ONLY after reaching a safe distance outside.",
    ],
    stepsTr: [
      "Binayı hemen terk et ve herkesi açık, rüzgâr üstü bir alana çıkar.",
      "Tahliyeyi geciktirmeyecekse çıkarken kapı ve pencereleri aç.",
      "Dışarıda güvenli şekilde ulaşılabiliyorsa ana gaz vanasını kapat.",
      "112'yi ve gaz dağıtım hattını SADECE güvenli mesafeye uzaklaştıktan sonra ara.",
    ],
    doNotEn: [
      "Do NOT flip any light switches, unplug appliances, or use phones inside the building.",
      "Do NOT light matches, lighters, or start a vehicle near the leak.",
    ],
    doNotTr: [
      "İçeride kesinlikle elektrik düğmelerine dokunma, fiş çekme ve telefon kullanma.",
      "Kibrit/çakmak yakma ve sızıntı yakınında araç çalıştırma.",
    ],
    source: "Based on public AFAD & Red Cross Post-Earthquake Utility Safety Guides",
    sourceTr: "AFAD ve Kızılhaç'ın kamuya açık deprem sonrası tesisat güvenliği rehberlerine dayanır",
  },
  {
    id: "severe_bleeding",
    category: "medical",
    titleEn: "Severe Bleeding & Basic First Aid",
    titleTr: "Şiddetli Kanama ve Temel İlk Yardım",
    summaryEn: "Immediate bleeding control while waiting for professional medical help.",
    summaryTr: "Profesyonel sağlık ekibi gelene kadar acil kanama kontrolü.",
    stepsEn: [
      "Ensure the area is safe from falling debris before approaching the injured person.",
      "Apply firm, continuous direct pressure on the wound using a clean cloth, gauze, or sterile dressing.",
      "If blood soaks through, add another cloth on top without removing the first one.",
      "Keep the person warm, calm, and lying flat; seek 112 / emergency medical care immediately.",
    ],
    stepsTr: [
      "Yaralıya yaklaşmadan önce düşebilecek cisimlere karşı ortamın güvenli olduğundan emin ol.",
      "Temiz bir bez veya gazlı bezle yara üzerine doğrudan ve kesintisiz güçlü baskı uygula.",
      "Kan bezden sızarsa ilk bezi kaldırmadan üzerine yeni temiz bir bez ekle.",
      "Yaralıyı sıcak, sakin ve düz pozisyonda tut; en kısa sürede 112 acil yardımına ulaş.",
    ],
    doNotEn: [
      "Do NOT remove embedded objects from a wound—apply pressure around them.",
      "Do NOT move someone with suspected neck or spine injury unless in immediate danger.",
    ],
    doNotTr: [
      "Yaraya saplanmış cisimleri kesinlikle çıkarma—etrafına baskı uygula.",
      "Hayati tehlike yoksa boyun/omurga yaralanması şüphesi olan kişiyi hareket ettirme.",
    ],
    source: "Based on public IFRC / Red Cross First Aid Guidelines",
    sourceTr: "IFRC / Kızılhaç'ın kamuya açık ilk yardım rehberlerine dayanır",
  },
];
