"use client";
/* eslint-disable @next/next/no-img-element -- Real menu captures inside a drawn phone. */

import { useState } from "react";
import { BASIC_ASSETS, BASIC_LOOKS, lookPlace } from "@/lib/basic-page";
import { useOnScreen } from "./useScene";
import styles from "./basic.module.css";

const PHONES = BASIC_LOOKS.map(name => `${BASIC_ASSETS}look-${name}.webp`);

/** The menu's design keeps changing: the next screen moves to the front. Six pictures; `tablets` draws them wide, `tvs` on TVs. */
export default function BasicLooks({ pictures = PHONES, tablets = false, tvs = false }: { pictures?: readonly string[]; tablets?: boolean; tvs?: boolean }) {
  const [turns, setTurns] = useState(0);
  const ref = useOnScreen<HTMLDivElement>(() => {
    const timer = window.setInterval(() => setTurns(current => (current + 1) % pictures.length), 2400);
    return () => window.clearInterval(timer);
  });
  return (
    <div ref={ref} className={styles.looks} data-tablets={tablets || tvs || undefined} data-tvs={tvs || undefined} aria-hidden="true">
      {pictures.map((src, index) => <i key={src} data-place={lookPlace(index, turns)}><img src={src} alt="" loading="lazy" decoding="async" /></i>)}
    </div>
  );
}
