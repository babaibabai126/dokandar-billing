"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import type { Lang } from "@/lib/i18n";

export default function LoginPage() {
  const router = useRouter();
  const { lang, setLang, t } = useLang();
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const [error, setError] = useState(false);
  const busyRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // already logged in? go home (replace keeps back-button sane)
  useEffect(() => {
    inputRef.current?.focus();
    fetch("/api/auth/verify")
      .then((r) => (r.ok ? router.replace("/") : null))
      .catch(() => {});
  }, [router]);

  const fail = () => {
    setError(true);
    setShake(true);
    setTimeout(() => setShake(false), 450);
    setPw("");
  };

  const submit = useCallback(async () => {
    if (busyRef.current || pw.length < 4) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pw }),
      });
      if (res.ok) {
        // keep the session token in localStorage: cookies are blocked inside
        // embedded preview iframes, so every API call sends this token as a
        // Bearer header instead (the fetch patch in app/layout.tsx).
        const data = await res.json().catch(() => null);
        if (data?.token) {
          try {
            localStorage.setItem("bh_token", String(data.token));
          } catch {}
        }
        router.replace("/");
        return;
      }
      fail();
    } catch {
      fail();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [pw, router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-gradient-to-b from-rose-50 via-orange-50 to-amber-50">
      <div className="absolute top-4 right-4 flex items-center gap-1 bg-white rounded-full p-1 shadow-sm">
        {(["bn", "en"] as Lang[]).map((l) => (
          <button
            key={l}
            onClick={() => setLang(l)}
            className={`px-3 py-1 rounded-full text-sm font-semibold ${
              lang === l ? "bg-[#9e1b32] text-white" : "text-slate-500"
            }`}
          >
            {l === "bn" ? "বাংলা" : "English"}
          </button>
        ))}
      </div>

      <div className="w-full max-w-xs">
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#a91d35] to-[#7a1426] text-white flex items-center justify-center text-3xl font-bold shadow-lg shadow-rose-900/30">
            দ্ব
          </div>
          <h1 className="mt-3 text-2xl font-bold text-slate-800">{t("appName")}</h1>
          <p className="text-sm text-slate-500 mt-1">{t("tagline")}</p>
        </div>

        <form
          className={`card p-5 ${shake ? "shake" : ""}`}
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <h2 className="text-center font-semibold text-slate-700">{t("loginTitle")}</h2>
          <p className="text-center text-xs text-slate-400 mt-1 mb-4">{t("loginHint")}</p>

          <div className="relative mb-4">
            <input
              ref={inputRef}
              type={show ? "text" : "password"}
              value={pw}
              onChange={(e) => {
                setPw(e.target.value);
                setError(false);
              }}
              placeholder="••••••••"
              autoComplete="current-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="field pr-16"
              inputMode="text"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold text-[#9e1b32] bg-rose-50 hover:bg-rose-100 rounded-lg px-2.5 py-1.5"
            >
              {show ? t("hidePassword") : t("showPassword")}
            </button>
          </div>

          <button
            type="submit"
            disabled={pw.length < 4 || busy}
            className="btn-primary w-full py-3 text-sm"
          >
            {busy ? t("loading") : t("login")}
          </button>

          {error && (
            <p className="text-center text-red-500 text-sm mt-4 font-medium">{t("wrongPassword")}</p>
          )}
        </form>

        <p className="text-center text-xs text-slate-400 mt-4">{t("passwordNote")}</p>
      </div>
    </div>
  );
}
