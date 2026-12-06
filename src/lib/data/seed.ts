// البيانات الأولية للمنصة — نفس محتوى supabase/seed.sql المستقبلي.
// تُحمَّل أول مرة فقط، وبعدها تُحفظ التعديلات في .data/store.json.

import type {
  City,
  FacilityLicense,
  PaymentSettings,
  DayOfWeek,
  Doctor,
  DoctorAffiliation,
  DoctorSchedule,
  DoctorVisit,
  Facility,
  FacilityMember,
  FacilityReport,
  PharmacyDuty,
  Plan,
  Profile,
  Service,
  Specialty,
  Subscription,
  WorkingPeriod,
} from "@/types/domain";
import type { FacilityType } from "@/lib/strings";
import { normalizeArabic, slugify } from "@/lib/arabic";
import { addDays, tripoliDate, tripoliIso } from "@/lib/hours";

export const cities: City[] = [
  { id: "city-tripoli", name: "طرابلس", nameEn: "Tripoli", slug: "tripoli", lat: 32.8872, lng: 13.1913 },
  { id: "city-benghazi", name: "بنغازي", nameEn: "Benghazi", slug: "benghazi", lat: 32.1167, lng: 20.0667 },
  { id: "city-misrata", name: "مصراتة", nameEn: "Misrata", slug: "misrata", lat: 32.3754, lng: 15.0925 },
  { id: "city-zawiya", name: "الزاوية", nameEn: "Zawiya", slug: "zawiya", lat: 32.7571, lng: 12.7276 },
  { id: "city-zliten", name: "زليتن", nameEn: "Zliten", slug: "zliten", lat: 32.4674, lng: 14.5687 },
  { id: "city-gharyan", name: "غريان", nameEn: "Gharyan", slug: "gharyan", lat: 32.1722, lng: 13.0203 },
  { id: "city-sirte", name: "سرت", nameEn: "Sirte", slug: "sirte", lat: 31.2089, lng: 16.5887 },
  { id: "city-bayda", name: "البيضاء", nameEn: "Bayda", slug: "bayda", lat: 32.7627, lng: 21.7551 },
  { id: "city-tobruk", name: "طبرق", nameEn: "Tobruk", slug: "tobruk", lat: 32.0836, lng: 23.9764 },
  { id: "city-sabha", name: "سبها", nameEn: "Sabha", slug: "sabha", lat: 27.0377, lng: 14.4283 },
];

const serviceNames: [slug: string, name: string, nameEn: string][] = [
  ["emergency", "قسم الطوارئ", "Emergency department"],
  ["icu", "العناية المركزة", "Intensive care"],
  ["surgery", "العمليات الجراحية", "Surgery"],
  ["maternity", "الولادة", "Maternity"],
  ["nicu", "حضانة الأطفال", "Neonatal care"],
  ["xray", "الأشعة السينية", "X-ray"],
  ["ct", "الأشعة المقطعية", "CT scan"],
  ["mri", "الرنين المغناطيسي", "MRI"],
  ["ultrasound", "الموجات فوق الصوتية (إيكو)", "Ultrasound"],
  ["ecg", "تخطيط القلب", "ECG"],
  ["blood-tests", "تحاليل الدم الشاملة", "Blood tests"],
  ["hormones", "تحاليل الهرمونات", "Hormone tests"],
  ["pcr", "تحليل PCR", "PCR test"],
  ["home-samples", "سحب العينات من المنزل", "Home sample collection"],
  ["dialysis", "الغسيل الكلوي", "Dialysis"],
  ["physio", "العلاج الطبيعي", "Physiotherapy"],
  ["dental", "علاج الأسنان", "Dental care"],
  ["vaccines", "التطعيمات", "Vaccinations"],
  ["endoscopy", "المناظير", "Endoscopy"],
  ["patient-transport", "نقل المرضى", "Patient transport"],
  ["home-ambulance", "الإسعاف المنزلي", "Home ambulance"],
];

export const services: Service[] = serviceNames.map(([slug, name, nameEn]) => ({
  id: `svc-${slug}`,
  slug,
  name,
  nameEn,
}));

const specialtyNames: [slug: string, name: string, nameEn: string][] = [
  ["internal", "الباطنة", "Internal medicine"],
  ["pediatrics", "طب الأطفال", "Pediatrics"],
  ["obgyn", "النساء والولادة", "Obstetrics & gynecology"],
  ["general-surgery", "الجراحة العامة", "General surgery"],
  ["orthopedics", "العظام", "Orthopedics"],
  ["cardiology", "القلب", "Cardiology"],
  ["dermatology", "الجلدية", "Dermatology"],
  ["ophthalmology", "العيون", "Ophthalmology"],
  ["ent", "الأنف والأذن والحنجرة", "ENT"],
  ["dentistry", "الأسنان", "Dentistry"],
  ["neurology", "المخ والأعصاب", "Neurology"],
  ["urology", "المسالك البولية", "Urology"],
  ["psychiatry", "الطب النفسي", "Psychiatry"],
  ["nutrition", "التغذية", "Nutrition"],
  ["radiology", "الأشعة", "Radiology"],
];

export const specialties: Specialty[] = specialtyNames.map(([slug, name, nameEn]) => ({
  id: `spec-${slug}`,
  slug,
  name,
  nameEn,
}));

export const plans: Plan[] = [
  {
    id: "plan-free",
    key: "free",
    name: "المجانية",
    nameEn: "Free",
    priceLyd: 0,
    features: {
      doctors: false,
      max_doctors: 0,
      gallery: false,
      max_photos: 0,
      featured: false,
      analytics: false,
    },
  },
  {
    id: "plan-basic",
    key: "basic",
    name: "الأساسية",
    nameEn: "Basic",
    priceLyd: 150,
    features: {
      doctors: true,
      max_doctors: 30,
      gallery: true,
      max_photos: 12,
      featured: false,
      analytics: false,
    },
  },
  {
    id: "plan-premium",
    key: "premium",
    name: "المميزة",
    nameEn: "Premium",
    priceLyd: 350,
    features: {
      doctors: true,
      max_doctors: 100,
      gallery: true,
      max_photos: 40,
      featured: true,
      analytics: true,
    },
  },
];

