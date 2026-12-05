"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { Icon, ICONS } from "@/components/icons";
import type { Lang } from "@/lib/i18n";

export default function SettingsPage() {
  const router = useRouter();
  const { lang, setLang, t } = useLang();
  const [s, setS] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [newPw2, setNewPw2] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [showPw, setShowPw] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => d.ok && setS(d.settings))
      .catch(() => {});
  }, []);

  const save = async () => {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(s),
      });
      const d = await res.json();
      if (d.ok) {
        setS(d.settings);
        setMsg(t("settingsSaved"));
      } else setMsg(t("errorGeneric"));
    } catch {
      setMsg(t("errorGeneric"));
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async () => {
    setPwMsg("");
    if (newPw.length < 4) {
      setPwMsg(t("passwordInvalid"));
      return;
    }
    if (newPw !== newPw2) {
      setPwMsg(t("passwordMismatch"));
      return;
    }
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPassword: oldPw, newPassword: newPw }),
      });
      const d = await res.json();
      if (d.ok) {
        setPwMsg(t("passwordChanged"));
        setOldPw("");
        setNewPw("");
        setNewPw2("");
      } else if (d.error === "wrong_old") {
        setPwMsg(t("wrongPassword"));
      } else if (d.error === "invalid_password") {
        setPwMsg(t("passwordInvalid"));
      } else {
        setPwMsg(t("errorGeneric"));
      }
    } catch {
      setPwMsg(t("errorGeneric"));
    }
  };

  const field = (key: string, label: string, opts?: { area?: boolean; tel?: boolean }) => (
    <div>
      <label className="text-[11px] font-semibold text-slate-400">{label}</label>
      {opts?.area ? (
        <textarea
          className="field mt-1"
          rows={2}
          value={s[key] ?? ""}
          onChange={(e) => setS({ ...s, [key]: e.target.value })}
        />
      ) : (
        <input
          className="field mt-1"
          inputMode={opts?.tel ? "tel" : undefined}
          value={s[key] ?? ""}
          onChange={(e) => setS({ ...s, [key]: e.target.value })}
        />
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* language */}
      <div className="card p-4">
        <p className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
          <Icon d={ICONS.globe} size={18} className="text-[#9e1b32]" /> {t("language")}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(["bn", "en"] as Lang[]).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              className={`py-3 rounded-xl font-bold text-sm border-2 ${
                lang === l ? "border-[#9e1b32] bg-rose-50 text-[#9e1b32]" : "border-slate-200 text-slate-500"
              }`}
            >
              {l === "bn" ? "বাংলা (ডিফল্ট)" : "English"}
            </button>
          ))}
        </div>
      </div>

      {/* shop info */}
      <div className="card p-4 space-y-3">
        <p className="text-sm font-bold text-slate-700 flex items-center gap-2">
          <Icon d={ICONS.receipt} size={18} className="text-[#9e1b32]" /> {t("shopInfo")}
        </p>
        {field("shopNameBn", t("shopNameBn"))}
        {field("shopNameEn", t("shopNameEn"))}
        {field("address", t("address"), { area: true })}
        {field("phone", t("phoneNo"), { tel: true })}
        {field("gstin", t("gstinNo"))}
        {field("upiId", t("upiIdField"))}
        {field("footerNoteBn", t("footerNoteBn"))}
        {field("footerNoteEn", t("footerNoteEn"))}

        <label className="flex items-start gap-3 pt-1">
          <input
            type="checkbox"
            className="mt-1 w-5 h-5 accent-[#9e1b32]"
            checked={s.priceIncludesGst === "1"}
            onChange={(e) => setS({ ...s, priceIncludesGst: e.target.checked ? "1" : "0" })}
          />
          <span>
            <span className="text-sm font-semibold text-slate-700 block">{t("priceIncludesGst")}</span>
            <span className="text-xs text-slate-400">{t("priceIncludesGstHint")}</span>
          </span>
        </label>

        {msg && <p className="text-sm font-semibold text-[#9e1b32]">{msg}</p>}
        <button onClick={save} disabled={busy} className="btn-primary w-full py-3 text-sm">
          {busy ? t("loading") : t("save")}
        </button>
      </div>

      {/* change password */}
      <div className="card p-4 space-y-3">
        <p className="text-sm font-bold text-slate-700 flex items-center gap-2">
          <Icon d={ICONS.gear} size={18} className="text-[#9e1b32]" /> {t("changePasswordTitle")}
        </p>
        <input
          className="field"
          type={showPw ? "text" : "password"}
          autoComplete="current-password"
          placeholder={t("oldPassword")}
          value={oldPw}
          onChange={(e) => setOldPw(e.target.value)}
        />
        <input
          className="field"
          type={showPw ? "text" : "password"}
          autoComplete="new-password"
          placeholder={t("newPassword")}
          value={newPw}
          onChange={(e) => setNewPw(e.target.value)}
        />
        <input
          className="field"
          type={showPw ? "text" : "password"}
          autoComplete="new-password"
          placeholder={t("confirmNewPassword")}
          value={newPw2}
          onChange={(e) => setNewPw2(e.target.value)}
        />
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-500 select-none">
          <input
            type="checkbox"
            className="w-4 h-4 accent-[#9e1b32]"
            checked={showPw}
            onChange={(e) => setShowPw(e.target.checked)}
          />
          {showPw ? t("hidePassword") : t("showPassword")}
        </label>
        {pwMsg && <p className="text-sm font-semibold text-[#9e1b32]">{pwMsg}</p>}
        <button onClick={changePassword} className="btn-primary w-full py-3 text-sm">
          {t("save")}
        </button>
      </div>

      {/* about */}
      <div className="card p-4">
        <p className="text-sm font-bold text-slate-700">{t("appInfo")}</p>
        <p className="text-xs text-slate-400 mt-1">{t("appVersion")}</p>
        <p className="text-xs text-slate-400 mt-1">{t("appName")} • {t("tagline")}</p>
      </div>
    </div>
  );
}
