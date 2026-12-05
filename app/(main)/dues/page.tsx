"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLang } from "@/components/LangProvider";
import { Icon, ICONS } from "@/components/icons";
import { fmtDateTime, money, num, r2 } from "@/lib/utils";

type DueBill = {
  id: number;
  billNo: string;
  type: string;
  customerName: string;
  customerPhone: string;
  total: number;
  paidAmount: number;
  dueAmount: number;
  createdAt: string;
};

export default function DuesPage() {
  const { lang, t } = useLang();
  const [items, setItems] = useState<DueBill[]>([]);
  const [totalDue, setTotalDue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [settle, setSettle] = useState<DueBill | null>(null);
  const [amount, setAmount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/bills?due=1&pageSize=50")
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setItems(d.items);
          const sum = d.items.reduce((acc: number, b: DueBill) => acc + b.dueAmount, 0);
          setTotalDue(r2(sum));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter(
      (b) =>
        b.billNo.toLowerCase().includes(s) ||
        b.customerName.toLowerCase().includes(s)
    );
  }, [items, q]);

  const openSettle = (b: DueBill) => {
    setSettle(b);
    setAmount(b.dueAmount);
    setMsg("");
  };

  const doSettle = async () => {
    if (!settle) return;
    if (!isFinite(amount) || amount <= 0) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/bills/${settle.id}/settle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
      });
      const d = await res.json();
      if (d.ok) {
        setSettle(null);
        setMsg(t("collected"));
        load();
      } else if (d.error === "no_due") {
        setMsg(t("noDues"));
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

  return (
    <div className="space-y-4">
      {/* total due banner */}
      <section className="stat stat-rose p-5">
        <div className="flex items-start justify-between relative z-10">
          <div>
            <p className="text-xs font-semibold text-white/80 tracking-wide">{t("totalDue")}</p>
            <p className="text-4xl font-extrabold mt-1">{money(totalDue, lang)}</p>
            <p className="text-xs text-white/80 mt-1 font-semibold">
              {num(items.length, lang)} {t("dueBillsCount")}
            </p>
          </div>
          <span className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
            <Icon d={ICONS.piggy} size={26} />
          </span>
        </div>
      </section>

      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
          <Icon d={ICONS.search} size={18} />
        </span>
        <input className="field pl-10" placeholder={t("searchBill")} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {msg && !settle && <p className="text-sm font-bold text-emerald-600 text-center">{msg}</p>}

      {/* settle modal */}
      {settle && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl p-4 pop">
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-extrabold text-slate-800">{t("collectPayment")}</h2>
              <button onClick={() => setSettle(null)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg">
                <Icon d={ICONS.x} size={18} />
              </button>
            </div>
            <div className="bg-rose-50 rounded-xl p-3 mt-2">
              <p className="text-xs text-slate-500 font-semibold">{settle.billNo}</p>
              <p className="font-bold text-sm text-slate-800">{settle.customerName || t("walkIn")}</p>
              <div className="flex justify-between text-sm mt-1.5">
                <span className="text-slate-500">{t("totalCol")}: <b>{money(settle.total, lang)}</b></span>
                <span className="text-rose-600 font-bold">
                  {t("dueLabel")}: {money(settle.dueAmount, lang)}
                </span>
              </div>
            </div>
            <div className="mt-3">
              <label className="text-[11px] font-bold text-slate-400">{t("settleAmount")}</label>
              <input
                className="field"
                type="number"
                inputMode="decimal"
                min={0}
                max={settle.dueAmount}
                value={amount}
                onChange={(e) => setAmount(Math.min(settle.dueAmount, Math.max(0, Number(e.target.value))))}
              />
            </div>
            <div className="flex gap-1.5 mt-2">
              <button onClick={() => setAmount(r2(settle.dueAmount / 2))} className="chip flex-1 text-center">{t("settleHalf")}</button>
              <button onClick={() => setAmount(settle.dueAmount)} className="chip chip-on flex-1 text-center">{t("settleFull")}</button>
            </div>
            {msg && <p className="text-sm font-bold text-rose-600 mt-2">{msg}</p>}
            <div className="flex gap-2 mt-3">
              <button onClick={doSettle} disabled={busy || amount <= 0} className="btn-primary flex-1 py-3 text-sm flex items-center justify-center gap-1.5">
                <Icon d={ICONS.check} size={16} /> {busy ? t("loading") : t("collectPayment")}
              </button>
              <button onClick={() => setSettle(null)} className="px-4 py-3 text-sm font-bold text-slate-500 bg-slate-100 rounded-xl">
                {t("cancel")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* list */}
      {loading ? (
        <div className="card py-10 text-center text-slate-400 text-sm">{t("loading")}</div>
      ) : filtered.length === 0 ? (
        <div className="card p-8 text-center">
          <span className="w-14 h-14 mx-auto rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mb-3">
            <Icon d={ICONS.check} size={28} />
          </span>
          <p className="font-bold text-slate-600">{t("noDues")}</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((b) => (
            <div key={b.id} className="card p-3.5">
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link href={`/bills/${b.id}`} className="text-xs font-mono font-bold text-[#9e1b32]">
                      {b.billNo}
                    </Link>
                    <span className="text-sm font-bold text-slate-700 truncate">
                      {b.customerName || t("walkIn")}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{fmtDateTime(b.createdAt, lang)}</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {t("totalCol")}: <b>{money(b.total, lang)}</b> • {t("paidLabel")}:{" "}
                    <b className="text-emerald-600">{money(b.paidAmount, lang)}</b> •{" "}
                    <span className="text-rose-600 font-bold">
                      {t("dueLabel")}: {money(b.dueAmount, lang)}
                    </span>
                  </p>
                </div>
                <button
                  onClick={() => openSettle(b)}
                  className="btn-primary px-3.5 py-2.5 text-xs flex items-center gap-1.5 shrink-0"
                >
                  <Icon d={ICONS.wallet} size={14} /> {t("collectPayment")}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
