// أرقام الطوارئ الوطنية.
// ⚠️ غير معتمدة رسمياً: المصادر المتاحة متضاربة (1515 هو الأكثر تكراراً، و193 مذكور للإسعاف).
// يجب التأكد منها لدى جهة رسمية ليبية قبل الإطلاق، ثم تغيير VERIFIED إلى true.
// النصوص في القاموس: emergencyPage.{general,generalDesc,ambulance,ambulanceDesc}

export const EMERGENCY_NUMBERS_VERIFIED = false;

export type EmergencyNumber = { number: string; key: "general" | "ambulance" };

export const EMERGENCY_NUMBERS: EmergencyNumber[] = [
  { number: "1515", key: "general" },
  { number: "193", key: "ambulance" },
];
