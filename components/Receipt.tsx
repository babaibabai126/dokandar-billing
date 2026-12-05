"use client";

import { useLang } from "@/components/LangProvider";
import { fmtDateTime, money, num, paymentLabel, unitLabel } from "@/lib/utils";

export type ReceiptItem = {
  nameBn: string;
  nameEn: string;
  unit: string;
  qty: number;
  price: number;
  gstRate: number;
  taxable: number;
  gstAmount: number;
  lineTotal: number;
};

export type ReceiptBill = {
  billNo: string;
  type: string;
  customerName: string;
  customerPhone: string;
  grossTotal: number;
  discount: number;
  taxableTotal: number;
  cgst: number;
  sgst: number;
  total: number;
  paymentMethod: string;
  paidAmount: number;
  dueAmount: number;
  createdAt: string;
  items: ReceiptItem[];
};

export type ReceiptSettings = Record<string, string>;

export function Receipt({
  bill,
  settings,
  lang,
}: {
  bill: ReceiptBill;
  settings: ReceiptSettings;
  lang: "bn" | "en";
}) {
  const { t } = useLang();
  const isGst = bill.type === "GST";

  // rate-wise GST aggregation
  const byRate = new Map<number, { taxable: number; gst: number }>();
  for (const it of bill.items) {
    const r = it.gstRate || 0;
    const cur = byRate.get(r) ?? { taxable: 0, gst: 0 };
    cur.taxable += it.taxable;
    cur.gst += it.gstAmount;
    byRate.set(r, cur);
  }

  return (
    <div className="receipt p-3 md:p-4 text-left">
      <div className="text-center">
        <p className="text-lg font-bold leading-tight">{settings.shopNameBn || ""}</p>
        {settings.shopNameEn && (
          <p className="text-[11px] font-semibold text-slate-700">{settings.shopNameEn}</p>
        )}
        {settings.address && <p className="text-[10px] text-slate-600">{settings.address}</p>}
        {settings.phone && (
          <p className="text-[10px] text-slate-600">
            {t("phoneNo")}: {num(settings.phone, lang)}
          </p>
        )}
        {isGst && settings.gstin && (
          <p className="text-[10px] font-semibold text-slate-700">
            {t("gstin")}: {settings.gstin}
          </p>
        )}
        <p className="text-[11px] font-bold mt-1 underline underline-offset-2">
          {isGst ? t("taxInvoiceTitle") : t("cashMemoTitle")}
        </p>
      </div>

      <div className="dashed" />

      <div className="flex justify-between text-[11px]">
        <span className="font-semibold">
          {t("billNo")}: {bill.billNo}
        </span>
        <span>{fmtDateTime(bill.createdAt, lang)}</span>
      </div>
      <p className="text-[11px] mt-0.5">
        <span className="font-semibold">{t("billTo")}:</span>{" "}
        {bill.customerName || t("walkIn")}
        {bill.customerPhone ? ` • ${num(bill.customerPhone, lang)}` : ""}
      </p>

      <div className="dashed" />

      <table>
        <thead>
          <tr className="text-[10px] uppercase tracking-wide text-slate-500">
            <th className="text-left w-1/2">{t("item")}</th>
            <th className="text-center">{t("qty")}</th>
            {isGst && <th className="text-right">{t("gstCol")}</th>}
            <th className="text-right">{t("amount")}</th>
          </tr>
        </thead>
        <tbody>
          {bill.items.map((it, idx) => (
            <tr key={idx} className="border-t border-dotted border-slate-300">
              <td>
                <p className="font-semibold leading-snug">
                  {num(idx + 1, lang)}. {lang === "bn" ? it.nameBn : it.nameEn || it.nameBn}
                </p>
                {lang === "bn" ? it.nameEn : it.nameBn ? (
                  <p className="text-[10px] text-slate-500">
                    {lang === "bn" ? it.nameEn : it.nameBn}
                  </p>
                ) : null}
                <p className="text-[10px] text-slate-500">
                  {t("rate")}: {money(it.price, lang)}/{unitLabel(it.unit, lang)}
                </p>
              </td>
              <td className="text-center align-top pt-1">{num(it.qty, lang)}</td>
              {isGst && (
                <td className="text-right align-top pt-1 text-[10px]">
                  {num(it.gstRate, lang)}%
                  <br />
                  {money(it.gstAmount, lang)}
                </td>
              )}
              <td className="text-right align-top pt-1 font-semibold">
                {money(it.lineTotal, lang)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="dashed" />

      <div className="text-[12px] space-y-0.5">
        <div className="flex justify-between">
          <span>{t("subtotal")}</span>
          <span className="font-semibold">{money(bill.grossTotal, lang)}</span>
        </div>
        {bill.discount > 0 && (
          <div className="flex justify-between">
            <span>{t("discount")}</span>
            <span>-{money(bill.discount, lang)}</span>
          </div>
        )}
        {isGst && (
          <>
            <div className="flex justify-between">
              <span>{t("taxableValue")}</span>
              <span className="font-semibold">{money(bill.taxableTotal, lang)}</span>
            </div>
            {[...byRate.entries()]
              .filter(([r]) => r > 0)
              .sort((a, b) => a[0] - b[0])
              .map(([rate, v]) => (
                <div key={rate} className="flex justify-between text-[11px] text-slate-600">
                  <span>
                    {t("cgst")} {num(rate / 2, lang)}% + {t("sgst")} {num(rate / 2, lang)}%
                  </span>
                  <span>{money(v.gst, lang)}</span>
                </div>
              ))}
          </>
        )}
        <div className="flex justify-between items-center pt-1 mt-1 border-t border-slate-800">
          <span className="font-bold text-[14px]">{t("grandTotal")}</span>
          <span className="font-bold text-[14px]">{money(bill.total, lang)}</span>
        </div>
        <div className="flex justify-between text-[11px] pt-0.5">
          <span>
            {t("paymentLabel")}: {paymentLabel(bill.paymentMethod, lang)}
          </span>
          {bill.paymentMethod === "due" && (
            <span>
              {t("paidLabel")}: {money(bill.paidAmount, lang)} • {t("dueLabel")}:{" "}
              <b>{money(bill.dueAmount, lang)}</b>
            </span>
          )}
        </div>
        {bill.paymentMethod === "upi" && settings.upiId && (
          <p className="text-[10px] text-slate-600">
            {t("upiLabel")}: {settings.upiId}
          </p>
        )}
      </div>

      <div className="dashed" />
      <p className="text-[10px] text-slate-600 text-center">
        {t("itemsCountLabel")}: {num(bill.items.length, lang)} • {t("computerNote")}
      </p>
      <div className="text-center mt-2">
        <p className="text-[11px] font-semibold">
          {settings.footerNoteBn}
          {settings.footerNoteEn ? ` • ${settings.footerNoteEn}` : ""}
        </p>
        <p className="text-[10px] text-slate-500 mt-3 border-t border-slate-400 inline-block px-6 pt-0.5">
          {t("signatureLine")}
        </p>
      </div>
    </div>
  );
}
