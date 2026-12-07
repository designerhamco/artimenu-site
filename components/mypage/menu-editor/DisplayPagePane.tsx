"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { ChevronRight } from "@/app/components/ui/site-arrow";
import ImageUploadField from "@/components/mypage/menu-editor/ImageUploadField";
import { AmCard, AmEditHead } from "@/components/renewal";
import InfoTooltip from "@/components/ui/InfoTooltip";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import {
  DEFAULT_MENU_PAGE_DISPLAY_SETTINGS,
  DEFAULT_PROMOTION_PAGE_DISPLAY_SETTINGS,
  normalizeMenuPageDisplaySettings,
  type DisplayMenuLayoutType,
  type MenuPageDisplaySettings,
} from "@/lib/display-page-settings";
import {
  DISPLAY_VIDEO_UPLOAD_ACCEPTED_MIME_TYPES,
  DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES,
  DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB,
  DISPLAY_VIDEO_UPLOAD_RECOMMENDED_DURATION,
  DISPLAY_VIDEO_UPLOAD_RECOMMENDED_FILE_SIZE_MB,
} from "@/lib/display-video-upload-policy";
import { MENU_FIELD_LIMITS } from "@/lib/menu-limits";
import { getDisplayVideoValidationMessage, uploadDisplayVideo } from "./display-video-upload";

/*
 * Display 메뉴판 구성 page pane (2026-12-02, DispMenu canvas). Edits apply to the page draft as you type; the one
 * bottom 저장 saves them with the rest of the structure. Same fields as the old page form (name, page type, layout,
 * split image + position, promotion image / video link / MP4), minus the numeric sort order (drag in the tree).
 */
export type DisplayPageSketch = "full" | "split" | "promo";

export function DisplayPageSketchIcon({ kind, size = "sm" }: { kind: DisplayPageSketch; size?: "sm" | "md" }) {
  return (
    <span className="am-tv" data-size={size} data-kind={kind} aria-hidden="true">
      {kind === "full" ? <><i data-fill="list" /><i data-fill="list" /><i data-fill="list" /></>
        : kind === "split" ? <><i data-fill="image" /><i data-fill="list" /></>
        : <i data-fill="image" />}
    </span>
  );
}

export function getDisplayPageSketch(settings: MenuPageDisplaySettings): DisplayPageSketch {
  if (settings.pageType === "promotion") return "promo";
  return settings.menuLayoutType === "split_image_menu" ? "split" : "full";
}

export function getDisplayPageMeta(settings: MenuPageDisplaySettings) {
  if (settings.pageType === "promotion") return `프로모션 · ${settings.promotion.mediaType === "video" ? "영상" : "이미지"}`;
  return settings.menuLayoutType === "split_image_menu" ? "메뉴 · 이미지 + 메뉴 분할" : "메뉴 · 전체 메뉴";
}

function Tile({ selected, onSelect, title, description, sketch, disabled }: {
  selected: boolean; onSelect: () => void; title: string; description: string; sketch?: DisplayPageSketch; disabled?: boolean;
}) {
  return (
    <button type="button" className="am-dpage-tile" aria-pressed={selected} disabled={disabled} onClick={onSelect}>
      {sketch && <DisplayPageSketchIcon kind={sketch} size="md" />}
      <span className="am-dpage-tile-top"><strong>{title}</strong><span className="am-dpage-radio" aria-hidden="true" /></span>
      <span className="am-dpage-tile-desc">{description}</span>
    </button>
  );
}

