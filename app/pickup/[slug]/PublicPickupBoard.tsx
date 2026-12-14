"use client";

import { useEffect, useState, type CSSProperties } from "react";

import KoreanFontAssets from "@/components/menu-templates/shared/KoreanFontAssets";
import ScriptAwareText from "@/components/menu-templates/shared/ScriptAwareText";
import type { PublicPickupQueueData } from "@/lib/server/pickup-queue-service";

import styles from "./PublicPickupBoard.module.css";

const kstClock = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/**
 * Customer pickup board (2026-12-14, 고객 대기판 시안 A, user: "A안이 좋아"): ready numbers take two thirds of the screen,
 * the newest one large as 방금 나왔어요, numbers still being made sit small on the left. Colours stay the template's
 * (lib/pickup-board-theme.ts). Every size is a multiple of --u, which follows the screen, so a bigger TV shows bigger
 * numbers, words and gaps (user: "해상도에 따라서 폰트 크기·간격이 전체적으로 커져야").
 */
export default function PublicPickupBoard({ initialData }: { initialData: PublicPickupQueueData }) {
  const [data, setData] = useState(initialData);
  const [clock, setClock] = useState(initialData.refreshedAtLabel);

  useEffect(() => {
    let stopped = false;
    const refresh = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const response = await fetch(`/api/pickup/${encodeURIComponent(initialData.menuSite.slug)}`, {
          cache: "no-store",
        });
        if (!response.ok) return;
        const nextData = await response.json() as PublicPickupQueueData;
        if (!stopped) {
          setData(nextData);
        }
      } catch {
        // Keep the last valid board visible during transient network errors.
      }
    };
    const timer = window.setInterval(refresh, 10_000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [initialData.menuSite.slug]);

  useEffect(() => {
    const tick = () => setClock(kstClock.format(new Date()));
    tick();
    const timer = window.setInterval(tick, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const themeStyle = {
    ...data.theme.typographyStyle,
    "--pickup-canvas": data.theme.palette.canvas,
    "--pickup-surface": data.theme.palette.surface,
    "--pickup-text": data.theme.palette.text,
    "--pickup-muted-text": data.theme.palette.mutedText,
    "--pickup-accent": data.theme.palette.accent,
    "--pickup-accent-soft": data.theme.palette.accentSoft,
    "--pickup-accent-border": data.theme.palette.accentBorder,
    "--pickup-inverse-text": data.theme.palette.inverseText,
  } as CSSProperties;

  const [latest, ...otherReady] = data.readyNumbers;

  return (
    <>
      <KoreanFontAssets assets={data.theme.fontAssets} />
      <main
        className={`menu-typography cafe-a-typography ${styles.board}`}
        style={themeStyle}
        data-pickup-board-theme={data.theme.key}
        data-pickup-board-template={data.menuSite.templateKey}
      >
        <header className={styles.head}>
          <h1 className={`cafe-a-store-title ${styles.store}`}><ScriptAwareText text={data.menuSite.name} /></h1>
          <p className={styles.hint}>픽업 번호 안내</p>
          <p className={styles.clock} aria-label={`지금 시각 ${clock}`}>{clock}</p>
        </header>

        <div className={styles.body} aria-label="대기번호 현황">
          <section className={styles.waiting} aria-labelledby="pickup-waiting-title">
            <h2 id="pickup-waiting-title" className={styles.title}>준비 중</h2>
            <p className={styles.sub}>조금만 기다려 주세요</p>
            {data.waitingNumbers.length > 0 ? (
              <ul className={styles.waitList} data-dense={data.waitingNumbers.length > 10 || undefined}>
                {data.waitingNumbers.map((number) => <li key={number} className="menu-price">{number}</li>)}
              </ul>
            ) : <p className={styles.empty}>주문하시면 번호가 여기 나와요</p>}
            <p className={styles.foot}>번호가 안 보이면 카운터에 말씀해 주세요</p>
          </section>

          <section className={styles.ready} aria-labelledby="pickup-ready-title">
            <h2 id="pickup-ready-title" className={styles.title}>픽업해 주세요</h2>
            <p className={styles.sub}>카운터에서 받아 가세요</p>
            {latest !== undefined ? (
              <>
                <div className={styles.now}>
                  <b className="menu-price">{latest}</b>
                  <span className={styles.tag}>방금 나왔어요</span>
                </div>
                {otherReady.length > 0 ? (
                  <ul className={styles.readyList} data-dense={otherReady.length > 6 || undefined}>
                    {otherReady.map((number) => <li key={number} className="menu-price">{number}</li>)}
                  </ul>
                ) : null}
              </>
            ) : <p className={styles.empty}>지금 받아 갈 메뉴가 없어요</p>}
          </section>
        </div>
      </main>
    </>
  );
}