/* ===== قوالب ساعات العمل ===== */

const WEEKDAYS: DayOfWeek[] = [0, 1, 2, 3, 4, 5]; // السبت – الخميس
const ALL_DAYS: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];

function periods(days: DayOfWeek[], opensAt: string, closesAt: string): WorkingPeriod[] {
  return days.map((day) => ({ day, opensAt, closesAt, isClosed: false }));
}
const closedFriday: WorkingPeriod = { day: 6, opensAt: "00:00", closesAt: "00:00", isClosed: true };

type HoursTemplate = "h24" | "split" | "labDay" | "office" | "night" | "evening" | "pharmacy";

const HOURS: Record<HoursTemplate, WorkingPeriod[]> = {
  h24: [],
  pharmacy: [...periods(WEEKDAYS, "09:00", "23:00"), ...periods([6], "16:00", "23:00")],
  split: [...periods(WEEKDAYS, "09:00", "13:00"), ...periods(WEEKDAYS, "16:00", "21:00"), closedFriday],
  labDay: [...periods(WEEKDAYS, "07:30", "20:00"), ...periods([6], "16:00", "21:00")],
  office: [...periods(WEEKDAYS, "08:00", "16:00"), closedFriday],
  night: periods(ALL_DAYS, "16:00", "02:00"),
  evening: [...periods(WEEKDAYS, "15:00", "22:00"), closedFriday],
};

/* ===== المنشآت ===== */

/** الأسماء بالإنجليزية للنسخة الإنجليزية */
const NAME_EN: Record<string, string> = {
  "al-noor-hospital": "Al-Noor General Hospital",
  "al-amal-specialized-hospital": "Al-Amal Specialized Hospital",
  "souq-al-juma-hospital": "Souq Al-Juma Rural Hospital",
  "al-shifa-clinic": "Al-Shifa Clinic",
  "al-andalus-clinic": "Al-Andalus Children's Clinic",
  "dar-al-asnan": "Dar Al-Asnan Dental Clinic",
  "ain-zara-clinic": "Ain Zara Clinic",
  "al-borhan-lab": "Al-Borhan Medical Laboratory",
  "al-yaqeen-lab": "Al-Yaqeen Laboratory",
  "janzour-lab": "Janzour Central Laboratory",
  "tripoli-ambulance-center": "Tripoli Ambulance Center",
  "al-najda-ambulance": "Al-Najda Private Ambulance",
  "kidney-center-tripoli": "Specialized Kidney Center",
  "eye-center-tripoli": "Al-Basar Eye Center",
  "physio-center-hay-alandalus": "Al-Haraka Physiotherapy Center",
  "benghazi-medical-center": "Al-Hilal Hospital Benghazi",
  "al-salam-clinic-benghazi": "Al-Salam Clinic",
  "al-raed-lab-benghazi": "Al-Raed Laboratory",
  "benghazi-ambulance": "Benghazi Ambulance",
  "heart-center-benghazi": "Benghazi Heart Center",
  "misrata-general-hospital": "Al-Rahma General Hospital",
  "al-wafa-clinic-misrata": "Al-Wafa Clinics",
  "al-dalil-lab-misrata": "Al-Dalil Laboratory",
  "zawiya-teaching-hospital": "Zawiya General Hospital",
  "zliten-clinic": "Al-Aman Clinic Zliten",
  "sabha-hospital": "Al-Janoub Hospital",
  "bayda-lab": "Green Mountain Laboratory",
  "tobruk-ambulance": "Tobruk Ambulance",
  "al-hayat-pharmacy": "Al-Hayat Pharmacy",
  "al-shifa-pharmacy": "Al-Shifa Central Pharmacy",
  "al-rahma-pharmacy": "Al-Rahma Pharmacy",
  "al-yasmin-pharmacy": "Al-Yasmin Pharmacy",
  "al-andalus-pharmacy": "Al-Andalus Pharmacy",
  "al-madina-pharmacy-24": "Al-Madina Pharmacy (24 h)",
  "al-noor-pharmacy-benghazi": "Al-Noor Pharmacy",
  "al-salam-pharmacy-benghazi": "Al-Salam Pharmacy",
  "al-wafa-pharmacy-misrata": "Al-Wafa Pharmacy",
  "al-amal-pharmacy-misrata": "Al-Amal Pharmacy",
};

type SeedFacility = {
  slug: string;
  name: string;
  type: FacilityType;
  city: string;
  lat: number;
  lng: number;
  address: string;
  phones: string[];
  hours: HoursTemplate;
  plan?: "basic" | "premium" | "expiring" | "expired";
  /** عدد الأيام منذ آخر تحديث للبيانات (الافتراضي 3) — لعرض "آخر تحديث" */
  updatedDaysAgo?: number;
  featured?: boolean;
  status?: Facility["status"];
  description?: string;
  services: string[];
};

