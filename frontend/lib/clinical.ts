export type TriageLevel =
  | "immediate"
  | "emergency"
  | "urgent"
  | "semi_urgent"
  | "non_urgent";

export type ConsultationStatus = "PENDING" | "COMPLETED" | "CANCELLED";

export interface TriageMeta {
  level: TriageLevel;
  label: string;
  shortLabel: string;
  esiCode: string;
  description: string;
  badgeClass: string;
  bannerClass: string;
  dotClass: string;
}

export const TRIAGE_META: Record<TriageLevel, TriageMeta> = {
  immediate: {
    level: "immediate",
    label: "Immediate Resuscitation",
    shortLabel: "Immediate",
    esiCode: "ESI-1",
    description: "Life-threatening presentation requiring immediate intervention.",
    badgeClass:
      "bg-red-500/12 text-red-700 border-red-500/25 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30",
    bannerClass:
      "border-red-500/30 bg-red-500/[0.06] dark:bg-red-500/[0.09] text-red-900 dark:text-red-100",
    dotClass: "bg-red-500",
  },
  emergency: {
    level: "emergency",
    label: "Emergency Evaluation",
    shortLabel: "Emergency",
    esiCode: "ESI-2",
    description: "High-risk clinical presentation; evaluate promptly without delay.",
    badgeClass:
      "bg-orange-500/12 text-orange-700 border-orange-500/25 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30",
    bannerClass:
      "border-orange-500/30 bg-orange-500/[0.06] dark:bg-orange-500/[0.09] text-orange-950 dark:text-orange-100",
    dotClass: "bg-orange-500",
  },
  urgent: {
    level: "urgent",
    label: "Urgent Assessment",
    shortLabel: "Urgent",
    esiCode: "ESI-3",
    description: "Clinically significant symptoms requiring timely medical workup.",
    badgeClass:
      "bg-amber-500/12 text-amber-800 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
    bannerClass:
      "border-amber-500/30 bg-amber-500/[0.06] dark:bg-amber-500/[0.09] text-amber-950 dark:text-amber-100",
    dotClass: "bg-amber-500",
  },
  semi_urgent: {
    level: "semi_urgent",
    label: "Semi-Urgent Care",
    shortLabel: "Semi-Urgent",
    esiCode: "ESI-4",
    description: "Stable presentation appropriate for scheduled outpatient review.",
    badgeClass:
      "bg-sky-500/12 text-sky-700 border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
    bannerClass:
      "border-sky-500/30 bg-sky-500/[0.06] dark:bg-sky-500/[0.09] text-sky-950 dark:text-sky-100",
    dotClass: "bg-sky-500",
  },
  non_urgent: {
    level: "non_urgent",
    label: "Non-Urgent / Routine",
    shortLabel: "Non-Urgent",
    esiCode: "ESI-5",
    description: "Low-acuity symptoms suitable for routine follow-up and self-care.",
    badgeClass:
      "bg-emerald-500/12 text-emerald-700 border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    bannerClass:
      "border-emerald-500/30 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.09] text-emerald-950 dark:text-emerald-100",
    dotClass: "bg-emerald-500",
  },
};

export const STATUS_META: Record<
  ConsultationStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  COMPLETED: {
    label: "Completed",
    badgeClass:
      "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/25",
    dotClass: "bg-emerald-500",
  },
  PENDING: {
    label: "Pending",
    badgeClass:
      "bg-amber-500/10 text-amber-800 border-amber-500/20 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/25",
    dotClass: "bg-amber-500",
  },
  CANCELLED: {
    label: "Cancelled",
    badgeClass:
      "bg-zinc-500/10 text-zinc-600 border-zinc-500/20 dark:bg-zinc-500/15 dark:text-zinc-400 dark:border-zinc-500/25",
    dotClass: "bg-zinc-400",
  },
};

const BLOOD_TYPE_MAP: Record<string, string> = {
  A_POSITIVE: "A+",
  A_NEGATIVE: "A−",
  B_POSITIVE: "B+",
  B_NEGATIVE: "B−",
  AB_POSITIVE: "AB+",
  AB_NEGATIVE: "AB−",
  O_POSITIVE: "O+",
  O_NEGATIVE: "O−",
  UNKNOWN: "Unknown",
};

export function formatBloodType(bloodType?: string | null): string {
  if (!bloodType) return "Unknown";
  return BLOOD_TYPE_MAP[bloodType] ?? bloodType.replace(/_/g, " ");
}

export function formatGender(gender?: string | null): string {
  if (!gender) return "—";
  return gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase();
}

export function formatSymptomName(symptom: string): string {
  return symptom
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getInitials(name?: string | null): string {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export type SymptomCategory =
  | "All"
  | "General"
  | "Respiratory"
  | "Cardiovascular"
  | "Gastrointestinal"
  | "Neurological"
  | "Dermatological"
  | "Musculoskeletal";

export const SYMPTOM_CATEGORIES: SymptomCategory[] = [
  "All",
  "General",
  "Respiratory",
  "Cardiovascular",
  "Gastrointestinal",
  "Neurological",
  "Dermatological",
  "Musculoskeletal",
];

export function categorizeSymptom(rawName: string): Exclude<SymptomCategory, "All"> {
  const s = rawName.toLowerCase();

  if (
    /(cough|breath|phlegm|sputum|throat|sinus|nose|sneez|congestion|bronch|chest_tight|wheez)/.test(
      s,
    )
  ) {
    return "Respiratory";
  }
  if (
    /(chest_pain|heart|palpitation|pulse|blood_pressure|swollen_legs|varicose|bruis|vein)/.test(
      s,
    )
  ) {
    return "Cardiovascular";
  }
  if (
    /(stomach|abdom|belly|nausea|vomit|diarr|constipat|acidity|indigestion|ulcer|appetite|stool|rectal|anus|liver|jaundice|yellowish|gas|bowel)/.test(
      s,
    )
  ) {
    return "Gastrointestinal";
  }
  if (
    /(headache|dizz|vertigo|balance|unsteadiness|slurred|coma|sensorium|concentrat|anxiety|depress|irritab|mood|seizure|vision|blur|eye|migraine|neck_stiff|weakness_of_one_body|smell)/.test(
      s,
    )
  ) {
    return "Neurological";
  }
  if (
    /(skin|rash|itch|eruption|blister|pimple|acne|scur|nail|pus|red_spots|blackhead|peel|dischromic|yellow_crust|nodal|patch|scar)/.test(
      s,
    )
  ) {
    return "Dermatological";
  }
  if (
    /(joint|muscle|back_pain|neck_pain|knee|hip|stiff|cramp|walk|movement|limb|swelling_joints|painful_walking)/.test(
      s,
    )
  ) {
    return "Musculoskeletal";
  }
  return "General";
}
