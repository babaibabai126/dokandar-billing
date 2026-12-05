import type { Lang } from "./i18n";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

/** Convert ASCII digits to Bangla digits */
export function toBn(v: string | number): string {
  return String(v).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

/** Format number with Bangla digits when needed */
export function num(v: string | number, lang: Lang): string {
  return lang === "bn" ? toBn(v) : String(v);
}

/** Money: ₹ + 2 decimals, Bangla digits when bn */
export function money(v: number, lang: Lang): string {
  const s = (Math.round((v + Number.EPSILON) * 100) / 100).toFixed(2);
  return "₹" + num(s, lang);
}

/** Round to 2 decimals */
export function r2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

/** Date+time: DD/MM/YYYY HH:MM */
export function fmtDateTime(iso: string | Date, lang: Lang): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  const s = `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(
    d.getHours()
  )}:${p(d.getMinutes())}`;
  return num(s, lang);
}

/** Today: DD/MM/YYYY */
export function fmtDate(iso: string | Date, lang: Lang): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return num(`${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`, lang);
}

export const UNITS = [
  { key: "pcs", bn: "পিস", en: "Pcs" },
  { key: "kg", bn: "কেজি", en: "Kg" },
  { key: "g", bn: "গ্রাম", en: "Gram" },
  { key: "l", bn: "লিটার", en: "Litre" },
  { key: "ml", bn: "মিলি", en: "ML" },
  { key: "pkt", bn: "প্যাকেট", en: "Packet" },
  { key: "dzn", bn: "ডজন", en: "Dozen" },
  { key: "box", bn: "বাক্স", en: "Box" },
  { key: "m", bn: "মিটার", en: "Meter" },
];

export function unitLabel(key: string, lang: Lang): string {
  const u = UNITS.find((x) => x.key === key);
  if (!u) return key;
  return lang === "bn" ? u.bn : u.en;
}

export const GST_RATES = [0, 0.25, 1, 1.5, 3, 5, 6, 12, 18, 28];

export const PAYMENTS = [
  { key: "cash", bn: "নগদ", en: "Cash" },
  { key: "upi", bn: "ইউপিআই", en: "UPI" },
  { key: "card", bn: "কার্ড", en: "Card" },
  { key: "bank", bn: "ব্যাংক", en: "Bank" },
  { key: "due", bn: "বাকি", en: "Due" },
] as const;

export function paymentLabel(key: string, lang: Lang): string {
  const p = PAYMENTS.find((x) => x.key === key);
  return p ? (lang === "bn" ? p.bn : p.en) : key;
}

export function stockState(stock: number, alert: number): "in" | "low" | "out" {
  if (stock <= 0) return "out";
  if (stock <= alert) return "low";
  return "in";
}