const seedFacilities: SeedFacility[] = [
  // طرابلس
  {
    slug: "al-noor-hospital",
    name: "مستشفى النور العام",
    type: "hospital",
    city: "tripoli",
    lat: 32.8812,
    lng: 13.1745,
    address: "شارع الجمهورية، قرب جزيرة الفرناج",
    phones: ["0213330101", "0913330101"],
    hours: "h24",
    plan: "premium",
    featured: true,
    description:
      "مستشفى عام يضم قسم طوارئ يعمل على مدار الساعة، ووحدة عناية مركزة، وأقسام الباطنة والجراحة والأطفال والنساء والولادة.",
    services: ["emergency", "icu", "surgery", "maternity", "nicu", "xray", "ct", "ultrasound", "ecg"],
  },
  {
    slug: "al-amal-specialized-hospital",
    name: "مستشفى الأمل التخصصي",
    type: "hospital",
    city: "tripoli",
    lat: 32.8661,
    lng: 13.2118,
    address: "طريق الشط، بجانب برج الفاتح",
    phones: ["0213440202"],
    hours: "h24",
    plan: "basic",
    description: "مستشفى خاص متخصص في جراحة القلب والعظام، مزوّد بأجهزة الرنين المغناطيسي والأشعة المقطعية.",
    services: ["emergency", "icu", "surgery", "mri", "ct", "xray", "ecg", "physio"],
  },
  {
    slug: "souq-al-juma-hospital",
    name: "مستشفى سوق الجمعة القروي",
    type: "hospital",
    city: "tripoli",
    lat: 32.8996,
    lng: 13.2441,
    address: "سوق الجمعة، شارع عمر المختار",
    phones: ["0213550303"],
    hours: "h24",
    services: ["emergency", "maternity", "xray", "blood-tests"],
  },
  {
    slug: "al-shifa-clinic",
    name: "مصحة الشفاء",
    type: "clinic",
    city: "tripoli",
    lat: 32.8725,
    lng: 13.1602,
    address: "قرقارش، شارع 3",
    phones: ["0914440404", "0924440404"],
    hours: "split",
    plan: "premium",
    featured: true,
    description: "مصحة خاصة تضم عيادات الباطنة والأطفال والنساء والجلدية، إضافة إلى مختبر وقسم أشعة.",
    services: ["ultrasound", "ecg", "blood-tests", "xray", "vaccines"],
  },
  {
    slug: "al-andalus-clinic",
    name: "عيادة الأندلس للأطفال",
    type: "clinic",
    city: "tripoli",
    lat: 32.8689,
    lng: 13.1481,
    address: "حي الأندلس، قرب جامع الصحابة",
    phones: ["0915550505"],
    hours: "evening",
    plan: "basic",
    description: "عيادة متخصصة في طب الأطفال والتطعيمات، بمواعيد مسائية.",
    services: ["vaccines"],
  },
  {
    slug: "dar-al-asnan",
    name: "دار الأسنان",
    type: "clinic",
    city: "tripoli",
    lat: 32.8845,
    lng: 13.2003,
    address: "شارع ميزران، وسط البلاد",
    phones: ["0916660606"],
    hours: "split",
    plan: "expiring",
    services: ["dental", "xray"],
  },
  {
    slug: "ain-zara-clinic",
    name: "مصحة عين زارة",
    type: "clinic",
    city: "tripoli",
    lat: 32.8204,
    lng: 13.2397,
    address: "عين زارة، الطريق الرئيسي",
    phones: ["0917770707"],
    hours: "night",
    description: "مصحة تستقبل المراجعين مساءً حتى الساعة الثانية بعد منتصف الليل.",
    services: ["emergency", "blood-tests", "ecg"],
  },
  {
    slug: "al-borhan-lab",
    name: "مختبر البرهان للتحاليل",
    type: "lab",
    city: "tripoli",
    lat: 32.8768,
    lng: 13.1859,
    address: "شارع النصر، قرب مستشفى الحوادث",
    phones: ["0918880808"],
    hours: "labDay",
    plan: "premium",
    featured: true,
    description: "تحاليل شاملة وهرمونات وفحوص PCR، مع خدمة سحب العينات من المنزل.",
    services: ["blood-tests", "hormones", "pcr", "home-samples"],
  },
  {
    slug: "al-yaqeen-lab",
    name: "مختبر اليقين",
    type: "lab",
    city: "tripoli",
    lat: 32.8571,
    lng: 13.1655,
    address: "طريق المطار، الكيلو 3",
    phones: ["0919990909"],
    hours: "labDay",
    services: ["blood-tests", "hormones"],
  },
  {
    slug: "janzour-lab",
    name: "مختبر جنزور المركزي",
    type: "lab",
    city: "tripoli",
    lat: 32.8317,
    lng: 13.0102,
    address: "جنزور، الطريق الساحلي",
    phones: ["0921110101"],
    hours: "office",
    plan: "expired",
    updatedDaysAgo: 210,
    services: ["blood-tests", "pcr"],
  },
  {
    slug: "tripoli-ambulance-center",
    name: "مركز إسعاف طرابلس",
    type: "ambulance",
    city: "tripoli",
    lat: 32.8901,
    lng: 13.1802,
    address: "شارع الزاوية",
    phones: ["0912221212"],
    hours: "h24",
    description: "سيارات إسعاف مجهّزة تعمل على مدار الساعة داخل طرابلس الكبرى.",
    services: ["patient-transport", "home-ambulance"],
  },
  {
    slug: "al-najda-ambulance",
    name: "النجدة للإسعاف الخاص",
    type: "ambulance",
    city: "tripoli",
    lat: 32.8482,
    lng: 13.2051,
    address: "الفرناج، قرب الجامعة",
    phones: ["0922221313", "0912221313"],
    hours: "h24",
    plan: "basic",
    services: ["patient-transport", "home-ambulance"],
  },
  {
    slug: "kidney-center-tripoli",
    name: "مركز الكلى التخصصي",
    type: "specialized_center",
    city: "tripoli",
    lat: 32.8622,
    lng: 13.1897,
    address: "شارع الجرابة",
    phones: ["0213661414"],
    hours: "office",
    plan: "basic",
    description: "مركز للغسيل الكلوي ومتابعة مرضى الفشل الكلوي المزمن.",
    services: ["dialysis", "blood-tests"],
  },
  {
    slug: "eye-center-tripoli",
    name: "مركز البصر للعيون",
    type: "specialized_center",
    city: "tripoli",
    lat: 32.8758,
    lng: 13.2224,
    address: "حي دمشق، شارع 10",
    phones: ["0913331515"],
    hours: "split",
    services: [],
  },
  {
    slug: "physio-center-hay-alandalus",
    name: "مركز الحركة للعلاج الطبيعي",
    type: "specialized_center",
    city: "tripoli",
    lat: 32.8655,
    lng: 13.1398,
    address: "حي الأندلس، طريق قرجي",
    phones: ["0914441616"],
    hours: "evening",
    status: "pending",
    services: ["physio"],
  },
  // بنغازي
  {
    slug: "benghazi-medical-center",
    name: "مستشفى الهلال ببنغازي",
    type: "hospital",
    city: "benghazi",
    lat: 32.0891,
    lng: 20.0844,
    address: "طريق الفويهات",
    phones: ["0612220101"],
    hours: "h24",
    plan: "premium",
    services: ["emergency", "icu", "surgery", "mri", "ct", "maternity", "nicu"],
  },
  {
    slug: "al-salam-clinic-benghazi",
    name: "مصحة السلام",
    type: "clinic",
    city: "benghazi",
    lat: 32.1124,
    lng: 20.0712,
    address: "شارع جمال عبد الناصر",
    phones: ["0925551717"],
    hours: "split",
    services: ["ultrasound", "ecg", "blood-tests"],
  },
  {
    slug: "al-raed-lab-benghazi",
    name: "مختبر الرائد",
    type: "lab",
    city: "benghazi",
    lat: 32.1012,
    lng: 20.0601,
    address: "الكيش، قرب السوق",
    phones: ["0926661818"],
    hours: "labDay",
    services: ["blood-tests", "hormones", "pcr"],
  },
  {
    slug: "benghazi-ambulance",
    name: "إسعاف بنغازي",
    type: "ambulance",
    city: "benghazi",
    lat: 32.1201,
    lng: 20.0789,
    address: "وسط المدينة",
    phones: ["0927771919"],
    hours: "h24",
    services: ["patient-transport"],
  },
  {
    slug: "heart-center-benghazi",
    name: "مركز القلب ببنغازي",
    type: "specialized_center",
    city: "benghazi",
    lat: 32.0954,
    lng: 20.1022,
    address: "طريق المطار",
    phones: ["0612332020"],
    hours: "office",
    services: ["ecg", "ultrasound"],
  },
  // مصراتة
  {
    slug: "misrata-general-hospital",
    name: "مستشفى الرحمة العام",
    type: "hospital",
    city: "misrata",
    lat: 32.3698,
    lng: 15.0971,
    address: "شارع طرابلس",
    phones: ["0512220101"],
    hours: "h24",
    plan: "basic",
    services: ["emergency", "icu", "surgery", "xray", "ct"],
  },
  {
    slug: "al-wafa-clinic-misrata",
    name: "عيادات الوفاء",
    type: "clinic",
    city: "misrata",
    lat: 32.3812,
    lng: 15.0884,
    address: "قرب الساحة",
    phones: ["0928882121"],
    hours: "evening",
    services: ["dental", "vaccines"],
  },
  {
    slug: "al-dalil-lab-misrata",
    name: "مختبر الدليل",
    type: "lab",
    city: "misrata",
    lat: 32.3741,
    lng: 15.1033,
    address: "شارع بنغازي",
    phones: ["0929992222"],
    hours: "labDay",
    services: ["blood-tests"],
  },
  // مدن أخرى
  {
    slug: "zawiya-teaching-hospital",
    name: "مستشفى الزاوية العام",
    type: "hospital",
    city: "zawiya",
    lat: 32.7553,
    lng: 12.7301,
    address: "وسط الزاوية",
    phones: ["0232220101"],
    hours: "h24",
    services: ["emergency", "surgery", "maternity"],
  },
  {
    slug: "zliten-clinic",
    name: "مصحة الأمان زليتن",
    type: "clinic",
    city: "zliten",
    lat: 32.4691,
    lng: 14.5702,
    address: "الطريق الساحلي",
    phones: ["0911232323"],
    hours: "split",
    services: ["ultrasound"],
  },
  {
    slug: "sabha-hospital",
    name: "مستشفى الجنوب",
    type: "hospital",
    city: "sabha",
    lat: 27.0401,
    lng: 14.4312,
    address: "حي الجديد",
    phones: ["0712220101"],
    hours: "h24",
    services: ["emergency", "xray", "dialysis"],
  },
  {
    slug: "bayda-lab",
    name: "مختبر الجبل الأخضر",
    type: "lab",
    city: "bayda",
    lat: 32.7641,
    lng: 21.7533,
    address: "شارع الجامعة",
    phones: ["0921242424"],
    hours: "labDay",
    services: ["blood-tests"],
  },
  {
    slug: "tobruk-ambulance",
    name: "إسعاف طبرق",
    type: "ambulance",
    city: "tobruk",
    lat: 32.0812,
    lng: 23.9701,
    address: "وسط طبرق",
    phones: ["0921252525"],
    hours: "h24",
    services: ["patient-transport"],
  },
  // صيدليات (جدول المناوبات في buildDuties)
  {
    slug: "al-hayat-pharmacy",
    name: "صيدلية الحياة",
    type: "pharmacy",
    city: "tripoli",
    lat: 32.8791,
    lng: 13.1834,
    address: "شارع النصر، مقابل مصرف الجمهورية",
    phones: ["0914001001"],
    hours: "pharmacy",
    services: [],
  },
  {
    slug: "al-shifa-pharmacy",
    name: "صيدلية الشفاء المركزية",
    type: "pharmacy",
    city: "tripoli",
    lat: 32.8702,
    lng: 13.1561,
    address: "قرقارش، قرب الإشارة الضوئية",
    phones: ["0914001002"],
    hours: "pharmacy",
    plan: "basic",
    services: [],
  },
  {
    slug: "al-rahma-pharmacy",
    name: "صيدلية الرحمة",
    type: "pharmacy",
    city: "tripoli",
    lat: 32.8547,
    lng: 13.2081,
    address: "الفرناج، شارع الجامعة",
    phones: ["0914001003"],
    hours: "pharmacy",
    services: [],
  },
  {
    slug: "al-yasmin-pharmacy",
    name: "صيدلية الياسمين",
    type: "pharmacy",
    city: "tripoli",
    lat: 32.8899,
    lng: 13.2302,
    address: "سوق الجمعة، طريق الشط",
    phones: ["0914001004"],
    hours: "pharmacy",
    updatedDaysAgo: 140,
    services: [],
  },
  {
    slug: "al-andalus-pharmacy",
    name: "صيدلية الأندلس",
    type: "pharmacy",
    city: "tripoli",
    lat: 32.8671,
    lng: 13.1422,
    address: "حي الأندلس، شارع جرابة",
    phones: ["0914001005"],
    hours: "pharmacy",
    services: [],
  },
  {
    slug: "al-madina-pharmacy-24",
    name: "صيدلية المدينة (24 ساعة)",
    type: "pharmacy",
    city: "tripoli",
    lat: 32.8833,
    lng: 13.1951,
    address: "وسط البلاد، شارع ميزران",
    phones: ["0914001006"],
    hours: "h24",
    services: [],
  },
  {
    slug: "al-noor-pharmacy-benghazi",
    name: "صيدلية النور",
    type: "pharmacy",
    city: "benghazi",
    lat: 32.1098,
    lng: 20.0741,
    address: "شارع جمال عبد الناصر",
    phones: ["0924001007"],
    hours: "pharmacy",
    services: [],
  },
  {
    slug: "al-salam-pharmacy-benghazi",
    name: "صيدلية السلام",
    type: "pharmacy",
    city: "benghazi",
    lat: 32.0987,
    lng: 20.0612,
    address: "الكيش، قرب السوق",
    phones: ["0924001008"],
    hours: "pharmacy",
    services: [],
  },
  {
    slug: "al-wafa-pharmacy-misrata",
    name: "صيدلية الوفاء",
    type: "pharmacy",
    city: "misrata",
    lat: 32.3781,
    lng: 15.0902,
    address: "شارع طرابلس",
    phones: ["0924001009"],
    hours: "pharmacy",
    services: [],
  },
  {
    slug: "al-amal-pharmacy-misrata",
    name: "صيدلية الأمل",
    type: "pharmacy",
    city: "misrata",
    lat: 32.3712,
    lng: 15.1011,
    address: "قرب الساحة",
    phones: ["0924001010"],
    hours: "pharmacy",
    services: [],
  },
];

