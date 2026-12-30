/* eslint-disable @next/next/no-img-element -- The same pictures are the wall's textures. */
"use client";

import { useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { homePicture, WALL_TEMPLATES } from "@/lib/home-story";
import { prefersStill, usePinned } from "./usePinned";
import { createWall } from "./wall-renderer";
import styles from "./home.module.css";

const COUNT = WALL_TEMPLATES.length;

/** Templates hang on a gently curved wall and pass by with the scroll; without WebGL they are a plain row. */
export default function HomeTemplateWall() {
  const section = useRef<HTMLDivElement>(null), row = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const goal = useRef(0);
  const move = useCallback((position: number) => { goal.current = position; }, []);
  usePinned(section, COUNT, move);

  useEffect(() => {
    const root = section.current, view = canvas.current, strip = row.current;
    if (!root || !view || !strip) return;
    if (prefersStill()) return;
    let frame = 0, near = false, stopped = false, shown = 0, wall: ReturnType<typeof createWall> = null;
    const flat = () => { root.dataset.wall = "flat"; };
    const draw = () => {
      const delta = goal.current - shown;
      shown = Math.abs(delta) < .0004 ? goal.current : shown + delta * .16;
      wall?.draw(shown, window.innerWidth < 768);
      frame = near ? requestAnimationFrame(draw) : 0;
    };
    const start = async () => {
      try {
        const pictures = [...strip.querySelectorAll("img")];
        for (const picture of pictures) picture.loading = "eager";
        await Promise.all(pictures.map(picture => picture.decode()));
        if (stopped) return;
        wall = createWall(view, pictures, window.innerWidth < 768);
        if (!wall) return flat();
        shown = goal.current;
        wall.draw(shown, window.innerWidth < 768);
        root.dataset.wall = "ready";
        if (near && !frame) frame = requestAnimationFrame(draw);
      } catch { if (!stopped) flat(); }
    };
    let started = false;
    const observer = new IntersectionObserver(entries => {
      near = entries[entries.length - 1].isIntersecting;
      if (near && !started) { started = true; void start(); }
      if (near && wall && !frame) { shown = goal.current; frame = requestAnimationFrame(draw); }
    }, { rootMargin: "100% 0px" });
    observer.observe(root);
    const lost = () => { near = false; wall = null; flat(); };
    view.addEventListener("webglcontextlost", lost);
    return () => { stopped = true; near = false; observer.disconnect(); cancelAnimationFrame(frame); view.removeEventListener("webglcontextlost", lost); wall?.dispose(); };
  }, []);

  return (
    <div ref={section} className={styles.wall}>
      <div className={styles.wallPin}>
        <div className={styles.column}>
          <h2 id="home-templates" className={styles.title}>골라 쓰는<br />디자인</h2>
          <p className={styles.lead}>템플릿을 고르고 사진과 글자만 바꾸면 돼요.</p>
          <Link href="/templates" className={styles.quietButton}>템플릿 모두 보기</Link>
        </div>
        <div className={styles.wallView}>
          <div ref={row} className={styles.wallRow}>
            {WALL_TEMPLATES.map(([file, name]) => <img key={file} {...homePicture(`wall-${file}`, 1280, 640)} width={1280} height={800} alt={`${name} 템플릿`} loading="lazy" />)}
          </div>
          <canvas ref={canvas} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
