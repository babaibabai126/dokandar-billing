"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLang } from "@/components/LangProvider";
import { Icon, ICONS } from "@/components/icons";
import { fmtDate, money, num, paymentLabel, unitLabel } from "@/lib/utils";

type Stats = {
  todaySales: number;
  todayCount: number;
  monthSales: number;
  monthCount: number;
  totalDue: number;
  lowStock: { id: number; nameBn: string; nameEn: string; stock: number; unit: string; stockAlert: number }[];
  recent: { id: number; billNo: string; total: number; type: string; paymentMethod: string; dueAmount: number; createdAt: string }[];
  todaySplit: { method: string; total: number }[];
};

export default function DashboardPage() {
  const { lang, t } = useLang();
  const [s, setS] = useState<Stats | null>(null);

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => r.json())
      .then((d) => d.ok && setS(d))
      .catch(() => {});
  }, []);

  const cards = [
    { label: t("todaySales"), value: s ? money(s.todaySales, lang) : "…", tint: "bg-teal-600" },
    { label: t("todayBillCount"), value: s ? num(s.todayCount, lang) : "…", tint: "bg-sky-600" },
    { label: t("monthSales"), value: s ? money(s.monthSales, lang) : "…", tint: "bg-indigo-600" },
    { label: t("totalDue"), value: s ? money(s.totalDue, lang) : "…", tint: "bg-rose-500" },
  ];

  const quick = [
    { href: "/bill/new", label: t("newBill"), icon: ICONS.cart },
    { href: "/inventory", label: t("addProduct"), icon: ICONS.box },
    { href: "/bills", label: t("billHistory"), icon: ICONS.receipt },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <div className={`w-1.5 h-8 rounded-full ${c.tint} mb-2`} />
            <p className="text-xs text-slate-500 font-medium">{c.label}</p>
            <p className="text-xl md:text-2xl font-bold text-slate-800 mt-0.5">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="card p-4">
        <p className="text-sm font-bold text-slate-700 mb-3">{t("quickActions")}</p>
        <div className="grid grid-cols-3 gap-2">
          {quick.map((q) => (
            <Link
              key={q.href}
              href={q.href}
              className="flex flex-col items-center gap-2 py-4 rounded-xl bg-teal-50 text-teal-700 font-semibold text-xs md:text-sm active:scale-95 transition-transform"
            >
              <Icon d={q.icon} size={24} />
              {q.label}
            </Link>
          ))}
        </div>
      </div>

      {s && s.todaySplit.length > 0 && (
        <div className="card p-4">
          <p className="text-sm font-bold text-slate-700 mb-3">{t("paymentMethod")} — {t("todaySales")}</p>
          <div className="flex flex-wrap gap-2">
            {s.todaySplit.map((p) => (
              <span key={p.method} className="chip chip-on">
                {paymentLabel(p.method, lang)}: {money(p.total, lang)}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="card p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-bold text-slate-700">{t("recentBills")}</p>
          <Link href="/bills" className="text-xs font-semibold text-teal-600">
            {t("viewAll")} →
          </Link>
        </div>
        {!s || s.recent.length === 0 ? (
          <p className="text-sm text-slate-400 py-3 text-center">{t("noBillsYet")}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {s.recent.map((b) => (
              <Link key={b.id} href={`/bills/${b.id}`} className="flex items-center py-2.5 gap-2">
                <span className="text-xs font-mono text-slate-500">{b.billNo}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                    b.type === "GST" ? "bg-indigo-50 text-indigo-600" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {b.type === "GST" ? t("gstBill") : t("nonGstBill")}
                </span>
                {b.dueAmount > 0 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-rose-50 text-rose-600">
                    {t("due")} {money(b.dueAmount, lang)}
                  </span>
                )}
                <span className="ml-auto text-sm font-bold text-slate-800">{money(b.total, lang)}</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="card p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-bold text-slate-700">{t("lowStockItems")}</p>
          <Link href="/inventory" className="text-xs font-semibold text-teal-600">
            {t("viewAll")} →
          </Link>
        </div>
        {!s || s.lowStock.length === 0 ? (
          <p className="text-sm text-slate-400 py-3 text-center">{t("noLowStock")}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {s.lowStock.map((p) => (
              <div key={p.id} className="flex items-center py-2.5">
                <span className="text-sm text-slate-700 font-medium truncate">
                  {lang === "bn" ? p.nameBn : p.nameEn || p.nameBn}
                </span>
                <span className="ml-auto text-xs font-bold text-rose-500">
                  {t("stockQty")}: {num(p.stock, lang)} {unitLabel(p.unit, lang)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-center text-[11px] text-slate-400 pt-2">
        {t("appVersion")} • {fmtDate(new Date(), lang)}
      </p>
    </div>
  );
}
