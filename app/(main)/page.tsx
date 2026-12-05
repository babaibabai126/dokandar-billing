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
  last7: { date: string; total: number }[];
  topItems: { nameBn: string; nameEn: string; total: number; qty: number }[];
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

  const max7 = s ? Math.max(1, ...s.last7.map((d) => d.total)) : 1;
  const topMax = s && s.topItems.length ? Math.max(1, ...s.topItems.map((i) => i.total)) : 1;
  const lowStockCount = s ? s.lowStock.length : 0;

  return (
    <div className="space-y-4">
      {/* hero: today's sales */}
      <section className="stat stat-maroon p-5">
        <div className="flex items-start justify-between relative z-10">
          <div>
            <p className="text-xs font-semibold text-white/75 tracking-wide">
              {t("todaySales")} • {fmtDate(new Date(), lang)}
            </p>
            <p className="text-4xl font-extrabold mt-1">{s ? money(s.todaySales, lang) : "…"}</p>
            <p className="text-xs text-white/80 mt-1 font-semibold">
              {t("todayBillCount")}: {s ? num(s.todayCount, lang) : "…"}
            </p>
          </div>
          <span className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
            <Icon d={ICONS.chart} size={26} />
          </span>
        </div>
        <div className="flex gap-2 mt-4 relative z-10">
          <Link
            href="/bill/new"
            className="flex-1 bg-white text-[#9e1b32] font-extrabold text-sm rounded-xl py-2.5 text-center active:scale-95 transition-transform flex items-center justify-center gap-1.5"
          >
            <Icon d={ICONS.cart} size={16} /> {t("newBill")}
          </Link>
          <Link
            href="/dues"
            className="flex-1 bg-white/15 backdrop-blur font-bold text-sm rounded-xl py-2.5 text-center text-white active:scale-95 transition-transform flex items-center justify-center gap-1.5"
          >
            <Icon d={ICONS.book} size={16} /> {t("dues")}
          </Link>
        </div>
      </section>

      {/* mini stats */}
      <div className="grid grid-cols-3 gap-3">
        <Link href="/bills" className="stat stat-gold !p-3 active:scale-[0.98] transition-transform">
          <Icon d={ICONS.receipt} size={18} className="opacity-80" />
          <p className="text-[11px] text-white/85 font-semibold mt-1">{t("monthSales")}</p>
          <p className="text-lg font-extrabold leading-tight">{s ? money(s.monthSales, lang) : "…"}</p>
          <p className="text-[10px] text-white/70">{s ? num(s.monthCount, lang) : "…"} {t("monthBillCount")}</p>
        </Link>
        <Link href="/dues" className="stat stat-rose !p-3 active:scale-[0.98] transition-transform">
          <Icon d={ICONS.piggy} size={18} className="opacity-80" />
          <p className="text-[11px] text-white/85 font-semibold mt-1">{t("totalDue")}</p>
          <p className="text-lg font-extrabold leading-tight">{s ? money(s.totalDue, lang) : "…"}</p>
          <p className="text-[10px] text-white/70">{t("dues")} →</p>
        </Link>
        <Link href="/inventory" className="stat stat-indigo !p-3 active:scale-[0.98] transition-transform">
          <Icon d={ICONS.alert} size={18} className="opacity-80" />
          <p className="text-[11px] text-white/85 font-semibold mt-1">{t("lowStockItems")}</p>
          <p className="text-lg font-extrabold leading-tight">{num(lowStockCount, lang)}</p>
          <p className="text-[10px] text-white/70">{t("inventory")} →</p>
        </Link>
      </div>

      {/* 7-day chart */}
      <div className="card p-4">
        <p className="text-sm font-extrabold text-slate-700 mb-3 flex items-center gap-1.5">
          <span className="w-1.5 h-4 rounded-full bg-[#9e1b32] inline-block" />
          {t("weekSales")}
        </p>
        {!s ? (
          <p className="text-sm text-slate-400 py-4 text-center">{t("loading")}</p>
        ) : (
          <div className="flex items-end gap-1.5 h-28">
            {s.last7.map((d, i) => {
              const h = d.total > 0 ? Math.max(6, Math.round((d.total / max7) * 100)) : 3;
              const isToday = i === s.last7.length - 1;
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[9px] font-bold text-slate-500">
                    {d.total > 0 ? money(d.total, lang).replace("₹", "₹") : ""}
                  </span>
                  <div
                    className={`w-full rounded-t-lg ${isToday ? "bg-gradient-to-t from-[#7a1426] to-[#d9455f]" : "bg-gradient-to-t from-orange-300 to-amber-400"}`}
                    style={{ height: `${h}%` }}
                  />
                  <span className="text-[9px] font-semibold text-slate-400">{d.date}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* payment split */}
      {s && s.todaySplit.length > 0 && (
        <div className="card p-4">
          <p className="text-sm font-extrabold text-slate-700 mb-3 flex items-center gap-1.5">
            <span className="w-1.5 h-4 rounded-full bg-amber-500 inline-block" />
            {t("paymentMethod")} — {t("todaySales")}
          </p>
          <div className="flex flex-wrap gap-2">
            {s.todaySplit.map((p) => (
              <span key={p.method} className="chip chip-on">
                {paymentLabel(p.method, lang)}: {money(p.total, lang)}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* top items */}
      {s && s.topItems.length > 0 && (
        <div className="card p-4">
          <p className="text-sm font-extrabold text-slate-700 mb-3 flex items-center gap-1.5">
            <span className="w-1.5 h-4 rounded-full bg-emerald-500 inline-block" />
            {t("topItems")}
          </p>
          <div className="space-y-2.5">
            {s.topItems.map((it, i) => (
              <div key={i}>
                <div className="flex items-center text-sm">
                  <span className="font-bold text-slate-700">
                    {lang === "bn" ? it.nameBn : it.nameEn || it.nameBn}
                  </span>
                  <span className="ml-auto font-bold text-slate-600">{money(it.total, lang)}</span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full mt-1 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600"
                    style={{ width: `${Math.max(4, Math.round((it.total / topMax) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* recent bills */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-extrabold text-slate-700 flex items-center gap-1.5">
            <span className="w-1.5 h-4 rounded-full bg-indigo-500 inline-block" />
            {t("recentBills")}
          </p>
          <Link href="/bills" className="text-xs font-bold text-[#9e1b32]">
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

      {/* low stock */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-extrabold text-slate-700 flex items-center gap-1.5">
            <span className="w-1.5 h-4 rounded-full bg-rose-500 inline-block" />
            {t("lowStockItems")}
          </p>
          <Link href="/inventory" className="text-xs font-bold text-[#9e1b32]">
            {t("viewAll")} →
          </Link>
        </div>
        {!s || s.lowStock.length === 0 ? (
          <p className="text-sm text-slate-400 py-3 text-center">{t("noLowStock")}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {s.lowStock.map((p) => (
              <div key={p.id} className="flex items-center py-2.5">
                <span className="text-sm text-slate-700 font-semibold truncate">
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
