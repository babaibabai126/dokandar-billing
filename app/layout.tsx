import type { Metadata, Viewport } from "next";
import { LangProvider } from "@/components/LangProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "দোকানদার ভাণ্ডার — Billing",
  description: "Bangla + English billing with GST & inventory",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0d9488",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Patches window.fetch before hydration so every API request carries the
  // session token from localStorage. Needed because embedded preview panels
  // run the app in a cross-site iframe where browsers block cookies.
  const bootstrap = `(function(){
  try {
    var orig = window.fetch.bind(window);
    window.fetch = function (input, init) {
      try {
        var token = null;
        try { token = window.localStorage.getItem("bh_token"); } catch (e) {}
        if (token) {
          if (input instanceof Request) {
            var h = new Headers(input.headers);
            if (!h.has("Authorization")) h.set("Authorization", "Bearer " + token);
            input = new Request(input, { headers: h });
          } else {
            init = init ? Object.assign({}, init) : {};
            var h2 = new Headers(init.headers || {});
            if (!h2.has("Authorization")) h2.set("Authorization", "Bearer " + token);
            init.headers = h2;
          }
        }
      } catch (e) {}
      return orig(input, init);
    };
  } catch (e) {}
})();`;
  return (
    <html lang="bn">
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootstrap }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <LangProvider>{children}</LangProvider>
      </body>
    </html>
  );
}
