"use client";

import { Button } from "@/app/components/ui/button";
import { ArrowLeft, ArrowRight } from "@/app/components/ui/site-arrow";
import { useMenuLocale, useMenuText } from "@/components/menu-templates/shared/MenuLocaleScope";
import { getHanFontOption } from "@/lib/font-options";
import styles from "./MenuViewerControls.module.css";

/** Viewer controls belong to ArtiMenu rather than an individual menu design. */
export default function MenuViewerPagination({ page, count, onPrevious, onNext }: {
  page: number; count: number; onPrevious: () => void; onNext: () => void;
}) {
  const t = useMenuText();
  const labelFont = { fontFamily: getHanFontOption(useMenuLocale(), "pretendard")?.family };
  return <nav aria-label={t("메뉴 페이지 이동")} className={`${styles.surface} ${styles.pagination}`} data-menu-viewer-pagination="">
    <Button type="button" variant="secondary" aria-label={t("이전 페이지")} disabled={page <= 1} onClick={onPrevious}><ArrowLeft className="h-4 w-4" aria-hidden="true" /><span className="hidden sm:inline" style={labelFont}>{t("이전")}</span></Button>
    <span role="status" aria-live="polite" aria-label={t("전체 {0}페이지 중 {1}페이지", count, page)} className={styles.counter} data-display-bottom-page-count=""><span className={styles.current}>{page}</span><span className={styles.total}>/ {count}</span></span>
    <Button type="button" variant="secondary" aria-label={t("다음 페이지")} disabled={page >= count} onClick={onNext}><span className="hidden sm:inline" style={labelFont}>{t("다음")}</span><ArrowRight className="h-4 w-4" aria-hidden="true" /></Button>
  </nav>;
}
