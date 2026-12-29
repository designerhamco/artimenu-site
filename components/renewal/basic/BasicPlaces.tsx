"use client";
/* eslint-disable @next/next/no-img-element -- Photos that keep their size while the strip around them opens. */

import { useRef, useState } from "react";
import { BASIC_ASSETS, BASIC_PLACES } from "@/lib/basic-page";
import { useOnScreen } from "./useScene";
import styles from "./basic.module.css";

/** Four photos in a row; one is open at a time. Opens by itself until someone picks one. */
export default function BasicPlaces() {
  const [open, setOpen] = useState(0);
  const hold = useRef(false), picked = useRef(false);
  const ref = useOnScreen<HTMLDivElement>(() => {
    const timer = window.setInterval(() => { if (!hold.current && !picked.current) setOpen(current => (current + 1) % BASIC_PLACES.length); }, 3200);
    return () => window.clearInterval(timer);
  });
  return (
    <div ref={ref} className={styles.places} role="group" aria-label="메뉴판을 쓰는 자리" onPointerLeave={() => { hold.current = false; }} onBlur={() => { hold.current = false; }}>
      {BASIC_PLACES.map((place, index) => (
        <button key={place.file} type="button" aria-pressed={open === index}
          onClick={() => { picked.current = true; setOpen(index); }}
          onFocus={() => { hold.current = true; }}
          onPointerEnter={event => { if (event.pointerType === "mouse") { hold.current = true; setOpen(index); } }}>
          <img src={`${BASIC_ASSETS}${place.file}.webp`} alt={place.alt} loading="lazy" decoding="async" style={{ objectPosition: `${place.at} 50%` }} />
          <span className={styles.placeName} aria-hidden="true">{place.name}</span>
          <span className={styles.placeCopy}><b>{place.name}</b>{place.text}</span>
        </button>
      ))}
    </div>
  );
}
