import Link from "next/link";
import { ArrowUpRight } from "@/app/components/ui/site-arrow";
import { ContentPanel } from "@/app/components/ui/content-panel";
import ResetTabActionButton from "./ResetTabActionButton";
import DesignSavedRefresher from "./DesignSavedRefresher";
import DesignEditorLaunchLink from "./DesignEditorLaunchLink";
import { Palette } from "@/app/components/ui/site-icon";
import { AmCard } from "@/components/renewal";

const BASIC_COPY = "색상, 글꼴, 장식선은 실제 메뉴판을 보면서 바꾸고, 그 화면에서 바로 저장해요.";
const BASIC_CHIPS = ["배경·글자 색", "한글·영문 글꼴", "글자 크기", "장식선"];

export default function BasicDesignWorkspace({ menuId, disabled, canPreview, pendingDesign, pendingReset = false, appearance, thumbnail, savedAtLabel, copy = BASIC_COPY, chips = BASIC_CHIPS }: {
  /** Other services (Display, 2026-12-03) describe what their design editor can change. */
  copy?: string;
  chips?: string[];
  /** Formatted time of the last design save ("12월 2일 14:20"); omitted when never recorded. */
  savedAtLabel?: string;
  /** Basic renewal (2026-12-02): 디자인 편집 card. Saving happens inside the design editor page. */
  appearance?: "renewal";
  thumbnail?: string;
  menuId: string;
  disabled: boolean;
  canPreview: boolean;
  pendingDesign?: string;
  pendingReset?: boolean;
}) {
  const query = new URLSearchParams({ editDesign: "1" });
  if (pendingReset) query.set("designReset", "1");
  if (pendingDesign) {
    query.set("designPreview", pendingDesign);
    query.set("designReturnDraft", pendingDesign);
  }
  const editorHref = `/mypage/menus/${menuId}/preview?${query}`;
  const resetHref = `/mypage/menus/${encodeURIComponent(menuId)}/edit?tab=design&designReset=1`;
  if (appearance === "renewal") return (
    <AmCard title="디자인 편집" data-basic-design-launch="">
      <DesignSavedRefresher />
      <div className="am-design-launch">
        <span className="am-design-thumb" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {thumbnail ? <img src={thumbnail} alt="" /> : null}
        </span>
        <div className="am-design-launch-body">
          <p className="am-design-launch-copy">{copy}</p>
          <div className="am-chip-row" aria-label="바꿀 수 있는 항목">
            {chips.map((chip) => <span key={chip} className="am-soft-chip">{chip}</span>)}
          </div>
          {!(pendingReset || pendingDesign) && savedAtLabel ? <p className="am-saved-at">마지막 저장 · {savedAtLabel}</p> : null}
          {pendingReset || pendingDesign ? <p className="am-pending" role="status">{pendingReset ? "템플릿 샘플 디자인이 임시로 반영되어 있어요. 아래 저장을 누르면 적용돼요." : "디자인 변경이 임시로 반영되어 있어요. 아래 저장을 누르면 적용돼요."}</p> : null}
          <div className="am-design-launch-actions">
            {!disabled && canPreview ? (
              <DesignEditorLaunchLink href={editorHref} className="am-btn am-btn-primary"><Palette size={20} aria-hidden="true" />디자인 편집 열기<ArrowUpRight size={16} aria-hidden="true" /></DesignEditorLaunchLink>
            ) : (
              <button type="button" className="am-btn am-btn-primary" disabled><Palette size={20} aria-hidden="true" />디자인 편집 열기</button>
            )}
          </div>
        </div>
      </div>
    </AmCard>
  );
  return (
    <section className="site-stack-block">
      <ContentPanel surface="muted" data-basic-design-launch>
        <div className="site-stack-copy" data-basic-design-launch-actions>
          {pendingReset || pendingDesign ? <p className="type-body-sm" role="status">{pendingReset ? "템플릿 샘플 디자인을 임시 반영했어요." : "디자인 변경사항을 임시 반영했어요."} 최종 저장을 누르면 적용됩니다.</p> : null}
          {!disabled && canPreview ? (
            <Link href={editorHref} className="site-button site-button-outline">
              디자인 설정 <ArrowUpRight aria-hidden />
            </Link>
          ) : (
            <button type="button" className="site-button site-button-outline" disabled>디자인 설정</button>
          )}
        </div>
      </ContentPanel>
      <div className="site-action-row" data-distribution="end">
        <ResetTabActionButton menuId={menuId} kind="design" disabled={disabled || (pendingReset && !pendingDesign)}
          draftHref={resetHref} />
      </div>
    </section>
  );
}
