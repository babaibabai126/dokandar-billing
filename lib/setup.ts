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
  { nameBn: "চা (কাপ)", nameEn: "Tea (cup)", unit: "pcs", price: 10, gstRate: 5, stock: 200, stockAlert: 20, image: "" },
  { nameBn: "কফি", nameEn: "Coffee", unit: "pcs", price: 20, gstRate: 5, stock: 100, stockAlert: 10, image: "" },
  { nameBn: "বিস্কুট", nameEn: "Biscuit", unit: "pkt", price: 15, gstRate: 18, stock: 50, stockAlert: 10, image: "" },
  { nameBn: "চিনি", nameEn: "Sugar", unit: "kg", price: 45, gstRate: 5, stock: 30, stockAlert: 5, image: "" },
  { nameBn: "চাল", nameEn: "Rice", unit: "kg", price: 55, gstRate: 5, stock: 100, stockAlert: 10, image: "" },
  { nameBn: "সাবান", nameEn: "Soap", unit: "pcs", price: 30, gstRate: 18, stock: 40, stockAlert: 8, image: "" },
];

/** Puja / festival stock (v2 catalog) — with product images */
const PUJA_PRODUCTS = [
  { nameBn: "ধূপকাঠি", nameEn: "Agarbatti (Incense)", unit: "pkt", price: 20, gstRate: 0, stock: 120, stockAlert: 20, image: "/products/agarbatti.jpg" },
  { nameBn: "মমবাতি", nameEn: "Candle", unit: "pcs", price: 10, gstRate: 0, stock: 80, stockAlert: 15, image: "/products/mom_bati.jpg" },
  { nameBn: "মাটির প্রদীপ", nameEn: "Clay Diya", unit: "pcs", price: 5, gstRate: 0, stock: 150, stockAlert: 25, image: "/products/matir_prodeep.jpg" },
  { nameBn: "ফুলের মালা", nameEn: "Flower Garland", unit: "pcs", price: 50, gstRate: 0, stock: 25, stockAlert: 10, image: "/products/fulmala.jpg" },
  { nameBn: "ধুনা", nameEn: "Dhoop", unit: "pkt", price: 30, gstRate: 0, stock: 60, stockAlert: 10, image: "/products/dhuna.jpg" },
  { nameBn: "চন্দন", nameEn: "Sandalwood Paste", unit: "pcs", price: 40, gstRate: 0, stock: 30, stockAlert: 8, image: "/products/chandan.jpg" },
  { nameBn: "সিঁদুর", nameEn: "Sindoor", unit: "pcs", price: 15, gstRate: 0, stock: 40, stockAlert: 10, image: "/products/sindoor.jpg" },
  { nameBn: "নারকেল", nameEn: "Coconut", unit: "pcs", price: 25, gstRate: 0, stock: 60, stockAlert: 10, image: "/products/narkel.jpg" },
  { nameBn: "বেলপাতা", nameEn: "Bel Patra", unit: "pcs", price: 5, gstRate: 0, stock: 100, stockAlert: 20, image: "/products/bel_pata.jpg" },
  { nameBn: "পান-সুপারি", nameEn: "Pan Supari", unit: "pkt", price: 20, gstRate: 0, stock: 50, stockAlert: 10, image: "/products/pan_supari.jpg" },
  { nameBn: "পূজার ঘি", nameEn: "Puja Ghee", unit: "pcs", price: 80, gstRate: 5, stock: 20, stockAlert: 5, image: "/products/ghee.jpg" },
  { nameBn: "লড্ডু (প্রসাদ)", nameEn: "Laddu (Prasad)", unit: "pcs", price: 20, gstRate: 5, stock: 40, stockAlert: 10, image: "/products/laddu.jpg" },
  { nameBn: "পূজার থালা সেট", nameEn: "Puja Thali Set", unit: "set", price: 150, gstRate: 5, stock: 10, stockAlert: 3, image: "/products/puja_thali.jpg" },
  { nameBn: "পিতলের কলস", nameEn: "Brass Kalash", unit: "pcs", price: 120, gstRate: 5, stock: 4, stockAlert: 5, image: "/products/kalash.jpg" },
  { nameBn: "লাল পূজার কাপড়", nameEn: "Red Puja Cloth", unit: "pcs", price: 60, gstRate: 5, stock: 15, stockAlert: 5, image: "/products/lal_kapor.jpg" },
];

const CATALOG_VERSION = "2";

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
    // catalog v2: add puja items that are missing (works on existing DBs too)
    if ((map.get("catalogVersion") ?? "1") !== CATALOG_VERSION) {
      const existingProducts = await prisma.product.findMany({ select: { nameEn: true } });
      const have = new Set(existingProducts.map((p) => p.nameEn));
      const missing = PUJA_PRODUCTS.filter((p) => !have.has(p.nameEn));
      if (missing.length) {
        await prisma.product.createMany({ data: missing });
      }
      await prisma.setting.upsert({
        where: { key: "catalogVersion" },
        update: { value: CATALOG_VERSION },
        create: { key: "catalogVersion", value: CATALOG_VERSION },
      });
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
