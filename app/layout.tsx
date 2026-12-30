import type { Metadata } from "next";
import { Suspense } from "react";
import UnsavedChangesDialog from "@/components/ui/UnsavedChangesDialog";
import { Toaster } from "@/app/components/ui/sonner";
import ScrollToTopOnPathChange from "@/app/components/navigation/ScrollToTopOnPathChange";
import { PROMO_BAND_BOOT_SCRIPT } from "@/lib/site-promo-band";
import "./globals.css";

export const metadata: Metadata = {
  title: "ArtiMenu | 모든 매장을 위한 디지털 메뉴판 플랫폼",
  description: "메뉴와 가격표를 하나의 링크로 관리하고, QR과 매장 디스플레이로 쉽게 보여주세요.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full scroll-smooth antialiased" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        {/* Marks the promo bands closed today before the first paint, so a closed band never flashes (lib/site-promo-band.ts). */}
        <script dangerouslySetInnerHTML={{ __html: PROMO_BAND_BOOT_SCRIPT }} />
        {children}
        <Suspense fallback={null}>
          <ScrollToTopOnPathChange />
        </Suspense>
        <UnsavedChangesDialog />
        <Toaster position="bottom-center" />
      </body>
    </html>
  );
}
