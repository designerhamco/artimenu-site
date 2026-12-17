import { notFound } from "next/navigation";
import HomeHeroMotion from "@/components/marketing/HomeHeroMotion";
import { MarketingShell } from "@/components/marketing/MarketingPages";
import styles from "@/components/marketing/marketing.module.css";

export const metadata = { title: "Home hero recording source", robots: { index: false, follow: false } };

/**
 * The former scroll-driven home hero, kept only as the source that
 * scripts/record-hero-video.mjs films into public/assets/hero-video-v1.
 * The home page itself plays that film (HomeHeroVideo).
 */
export default function HeroSceneFixture() {
  if (process.env.NODE_ENV === "production") notFound();
  return <MarketingShell>
    <div className={`site-marketing-page ${styles.page}`} data-marketing-page="home">
      <HomeHeroMotion/>
      <div style={{ height: "100svh" }} id="device-platform"/>
    </div>
  </MarketingShell>;
}
