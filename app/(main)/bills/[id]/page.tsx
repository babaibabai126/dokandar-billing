"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { Icon, ICONS } from "@/components/icons";
import { Receipt, type ReceiptBill, type ReceiptSettings } from "@/components/Receipt";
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
        <h1 className="font-bold text-slate-800">{t("viewBill")}</h1>
        <div className="ml-auto flex gap-2">
          {bill && (
            <button onClick={() => window.print()} className="btn-primary px-4 py-2.5 text-sm flex items-center gap-1.5">
              <Icon d={ICONS.printer} size={16} /> {t("print")}
            </button>
          )}
          <button
            onClick={cancelBill}
            className="px-3 py-2.5 rounded-xl border-2 border-rose-200 text-rose-600 font-bold text-sm"
          >
            <Icon d={ICONS.trash} size={16} />
          </button>
        </div>
      </div>

      {bill && (
        <div className="flex flex-col items-center">
          {/* language switch for viewing the receipt */}
          <div className="no-print flex bg-white rounded-full p-1 shadow-sm border border-slate-200 mb-3">
            {(["bn", "en"] as Lang[]).map((l) => (
              <button
                key={l}
                onClick={() => setBillLang(l)}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold ${
                  billLang === l ? "bg-teal-600 text-white" : "text-slate-500"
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
