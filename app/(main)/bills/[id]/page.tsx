"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { Icon, ICONS } from "@/components/icons";
import { Receipt, type ReceiptBill, type ReceiptSettings } from "@/components/Receipt";
import { fmtDateTime, money, num, r2 } from "@/lib/utils";
import type { Lang } from "@/lib/i18n";

export default function BillDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const search = useSearchParams();
  const { lang, t } = useLang();
  const [bill, setBill] = useState<ReceiptBill | null>(null);
  const [settings, setSettings] = useState<ReceiptSettings>({});
  const [billLang, setBillLang] = useState<Lang>("bn");
  const [gone, setGone] = useState(false);
  const [settleOpen, setSettleOpen] = useState(false);
  const [settleAmt, setSettleAmt] = useState(0);
  const [busy, setBusy] = useState(false);
  const printed = useRef(false);

  useEffect(() => {
    fetch(`/api/bills/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setBill(d.bill);
          setBillLang(d.bill.lang === "en" ? "en" : "bn");
        }
      })
      .catch(() => {});
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => d.ok && setSettings(d.settings))
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    if (bill && search.get("print") === "1" && !printed.current) {
      printed.current = true;
      setTimeout(() => window.print(), 400);
    }
  }, [bill, search]);

  const cancelBill = useCallback(async () => {
    if (!window.confirm(t("cancelConfirm"))) return;
    const res = await fetch(`/api/bills/${id}`, { method: "DELETE" }).catch(() => null);
    if (res && res.ok) {
      setGone(true);
      router.replace("/bills");
    }
  }, [id, router, t]);

  /** plain-text version of the bill for WhatsApp */
  const whatsappText = () => {
    if (!bill) return "";
    const bn = billLang === "bn";
    const L: Record<string, string> = bn
      ? {
          billNo: "বিল নং", date: "তারিখ", to: "গ্রাহক", total: "সর্বমোট",
          paid: "জমা", due: "বাকি", thanks: settings.footerNoteBn || "ধন্যবাদ! আবার আসবেন",
        }
      : {
          billNo: "Bill No", date: "Date", to: "Customer", total: "Total",
          paid: "Paid", due: "Due", thanks: settings.footerNoteEn || "Thank you!",
        };
    const lines: string[] = [];
    lines.push(`*${settings.shopNameBn || settings.shopNameEn || t("appName")}*`);
    lines.push(`${L.billNo}: ${bill.billNo}`);
    lines.push(`${L.date}: ${fmtDateTime(bill.createdAt, billLang)}`);
    lines.push(`${L.to}: ${bill.customerName || (bn ? "ওয়াক-ইন" : "Walk-in")}`);
    lines.push("------------------");
    bill.items.forEach((it, i) => {
      const name = bn ? it.nameBn : it.nameEn || it.nameBn;
      lines.push(`${i + 1}. ${name} × ${num(it.qty, billLang)} = ${money(it.lineTotal, billLang)}`);
    });
    lines.push("------------------");
    lines.push(`*${L.total}: ${money(bill.total, billLang)}*`);
    if (bill.dueAmount > 0) {
      lines.push(`${L.paid}: ${money(bill.paidAmount, billLang)}`);
      lines.push(`${L.due}: *${money(bill.dueAmount, billLang)}*`);
    }
    lines.push("");
    lines.push(L.thanks);
    return lines.join("\n");
  };

  const shareWhatsapp = () => {
    const text = whatsappText();
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  };

  const doSettle = async () => {
    if (!bill) return;
    if (!isFinite(settleAmt) || settleAmt <= 0) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/bills/${id}/settle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: settleAmt }),
      });
      const d = await res.json();
      if (d.ok) {
        setBill({ ...bill, paidAmount: d.bill.paidAmount, dueAmount: d.bill.dueAmount });
        setSettleOpen(false);
      }
    } catch {
    } finally {
      setBusy(false);
    }
  };

  if (gone) return null;

  return (
    <div className="space-y-4">
      <div className="no-print flex items-center gap-2">
        <button
          onClick={() => router.back()}
          className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600"
          aria-label="back"
        >
          <Icon d={ICONS.back} size={18} />
        </button>
        <h1 className="font-extrabold text-slate-800">{t("viewBill")}</h1>
        <div className="ml-auto flex gap-2">
          {bill && (
            <>
              <button
                onClick={shareWhatsapp}
                className="px-3.5 py-2.5 rounded-xl bg-[#25D366] text-white font-bold text-sm flex items-center gap-1.5 shadow-md shadow-green-500/20"
                title={t("sendWhatsapp")}
              >
                <Icon d={ICONS.whatsapp} size={16} />
                <span className="hidden sm:inline">{t("sendWhatsapp")}</span>
              </button>
              <button onClick={() => window.print()} className="btn-primary px-4 py-2.5 text-sm flex items-center gap-1.5">
                <Icon d={ICONS.printer} size={16} /> {t("print")}
              </button>
            </>
          )}
          <button
            onClick={cancelBill}
            className="px-3 py-2.5 rounded-xl border-2 border-rose-200 text-rose-600 font-bold text-sm"
          >
            <Icon d={ICONS.trash} size={16} />
          </button>
        </div>
      </div>

      {/* due banner */}
      {bill && bill.dueAmount > 0 && (
        <div className="no-print card p-4 bg-rose-50/70 !border border-rose-200 flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <Icon d={ICONS.alert} size={20} />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-rose-700">
              {t("dueLabel")}: {money(bill.dueAmount, lang)} / {money(bill.total, lang)}
            </p>
            <p className="text-[11px] text-slate-500">
              {t("paidLabel")}: {money(bill.paidAmount, lang)}
            </p>
          </div>
          <button
            onClick={() => { setSettleOpen(true); setSettleAmt(bill.dueAmount); }}
            className="btn-primary px-3.5 py-2.5 text-xs shrink-0"
          >
            {t("collectPayment")}
          </button>
        </div>
      )}

      {/* settle modal */}
      {settleOpen && bill && (
        <div className="no-print fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl p-4 pop">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-extrabold text-slate-800">{t("collectPayment")}</h2>
              <button onClick={() => setSettleOpen(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg">
                <Icon d={ICONS.x} size={18} />
              </button>
            </div>
            <p className="text-sm text-slate-500 mb-2">
              {t("dueLabel")}: <b className="text-rose-600">{money(bill.dueAmount, lang)}</b>
            </p>
            <label className="text-[11px] font-bold text-slate-400">{t("settleAmount")}</label>
            <input
              className="field"
              type="number"
              inputMode="decimal"
              min={0}
              max={bill.dueAmount}
              value={settleAmt}
              onChange={(e) => setSettleAmt(Math.min(bill.dueAmount, Math.max(0, Number(e.target.value))))}
            />
            <div className="flex gap-1.5 mt-2">
              <button onClick={() => setSettleAmt(r2(bill.dueAmount / 2))} className="chip flex-1 text-center">{t("settleHalf")}</button>
              <button onClick={() => setSettleAmt(bill.dueAmount)} className="chip chip-on flex-1 text-center">{t("settleFull")}</button>
            </div>
            <div className="flex gap-2 mt-3">
              <button onClick={doSettle} disabled={busy || settleAmt <= 0} className="btn-primary flex-1 py-3 text-sm">
                {busy ? t("loading") : t("collectPayment")}
              </button>
              <button onClick={() => setSettleOpen(false)} className="px-4 py-3 text-sm font-bold text-slate-500 bg-slate-100 rounded-xl">
                {t("cancel")}
              </button>
            </div>
          </div>
        </div>
      )}

      {bill && (
        <div className="flex flex-col items-center">
          {/* language switch for viewing the receipt */}
          <div className="no-print flex bg-white rounded-full p-1 shadow-sm border border-slate-200 mb-3">
            {(["bn", "en"] as Lang[]).map((l) => (
              <button
                key={l}
                onClick={() => setBillLang(l)}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold ${
                  billLang === l ? "bg-[#9e1b32] text-white" : "text-slate-500"
                }`}
              >
                {l === "bn" ? "বাংলা" : "English"}
              </button>
            ))}
          </div>
          <Receipt bill={bill} settings={settings} lang={billLang} />
        </div>
      )}
    </div>
  );
}
