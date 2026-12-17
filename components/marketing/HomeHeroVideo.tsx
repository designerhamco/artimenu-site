"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Pause, Play } from "@/app/components/ui/site-icon";
import { HERO_CAFE_CHAPTERS } from "@/lib/hero-cafe-motion";
import { HERO_VIDEO_ASSETS, HERO_VIDEO_EDGES, heroVideoChapterAt, heroVideoSrc, pickHeroVideoSource, type HeroVideoSource } from "@/lib/hero-video";
import { HOME_START_EVENT } from "@/lib/service-home-scroll";
import StoryProgress from "./StoryProgress";
import styles from "./HomeHeroVideo.module.css";

/** One screen tall hero that plays the recorded scenes like a film; the page scrolls normally. */
export default function HomeHeroVideo() {
  const root = useRef<HTMLElement>(null), video = useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion() ?? false;
  const [source, setSource] = useState<HeroVideoSource | null>(null);
  const [time, setTime] = useState(0);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  // The person's own pause wins over scrolling back into view.
  const [held, setHeld] = useState(false);
  const inView = useRef(true);
  const { chapter, fraction } = heroVideoChapterAt(time);
  const scene = HERO_CAFE_CHAPTERS[chapter];
  const Heading = chapter === 0 ? "h1" : "h2";

  useEffect(() => {
    const portrait = window.matchMedia("(orientation: portrait)");
    const update = () => setSource(current => {
      const next = pickHeroVideoSource(window.innerWidth, window.innerHeight, window.devicePixelRatio);
      // Never swap a landscape film for a smaller one once it has loaded.
      if (current === "1920" && next === "1280") return current;
      return next;
    });
    update();
    portrait.addEventListener("change", update);
    return () => portrait.removeEventListener("change", update);
  }, []);

  const resume = useCallback(() => {
    const element = video.current;
    if (!element || held || reduced || !inView.current || document.hidden) return;
    void element.play().catch(() => {});
  }, [held, reduced]);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      inView.current = entry.isIntersecting;
      if (entry.isIntersecting) resume(); else video.current?.pause();
    }, { threshold: 0.05 });
    observer.observe(element);
    const visibility = () => { if (document.hidden) video.current?.pause(); else resume(); };
    document.addEventListener("visibilitychange", visibility);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", visibility); };
  }, [resume]);

  useEffect(() => { if (ready) resume(); }, [ready, resume]);

  // Follow the film every frame while it plays so captions and bars stay in step.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const element = video.current;
      if (element) setTime(current => Math.abs(current - element.currentTime) < 0.02 ? current : element.currentTime);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  useEffect(() => {
    const restart = () => {
      const element = video.current;
      setHeld(false);
      setTime(0);
      if (element) { element.currentTime = 0; void element.play().catch(() => {}); }
    };
    window.addEventListener(HOME_START_EVENT, restart);
    return () => window.removeEventListener(HOME_START_EVENT, restart);
  }, []);

  const select = useCallback((index: number) => {
    const element = video.current;
    const at = HERO_VIDEO_EDGES[index] + 0.01;
    setTime(at);
    if (!element) return;
    element.currentTime = at;
    if (!held && !reduced) void element.play().catch(() => {});
  }, [held, reduced]);

  const toggle = () => {
    const element = video.current;
    if (!element) return;
    if (element.paused) { setHeld(false); void element.play().catch(() => {}); }
    else { setHeld(true); element.pause(); }
  };

  return <section ref={root} className={styles.hero} data-hero-motion data-hero-video={source ?? "pending"} data-chapter={chapter} data-ready={ready} data-playing={playing}>
    <picture className={styles.poster}>
      <source media="(orientation: portrait)" srcSet={`${HERO_VIDEO_ASSETS}poster-mobile.jpg`}/>
      <source media="(min-width: 1440px)" srcSet={`${HERO_VIDEO_ASSETS}poster-1920.jpg`}/>
      <img src={`${HERO_VIDEO_ASSETS}poster-1280.jpg`} alt="" fetchPriority="high" decoding="async"/>
    </picture>
    {source ? <video
      key={source}
      ref={video}
      className={styles.film}
      src={heroVideoSrc(source)}
      muted
      loop
      playsInline
      autoPlay={!reduced}
      preload="auto"
      aria-hidden="true"
      tabIndex={-1}
      disablePictureInPicture
      onLoadedData={() => setReady(true)}
      onPlay={() => setPlaying(true)}
      onPause={() => { setPlaying(false); if (video.current) setTime(video.current.currentTime); }}
      onSeeked={() => { if (video.current) setTime(video.current.currentTime); }}
    /> : null}
    <div className={styles.shade} aria-hidden="true"/>
    <div className={styles.headerShade} aria-hidden="true"/>
    <div className={`site-marketing-container ${styles.copy}`} data-hero-copy>
      <motion.div key={chapter} className={styles.caption} initial={reduced || time < 0.05 ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}>
        <p className="type-caption" data-home-eyebrow>{scene.label}</p>
        <Heading className="type-section-title">{scene.title}</Heading>
        <p className="type-body-lg">{scene.body}</p>
      </motion.div>
      <div className={styles.controls}>
        <button type="button" className={styles.playback} onClick={toggle} disabled={!ready} aria-label={playing ? "소개 영상 일시 정지" : "소개 영상 재생"} aria-pressed={!playing} data-hero-playback>
          {playing ? <Pause aria-hidden="true"/> : <Play aria-hidden="true"/>}
        </button>
        <StoryProgress label="서비스 소개 장면" chapters={HERO_CAFE_CHAPTERS.map(item => item.label)} active={chapter} progress={fraction} onSelect={select} story="hero" className={styles.progress} skip={
          <a className="type-caption" href="#device-platform" aria-label="Skip: 소개를 건너뛰고 다음 섹션으로 이동" data-hero-skip onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
            const target = document.getElementById("device-platform");
            if (!target) return;
            event.preventDefault();
            const inset = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
            window.scrollTo({ top: Math.ceil(window.scrollY + target.getBoundingClientRect().top - inset), behavior: "instant" });
            document.getElementById("device-platform-heading")?.focus({ preventScroll: true });
          }}>Skip</a>
        }/>
      </div>
    </div>
  </section>;
}
