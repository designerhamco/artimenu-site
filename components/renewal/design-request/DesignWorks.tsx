import styles from "./design-works.module.css";

/** Examples for the design request page (2026-12-30): real menu screens whose top image or cover page is the kind of picture we make. */
const DESIGN_WORKS = [
  { src: "/template-details/basic/cover-loop-bagel.jpg", name: "대표 이미지", kind: "베이직 · 베이글 카페" },
  { src: "/template-details/basic/cover-mello-crema.jpg", name: "대표 이미지", kind: "베이직 · 커피" },
  { src: "/template-details/dining/cover-suachu.jpg", name: "커버 페이지", kind: "다이닝 · 중식" },
  { src: "/template-details/dining/cover-saladia.jpg", name: "커버 페이지", kind: "다이닝 · 샐러드" },
] as const;

export default function DesignWorks() {
  return (
    <section className={styles.works} aria-labelledby="design-works-title">
      <h2 id="design-works-title" className="type-section-title">이런 이미지를 만들어요</h2>
      <ul className={styles.row}>
        {DESIGN_WORKS.map(work => (
          <li key={work.src} className={styles.work}>
            <span className={styles.picture}>
              {/* eslint-disable-next-line @next/next/no-img-element -- already sized captures */}
              <img src={work.src} alt={`${work.kind} 메뉴판의 ${work.name} 예시`} width={1280} height={720} loading="lazy" decoding="async" />
            </span>
            <span className={styles.copy}>
              <strong>{work.name}</strong>
              <span>{work.kind}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