/** يُستدعى مرة وحدة عند تهيئة المخزن. التواريخ نسبية للحظة التشغيل */
export function buildSeed(now: Date) {
  const iso = (offsetDays: number) => new Date(now.getTime() + offsetDays * 86_400_000).toISOString();
  const cityBySlug = new Map(cities.map((c) => [c.slug, c]));

  const facilities: Facility[] = [];
  const hours = new Map<string, WorkingPeriod[]>();
  const facilityServices: { facilityId: string; serviceId: string }[] = [];
  const subscriptions: Subscription[] = [];

  for (const f of seedFacilities) {
    const id = `fac-${f.slug}`;
    const city = cityBySlug.get(f.city);
    if (!city) throw new Error(`مدينة غير معروفة: ${f.city}`);
    const t = HOURS[f.hours];
    facilities.push({
      id,
      slug: f.slug,
      name: f.name,
      nameEn: NAME_EN[f.slug] ?? null,
      nameNormalized: normalizeArabic(f.name),
      type: f.type,
      cityId: city.id,
      address: f.address,
      lat: f.lat,
      lng: f.lng,
      phones: f.phones,
      whatsapp: f.phones.find((p) => p.startsWith("09")) ?? null,
      email: null,
      description: f.description ?? null,
      coverImage: null,
      logo: null,
      is24_7: f.hours === "h24",
      status: f.status ?? "active",
      // تُحدَّث من الترخيص: مقبول = مرخّصة
      isVerified: (f.status ?? "active") === "active",
      isFeatured: f.featured ?? false,
      createdAt: iso(-200),
      updatedAt: iso(-(f.updatedDaysAgo ?? 3)),
    });
    hours.set(id, t.map((p) => ({ ...p })));
    for (const s of f.services) facilityServices.push({ facilityId: id, serviceId: `svc-${s}` });

    if (f.plan) {
      const planId = f.plan === "premium" ? "plan-premium" : "plan-basic";
      const [startsAt, endsAt] =
        f.plan === "expiring" ? [iso(-25), iso(5)] : f.plan === "expired" ? [iso(-40), iso(-10)] : [iso(-60), iso(305)];
      subscriptions.push({
        id: `sub-${f.slug}`,
        facilityId: id,
        planId,
        startsAt,
        endsAt,
        status: f.plan === "expired" ? "expired" : "active",
        paymentMethod: "manual",
        paymentRef: null,
        notes: null,
        createdAt: startsAt,
      });
    }
  }

  const today = tripoliDate(now);
  return {
    licenses: buildLicenses(facilities, now),
    facilities,
    hours,
    facilityServices,
    subscriptions,
    ...buildDoctors(now, today),
    duties: buildDuties(facilities, today),
    reports: buildReports(now),
    ...buildUsers(),
  };
}

