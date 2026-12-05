import { prisma } from "./db";
import { hashPassword } from "./auth";

const DEFAULT_SETTINGS: Record<string, string> = {
  shopNameBn: "দোকানদার ভাণ্ডার",
  shopNameEn: "Dokandar Bhandar",
  address: "",
  phone: "",
  gstin: "",
  upiId: "",
  footerNoteBn: "ধন্যবাদ! আবার আসবেন",
  footerNoteEn: "Thank you! Please visit again",
  passwordHash: "", // filled below
  priceIncludesGst: "0",
};

const SAMPLE_PRODUCTS = [
  { nameBn: "চা (কাপ)", nameEn: "Tea (cup)", unit: "pcs", price: 10, gstRate: 5, stock: 200, stockAlert: 20 },
  { nameBn: "কফি", nameEn: "Coffee", unit: "pcs", price: 20, gstRate: 5, stock: 100, stockAlert: 10 },
  { nameBn: "বিস্কুট", nameEn: "Biscuit", unit: "pkt", price: 15, gstRate: 18, stock: 50, stockAlert: 10 },
  { nameBn: "চিনি", nameEn: "Sugar", unit: "kg", price: 45, gstRate: 5, stock: 30, stockAlert: 5 },
  { nameBn: "চাল", nameEn: "Rice", unit: "kg", price: 55, gstRate: 5, stock: 100, stockAlert: 10 },
  { nameBn: "সাবান", nameEn: "Soap", unit: "pcs", price: 30, gstRate: 18, stock: 40, stockAlert: 8 },
];

let seeded = false;

/** Idempotent seed: default settings + sample products on first run */
export async function ensureSeed(): Promise<void> {
  if (seeded) return;
  try {
    const existing = await prisma.setting.findMany();
    const map = new Map(existing.map((s) => [s.key, s.value]));
    const defaults = { ...DEFAULT_SETTINGS };
    if (!map.has("passwordHash")) {
      defaults.passwordHash = hashPassword("bhandar123");
    }
    for (const [key, value] of Object.entries(defaults)) {
      if (!map.has(key)) {
        await prisma.setting.create({ data: { key, value } });
      }
    }
    const count = await prisma.product.count();
    if (count === 0) {
      await prisma.product.createMany({ data: SAMPLE_PRODUCTS });
    }
    seeded = true;
  } catch (e) {
    console.error("seed error", e);
  }
}

/** Read all settings as a plain object (secret hashes excluded unless raw) */
export async function getSettings(raw = false): Promise<Record<string, string>> {
  await ensureSeed();
  const rows = await prisma.setting.findMany();
  const out: Record<string, string> = {};
  for (const r of rows) {
    if (!raw && (r.key === "passwordHash" || r.key === "pinHash")) continue;
    out[r.key] = r.value;
  }
  return out;
}

const SETTING_KEYS = new Set(Object.keys(DEFAULT_SETTINGS));

/** Whitelisted settings upsert */
export async function saveSettings(patch: Record<string, unknown>): Promise<void> {
  for (const [key, value] of Object.entries(patch)) {
    if (!SETTING_KEYS.has(key) || key === "passwordHash" || key === "pinHash") continue;
    await prisma.setting.upsert({
      where: { key },
      update: { value: String(value ?? "") },
      create: { key, value: String(value ?? "") },
    });
  }
}
