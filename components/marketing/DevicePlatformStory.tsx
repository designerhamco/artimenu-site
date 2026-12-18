/* eslint-disable @next/next/no-img-element -- Use the original monitor photo and calibrated local menu captures. */
"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  DEVICE_MONITOR_PHOTO, DEVICE_STAGES, clampDeviceProgress, deviceMorphAt,
} from "@/lib/device-platform-story";
import MarketingCopyReveal from "./MarketingCopyReveal";
import styles from "./DevicePlatformStory.module.css";

export default function DevicePlatformStory() {
  const start = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const story = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const visual = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ progress: 0, width: 0, height: 0, reduced: false });

  useEffect(() => {
    const marker = start.current, root = section.current, track = story.current;
    const sticky = stage.current, scene = visual.current;
    if (!marker || !root || !track || !sticky || !scene) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      const width = scene.clientWidth, height = scene.clientHeight, reduced = preference.matches;
      const inset = parseFloat(getComputedStyle(root).scrollMarginTop) || 0;
      const range = Math.max(1, track.offsetHeight - sticky.offsetHeight);
      const progress = reduced ? 0 : clampDeviceProgress((inset - marker.getBoundingClientRect().top) / range);
      setView(previous => previous.progress === progress && previous.width === width &&
        previous.height === height && previous.reduced === reduced ? previous : { progress, width, height, reduced });
    };
    let pending = 0;
    const schedule = () => {
      if (pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        update();
      });
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(scene);
    resize.observe(track);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    preference.addEventListener("change", schedule);
    update();

    const anchor = requestAnimationFrame(() => {
      if (location.hash === "#device-platform") {
        const inset = parseFloat(getComputedStyle(root).scrollMarginTop) || 0;
        const top = Math.ceil(window.scrollY + marker.getBoundingClientRect().top - inset);
        window.scrollTo({ top, behavior: "instant" });
        schedule();
      }
    });
    return () => {
      cancelAnimationFrame(pending);
      cancelAnimationFrame(anchor);
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      preference.removeEventListener("change", schedule);
    };
  }, []);

  const { progress, reduced } = view;
  const frame = deviceMorphAt(view.width, view.height, progress);
  const style = {
    "--device-width": `${frame.width}px`,
    "--device-height": `${frame.height}px`,
    "--device-bezel": `${frame.bezel}px`,
    "--device-radius": `${frame.radius}px`,
    "--device-rotation": `${frame.rotation}deg`,
    "--inner-width": `${Math.max(0, frame.width - 2 * frame.bezel)}px`,
    "--inner-height": `${Math.max(0, frame.height - 2 * frame.bezel)}px`,
    "--stand-height": `${frame.standHeight}px`,
    "--stand-lift": `${frame.standLift}px`,
    "--stand-top": `${frame.standTop}px`,
    "--stand-opacity": frame.standOpacity,
    "--shadow-top": `${frame.shadowTop}px`,
    "--shadow-width": `${frame.shadowWidth}px`,
    "--tablet-detail": frame.tabletDetail,
    "--phone-detail": frame.phoneDetail,
  } as CSSProperties;

  return <>
    <div ref={start} aria-hidden="true" />
    <section ref={section} id="device-platform" className={styles.section} aria-labelledby="device-platform-heading" data-device-section>
      <div ref={story} className={styles.story} data-device-platform data-progress={progress.toFixed(4)}
        data-device-index={frame.active} data-reduced={reduced} data-menu-template="cafe_sunday_line_a" data-image-mode="static">
        <div ref={stage} className={styles.stage} data-device-stage>
          <div className={`site-marketing-container ${styles.copy}`}>
            <MarketingCopyReveal className="site-stack-title">
              <h2 id="device-platform-heading" tabIndex={-1} className="type-section-title">어떤 기기에서도 사용할 수 있는 메뉴판</h2>
              <p className="type-body-lg site-copy-muted">매장 모니터부터 손님 휴대폰까지, 다양한 화면에서 메뉴판을 이용해 보세요.</p>
            </MarketingCopyReveal>
          </div>
          <MarketingCopyReveal className={`site-marketing-container ${styles.visual}`} delay={150}>
            <div ref={visual} className={styles.scene} style={style} role="img"
              aria-label="PC 모니터, 가로·세로 태블릿, 모바일에서 보는 멜로크레마 메뉴판">
              <div className={styles.shadow} />
              <div className={styles.stand} data-device-stand>
                <img src={DEVICE_MONITOR_PHOTO.src} width={DEVICE_MONITOR_PHOTO.width} height={DEVICE_MONITOR_PHOTO.height}
                  loading="lazy" decoding="async" alt="" style={{
                    width: DEVICE_MONITOR_PHOTO.width * frame.photoScale,
                    height: DEVICE_MONITOR_PHOTO.height * frame.photoScale,
                    left: -DEVICE_MONITOR_PHOTO.bodyX * frame.photoScale,
                    top: -DEVICE_MONITOR_PHOTO.standY * frame.photoScale,
                  }} />
              </div>
              <div className={styles.shell} data-device-body>
                <span className={styles.camera} />
                <div className={styles.screen} data-device-screen>
                  {DEVICE_STAGES.map((device, index) => (
                    <img key={device.id} className={index >= 2 ? styles.portrait : undefined}
                      src={device.src} loading="lazy" decoding="async" alt="" data-device-screen-scene={device.id}
                      style={{ opacity: frame.screenOpacity[index] }} />
                  ))}
                  <span className={styles.notch} />
                </div>
              </div>
            </div>
          </MarketingCopyReveal>
        </div>
      </div>
    </section>
  </>;
}
