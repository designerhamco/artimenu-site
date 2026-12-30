import { ArrowUpRight } from "@/app/components/ui/site-arrow";

import styles from "./custom-works.module.css";

/** Sample custom menus (2026-12-30). Each opens the real page in a new window. */
const CUSTOM_WORKS = [
  { id: "hanmuk", name: "한묵", kind: "한식 다이닝", href: "https://fray-dash-05267865.figma.site/" },
  { id: "ondo", name: "온도", kind: "모던 한식", href: "https://lively-rock-72607829.figma.site/" },
  { id: "golfo", name: "리스토란테 일 골포", kind: "이탈리안 다이닝", href: "https://doze-guess-14583107.figma.site/?page=menu-cover" },
  { id: "eclat", name: "에끌라", kind: "프렌치 다이닝", href: "https://cactus-admin-91883548.figma.site/" },
  { id: "qin", name: "칭", kind: "모던 중식 다이닝", href: "https://relume-elk-35520989.figma.site/?page=menu" },
] as const;

export default function CustomWorks() {
  return (
    <section className={styles.works} aria-labelledby="custom-works-title">
      <h2 id="custom-works-title" className="type-section-title">이런 메뉴판을 만들어요</h2>
      <ul className={styles.row}>
        {CUSTOM_WORKS.map(work => (
          <li key={work.id}>
            <a href={work.href} target="_blank" rel="noopener noreferrer" className={styles.work} aria-label={`${work.name}, ${work.kind} 예시 메뉴판 새 창에서 보기`}>
              <span className={styles.device}>
                {/* eslint-disable-next-line @next/next/no-img-element -- already sized captures */}
                <img src={`/assets/custom-v1/${work.id}.webp`} alt="" width={960} height={675} decoding="async" />
              </span>
              <span className={styles.copy}>
                <strong>{work.name} <ArrowUpRight size={16} aria-hidden="true" /></strong>
                <span>{work.kind}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
