"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useLang } from "@/components/LangProvider";
import { Icon, ICONS } from "@/components/icons";
import { fmtDateTime, money, num, paymentLabel } from "@/lib/utils";

type BillRow = {
  id: number;
  billNo: string;
  type: string;
  customerName: string;
  total: number;
  paymentMethod: string;
  dueAmount: number;
  createdAt: string;
  itemCount: number;
};

export default function BillsPage() {
  const { lang, t } = useLang();
  const [rows, setRows] = useState<BillRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [type, setType] = useState<"all" | "GST" | "NON_GST">("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const pageSize = 20;

  const load = useCallback(() => {
    setLoading(true);
    const sp = new URLSearchParams({ page: String(page), pageSize: String(pageSize), type });
    if (q.trim()) sp.set("q", q.trim());
    fetch(`/api/bills?${sp}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setRows(d.items);
          setTotal(d.total);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, type, q]);

  useEffect(() => {
    const id = setTimeout(load, 250); // debounce search
    return () => clearTimeout(id);
  }, [load]);

  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-4">
      <div className="card p-1.5 grid grid-cols-3 gap-1.5">
        {(
          [
            ["all", t("filterAll")],
            ["GST", t("gstBill")],
            ["NON_GST", t("nonGstBill")],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => {
              setType(key);
              setPage(1);
            }}
            className={`py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors ${
              type === key
                ? "bg-gradient-to-br from-[#a91d35] to-[#7a1426] text-white shadow-md shadow-rose-900/20"
                : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
          <Icon d={ICONS.search} size={18} />
        </span>
        <input
          className="field pl-10"
          placeholder={t("searchBill")}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {loading ? (
        <p className="text-center text-slate-400 text-sm py-8">{t("loading")}</p>
      ) : rows.length === 0 ? (
        <p className="text-center text-slate-400 text-sm py-10">{t("noBillsFound")}</p>
      ) : (
        <div className="space-y-2">
          {rows.map((b) => (
            <Link
              key={b.id}
              href={`/bills/${b.id}`}
              className="card p-3.5 flex items-center gap-3 active:scale-[0.99] transition-transform"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-semibold text-slate-600">{b.billNo}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                      b.type === "GST" ? "bg-indigo-50 text-indigo-600" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {b.type === "GST" ? t("gstBill") : t("nonGstBill")}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-amber-50 text-amber-700">
                    {paymentLabel(b.paymentMethod, lang)}
                  </span>
                  {b.dueAmount > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-rose-50 text-rose-600">
                      {t("due")} {money(b.dueAmount, lang)}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  {fmtDateTime(b.createdAt, lang)} • {num(b.itemCount, lang)} {t("itemsCountLabel")}
                  {b.customerName ? ` • ${b.customerName}` : ""}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-bold text-slate-800">{money(b.total, lang)}</p>
                <p className="text-[11px] font-semibold text-[#9e1b32]">{t("view")} →</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 font-semibold text-sm text-slate-600 disabled:opacity-40"
          >
            ←
          </button>
          <span className="text-sm font-semibold text-slate-500">
            {num(page, lang)} / {num(pages, lang)}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(pages, p + 1))}
            disabled={page >= pages}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 font-semibold text-sm text-slate-600 disabled:opacity-40"
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}
