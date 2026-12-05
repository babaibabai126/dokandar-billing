"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useLang } from "@/components/LangProvider";
import { Icon, ICONS } from "@/components/icons";
import type { Lang } from "@/lib/i18n";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { lang, setLang, t } = useLang();
  const [state, setState] = useState<"checking" | "ok">("checking");

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/verify")
      .then((r) => {
        if (!alive) return;
        if (r.ok) setState("ok");
        else {
          try {
            localStorage.removeItem("bh_token");
          } catch {}
          router.replace("/login");
        }
      })
      .catch(() => alive && router.replace("/login"));
    return () => {
      alive = false;
    };
  }, [router, pathname]);

  const logout = async () => {
    if (!window.confirm(t("logoutConfirm"))) return;
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    try {
      localStorage.removeItem("bh_token");
    } catch {}
    router.replace("/login");
  };

  if (state === "checking") {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        {t("loading")}
      </div>
    );
  }

  const isActive = (path: string) => pathname === path || pathname.startsWith(path + "/");

  const navItems = [
    { href: "/", label: t("home"), icon: ICONS.home },
    { href: "/bills", label: t("bills"), icon: ICONS.receipt },
  ];
  const navItems2 = [
    { href: "/inventory", label: t("inventory"), icon: ICONS.box },
    { href: "/settings", label: t("settings"), icon: ICONS.gear },
  ];

  return (
    <div className="min-h-screen">
      {/* top bar */}
      <header className="no-print sticky top-0 z-40 bg-teal-600 text-white shadow-md">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center text-sm">
              দ্ব
            </span>
            <span className="truncate max-w-[40vw] md:max-w-none">{t("appName")}</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 ml-6">
            {[...navItems, { href: "/bill/new", label: t("newBill"), icon: ICONS.cart }, ...navItems2].map(
              (it) => (
                <Link
                  key={it.href}
                  href={it.href}
                  className={`px-3 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 ${
                    isActive(it.href) ? "bg-white/20" : "hover:bg-white/10"
                  }`}
                >
                  <Icon d={it.icon} size={16} />
                  {it.label}
                </Link>
              )
            )}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <div className="flex bg-white/15 rounded-full p-0.5 text-xs font-semibold">
              {(["bn", "en"] as Lang[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`px-2.5 py-1 rounded-full ${
                    lang === l ? "bg-white text-teal-700" : "text-white/80"
                  }`}
                >
                  {l === "bn" ? "বাংলা" : "EN"}
                </button>
              ))}
            </div>
            <button
              onClick={logout}
              title={t("logout")}
              className="p-2 rounded-lg hover:bg-white/10"
            >
              <Icon d={ICONS.logout} size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="print-wrap max-w-5xl mx-auto px-3 md:px-4 py-4 pb-28 md:pb-10">
        {children}
      </main>

      {/* bottom nav (mobile) */}
      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 h-16 items-center">
          {[navItems[0], navItems[1]].map((it) => (
            <Link
              key={it.href}
              href={it.href}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                isActive(it.href) ? "text-teal-600" : "text-slate-400"
              }`}
            >
              <Icon d={it.icon} size={22} />
              {it.label}
            </Link>
          ))}

          <Link
            href="/bill/new"
            className="flex flex-col items-center -mt-7"
            aria-label={t("newBill")}
          >
            <span className="w-14 h-14 rounded-full bg-teal-600 text-white flex items-center justify-center shadow-lg shadow-teal-600/30 border-4 border-white">
              <Icon d={ICONS.plus} size={26} />
            </span>
            <span className="text-[11px] font-bold text-teal-600 mt-0.5">{t("newBill")}</span>
          </Link>

          {navItems2.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                isActive(it.href) ? "text-teal-600" : "text-slate-400"
              }`}
            >
              <Icon d={it.icon} size={22} />
              {it.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