/* ===== الأطباء ===== */

const DOCTOR_NAME_EN: Record<string, string> = {
  "أحمد الفيتوري": "Ahmed Al-Fitouri",
  "فاطمة بن عمران": "Fatima Ben Omran",
  "سالم الورفلي": "Salem Al-Warfalli",
  "مريم الزنتاني": "Maryam Al-Zintani",
  "خالد الشريف": "Khaled Al-Sharif",
  "عائشة المصراتي": "Aisha Al-Misrati",
  "محمد القماطي": "Mohamed Al-Gamati",
  "هدى العبيدي": "Huda Al-Obeidi",
  "يوسف التاجوري": "Yousef Al-Tajouri",
  "نور الهدى الككلي": "Nour Al-Huda Al-Kikli",
  "عبد الرحمن السويحلي": "Abdulrahman Al-Swehli",
  "سعاد الهوني": "Suad Al-Houni",
  "علي بالحاج": "Ali Belhaj",
  "إبراهيم المغربي": "Ibrahim Al-Maghrebi",
  "زينب الفاخري": "Zainab Al-Fakhri",
  "مصطفى الغرياني": "Mustafa Al-Gharyani",
  "سامي بن عيسى": "Sami Ben Aissa",
  "منى عبد الرحيم": "Mona Abdelrahim",
  "كريم الحداد": "Karim Al-Haddad",
  "رانيا الجزيري": "Rania Al-Jaziri",
};

