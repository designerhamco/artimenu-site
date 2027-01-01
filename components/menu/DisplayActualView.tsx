"use client";

import { useRef, useState, type ReactNode } from "react";
import type { DisplayPreviewPage } from "@/lib/display-preview";
import type { SupportedLocale } from "@/lib/locales";
import type { TemplatePreviewQuery } from "@/lib/menu-preview-devices";
import DisplayBottomControlsGuide from "./DisplayBottomControlsGuide";
import DisplayLocaleSelect from "./DisplayLocaleSelect";
import MenuViewerPagination from "./MenuViewerPagination";
import { useDisplayPhoneView } from "./useDisplayPhoneView";
import { useDisplayPreviewNavigation } from "./useDisplayPreviewNavigation";
import styles from "./DisplayActualView.module.css";

type DisplayPhoneScreenProps = {
  /** The embedded menu itself: a catalog sample or a saved menu. */
  src: string; pages: DisplayPreviewPage[]; locales: SupportedLocale[]; query: TemplatePreviewQuery;
  /** Explain the bottom-edge controls while the phone is sideways (the catalog's PreviewFullscreenControl already does). */
  bottomHint?: boolean;
};

/** A Display shown on a phone without the preview tools: upright it shows the whole landscape screen scaled down, sideways it fills the
    phone. One frame serves both, so turning the phone keeps the page and language. Other devices get the menu itself. */
export default function DisplayActualView({ children, ...screen }: DisplayPhoneScreenProps & { children: ReactNode }) {
  const phone = useDisplayPhoneView();
  if (phone === null) return <div className={styles.pending}>{children}</div>;
  if (!phone.phone) return <>{children}</>;
  return <DisplayPhoneScreen view={phone} {...screen} />;
}

function DisplayPhoneScreen({ view, src, pages, locales, query, bottomHint }: DisplayPhoneScreenProps & { view: NonNullable<ReturnType<typeof useDisplayPhoneView>> }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const navigation = useDisplayPreviewNavigation(frame, pages, query);
  const [hintDismissed, setHintDismissed] = useState(false);
  return <div className={styles.view} data-display-phone-view={view.portrait ? "portrait" : "landscape"}>
    <div className={styles.screen} style={{ width: view.width * view.scale, height: view.height * view.scale }}>
      <iframe ref={frame} src={src} title="디스플레이 메뉴판 실제 화면" referrerPolicy="no-referrer"
        style={{ width: view.width, height: view.height, transform: `scale(${view.scale})` }} />
    </div>
    {view.portrait ? <div className={styles.controls}>
      {/* The frame ignores page commands until it reports its state, so the buttons wait for it. */}
      {pages.length > 1 ? <fieldset className="contents" disabled={!navigation.ready}><MenuViewerPagination page={navigation.page} count={pages.length} onPrevious={() => navigation.select(navigation.page - 1)} onNext={() => navigation.select(navigation.page + 1)} /></fieldset> : null}
      <DisplayLocaleSelect value={navigation.lang} locales={locales} disabled={!navigation.ready} onChange={navigation.selectLocale} />
    </div> : null}
    {bottomHint && !view.portrait && !hintDismissed ? <DisplayBottomControlsGuide onClose={() => setHintDismissed(true)} /> : null}
  </div>;
}
