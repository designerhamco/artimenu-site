"use client";

import type { ComponentProps, ReactNode } from "react";
import MenuPreviewDeviceFrame from "./MenuPreviewDeviceFrame";
import { useDisplayPhoneView } from "./useDisplayPhoneView";
import styles from "./DisplayActualView.module.css";

/** A saved Display previews full-screen; on a phone it opens in the same preview workspace as Basic, Dining and the
    catalog ("‹ 이름" on top, 실제 화면 보기 and 편집하기 at the bottom) with the whole screen scaled down. */
export default function DisplaySavedPreview({ notice, children, ...frame }: ComponentProps<typeof MenuPreviewDeviceFrame> & { notice?: ReactNode; children: ReactNode }) {
  const view = useDisplayPhoneView();
  if (view === null) return <div className={styles.pending}>{notice}{children}</div>;
  if (!view.phone) return <>{notice}{children}</>;
  return <><MenuPreviewDeviceFrame {...frame} />{notice ? <div className={styles.notice}>{notice}</div> : null}</>;
}
