"use client";
/* eslint-disable @next/next/no-img-element -- Captures of the real counter, kitchen and pickup screens. */

import type { Ref } from "react";
import { HERO_SCENE, HERO_SCREENS, OPERATIONS_ASSETS } from "@/lib/operations-page";
import { useScene } from "../basic/useScene";
import styles from "./operations.module.css";

/** The same order on the store's tablet and on a phone. */
export default function HeroDevices() {
  const { ref, step } = useScene(HERO_SCENE), now = step.k;
  const screens = (device: "tablet" | "phone") => HERO_SCREENS.map(name => <img key={name} src={`${OPERATIONS_ASSETS}${device}-${name}.webp`} alt="" data-on={name === now || undefined} decoding="async" fetchPriority={name === "counter1" ? "high" : "low"} />);
  return (
    <div ref={ref as Ref<HTMLDivElement>} className={styles.devices} role="img" aria-label="같은 주문이 매장 태블릿과 휴대폰에 동시에 뜨는 모습">
      <div className={styles.tablet}><div className={styles.screen}>{screens("tablet")}</div></div>
      <div className={styles.phone}><div className={styles.screen}>{screens("phone")}</div></div>
    </div>
  );
}