export default function DisplayPagePane({
  menuId, pageId, persisted, title, settings, onTitleChange, onSettingsChange, supportsPromotionPages, supportsLayoutTypes,
  supportsSplitImageText, supportsPromotionText, canUseVideoUpload, otherPagesVideoCount = 0, typeError, qualityNotice, categories, onSelectCategory,
  onAddCategory, addCategoryDisabledReason, onBack, actions, pageLabel,
}: {
  menuId: string;
  pageId: string;
  persisted: boolean;
  title: string;
  settings: MenuPageDisplaySettings;
  onTitleChange: (title: string) => void;
  onSettingsChange: (settings: MenuPageDisplaySettings) => void;
  supportsPromotionPages: boolean;
  supportsLayoutTypes: boolean;
  supportsSplitImageText: boolean;
  supportsPromotionText: boolean;
  canUseVideoUpload: boolean;
  /** 다른 페이지(저장 전 변경 포함)에 직접 올린 영상 수. */
  otherPagesVideoCount?: number;
  typeError?: string;
  qualityNotice?: ReactNode;
  categories: Array<{ id: string; name: string; itemCount: number }>;
  onSelectCategory: (categoryId: string) => void;
  onAddCategory: () => void;
  addCategoryDisabledReason?: string;
  onBack: () => void;
  actions: ReactNode;
  pageLabel: string;
}) {
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [video, setVideo] = useState<{ type: "idle" | "loading" | "success" | "error"; message: string | null }>({ type: "idle", message: null });
  const titleMax = MENU_FIELD_LIMITS.menuPages.title;
  const titleInvalid = !title.trim() || title.length > titleMax;
  const promo = settings.pageType === "promotion";

  function update(patch: Partial<MenuPageDisplaySettings>) {
    onSettingsChange(normalizeMenuPageDisplaySettings({ ...settings, ...patch }));
  }
  function updatePromotion(patch: Partial<MenuPageDisplaySettings["promotion"]>) {
    update({ promotion: { ...settings.promotion, ...patch } });
  }
  function updateSplitImage(patch: Partial<MenuPageDisplaySettings["splitImage"]>) {
    update({ splitImage: { ...settings.splitImage, ...patch } });
  }
  async function uploadVideo(file: File) {
    if (videoInputRef.current) videoInputRef.current.value = "";
    if (!persisted) {
      setVideo({ type: "error", message: "새 페이지는 먼저 저장한 뒤 동영상을 올릴 수 있어요." });
      return;
    }
    if (!settings.promotion.videoPath && otherPagesVideoCount >= DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES) {
      setVideo({ type: "error", message: `직접 올린 동영상은 메뉴판당 최대 ${DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES}개까지 쓸 수 있어요. 다른 페이지의 동영상을 빼거나 영상 링크를 써 주세요.` });
      return;
    }
    const invalid = getDisplayVideoValidationMessage(file);
    if (invalid) { setVideo({ type: "error", message: invalid }); return; }
    setVideo({ type: "loading", message: null });
    try {
      const result = await uploadDisplayVideo({ file, menuId, pageId });
      updatePromotion({ mediaType: "video", mediaUrl: null, mediaPath: null, videoUrl: result.publicUrl, videoPath: result.path, videoSource: "upload", videoLoop: true });
      setVideo({ type: "success", message: "동영상을 올렸어요. 저장하면 화면에 반영돼요." });
    } catch (error) {
      setVideo({ type: "error", message: error instanceof Error ? error.message : "동영상 업로드 중 오류가 발생했습니다." });
    }
  }

  const layoutOptions: Array<{ value: DisplayMenuLayoutType; title: string; description: string; sketch: DisplayPageSketch }> = [
    { value: "full_menu", title: "전체 메뉴형", description: "화면 전체를 메뉴 목록으로 써요.", sketch: "full" },
    { value: "split_image_menu", title: "이미지 + 메뉴 분할형", description: supportsSplitImageText ? "절반은 이미지와 짧은 문구, 절반은 메뉴 목록이에요." : "절반은 이미지, 절반은 메뉴 목록이에요.", sketch: "split" },
  ];

  return (
    <div className="am-item-form" data-am-display-page="">
      <AmEditHead kicker={`메뉴판 구조 › ${pageLabel}`} title={title.trim() || `새 ${pageLabel}`} onBack={onBack} actions={actions} />

      <AmCard title={`${pageLabel} 정보`}>
        <div className="am-field">
          <div className="am-label-row">
            <span className="am-label"><label htmlFor={`display-page-title-${pageId}`}>{pageLabel} 이름<b aria-hidden="true"> *</b></label></span>
            <span className="am-label-action"><span className="am-counter" data-over={title.length > titleMax || undefined}>{title.length}/{titleMax}</span></span>
          </div>
          <input id={`display-page-title-${pageId}`} className="am-input" value={title} maxLength={titleMax} required aria-invalid={titleInvalid || undefined}
            placeholder={`${pageLabel} 이름을 입력하세요`} onChange={(event) => onTitleChange(event.target.value)} />
          {titleInvalid ? <p className="am-error">{!title.trim() ? "이름은 필수 입력입니다" : `최대 ${titleMax}자까지 입력 가능합니다`}</p>
            : <p className="am-caption">순서는 구조에서 줄 왼쪽의 손잡이(≡)를 끌거나, 아래 ↑↓ 버튼으로 바꿔요.</p>}
        </div>
      </AmCard>

      {supportsPromotionPages && (
        <AmCard title="화면 종류" help="프로모션 페이지는 이미지나 영상으로 매장 소식과 이벤트를 보여줘요. 프로모션 페이지에는 카테고리와 메뉴를 넣지 않아요.">
          <div className="am-dpage-tiles" role="group" aria-label="화면 종류">
            <Tile selected={!promo} title="메뉴 페이지" description="카테고리와 메뉴를 보여줘요."
              onSelect={() => update({ ...settings, pageType: "menu", menuLayoutType: settings.menuLayoutType ?? DEFAULT_MENU_PAGE_DISPLAY_SETTINGS.menuLayoutType })} />
            <Tile selected={promo} title="프로모션 페이지" description="신메뉴·이벤트 포스터나 영상을 화면 가득 보여줘요."
              onSelect={() => { if (!promo) onSettingsChange(normalizeMenuPageDisplaySettings(DEFAULT_PROMOTION_PAGE_DISPLAY_SETTINGS)); }} />
          </div>
          {typeError && <p className="am-error" role="alert">{typeError}</p>}
        </AmCard>
      )}

      {!promo && supportsLayoutTypes && (
        <AmCard title="화면 구성">
          <div className="am-dpage-tiles" role="group" aria-label="화면 구성">
            {layoutOptions.map((option) => (
              <Tile key={option.value} selected={settings.menuLayoutType === option.value} title={option.title} description={option.description} sketch={option.sketch}
                onSelect={() => update({ pageType: "menu", menuLayoutType: option.value })} />
            ))}
          </div>
          {settings.menuLayoutType === "split_image_menu" && (
            <div className="am-dpage-sub">
              <div className="am-field">
                <div className="am-label-row"><span className="am-label"><span>이미지 위치</span></span></div>
                <div className="am-segment" role="group" aria-label="이미지 위치">
                  {([{ value: "left", label: "왼쪽" }, { value: "right", label: "오른쪽" }] as const).map((option) => (
                    <button key={option.value} type="button" aria-pressed={settings.splitImagePosition === option.value} onClick={() => update({ splitImagePosition: option.value })}>{option.label}</button>
                  ))}
                </div>
              </div>
              <ImageUploadField
                key={`split-${pageId}`}
                label="분할 이미지"
                appearance="renewal"
                editorLayout
                guidanceInTooltip
                menuId={menuId}
                target="display-page-image-draft"
                recordId={pageId}
                currentUrl={settings.splitImage.url}
                description="화면 절반에 보여줄 이미지예요."
                fileGuidance="JPG, PNG, WebP · 최대 10MB. 8:9 또는 1:1에 가까운 고해상도 이미지를 권장해요."
                optimizationGuidance=""
                uploadSuccessMessage="새 분할 이미지는 저장 후 화면에 반영돼요."
                deleteSuccessMessage="분할 이미지를 지웠어요. 저장 후 화면에 반영돼요."
                deleteConfirmTitle="분할 이미지를 삭제할까요?"
                deleteConfirmDescription="저장하기 전까지 화면에는 반영되지 않아요."
                onDraftImageChange={(draft) => updateSplitImage({
                  url: draft.imageAction === "delete" ? null : draft.imageUrl,
                  path: draft.imageAction === "delete" ? null : draft.imagePath,
                })}
              />
              {supportsSplitImageText && (
                <div className="am-cols-2">
                  <TextField id={`split-title-${pageId}`} label="이미지 제목" value={settings.splitImage.title ?? ""} max={MENU_FIELD_LIMITS.menuPageDisplaySettings.splitImageTitle} placeholder="예: 시즌 추천" onChange={(value) => updateSplitImage({ title: value })} />
                  <TextField id={`split-desc-${pageId}`} label="이미지 설명" value={settings.splitImage.description ?? ""} max={MENU_FIELD_LIMITS.menuPageDisplaySettings.splitImageDescription} placeholder="예: 이번 달에만 만나는 특별 메뉴" onChange={(value) => updateSplitImage({ description: value })} />
                </div>
              )}
            </div>
          )}
        </AmCard>
      )}

      {promo && (
        <AmCard title="보여줄 내용">
          <div className="am-field">
            <div className="am-label-row"><span className="am-label"><span>종류</span></span></div>
            <div className="am-segment" role="group" aria-label="보여줄 내용 종류">
              <button type="button" aria-pressed={settings.promotion.mediaType === "image"}
                onClick={() => updatePromotion({ mediaType: "image", videoUrl: null, videoPath: null, videoSource: null, videoLoop: true })}>이미지</button>
              <button type="button" aria-pressed={settings.promotion.mediaType === "video"}
                onClick={() => updatePromotion({ mediaType: "video", mediaUrl: null, mediaPath: null, videoPath: null, videoSource: settings.promotion.videoUrl ? "url" : null, videoLoop: true })}>영상</button>
            </div>
          </div>
          {supportsPromotionText && (
            <div className="am-cols-2">
              <TextField id={`promo-title-${pageId}`} label="프로모션 제목" value={settings.promotion.title ?? ""} max={MENU_FIELD_LIMITS.menuPageDisplaySettings.promotionTitle} placeholder="예: 봄 시즌 안내" onChange={(value) => updatePromotion({ title: value })} />
              <TextField id={`promo-desc-${pageId}`} label="프로모션 설명" value={settings.promotion.description ?? ""} max={MENU_FIELD_LIMITS.menuPageDisplaySettings.promotionDescription} placeholder="예: 신메뉴와 시즌 혜택을 확인해보세요." onChange={(value) => updatePromotion({ description: value })} />
            </div>
          )}
          {settings.promotion.mediaType === "image" ? (
            <ImageUploadField
              key={`promo-${pageId}`}
              label="프로모션 이미지"
              appearance="renewal"
              editorLayout
              guidanceInTooltip
              menuId={menuId}
              target="display-page-image-draft"
              recordId={pageId}
              currentUrl={settings.promotion.mediaUrl}
              description="화면 가득 보여줄 이미지예요."
              fileGuidance="JPG, PNG, WebP · 최대 10MB. 1920×1080px 이상(16:9)을 권장해요."
              optimizationGuidance=""
              uploadSuccessMessage="새 프로모션 이미지는 저장 후 화면에 반영돼요."
              deleteSuccessMessage="프로모션 이미지를 지웠어요. 저장 후 화면에 반영돼요."
              deleteConfirmTitle="프로모션 이미지를 삭제할까요?"
              deleteConfirmDescription="저장하기 전까지 화면에는 반영되지 않아요."
              onDraftImageChange={(draft) => updatePromotion({
                mediaType: "image",
                mediaUrl: draft.imageAction === "delete" ? null : draft.imageUrl,
                mediaPath: draft.imageAction === "delete" ? null : draft.imagePath,
                videoUrl: null, videoPath: null, videoSource: null, videoLoop: true,
              })}
            />
          ) : (
            <>
              <div className="am-field">
                <div className="am-label-row">
                  <span className="am-label"><label htmlFor={`promo-video-${pageId}`}>영상 링크</label><InfoTooltip label="영상 링크 안내">영상 주소를 넣거나 MP4 파일을 올리면 화면에서 소리 없이 반복 재생돼요.</InfoTooltip></span>
                </div>
                <input id={`promo-video-${pageId}`} className="am-input" value={settings.promotion.videoSource === "upload" ? "" : settings.promotion.videoUrl ?? ""}
                  maxLength={MENU_FIELD_LIMITS.menuPageDisplaySettings.mediaUrl} placeholder={settings.promotion.videoSource === "upload" ? "올린 MP4 파일을 사용 중이에요" : "https://..."}
                  onChange={(event) => {
                    setVideo({ type: "idle", message: null });
                    updatePromotion({ mediaType: "video", mediaUrl: null, mediaPath: null, videoUrl: event.target.value, videoPath: null, videoSource: event.target.value.trim() ? "url" : null, videoLoop: true });
                  }} />
              </div>
              <div className="am-dpage-video">
                <div className="am-dpage-video-copy">
                  <strong>MP4 파일 올리기</strong>
                  <span>
                    {settings.promotion.videoSource === "upload" && settings.promotion.videoPath ? "올린 영상을 사용 중이에요." : `MP4 · 최대 ${DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB}MB`}
                    <InfoTooltip label="MP4 업로드 안내">
                      디스플레이 요금제에 포함된 기능이에요. MP4, 최대 {DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB}MB, 메뉴판당 최대 {DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES}개. 권장 용량 {DISPLAY_VIDEO_UPLOAD_RECOMMENDED_FILE_SIZE_MB}MB 이하, 권장 길이 {DISPLAY_VIDEO_UPLOAD_RECOMMENDED_DURATION}. 올리면 영상 링크 대신 올린 파일이 쓰여요.
                    </InfoTooltip>
                  </span>
                </div>
                <input ref={videoInputRef} type="file" hidden accept={DISPLAY_VIDEO_UPLOAD_ACCEPTED_MIME_TYPES.join(",")}
                  onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadVideo(file); }} />
                <button type="button" className="am-btn am-btn-sm" disabled={!canUseVideoUpload || !persisted || video.type === "loading"} onClick={() => videoInputRef.current?.click()}>
                  {video.type === "loading" ? <><LoadingSpinner className="h-3 w-3" />올리는 중</> : "파일 선택"}
                </button>
              </div>
              {!canUseVideoUpload ? <p className="am-caption">이용 중인 디스플레이 메뉴판에서 쓸 수 있어요.</p>
                : !persisted ? <p className="am-caption">새 페이지는 먼저 저장한 뒤 동영상을 올릴 수 있어요.</p> : null}
              {video.message && <p className={video.type === "error" ? "am-error" : "am-caption"} role={video.type === "error" ? "alert" : "status"}>{video.message}</p>}
            </>
          )}
        </AmCard>
      )}

      {qualityNotice}

      {!promo && (
        <AmCard title={`이 ${pageLabel}의 카테고리`} count={categories.length}
          tools={<button type="button" className="am-btn am-btn-sm" disabled={Boolean(addCategoryDisabledReason)} title={addCategoryDisabledReason} onClick={onAddCategory}>+ 카테고리 추가</button>}>
          {categories.length ? (
            <div className="am-dpage-cats">
              {categories.map((category) => (
                <button key={category.id} type="button" className="am-list-row" onClick={() => onSelectCategory(category.id)}>
                  <span className="am-list-name">{category.name}</span>
                  <span className="am-dpage-cat-count">메뉴 {category.itemCount}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : <p className="am-note">아직 카테고리가 없어요. 카테고리를 추가해 메뉴를 넣어 주세요.</p>}
        </AmCard>
      )}
    </div>
  );
}

function TextField({ id, label, value, max, placeholder, onChange }: { id: string; label: string; value: string; max: number; placeholder: string; onChange: (value: string) => void }) {
  return (
    <div className="am-field">
      <div className="am-label-row">
        <span className="am-label"><label htmlFor={id}>{label}</label></span>
        <span className="am-label-action"><span className="am-counter" data-over={value.length > max || undefined}>{value.length}/{max}</span></span>
      </div>
      <input id={id} className="am-input" value={value} maxLength={max} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

/** PC shows the pane inline; below 1024px it opens as the full-screen edit layer only after a page is tapped. */
export function DisplayPagePaneHost({ open, children }: { open: boolean; children: ReactNode }) {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(width < 64rem)");
    const update = () => setMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  if (!mobile) return <>{children}</>;
  if (!open) return null;
  return createPortal(<div className="am-item-editor" data-basic-item-editor="">{children}</div>, document.querySelector(".am.am-editor") ?? document.body);
}