type Slot = [DayOfWeek[], string, string];
type SeedDoctor = {
  name: string;
  specialty: string;
  title: string | null;
  bio?: string;
  /** أول منشأة هي المالكة لملف الدكتور */
  places: [facilitySlug: string, schedule: Slot[]][];
};

const seedDoctors: SeedDoctor[] = [
  {
    name: "أحمد الفيتوري",
    specialty: "internal",
    title: "استشاري",
    bio: "استشاري أمراض الباطنة والسكري، بخبرة تزيد على عشرين عاماً.",
    places: [["al-noor-hospital", [[[0, 2, 4], "09:00", "14:00"]]]],
  },
  { name: "فاطمة بن عمران", specialty: "obgyn", title: "أخصائية", places: [["al-noor-hospital", [[[1, 3], "10:00", "15:00"]]]] },
  { name: "سالم الورفلي", specialty: "general-surgery", title: "استشاري", places: [["al-noor-hospital", [[[0, 1, 2, 3], "08:00", "13:00"]]]] },
  {
    name: "مريم الزنتاني",
    specialty: "pediatrics",
    title: "أخصائية",
    bio: "أخصائية في طب الأطفال وحديثي الولادة.",
    // تعمل في مكانين
    places: [
      ["al-noor-hospital", [[[0, 2, 4], "16:00", "20:00"]]],
      ["al-andalus-clinic", [[[1, 3], "17:00", "21:00"]]],
    ],
  },
  {
    name: "خالد الشريف",
    specialty: "cardiology",
    title: "استشاري",
    bio: "استشاري أمراض القلب والقسطرة القلبية.",
    // يعمل في ثلاثة أماكن
    places: [
      ["al-noor-hospital", [[[1, 4], "17:00", "21:00"]]],
      ["al-shifa-clinic", [[[0], "16:00", "20:00"]]],
      ["al-amal-specialized-hospital", [[[2], "10:00", "13:00"]]],
    ],
  },
  { name: "عائشة المصراتي", specialty: "dermatology", title: "أخصائية", places: [["al-shifa-clinic", [[[0, 2], "16:00", "20:00"]]]] },
  { name: "محمد القماطي", specialty: "internal", title: "أخصائي", places: [["al-shifa-clinic", [[[0, 1, 2, 3, 4, 5], "09:00", "13:00"]]]] },
  { name: "هدى العبيدي", specialty: "obgyn", title: "استشارية", places: [["al-shifa-clinic", [[[1, 3, 5], "16:00", "21:00"]]]] },
  { name: "يوسف التاجوري", specialty: "ent", title: "أخصائي", places: [["al-shifa-clinic", [[[2, 4], "17:00", "21:00"]]]] },
  { name: "نور الهدى الككلي", specialty: "pediatrics", title: "أخصائية", places: [["al-andalus-clinic", [[[0, 2, 4, 5], "15:00", "22:00"]]]] },
  {
    name: "عبد الرحمن السويحلي",
    specialty: "orthopedics",
    title: "استشاري",
    places: [
      ["al-amal-specialized-hospital", [[[0, 2, 4], "10:00", "14:00"]]],
      ["physio-center-hay-alandalus", [[[1], "16:00", "19:00"]]],
    ],
  },
  { name: "سعاد الهوني", specialty: "cardiology", title: "استشارية", places: [["al-amal-specialized-hospital", [[[1, 3], "09:00", "13:00"]]]] },
  { name: "علي بالحاج", specialty: "neurology", title: "أخصائي", places: [["al-amal-specialized-hospital", [[[5], "16:00", "20:00"]]]] },
  { name: "إبراهيم المغربي", specialty: "internal", title: "استشاري", places: [["benghazi-medical-center", [[[0, 1, 2], "09:00", "14:00"]]]] },
  { name: "زينب الفاخري", specialty: "pediatrics", title: "أخصائية", places: [["benghazi-medical-center", [[[3, 4, 5], "09:00", "14:00"]]]] },
  { name: "مصطفى الغرياني", specialty: "urology", title: "استشاري", places: [["kidney-center-tripoli", [[[0, 2, 4], "08:00", "12:00"]]]] },
];

/** أطباء زائرون: start = بعد كم يوم من اليوم، days = مدة الزيارة */
const seedVisits: { name: string; specialty: string; title: string; from: string; facility: string; start: number; days: number; note: string }[] = [
  { name: "سامي بن عيسى", specialty: "ophthalmology", title: "استشاري", from: "تونس", facility: "al-shifa-clinic", start: 3, days: 4, note: "عمليات المياه البيضاء وتصحيح النظر بالليزك. الحجز عبر الهاتف." },
  { name: "منى عبد الرحيم", specialty: "dermatology", title: "استشارية", from: "مصر", facility: "benghazi-medical-center", start: -1, days: 4, note: "أمراض جلدية وتجميل." },
  { name: "كريم الحداد", specialty: "neurology", title: "استشاري", from: "الأردن", facility: "al-amal-specialized-hospital", start: 9, days: 3, note: "جراحة العمود الفقري، ويستقبل الحالات المحوّلة." },
  { name: "رانيا الجزيري", specialty: "pediatrics", title: "استشارية", from: "تونس", facility: "misrata-general-hospital", start: 1, days: 5, note: "أمراض قلب الأطفال وتخطيط صدى القلب." },
];

