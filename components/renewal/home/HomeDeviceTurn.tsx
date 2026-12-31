/* eslint-disable @next/next/no-img-element -- Pre-encoded local stills shared with the scroll canvas. */
"use client";

import { useCallback, useEffect, useRef } from "react";
import { HOME_ASSETS, homePicture, TURN_DEVICES, TURN_FRAMES, TURN_PHONE_STEP, heldPosition, turnFrame } from "@/lib/home-story";
import { prefersStill, usePinned } from "./usePinned";
import styles from "./home.module.css";

const TURN = `${HOME_ASSETS}turn/`;
/** The same picture is drawn a little larger on phones as the device gets smaller. */
const PHONE_SCALE = [1, 1.14, 1.16, 1.34];

/** One device turns into the next (TV → monitor → tablet → phone) with the scroll. */
export default function HomeDeviceTurn() {
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const goal = useRef(0);
  const move = useCallback((position: number) => {
    goal.current = heldPosition(position, .14);
    if (stage.current) stage.current.dataset.device = String(Math.round(position));
  }, []);
  usePinned(section, TURN_DEVICES, move);

  useEffect(() => {
    const box = stage.current, view = canvas.current, root = section.current, paint = view?.getContext("2d");
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!box || !view || !root || !paint || prefersStill() || saving) return;
    let frame = 0, near = false, ready = false, stopped = false, shown = goal.current, last = "";
    let turning: HTMLImageElement[] = [], step = 1;
    const rest = [...box.querySelectorAll("img")];
    const small = window.matchMedia("(max-width: 767px)");
    const draw = () => {
      const delta = goal.current - shown;
      shown = Math.abs(delta) < .004 ? goal.current : shown + delta * .22;
      const whole = Number.isInteger(shown), picture = whole ? rest[shown] : turning[Math.round(turnFrame(shown) / step)];
      const key = `${whole ? "rest" : "turn"}-${whole ? shown : turnFrame(shown)}-${view.width}`;
      const from = Math.min(TURN_DEVICES - 2, Math.floor(shown));
      view.style.transform = small.matches ? `scale(${PHONE_SCALE[from] + (PHONE_SCALE[from + 1] - PHONE_SCALE[from]) * (shown - from)})` : "";
      if (key !== last && picture?.naturalWidth) {
        last = key;
        paint.clearRect(0, 0, view.width, view.height);
        paint.drawImage(picture, 0, 0, view.width, view.height);
        box.dataset.live = "true";
      }
      frame = near ? requestAnimationFrame(draw) : 0;
    };
    const load = async () => {
      if (turning.length) return;
      const phone = small.matches;
      step = phone ? TURN_PHONE_STEP : 1;
      view.width = phone ? 1000 : 2000;
      view.height = view.width * 1.1;
      const source = (file: string) => { const image = new Image(); image.src = `${phone ? `${HOME_ASSETS}phone/turn/` : TURN}${file}.webp`; return image; };
      const pictures = turning = Array.from({ length: (TURN_FRAMES - 1) / step + 1 }, (_, index) => source(String(index).padStart(2, "0")));
      await Promise.all(pictures.map(image => image.complete ? null : new Promise<void>(done => { image.onload = image.onerror = () => done(); })));
      if (turning !== pictures) return;
      ready = !stopped;
      if (ready && near && !frame) { shown = goal.current; frame = requestAnimationFrame(draw); }
    };
    /** Phones let go of the pictures once the section is passed: 300MB of them made iPhones reload the page (2026-12-31). */
    const release = () => {
      if (!turning.length || !small.matches) return;
      for (const image of turning) image.src = "";
      turning = []; ready = false; last = "";
      delete box.dataset.live;
    };
    // Fetch the turning pictures only when the section is about to be reached.
    const observer = new IntersectionObserver(entries => {
      near = entries[entries.length - 1].isIntersecting;
      if (near) void load(); else release();
      if (near && ready && !frame) frame = requestAnimationFrame(draw);
    }, { rootMargin: "100% 0px" });
    observer.observe(root);
    return () => { stopped = true; near = false; release(); observer.disconnect(); cancelAnimationFrame(frame); };
  }, []);

  return (
    <section ref={section} id="device-platform" className={styles.turn} aria-labelledby="home-devices" data-home-section="devices">
      <div className={styles.pin}>
        <h2 id="home-devices" className={styles.title}>한 번 만들면,<br />모든 화면에</h2>
        <div className={styles.turnPanel}>
          <div ref={stage} className={styles.turnStage} data-device="0" role="img" aria-label="TV, 모니터, 태블릿, 휴대폰에 같은 메뉴판이 보이는 모습">
            {Array.from({ length: TURN_DEVICES }, (_, index) => <img key={index} {...homePicture(`turn/rest-${index}`, 2000, 1000)} width={2000} height={2200} alt="" loading="lazy" decoding="async" />)}
            <canvas ref={canvas} width={1000} height={1100} aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
