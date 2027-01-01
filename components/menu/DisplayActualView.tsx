"use client";

import { useRef, type ReactNode } from "react";
import type { DisplayPreviewPage } from "@/lib/display-preview";
import type { SupportedLocale } from "@/lib/locales";
import { buildTemplatePreviewUrl, type TemplatePreviewQuery } from "@/lib/menu-preview-devices";
import DisplayLocaleSelect from "./DisplayLocaleSelect";
import MenuViewerPagination from "./MenuViewerPagination";
import { useDisplayPhoneView } from "./useDisplayPhoneView";
import { useDisplayPreviewNavigation } from "./useDisplayPreviewNavigation";
import styles from "./DisplayActualView.module.css";

/** 실제 화면 보기 of a Display on a phone: upright it shows the whole landscape screen scaled down, sideways it fills the
    phone. One frame serves both, so turning the phone keeps the page and language. Other devices get the menu itself. */
export default function DisplayActualView({ templateKey, pages, locales, query, children }: {
  templateKey: string; pages: DisplayPreviewPage[]; locales: SupportedLocale[]; query: TemplatePreviewQuery; children: ReactNode;
}) {
  const phone = useDisplayPhoneView();
  if (phone === null) return <div className={styles.pending}>{children}</div>;
  if (!phone.phone) return <>{children}</>;
  return <DisplayPhoneScreen view={phone} templateKey={templateKey} pages={pages} locales={locales} query={query} />;
}

function DisplayPhoneScreen({ view, templateKey, pages, locales, query }: {
  view: NonNullable<ReturnType<typeof useDisplayPhoneView>>; templateKey: string; pages: DisplayPreviewPage[]; locales: SupportedLocale[]; query: TemplatePreviewQuery;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const navigation = useDisplayPreviewNavigation(frame, pages, query);
  const src = buildTemplatePreviewUrl(templateKey, query, { actual: true, embedded: true, device: "pc" });
  return <div className={styles.view} data-display-phone-view={view.portrait ? "portrait" : "landscape"}>
    <div className={styles.screen} style={{ width: view.width * view.scale, height: view.height * view.scale }}>
      <iframe ref={frame} src={src} title="디스플레이 메뉴판 실제 화면" referrerPolicy="no-referrer"
        style={{ width: view.width, height: view.height, transform: `scale(${view.scale})` }} />
    </div>
    {view.portrait ? <div className={styles.controls}>
      {pages.length > 1 ? <MenuViewerPagination page={navigation.page} count={pages.length} onPrevious={() => navigation.select(navigation.page - 1)} onNext={() => navigation.select(navigation.page + 1)} /> : null}
      <DisplayLocaleSelect value={navigation.lang} locales={locales} disabled={!navigation.ready} onChange={navigation.selectLocale} />
    </div> : null}
  </div>;
}