function buildDoctors(now: Date, today: string) {
  const at = now.toISOString();
  const doctors: Doctor[] = [];
  const affiliations: DoctorAffiliation[] = [];
  const doctorSchedules: DoctorSchedule[] = [];
  const visits: DoctorVisit[] = [];
  const usedSlugs = new Set<string>();

  const addDoctor = (name: string, specialty: string, title: string | null, owner: string, bio?: string) => {
    let slug = slugify(name);
    for (let i = 2; usedSlugs.has(slug); i++) slug = `${slugify(name)}-${i}`;
    usedSlugs.add(slug);
    const id = `doc-${slug}`;
    doctors.push({
      id,
      slug,
      fullName: name,
      fullNameEn: DOCTOR_NAME_EN[name] ?? null,
      fullNameNormalized: normalizeArabic(name),
      specialtyId: `spec-${specialty}`,
      title,
      photo: null,
      bio: bio ?? null,
      ownerFacilityId: `fac-${owner}`,
      createdAt: at,
      updatedAt: at,
    });
    return id;
  };

  for (const d of seedDoctors) {
    const id = addDoctor(d.name, d.specialty, d.title, d.places[0][0], d.bio);
    for (const [facilitySlug, schedule] of d.places) {
      const facilityId = `fac-${facilitySlug}`;
      affiliations.push({ doctorId: id, facilityId, isActive: true });
      for (const [days, startsAt, endsAt] of schedule) {
        for (const day of days) {
          doctorSchedules.push({ id: `${id}-${facilitySlug}-${day}-${startsAt}`, doctorId: id, facilityId, day, startsAt, endsAt, note: null });
        }
      }
    }
  }

  seedVisits.forEach((v, i) => {
    const id = addDoctor(v.name, v.specialty, v.title, v.facility);
    visits.push({
      id: `visit-${i + 1}`,
      doctorId: id,
      facilityId: `fac-${v.facility}`,
      startsOn: addDays(today, v.start),
      endsOn: addDays(today, v.start + v.days - 1),
      visitingFrom: v.from,
      note: v.note,
      createdAt: at,
    });
  });

  return { doctors, affiliations, doctorSchedules, visits };
}

/* ===== مناوبات الصيدليات ===== */

/** كل ليلة صيدليتان مناوبتان في كل مدينة (8 م – 8 ص)، من أمس حتى أسبوعين قادمين */
function buildDuties(facilities: Facility[], today: string): PharmacyDuty[] {
  const duties: PharmacyDuty[] = [];
  const byCity = new Map<string, Facility[]>();
  for (const f of facilities) {
    if (f.type !== "pharmacy" || f.is24_7) continue;
    byCity.set(f.cityId, [...(byCity.get(f.cityId) ?? []), f]);
  }
  for (const list of byCity.values()) {
    const perNight = Math.min(2, list.length);
    for (let d = -1; d < 14; d++) {
      const date = addDays(today, d);
      for (let k = 0; k < perNight; k++) {
        const f = list[((d + 1) * perNight + k) % list.length];
        duties.push({
          id: `duty-${f.slug}-${date}`,
          facilityId: f.id,
          startsAt: tripoliIso(date, "20:00"),
          endsAt: tripoliIso(addDays(date, 1), "08:00"),
        });
      }
    }
  }
  return duties;
}

/* ===== بلاغات أولية ===== */

function buildReports(now: Date): FacilityReport[] {
  const ago = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();
  return [
    {
      id: "rep-1",
      facilityId: "fac-al-noor-hospital",
      kind: "phone_unreachable",
      count: 4,
      notes: ["الرقم الأرضي لا يرد منذ يومين.", "اتصلت ثلاث مرات صباحاً دون رد."],
      status: "open",
      createdAt: ago(48),
      lastReportedAt: ago(20),
      resolvedAt: null,
    },
    { id: "rep-2", facilityId: "fac-al-yasmin-pharmacy", kind: "wrong_hours", count: 1, notes: ["تُغلق في العاشرة مساءً وليس في الحادية عشرة."], status: "open", createdAt: ago(50), lastReportedAt: ago(50), resolvedAt: null },
    { id: "rep-3", facilityId: "fac-janzour-lab", kind: "closed_permanently", count: 2, notes: [], status: "open", createdAt: ago(30), lastReportedAt: ago(5), resolvedAt: null },
  ];
}

/* ===== الحسابات ===== */

/**
 * حساب لكل نوع مستخدم في النظام (موثّقة في README).
 * تُنشأ أول مرة فقط؛ غيّر كلمات المرور قبل النشر الفعلي.
 */
