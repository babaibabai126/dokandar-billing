"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { Icon, ICONS } from "@/components/icons";
import { GST_RATES, money, num, r2, unitLabel } from "@/lib/utils";

type Product = {
  id: number;
  nameBn: string;
  nameEn: string;
  unit: string;
  price: number;
  gstRate: number;
  stock: number;
};

type Line = {
  key: string;
  productId: number | null;
  nameBn: string;
  nameEn: string;
  unit: string;
  qty: number;
  price: number;
  gstRate: number;
  stock: number | null;
};

type Draft = {
  type: "GST" | "NON_GST";
  lines: Line[];
  customerName: string;
  customerPhone: string;
  discount: number;
  paymentMethod: string;
  paidAmount: number;
};

const PAY_CHIPS = [
  { key: "cash", bn: "নগদ", en: "Cash", d: ICONS.wallet },
  { key: "upi", bn: "ইউপিআই", en: "UPI", d: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3-12.5c-.6-1-1.7-1.5-3-1.5-1.8 0-3 1-3 2.5s1.2 2.2 3 2.5c1.8.3 3 1 3 2.5s-1.2 2.5-3 2.5c-1.3 0-2.4-.5-3-1.5M12 5v14" },
  { key: "card", bn: "কার্ড", en: "Card", d: "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 4h18M7 15h4" },
  { key: "bank", bn: "ব্যাংক", en: "Bank", d: "M3 10 12 4l9 6M5 10v9m5-9v9m4-9v9m5-9v9M3 20h18" },
  { key: "due", bn: "বাকি", en: "Due", d: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3.5 2" },
];

let keySeq = 1;
const nextKey = () => `l${Date.now()}_${keySeq++}`;

export default function NewBillPage() {
  const router = useRouter();
  const { lang, t } = useLang();

  const [type, setType] = useState<"GST" | "NON_GST">("GST");
  const [lines, setLines] = useState<Line[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paidAmount, setPaidAmount] = useState(0);

  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [cBn, setCBn] = useState("");
  const [cEn, setCEn] = useState("");
  const [cQty, setCQty] = useState(1);
  const [cPrice, setCPrice] = useState(0);
  const [cGst, setCGst] = useState(5);
  const [custOpen, setCustOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "err" | "ok"; text: string } | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const searchRef = useRef<HTMLDivElement>(null);

  // load products + settings + draft
  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => d.ok && setProducts(d.items))
      .catch(() => {});
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => d.ok && setSettings(d.settings))
      .catch(() => {});
    try {
      const saved = localStorage.getItem("bh_bill_type");
      if (saved === "GST" || saved === "NON_GST") setType(saved);
      const draft = localStorage.getItem("bh_draft");
      if (draft) {
        const d: Draft = JSON.parse(draft);
        setType(d.type ?? "GST");
        if (Array.isArray(d.lines) && d.lines.length) setLines(d.lines);
        setCustomerName(d.customerName ?? "");
        setCustomerPhone(d.customerPhone ?? "");
        setDiscount(d.discount ?? 0);
        setPaymentMethod(d.paymentMethod ?? "cash");
        setPaidAmount(d.paidAmount ?? 0);
      }
    } catch {}
  }, []);

  // persist draft
  useEffect(() => {
    const draft: Draft = { type, lines, customerName, customerPhone, discount, paymentMethod, paidAmount };
    try {
      localStorage.setItem("bh_draft", JSON.stringify(draft));
    } catch {}
  }, [type, lines, customerName, customerPhone, discount, paymentMethod, paidAmount]);

  const priceIncludesGst = settings.priceIncludesGst === "1";

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return products
      .filter(
        (p) =>
          p.nameBn.toLowerCase().includes(s) ||
          (p.nameEn || "").toLowerCase().includes(s)
      )
      .slice(0, 8);
  }, [q, products]);

  // summary math (mirrors server)
  const sums = useMemo(() => {
    let gross = 0;
    let taxable = 0;
    let gst = 0;
    for (const l of lines) {
      const rate = type === "GST" ? l.gstRate : 0;
      const g = r2(l.qty * l.price);
      let tx: number;
      let gs: number;
      if (type === "GST" && rate > 0) {
        if (priceIncludesGst) {
          tx = g / (1 + rate / 100);
          gs = g - tx;
        } else {
          tx = g;
          gs = (tx * rate) / 100;
        }
      } else {
        tx = g;
        gs = 0;
      }
      gross += g;
      taxable += tx;
      gst += gs;
    }
    const disc = Math.min(Math.max(0, discount), gross);
    const ratio = gross > 0 ? disc / gross : 0;
    const effTaxable = r2(taxable * (1 - ratio));
    const effGst = r2(gst * (1 - ratio));
    return {
      gross: r2(gross),
      taxable: effTaxable,
      cgst: r2(effGst / 2),
      sgst: r2(effGst - effGst / 2),
      total: r2(effTaxable + effGst),
      discountApplied: disc,
    };
  }, [lines, type, discount, priceIncludesGst]);

  const addProduct = (p: Product) => {
    setLines((prev) => {
      const i = prev.findIndex((l) => l.productId === p.id);
      if (i >= 0) {
        const copy = [...prev];
        copy[i] = { ...copy[i], qty: r2(copy[i].qty + 1) };
        return copy;
      }
      return [
        ...prev,
        {
          key: nextKey(),
          productId: p.id,
          nameBn: p.nameBn,
          nameEn: p.nameEn,
          unit: p.unit,
          qty: 1,
          price: p.price,
          gstRate: type === "GST" ? p.gstRate : 0,
          stock: p.stock,
        },
      ];
    });
    setQ("");
    setSearchOpen(false);
    setMsg(null);
  };

  const addCustom = () => {
    if (!cBn.trim() && !cEn.trim()) return;
    if (cPrice <= 0 || cQty <= 0) return;
    setLines((prev) => [
      ...prev,
      {
        key: nextKey(),
        productId: null,
        nameBn: cBn.trim() || cEn.trim(),
        nameEn: cEn.trim(),
        unit: "pcs",
        qty: cQty,
        price: cPrice,
        gstRate: type === "GST" ? cGst : 0,
        stock: null,
      },
    ]);
    setCBn("");
    setCEn("");
    setCQty(1);
    setCPrice(0);
    setCustomOpen(false);
  };

  const updateLine = (key: string, patch: Partial<Line>) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const removeLine = (key: string) =>
    setLines((prev) => prev.filter((l) => l.key !== key));

  const changeType = (nt: "GST" | "NON_GST") => {
    setType(nt);
    try {
      localStorage.setItem("bh_bill_type", nt);
    } catch {}
    if (nt === "NON_GST") {
      setLines((prev) => prev.map((l) => ({ ...l, gstRate: 0 })));
    }
  };

  const save = async (withPrint: boolean) => {
    if (lines.length === 0) {
      setMsg({ kind: "err", text: t("cartEmpty") });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          customerName,
          customerPhone,
          discount: sums.discountApplied,
          paymentMethod,
          paidAmount: paymentMethod === "due" ? paidAmount : sums.total,
          lang,
          items: lines.map((l) => ({
            productId: l.productId,
            nameBn: l.nameBn,
            nameEn: l.nameEn,
            unit: l.unit,
            qty: l.qty,
            price: l.price,
            gstRate: type === "GST" ? l.gstRate : 0,
          })),
        }),
      });
      const d = await res.json();
      if (res.ok && d.ok) {
        localStorage.removeItem("bh_draft");
        router.push(`/bills/${d.id}${withPrint ? "?print=1" : ""}`);
      } else if (d.error === "stock") {
        setMsg({
          kind: "err",
          text: `${t("stockInsufficient")} ${d.name} (${num(d.stock, lang)})`,
        });
      } else {
        setMsg({ kind: "err", text: t("errorGeneric") });
      }
    } catch {
      setMsg({ kind: "err", text: t("errorGeneric") });
    } finally {
      setBusy(false);
    }
  };

  // close dropdown on outside click
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("click", h);
    return () => document.removeEventListener("click", h);
  }, []);

  const lineTotal = (l: Line) => {
    const rate = type === "GST" ? l.gstRate : 0;
    const g = r2(l.qty * l.price);
    if (type === "GST" && rate > 0 && !priceIncludesGst) return r2(g * (1 + rate / 100));
    return g;
  };

  return (
    <div className="space-y-4">
      {/* bill type */}
      <div className="card p-1.5 grid grid-cols-2 gap-1.5">
        <button
          onClick={() => changeType("GST")}
          className={`py-3 rounded-xl font-bold text-sm transition-colors ${
            type === "GST" ? "bg-teal-600 text-white shadow" : "text-slate-500 hover:bg-slate-50"
          }`}
        >
          {t("gstBill")}
        </button>
        <button
          onClick={() => changeType("NON_GST")}
          className={`py-3 rounded-xl font-bold text-sm transition-colors ${
            type === "NON_GST" ? "bg-teal-600 text-white shadow" : "text-slate-500 hover:bg-slate-50"
          }`}
        >
          {t("nonGstBill")}
        </button>
      </div>

      {/* search + quick add */}
      <div className="card p-3 space-y-3" ref={searchRef}>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <Icon d={ICONS.search} size={18} />
          </span>
          <input
            className="field pl-10"
            placeholder={t("searchProduct")}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
          />
          {searchOpen && (q.trim() ? filtered.length > 0 : products.length > 0) && (
            <div className="absolute z-20 inset-x-0 top-full mt-1 card p-1.5 max-h-64 overflow-y-auto shadow-xl">
              {(q.trim() ? filtered : products.slice(0, 8)).map((p) => (
                <button
                  key={p.id}
                  onClick={() => addProduct(p)}
                  className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-teal-50 flex items-center gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-700 truncate">
                      {lang === "bn" ? p.nameBn : p.nameEn || p.nameBn}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {money(p.price, lang)}/{unitLabel(p.unit, lang)} • {t("stockQty")}{" "}
                      {num(p.stock, lang)}
                    </p>
                  </div>
                  <span className="ml-auto text-teal-600">
                    <Icon d={ICONS.plus} size={18} />
                  </span>
                </button>
              ))}
              {q.trim() && filtered.length === 0 && (
                <p className="text-sm text-slate-400 text-center py-3">{t("noProductFound")}</p>
              )}
            </div>
          )}
        </div>

        {!customOpen ? (
          <button
            onClick={() => setCustomOpen(true)}
            className="text-sm font-semibold text-teal-600 flex items-center gap-1"
          >
            <Icon d={ICONS.plus} size={16} /> {t("addCustomItem")}
          </button>
        ) : (
          <div className="border border-dashed border-teal-300 rounded-xl p-3 space-y-2 bg-teal-50/50">
            <div className="grid grid-cols-2 gap-2">
              <input className="field" placeholder={t("itemNameBn")} value={cBn} onChange={(e) => setCBn(e.target.value)} />
              <input className="field" placeholder={t("itemNameEn")} value={cEn} onChange={(e) => setCEn(e.target.value)} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-400 font-semibold">{t("qty")}</label>
                <input className="field" type="number" inputMode="decimal" min={0} value={cQty} onChange={(e) => setCQty(Number(e.target.value))} />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 font-semibold">{t("price")}</label>
                <input className="field" type="number" inputMode="decimal" min={0} value={cPrice} onChange={(e) => setCPrice(Number(e.target.value))} />
              </div>
              {type === "GST" && (
                <div>
                  <label className="text-[11px] text-slate-400 font-semibold">{t("gstPercent")}</label>
                  <select className="field" value={cGst} onChange={(e) => setCGst(Number(e.target.value))}>
                    {GST_RATES.map((r) => (
                      <option key={r} value={r}>{num(r, lang)}%</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={addCustom} className="btn-primary px-4 py-2 text-sm flex-1">{t("add")}</button>
              <button onClick={() => setCustomOpen(false)} className="px-4 py-2 text-sm font-semibold text-slate-500 bg-slate-100 rounded-xl">{t("cancel")}</button>
            </div>
          </div>
        )}
      </div>

      {/* cart */}
      <div className="card overflow-hidden">
        <div className="px-3 py-2.5 bg-slate-50 flex items-center justify-between">
          <p className="text-sm font-bold text-slate-600">
            {t("bills")} ({num(lines.length, lang)})
          </p>
        </div>
        {lines.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-slate-400 font-semibold">{t("cartEmpty")}</p>
            <p className="text-xs text-slate-400 mt-1">{t("cartEmptyHint")}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {lines.map((l) => {
              const over = l.stock !== null && l.qty > (l.stock ?? 0);
              return (
                <div key={l.key} className="p-3 space-y-2">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm text-slate-800 truncate">
                        {lang === "bn" ? l.nameBn : l.nameEn || l.nameBn}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {lang === "bn" ? l.nameEn : l.nameBn}
                      </p>
                      {over && (
                        <p className="text-[11px] font-bold text-rose-500 mt-0.5">
                          {t("stockInsufficient")} {num(l.stock ?? 0, lang)}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => removeLine(l.key)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 shrink-0"
                      aria-label={t("remove")}
                    >
                      <Icon d={ICONS.trash} size={18} />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
                      <button onClick={() => updateLine(l.key, { qty: Math.max(0.01, r2(l.qty - 1)) })} className="px-2.5 py-1.5 hover:bg-slate-50 text-slate-600"><Icon d={ICONS.minus} size={14} /></button>
                      <input
                        className="w-12 text-center text-sm font-semibold py-1.5 outline-none"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        value={l.qty}
                        onChange={(e) => updateLine(l.key, { qty: Math.max(0, Number(e.target.value)) })}
                      />
                      <button onClick={() => updateLine(l.key, { qty: r2(l.qty + 1) })} className="px-2.5 py-1.5 hover:bg-slate-50 text-slate-600"><Icon d={ICONS.plus} size={14} /></button>
                      <span className="px-1.5 text-[11px] text-slate-400 border-l border-slate-200">{unitLabel(l.unit, lang)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] text-slate-400 font-semibold">{t("price")}</span>
                      <input
                        className="w-20 border border-slate-200 rounded-lg px-2 py-1.5 text-sm font-semibold outline-none focus:border-teal-500"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        value={l.price}
                        onChange={(e) => updateLine(l.key, { price: Math.max(0, Number(e.target.value)) })}
                      />
                    </div>
                    {type === "GST" && (
                      <select
                        className="border border-slate-200 rounded-lg px-1.5 py-1.5 text-sm font-semibold outline-none focus:border-teal-500"
                        value={l.gstRate}
                        onChange={(e) => updateLine(l.key, { gstRate: Number(e.target.value) })}
                      >
                        {GST_RATES.map((r) => (
                          <option key={r} value={r}>{num(r, lang)}%</option>
                        ))}
                      </select>
                    )}
                    <span className="ml-auto font-bold text-sm text-teal-700">{money(lineTotal(l), lang)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* customer */}
      <div className="card p-3">
        <button
          onClick={() => setCustOpen((v) => !v)}
          className="w-full flex items-center justify-between text-sm font-semibold text-slate-600"
        >
          <span className="flex items-center gap-2">
            <Icon d={ICONS.user} size={18} className="text-slate-400" /> {t("customerSection")}
          </span>
          <span className="text-slate-400">{custOpen ? "▾" : "▸"}</span>
        </button>
        {custOpen && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
            <input className="field" placeholder={t("customerName")} value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            <input className="field" placeholder={t("customerPhone")} inputMode="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
          </div>
        )}
      </div>

      {/* payment + totals */}
      <div className="card p-3 space-y-3">
        <div>
          <p className="text-xs font-bold text-slate-500 mb-2">{t("paymentMethod")}</p>
          <div className="grid grid-cols-5 gap-1.5">
            {PAY_CHIPS.map((p) => (
              <button
                key={p.key}
                onClick={() => setPaymentMethod(p.key)}
                className={`flex flex-col items-center gap-1 py-2.5 rounded-xl border-2 text-[11px] font-bold transition-colors ${
                  paymentMethod === p.key
                    ? "border-teal-600 bg-teal-50 text-teal-700"
                    : "border-slate-200 text-slate-500"
                }`}
              >
                <Icon d={p.d} size={18} />
                {lang === "bn" ? p.bn : p.en}
              </button>
            ))}
          </div>
        </div>

        {paymentMethod === "due" && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-semibold text-slate-400">{t("paidAmount")}</label>
              <input className="field" type="number" inputMode="decimal" min={0} max={sums.total} value={paidAmount} onChange={(e) => setPaidAmount(Math.min(sums.total, Math.max(0, Number(e.target.value))))} />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400">{t("dueAmount")}</label>
              <div className="field bg-rose-50 border-rose-200 text-rose-600 font-bold">
                {money(r2(sums.total - Math.min(Math.max(0, paidAmount), sums.total)), lang)}
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="text-[11px] font-semibold text-slate-400">{t("discount")}</label>
          <input className="field" type="number" inputMode="decimal" min={0} value={discount} onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))} />
        </div>

        <div className="border-t border-dashed border-slate-200 pt-3 space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>{t("subtotal")}</span>
            <span className="font-semibold">{money(sums.gross, lang)}</span>
          </div>
          {sums.discountApplied > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>{t("discount")}</span>
              <span>-{money(sums.discountApplied, lang)}</span>
            </div>
          )}
          {type === "GST" && (
            <>
              <div className="flex justify-between text-slate-600">
                <span>{t("taxableValue")}</span>
                <span className="font-semibold">{money(sums.taxable, lang)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  {t("cgst")} + {t("sgst")}
                </span>
                <span className="font-semibold">
                  {money(sums.cgst, lang)} + {money(sums.sgst, lang)}
                </span>
              </div>
            </>
          )}
          <div className="flex justify-between items-center border-t border-slate-200 pt-2">
            <span className="font-bold text-slate-800">{t("grandTotal")}</span>
            <span className="font-bold text-2xl text-teal-700">{money(sums.total, lang)}</span>
          </div>
        </div>

        {msg && (
          <p className={`text-sm font-semibold text-center ${msg.kind === "err" ? "text-rose-600" : "text-teal-600"}`}>
            {msg.text}
          </p>
        )}

        <div className="flex gap-2">
          <button
            onClick={() => save(true)}
            disabled={busy || lines.length === 0}
            className="btn-primary flex-[2] py-3.5 text-sm disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {busy ? (
              t("loading")
            ) : (
              <>
                <Icon d={ICONS.printer} size={16} /> {t("savePrint")}
              </>
            )}
          </button>
          <button
            onClick={() => save(false)}
            disabled={busy || lines.length === 0}
            className="flex-1 py-3.5 text-sm font-bold rounded-xl border-2 border-teal-600 text-teal-700 disabled:opacity-50"
          >
            {t("saveOnly")}
          </button>
        </div>
      </div>
    </div>
  );
}
