"use client";
/* eslint-disable @next/next/no-img-element -- Real menu captures placed on the drawn screens. */

import { useState } from "react";
import { DINING_ASSETS, DINING_PAGES, DINING_TURN_MS, nextDiningPage } from "@/lib/dining-page";
import { useOnScreen } from "../basic/useScene";
import styles from "./dining.module.css";

/** The tablet and the phone turn the same menu page together. */
export default function DiningScreens({ tablet, phone }: { tablet: string; phone: string }) {
  const [at, setAt] = useState(0);
  const ref = useOnScreen<HTMLDivElement>(() => {
    const timer = window.setInterval(() => setAt(nextDiningPage), DINING_TURN_MS);
    return () => window.clearInterval(timer);
  });
  const pages = (device: "tablet" | "phone") => (
    <div className={styles.pages} data-first={at === 0 || undefined} style={{ transform: `translateX(-${at * 100}%)` }}
      onTransitionEnd={event => { if (event.target === event.currentTarget && at === DINING_PAGES.length) setAt(0); }}>
      {[...DINING_PAGES, 0].map((page, index) => <img key={index} src={`${DINING_ASSETS}${device}-${page}.webp`} alt="" decoding="async" fetchPriority="low" />)}
    </div>
  );
  return (
    <div ref={ref} className={styles.screens}>
      <div className={styles.screen} data-device="tablet" style={{ transform: tablet }}>{pages("tablet")}</div>
      <div className={styles.screen} data-device="phone" style={{ transform: phone }}>{pages("phone")}<u /></div>
    </div>
  );
}
