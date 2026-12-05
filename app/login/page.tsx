"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import type { Lang } from "@/lib/i18n";
import { toBn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const { lang, setLang, t } = useLang();
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const tried = useRef(false);

  // already logged in? go home (replace keeps back-button sane)
  useEffect(() => {
    fetch("/api/auth/verify")
      .then((r) => (r.ok ? router.replace("/") : null))
      .catch(() => {});
  }, [router]);

  const submit = async (p: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: p }),
      });
      if (res.ok) {
        router.replace("/");
        return;
      }
      setShake(true);
      setTimeout(() => setShake(false), 450);
      setPin("");
    } finally {
      setBusy(false);
    }
  };

  const press = (d: string) => {
    if (busy) return;
    const next = (pin + d).slice(0, 4);
    setPin(next);
    if (next.length === 4 && !tried.current) {
      tried.current = true;
      submit(next).finally(() => {
        tried.current = false;
      });
    }
  };

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "<"];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-gradient-to-b from-teal-50 to-slate-100">
      <div className="absolute top-4 right-4 flex items-center gap-1 bg-white rounded-full p-1 shadow-sm">
        {(["bn", "en"] as Lang[]).map((l) => (
          <button
            key={l}
            onClick={() => setLang(l)}
            className={`px-3 py-1 rounded-full text-sm font-semibold ${
              lang === l ? "bg-teal-600 text-white" : "text-slate-500"
            }`}
          >
            {l === "bn" ? "বাংলা" : "English"}
          </button>
        ))}
      </div>

      <div className="w-full max-w-xs">
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-teal-600 text-white flex items-center justify-center text-3xl font-bold shadow-lg">
            দ্ব
          </div>
          <h1 className="mt-3 text-2xl font-bold text-slate-800">{t("appName")}</h1>
          <p className="text-sm text-slate-500 mt-1">{t("tagline")}</p>
        </div>

        <div className={`card p-5 ${shake ? "shake" : ""}`}>
          <h2 className="text-center font-semibold text-slate-700">{t("loginTitle")}</h2>
          <p className="text-center text-xs text-slate-400 mt-1 mb-4">{t("loginHint")}</p>

          <div className="flex justify-center gap-3 mb-5" aria-label="pin">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`w-4 h-4 rounded-full border-2 ${
                  pin.length > i ? "bg-teal-600 border-teal-600" : "border-slate-300"
                }`}
              />
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3">
            {keys.map((k) => (
              <button
                key={k}
                onClick={() => {
                  if (k === "C") setPin("");
                  else if (k === "<") setPin(pin.slice(0, -1));
                  else press(k);
                }}
                className="h-14 rounded-xl bg-slate-50 hover:bg-teal-50 active:bg-teal-100 text-xl font-semibold text-slate-700 transition-colors select-none"
              >
                {k === "C" ? t("clear") : k === "<" ? "⌫" : lang === "bn" ? toBn(k) : k}
              </button>
            ))}
          </div>

          {busy && <p className="text-center text-teal-600 text-sm mt-4">{t("loading")}</p>}
          {shake && (
            <p className="text-center text-red-500 text-sm mt-4 font-medium">{t("wrongPin")}</p>
          )}
        </div>

        <p className="text-center text-xs text-slate-400 mt-4">{t("pinNote")}</p>
      </div>
    </div>
  );
}