export const ACCOUNTS: {
  userId: string;
  email: string;
  password: string;
  fullName: string;
  isSuperAdmin: boolean;
  facility: string | null;
  role: "owner" | "editor";
}[] = [
  { userId: "user-admin", email: "admin@dalilak.ly", password: "Admin@Dalilak2026", fullName: "مدير المنصة", isSuperAdmin: true, facility: null, role: "owner" },
  { userId: "user-noor", email: "noor.hospital@dalilak.ly", password: "Noor@Hospital2026", fullName: "مدير مستشفى النور", isSuperAdmin: false, facility: "al-noor-hospital", role: "owner" },
  { userId: "user-noor-staff", email: "noor.staff@dalilak.ly", password: "NoorStaff@2026", fullName: "موظف مستشفى النور", isSuperAdmin: false, facility: "al-noor-hospital", role: "editor" },
  { userId: "user-andalus", email: "andalus.clinic@dalilak.ly", password: "Andalus@Clinic2026", fullName: "مدير عيادة الأندلس", isSuperAdmin: false, facility: "al-andalus-clinic", role: "owner" },
  { userId: "user-asnan", email: "dental.clinic@dalilak.ly", password: "Dental@Clinic2026", fullName: "مدير دار الأسنان", isSuperAdmin: false, facility: "dar-al-asnan", role: "owner" },
  { userId: "user-yaqeen", email: "yaqeen.lab@dalilak.ly", password: "Yaqeen@Lab2026", fullName: "مدير مختبر اليقين", isSuperAdmin: false, facility: "al-yaqeen-lab", role: "owner" },
  { userId: "user-pharmacy", email: "shifa.pharmacy@dalilak.ly", password: "Shifa@Pharmacy2026", fullName: "مدير صيدلية الشفاء", isSuperAdmin: false, facility: "al-shifa-pharmacy", role: "owner" },
  { userId: "user-kidney", email: "kidney.center@dalilak.ly", password: "Kidney@Center2026", fullName: "مدير مركز الكلى", isSuperAdmin: false, facility: "kidney-center-tripoli", role: "owner" },
  { userId: "user-najda", email: "najda.ambulance@dalilak.ly", password: "Najda@Ambulance2026", fullName: "مدير النجدة للإسعاف", isSuperAdmin: false, facility: "al-najda-ambulance", role: "owner" },
];

function buildUsers(): {
  profiles: Profile[];
  members: FacilityMember[];
} {
  return {
    profiles: ACCOUNTS.map((u) => ({
      userId: u.userId,
      email: u.email,
      fullName: u.fullName,
      phone: null,
      isSuperAdmin: u.isSuperAdmin,
    })),
    members: ACCOUNTS.flatMap((u) =>
      u.facility ? [{ facilityId: `fac-${u.facility}`, userId: u.userId, role: u.role }] : [],
    ),
  };
}

/* ===== التراخيص ===== */

/** أيام صلاحية مختلفة لبعض المنشآت (لعرض تنبيه قرب الانتهاء) */
const LICENSE_DAYS_LEFT: Record<string, number> = { "al-yaqeen-lab": 20 };

/** صورة ترخيص مولّدة (SVG) للبيانات الأولية فقط — الرفع الحقيقي يقبل صوراً و PDF */
function licenseSvg(name: string, number: string, authority: string, expiresOn: string): string {
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560" direction="rtl">
<rect width="800" height="560" fill="#fbfaf6"/><rect x="18" y="18" width="764" height="524" fill="none" stroke="#1d4ed8" stroke-width="4"/>
<rect x="30" y="30" width="740" height="500" fill="none" stroke="#93c5fd" stroke-width="1.5"/>
<text x="400" y="100" text-anchor="middle" font-family="Tahoma" font-size="22" fill="#334155">${esc(authority)}</text>
<text x="400" y="170" text-anchor="middle" font-family="Tahoma" font-size="40" font-weight="bold" fill="#0b1220">ترخيص مزاولة نشاط صحي</text>
<text x="400" y="260" text-anchor="middle" font-family="Tahoma" font-size="30" fill="#0b1220">${esc(name)}</text>
<text x="400" y="340" text-anchor="middle" font-family="Tahoma" font-size="24" fill="#334155">رقم الترخيص: ${esc(number)}</text>
<text x="400" y="390" text-anchor="middle" font-family="Tahoma" font-size="24" fill="#334155">ينتهي في: ${esc(expiresOn)}</text>
<circle cx="640" cy="450" r="52" fill="none" stroke="#1d4ed8" stroke-width="3" opacity="0.6"/>
<text x="640" y="458" text-anchor="middle" font-family="Tahoma" font-size="18" fill="#1d4ed8" opacity="0.8">ختم</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * تراخيص المنشآت الأولية: مقبولة للمفعّلة، وقيد المراجعة لغير المفعّلة.
 * تُستخدم أيضاً عند ترقية ملف بيانات قديم (لا تُنشئ شيئاً للمنشآت التي سجّلها المستخدمون).
 */
export function buildLicenses(facilities: Facility[], now: Date): FacilityLicense[] {
  const seeded = new Map(seedFacilities.map((f, i) => [f.slug, i]));
  const day = (offset: number) => tripoliDate(new Date(now.getTime() + offset * 86_400_000));
  return facilities.flatMap((f) => {
    const index = seeded.get(f.slug);
    if (index === undefined) return [];
    const prefix = f.type === "pharmacy" ? "PH" : f.type === "lab" ? "LB" : "HF";
    const number = `${prefix}-2025-${String(index + 101).padStart(4, "0")}`;
    const authority = f.type === "pharmacy" ? "وزارة الصحة — إدارة الصيدلة" : "وزارة الصحة — إدارة المؤسسات الصحية";
    const expiresOn = day(LICENSE_DAYS_LEFT[f.slug] ?? 240 + index * 9);
    const pending = f.status === "pending";
    return [
      {
        id: `lic-${f.slug}`,
        facilityId: f.id,
        number,
        authority,
        expiresOn,
        file: licenseSvg(f.name, number, authority, expiresOn),
        status: pending ? "pending" : "approved",
        rejectionReason: null,
        submittedAt: new Date(now.getTime() - (pending ? 2 : 190) * 86_400_000).toISOString(),
        reviewedAt: pending ? null : new Date(now.getTime() - 185 * 86_400_000).toISOString(),
      } satisfies FacilityLicense,
    ];
  });
}

/** بيانات الدفع فارغة حتى يدخلها مدير المنصة من «بيانات الدفع» */
export function emptyPaymentSettings(): PaymentSettings {
  return { bankName: "", accountHolder: "", accountNumber: "", iban: null, instructions: null, updatedAt: null };
}
