"use client";
/* eslint-disable @next/next/no-img-element -- Real menu captures inside a drawn phone. */

import { useState } from "react";
import { BASIC_ASSETS, BASIC_LOOKS, lookPlace } from "@/lib/basic-page";
import { useOnScreen } from "./useScene";
import styles from "./basic.module.css";

/** The menu's design keeps changing: the next phone moves to the front. */
export default function BasicLooks() {
  const [turns, setTurns] = useState(0);
  const ref = useOnScreen<HTMLDivElement>(() => {
    const timer = window.setInterval(() => setTurns(current => (current + 1) % BASIC_LOOKS.length), 2400);
    return () => window.clearInterval(timer);
  });
  return (
    <div ref={ref} className={styles.looks} aria-hidden="true">
      {BASIC_LOOKS.map((name, index) => <i key={name} data-place={lookPlace(index, turns)}><img src={`${BASIC_ASSETS}look-${name}.webp`} alt="" loading="lazy" decoding="async" /></i>)}
    </div>
  );
}
