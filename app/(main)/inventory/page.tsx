"use client";

import { useEffect, useMemo, useState } from "react";
import { useLang } from "@/components/LangProvider";
import { Icon, ICONS } from "@/components/icons";
import { GST_RATES, UNITS, money, num, stockState, unitLabel } from "@/lib/utils";

type Product = {
  id: number;
  nameBn: string;
  nameEn: string;
  image: string;
  unit: string;
  price: number;
  gstRate: number;
  stock: number;
  stockAlert: number;
};

type Form = Omit<Product, "id"> & { id?: number };

/** bundled product images available for picking */
const STOCK_IMAGES = [
  "/products/agarbatti.jpg",
  "/products/mom_bati.jpg",
  "/products/matir_prodeep.jpg",
  "/products/fulmala.jpg",
  "/products/dhuna.jpg",
  "/products/chandan.jpg",
  "/products/sindoor.jpg",
  "/products/narkel.jpg",
  "/products/bel_pata.jpg",
  "/products/pan_supari.jpg",
  "/products/ghee.jpg",
  "/products/laddu.jpg",
  "/products/puja_thali.jpg",
  "/products/kalash.jpg",
  "/products/lal_kapor.jpg",
];

const emptyForm: Form = {
  nameBn: "",
  nameEn: "",
  image: "",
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
  const [stockIn, setStockIn] = useState<Product | null>(null);
  const [addQty, setAddQty] = useState(10);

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

  const doStockIn = async () => {
    if (!stockIn) return;
    if (!isFinite(addQty) || addQty === 0) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/products/${stockIn.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addStock: addQty }),
      });
      const d = await res.json();
      if (d.ok) {
        setStockIn(null);
        setMsg(t("stockAdded"));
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

  const badge = (p: Product) => {
    const st = stockState(p.stock, p.stockAlert);
    const label = st === "out" ? t("outOfStock") : st === "low" ? t("lowStock") : t("inStock");
    const cls =
      st === "out"
        ? "bg-rose-100 text-rose-700"
        : st === "low"
        ? "bg-amber-100 text-amber-700"
        : "bg-emerald-100 text-emerald-700";
    return <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${cls}`}>{label}</span>;
  };

  const thumb = (p: { image: string; nameBn: string }, cls: string) =>
    p.image ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={p.image} alt="" className={`${cls} object-cover rounded-lg bg-orange-50`} />
    ) : (
      <div className={`${cls} pt-avatar rounded-lg text-lg`}>{(p.nameBn || "?").slice(0, 1)}</div>
    );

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

      <p className="text-xs text-slate-400 font-bold -mt-2 px-1">
        {num(filtered.length, lang)} {t("productsCount")}
      </p>

      {msg && !form && !stockIn && <p className="text-sm font-bold text-emerald-600 text-center">{msg}</p>}

      {/* product form modal */}
      {form && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl p-4 max-h-[92vh] overflow-y-auto pop">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-extrabold text-slate-800">{form.id ? t("editProduct") : t("addProduct")}</h2>
              <button onClick={() => setForm(null)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg">
                <Icon d={ICONS.x} size={18} />
              </button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input className="field" placeholder={t("productNameBn")} value={form.nameBn} onChange={(e) => setForm({ ...form, nameBn: e.target.value })} />
                <input className="field" placeholder={t("productNameEn")} value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
              </div>

              {/* image picker */}
              <div>
                <label className="text-[11px] font-bold text-slate-400">{t("chooseImage")}</label>
                <div className="grid grid-cols-6 gap-1.5 mt-1.5">
                  <button
                    onClick={() => setForm({ ...form, image: "" })}
                    className={`relative rounded-lg overflow-hidden border-2 ${!form.image ? "border-[#9e1b32]" : "border-transparent"}`}
                  >
                    <div className="pt-avatar aspect-square rounded-lg text-xs flex-col">
                      <Icon d={ICONS.x} size={16} />
                    </div>
                  </button>
                  {STOCK_IMAGES.map((img) => (
                    <button
                      key={img}
                      onClick={() => setForm({ ...form, image: img })}
                      className={`relative rounded-lg overflow-hidden border-2 ${form.image === img ? "border-[#9e1b32]" : "border-transparent"}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img} alt="" className="aspect-square object-cover" />
                      {form.image === img && (
                        <span className="absolute inset-0 bg-[#9e1b32]/20 flex items-center justify-center">
                          <span className="w-5 h-5 rounded-full bg-[#9e1b32] flex items-center justify-center">
                            <Icon d={ICONS.check} size={12} className="text-white" />
                          </span>
                        </span>
                      )}
                    </button>
                  ))}
                </div>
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
              {msg && <p className="text-sm font-bold text-rose-600">{msg}</p>}
              <div className="flex gap-2 pt-1">
                <button onClick={submit} disabled={busy} className="btn-primary flex-1 py-3 text-sm">
                  {busy ? t("loading") : t("save")}
                </button>
                <button onClick={() => setForm(null)} className="px-4 py-3 text-sm font-bold text-slate-500 bg-slate-100 rounded-xl">
                  {t("cancel")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* stock-in modal */}
      {stockIn && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl p-4 pop">
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-extrabold text-slate-800">{t("stockInTitle")}</h2>
              <button onClick={() => setStockIn(null)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg">
                <Icon d={ICONS.x} size={18} />
              </button>
            </div>
            <div className="flex items-center gap-2 py-2">
              {thumb(stockIn, "w-12 h-12")}
              <div>
                <p className="font-bold text-sm text-slate-800">
                  {lang === "bn" ? stockIn.nameBn : stockIn.nameEn || stockIn.nameBn}
                </p>
                <p className="text-xs text-slate-400">
                  {t("stockQty")}: {num(stockIn.stock, lang)} {unitLabel(stockIn.unit, lang)}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <div>
                <label className="text-[11px] font-bold text-slate-400">{t("addQty")}</label>
                <input className="field" type="number" inputMode="decimal" value={addQty} onChange={(e) => setAddQty(Number(e.target.value))} />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-400">{t("newStockTotal")}</label>
                <div className="field bg-emerald-50 border-emerald-200 text-emerald-700 font-bold">
                  {num(Math.max(0, stockIn.stock + (isFinite(addQty) ? addQty : 0)), lang)} {unitLabel(stockIn.unit, lang)}
                </div>
              </div>
            </div>
            <div className="flex gap-1.5 mt-2">
              {[5, 10, 25, 50].map((n) => (
                <button key={n} onClick={() => setAddQty(n)} className="chip flex-1 text-center">{num(n, lang)}</button>
              ))}
            </div>
            {msg && <p className="text-sm font-bold text-rose-600 mt-2">{msg}</p>}
            <div className="flex gap-2 mt-3">
              <button onClick={doStockIn} disabled={busy} className="btn-primary flex-1 py-3 text-sm flex items-center justify-center gap-1.5">
                <Icon d={ICONS.truck} size={16} /> {t("save")}
              </button>
              <button onClick={() => setStockIn(null)} className="px-4 py-3 text-sm font-bold text-slate-500 bg-slate-100 rounded-xl">
                {t("cancel")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* grid */}
      {filtered.length === 0 ? (
        <div className="card py-10 text-center text-slate-400 text-sm">{t("noProductFound")}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((p) => (
            <div key={p.id} className="card p-3 flex items-center gap-3">
              {thumb(p, "w-16 h-16 shrink-0")}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-sm text-slate-800 truncate max-w-full">
                    {lang === "bn" ? p.nameBn : p.nameEn || p.nameBn}
                  </p>
                  {badge(p)}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {money(p.price, lang)}/{unitLabel(p.unit, lang)} • {t("gstRate")} {num(p.gstRate, lang)}% •{" "}
                  <span className={p.stock <= p.stockAlert ? "text-rose-600 font-bold" : "font-semibold"}>
                    {t("stockQty")} {num(p.stock, lang)}
                  </span>
                </p>
                <div className="flex gap-1.5 mt-2">
                  <button
                    onClick={() => { setStockIn(p); setAddQty(10); setMsg(""); }}
                    className="text-[11px] font-bold px-2 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 flex items-center gap-1"
                  >
                    <Icon d={ICONS.truck} size={13} /> {t("stockInBtn")}
                  </button>
                  <button
                    onClick={() => { openEdit(p); setMsg(""); }}
                    className="text-[11px] font-bold px-2 py-1.5 rounded-lg bg-rose-50 text-[#9e1b32] flex items-center gap-1"
                  >
                    <Icon d={ICONS.pencil} size={13} /> {t("edit")}
                  </button>
                  <button
                    onClick={() => del(p)}
                    className="text-[11px] font-bold px-2 py-1.5 rounded-lg bg-slate-100 text-slate-500 flex items-center gap-1"
                  >
                    <Icon d={ICONS.trash} size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
