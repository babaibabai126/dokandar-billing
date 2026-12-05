"use client";

import { useEffect, useMemo, useState } from "react";
import { useLang } from "@/components/LangProvider";
import { Icon, ICONS } from "@/components/icons";
import { GST_RATES, UNITS, money, num, stockState } from "@/lib/utils";

type Product = {
  id: number;
  nameBn: string;
  nameEn: string;
  unit: string;
  price: number;
  gstRate: number;
  stock: number;
  stockAlert: number;
};

type Form = Omit<Product, "id"> & { id?: number };

const emptyForm: Form = {
  nameBn: "",
  nameEn: "",
  unit: "pcs",
  price: 0,
  gstRate: 5,
  stock: 0,
  stockAlert: 5,
};

export default function InventoryPage() {
  const { lang, t } = useLang();
  const [items, setItems] = useState<Product[]>([]);
  const [q, setQ] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = () =>
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => d.ok && setItems(d.items))
      .catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter(
      (p) => p.nameBn.toLowerCase().includes(s) || (p.nameEn || "").toLowerCase().includes(s)
    );
  }, [items, q]);

  const openAdd = () => setForm({ ...emptyForm });
  const openEdit = (p: Product) => setForm({ ...p });

  const submit = async () => {
    if (!form) return;
    if (!form.nameBn.trim() && !form.nameEn.trim()) {
      setMsg(t("nameRequired"));
      return;
    }
    if (!isFinite(form.price) || form.price < 0) {
      setMsg(t("priceInvalid"));
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      const url = form.id ? `/api/products/${form.id}` : "/api/products";
      const res = await fetch(url, {
        method: form.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (d.ok) {
        setForm(null);
        setMsg(t("saved"));
        load();
      } else {
        setMsg(t("errorGeneric"));
      }
    } catch {
      setMsg(t("errorGeneric"));
    } finally {
      setBusy(false);
    }
  };

  const del = async (p: Product) => {
    if (!window.confirm(t("deleteProductConfirm"))) return;
    await fetch(`/api/products/${p.id}`, { method: "DELETE" }).catch(() => {});
    setMsg(t("deleted"));
    load();
  };

  const badge = (p: Product) => {
    const st = stockState(p.stock, p.stockAlert);
    const label = st === "out" ? t("outOfStock") : st === "low" ? t("lowStock") : t("inStock");
    const cls =
      st === "out"
        ? "bg-rose-50 text-rose-600"
        : st === "low"
        ? "bg-amber-50 text-amber-600"
        : "bg-teal-50 text-teal-600";
    return <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${cls}`}>{label}</span>;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <Icon d={ICONS.search} size={18} />
          </span>
          <input className="field pl-10" placeholder={t("search")} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button onClick={openAdd} className="btn-primary px-4 py-3 text-sm flex items-center gap-1.5 shrink-0">
          <Icon d={ICONS.plus} size={16} />
          {t("addProduct")}
        </button>
      </div>

      <p className="text-xs text-slate-400 font-semibold -mt-2">
        {num(filtered.length, lang)} {t("productsCount")}
      </p>

      {msg && !form && <p className="text-sm font-semibold text-teal-600 text-center">{msg}</p>}

      {/* form modal */}
      {form && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl p-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-slate-800">{form.id ? t("editProduct") : t("addProduct")}</h2>
              <button onClick={() => setForm(null)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg">
                <Icon d={ICONS.x} size={18} />
              </button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input className="field" placeholder={t("productNameBn")} value={form.nameBn} onChange={(e) => setForm({ ...form, nameBn: e.target.value })} />
                <input className="field" placeholder={t("productNameEn")} value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-slate-400">{t("basePrice")}</label>
                  <input className="field" type="number" inputMode="decimal" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-400">{t("unit")}</label>
                  <select className="field" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                    {UNITS.map((u) => (
                      <option key={u.key} value={u.key}>{lang === "bn" ? u.bn : u.en}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-400">{t("stockQty")}</label>
                  <input className="field" type="number" inputMode="decimal" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-400">{t("alertBelow")}</label>
                  <input className="field" type="number" inputMode="decimal" min={0} value={form.stockAlert} onChange={(e) => setForm({ ...form, stockAlert: Number(e.target.value) })} />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-400">{t("gstRate")}</label>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {GST_RATES.map((r) => (
                    <button
                      key={r}
                      onClick={() => setForm({ ...form, gstRate: r })}
                      className={`chip ${form.gstRate === r ? "chip-on" : ""}`}
                    >
                      {num(r, lang)}%
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">{t("priceNote")}</p>
              {msg && <p className="text-sm font-semibold text-rose-600">{msg}</p>}
              <div className="flex gap-2 pt-1">
                <button onClick={submit} disabled={busy} className="btn-primary flex-1 py-3 text-sm">
                  {busy ? t("loading") : t("save")}
                </button>
                <button onClick={() => setForm(null)} className="px-4 py-3 text-sm font-semibold text-slate-500 bg-slate-100 rounded-xl">
                  {t("cancel")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* list */}
      <div className="card divide-y divide-slate-100 overflow-hidden">
        {filtered.length === 0 ? (
          <p className="py-10 text-center text-slate-400 text-sm">{t("noProductFound")}</p>
        ) : (
          filtered.map((p) => (
            <div key={p.id} className="p-3 flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-sm text-slate-800 truncate max-w-full">
                    {lang === "bn" ? p.nameBn : p.nameEn || p.nameBn}
                  </p>
                  {badge(p)}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {money(p.price, lang)}/{unitLabel(p.unit, lang)} • {t("gstRate")} {num(p.gstRate, lang)}% •{" "}
                  {t("stockQty")} {num(p.stock, lang)} {unitLabel(p.unit, lang)}
                </p>
              </div>
              <button onClick={() => openEdit(p)} className="p-2 rounded-lg text-teal-600 hover:bg-teal-50" aria-label={t("edit")}>
                <Icon d={ICONS.pencil} size={18} />
              </button>
              <button onClick={() => del(p)} className="p-2 rounded-lg text-rose-500 hover:bg-rose-50" aria-label={t("delete")}>
                <Icon d={ICONS.trash} size={18} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
