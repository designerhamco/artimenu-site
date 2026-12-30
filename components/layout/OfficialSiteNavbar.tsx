"use client";

import { usePathname } from "next/navigation";

import Navbar from "@/app/components/layout/Navbar";
import { getSiteHeaderSurface, hasHeroBehindHeader, hasScrollTopButton } from "@/lib/site-header-policy";
import ScrollToTopButton from "@/app/components/ui/ScrollToTop";
import AmPromoBand from "@/components/renewal/AmPromoBand";
import AiSupportChatLauncher from "@/app/support/chat/AiSupportChatLauncher";

export default function OfficialSiteNavbar({ showSupportLauncher = true }: { showSupportLauncher?: boolean }) {
  const pathname = usePathname();
  const shouldShowSupportLauncher =
    showSupportLauncher &&
    !pathname.startsWith("/menu/") &&
    !pathname.startsWith("/m/") &&
    !pathname.includes("/preview");

  return (
    <>
      <AmPromoBand pathname={pathname} />
      <Navbar />
      {shouldShowSupportLauncher ? <AiSupportChatLauncher /> : null}
      {hasScrollTopButton(pathname) ? <ScrollToTopButton adaptToBackdrop /> : null}
      <div className="site-header-spacer" data-header-surface={getSiteHeaderSurface(pathname)} data-home-hero={hasHeroBehindHeader(pathname) || undefined} aria-hidden="true" />
    </>
  );
}
