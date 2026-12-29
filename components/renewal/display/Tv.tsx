"use client";
/* eslint-disable @next/next/no-img-element -- Real menu captures on a drawn TV. */

import type { CSSProperties, ReactNode } from "react";
import { DISPLAY_ASSETS } from "@/lib/display-page";
import { useOnScreen } from "../basic/useScene";
import styles from "./display.module.css";

/** The menu's own promotion video, silent and only while it can be seen; its first picture otherwise. */
function Promo({ on }: { on: boolean }) {
  const ref = useOnScreen<HTMLVideoElement>(video => {
    void video.play().catch(() => undefined);
    return () => video.pause();
  });
  return <video ref={ref} data-on={on || undefined} src={`${DISPLAY_ASSETS}promo.mp4`} poster={`${DISPLAY_ASSETS}promo.webp`} muted loop playsInline preload="none" disablePictureInPicture tabIndex={-1} />;
}

/** One TV; of its `pictures` the one at `now` shows. "video" is the promotion video. */
export default function Tv({ pictures, now = 0, hung, first, className = "", style, children }: { pictures: readonly string[]; now?: number; hung?: boolean; first?: boolean; className?: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div className={`${styles.hang} ${className}`} style={style}>
      {hung && <span className={styles.poles} />}
      <div className={styles.tv}>
        {pictures.map((name, index) => name === "video"
          ? <Promo key={name} on={index === now} />
          : <img key={name} data-on={index === now || undefined} src={`${DISPLAY_ASSETS}${name}.webp`} alt="" loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : undefined} decoding="async" />)}
        {children}
      </div>
    </div>
  );
}
