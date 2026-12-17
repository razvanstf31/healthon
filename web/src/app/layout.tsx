import type { Metadata, Viewport } from "next";
import { TabBar } from "@/components/ui/tab-bar";
import "./fonts.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Expozom — aerul, apa și mâncarea, pe aceeași hartă",
  description: "Ce e, de ce și ce faci: apa, aerul și mâncarea din locul tău. Gratuit, fără cont.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#DCEEFF",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ro">
      <body>
        {/* pb: loc pentru bara plutitoare (68 px + butonul ridicat) și zona sigură a telefonului */}
        <main className="mx-auto min-h-dvh max-w-lg px-4 pb-[calc(120px+env(safe-area-inset-bottom))] pt-4">{children}</main>
        <TabBar />
      </body>
    </html>
  );
}
