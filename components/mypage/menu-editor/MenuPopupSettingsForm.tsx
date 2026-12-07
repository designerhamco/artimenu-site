"use client";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { useState } from "react";
import { AmCard } from "@/components/renewal";
import { updateMenuPopupSettingsAction } from "@/app/mypage/menus/actions";
import { MAX_MENU_POPUP_IMAGES, type MenuPopupSettings } from "@/lib/menu-popup";
import ImageUploadField from "./ImageUploadField";
import { ImageIcon, X } from "@/app/components/ui/site-icon";
import { ArrowUp, ArrowDown, ChevronLeft, ChevronRight } from "@/app/components/ui/site-arrow";
import MenuEditorActionBar from "./MenuEditorActionBar";
import MenuEditorSaveFeedback from "./MenuEditorSaveFeedback";
import DirtySubmitButton from "./DirtySubmitButton";

/* 2026-12-07: the popup is up to 480px wide and fits the image to its width, so a portrait 4:5 image fills a phone without being cut. */
const AD_IMAGE_GUIDANCE = "세로 4:5 비율 · 1080×1350px 권장 · 최대 5MB · JPG, PNG, WebP";

export default function MenuPopupSettingsForm({ menuId, settings, disabled, basic = false, finalSaveError }: { menuId: string; settings: MenuPopupSettings; disabled: boolean; basic?: boolean; finalSaveError?: string | null }) {
  const [enabled, setEnabled] = useState(settings.enabled);
  const [images, setImages] = useState(() => settings.images.map((image, index) => ({ ...image, key: `saved-${index}` })));
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [uploadPending, setUploadPending] = useState(false);
  const selectedIndex = images.findIndex((image) => image.key === selectedImage);
  const isFull = images.length >= MAX_MENU_POPUP_IMAGES;
  const [previewIndex, setPreviewIndex] = useState(0);
  const [pickerEpoch, setPickerEpoch] = useState(0); // remounts the picker so its "올렸어요" note goes away after a removal
  const shownImages = images.filter((image) => image.imageUrl);
  const shownIndex = Math.min(previewIndex, Math.max(0, shownImages.length - 1));
  const shownImage = shownImages[shownIndex];
  const missingImage = enabled && !images.some((image) => image.imageUrl);

  function moveImage(index: number, direction: -1 | 1) {
    setImages((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  const payload = JSON.stringify(images.filter((image) => image.imageUrl).map(({ imageUrl, imagePath }) => ({ imageUrl, imagePath })));
  const addImage = () => {
    const key = crypto.randomUUID();
    setImages((current) => current.length >= MAX_MENU_POPUP_IMAGES ? current : [...current, { imageUrl: "", imagePath: null, key }]);
  };
  const imageInput = (image: typeof images[number], index: number) => (
    <ImageUploadField key={image.key} label={`광고 이미지 ${index + 1}`} editorLayout={basic} hidePreview={basic} onUploadPendingChange={basic ? setUploadPending : undefined} menuId={menuId} target="menu-popup-image-draft" fileGuidance={AD_IMAGE_GUIDANCE} recordId={String(index)} currentUrl={image.imageUrl}
      uploadSuccessMessage="광고 이미지가 임시 업로드되었습니다. 저장을 눌러 반영하세요."
      onDraftImageChange={(draft) => setImages((current) => current.map((entry) => entry.key === image.key ? { ...entry, imageUrl: draft.imageUrl ?? "", imagePath: draft.imagePath } : entry))} />
  );

  if (basic) {
    const pickerId = "menu-popup-image-picker";
    const fileName = (image: typeof images[number], index: number) => image.imagePath?.split("/").pop() || `광고 이미지 ${index + 1}`;
    return (
      <form id="menu-popup-settings-form" action={updateMenuPopupSettingsAction} className="am-form">
        <fieldset disabled={disabled} className="am-fieldset">
          <input type="hidden" name="menuId" value={menuId} />
          <input type="hidden" name="popup_images" value={payload} />
          {enabled && <input type="hidden" name="popup_enabled" value="on" />}
          <AmCard title="광고 팝업" help="본인이 촬영했거나 사용 권한이 있는 이미지만 등록할 수 있어요. 긴 이미지는 일부가 잘릴 수 있으니 미리보기에서 확인해 주세요." data-menu-popup-editor=""
            tools={<SwitchPrimitive.Root aria-label="광고 팝업 표시" className="am-switch" checked={enabled} disabled={disabled} onCheckedChange={setEnabled}><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root>}>
            <p className="am-note am-card-lead">손님이 메뉴판을 처음 열 때 등록한 순서대로 넘겨 보여줘요.</p>
            <div className="am-ad-layout">
              <div className="am-ad-list">
                <ImageUploadField
                  key={`${selectedImage ?? "add"}-${pickerEpoch}`}
                  pickerOnly
                  fileInputId={pickerId}
                  label={selectedIndex < 0 ? "광고 이미지 추가" : `광고 이미지 ${selectedIndex + 1} 변경`}
                  menuId={menuId}
                  target="menu-popup-image-draft"
                  recordId={String(selectedIndex < 0 ? images.length : selectedIndex)}
                  disabled={disabled || (isFull && selectedIndex < 0)}
                  onUploadPendingChange={setUploadPending}
                  uploadSuccessMessage="광고 이미지를 올렸어요. 저장을 눌러야 적용돼요."
                  onDraftImageChange={({ imageUrl, imagePath }) => {
                    if (!imageUrl) return;
                    const newImage = { key: crypto.randomUUID(), imageUrl, imagePath };
                    setImages((current) => selectedImage
                      ? current.map((image) => image.key === selectedImage ? { ...newImage, key: selectedImage } : image)
                      : current.length < MAX_MENU_POPUP_IMAGES ? [...current, newImage] : current);
                    setSelectedImage(null);
                  }}
                />
                {images.length > 0 && (
                  <ol className="am-ad-rows">
                    {images.map((image, index) => (
                      <li key={image.key} className="am-ad-row">
                        <span className="am-ad-num" aria-hidden="true">{index + 1}</span>
                        <span className="am-ad-thumb">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={image.imageUrl} alt="" />
                        </span>
                        <span className="am-ad-name" title={fileName(image, index)}>{fileName(image, index)}</span>
                        <span className="am-ad-actions">
                          <button type="button" className="am-btn am-btn-icon am-btn-sm" disabled={uploadPending || index === 0} onClick={() => moveImage(index, -1)} aria-label={`광고 이미지 ${index + 1} 앞으로`}><ArrowUp size={16} aria-hidden /></button>
                          <button type="button" className="am-btn am-btn-icon am-btn-sm" disabled={uploadPending || index === images.length - 1} onClick={() => moveImage(index, 1)} aria-label={`광고 이미지 ${index + 1} 뒤로`}><ArrowDown size={16} aria-hidden /></button>
                          <label htmlFor={pickerId} className="am-btn am-btn-sm" aria-disabled={uploadPending || undefined} onClick={() => setSelectedImage(image.key)}>변경</label>
                          <button type="button" className="am-btn am-btn-icon am-btn-sm" disabled={uploadPending} aria-label={`광고 이미지 ${index + 1} 빼기`} onClick={() => {
                            setImages((current) => current.filter((entry) => entry.key !== image.key));
                            setPickerEpoch((epoch) => epoch + 1);
                            if (image.key === selectedImage) setSelectedImage(null);
                          }}><X size={16} aria-hidden /></button>
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
                {!isFull && (
                  <label htmlFor={pickerId} className="am-ad-add" aria-disabled={uploadPending || disabled || undefined} onClick={() => setSelectedImage(null)}>
                    {uploadPending ? "올리는 중…" : <>+ 이미지 추가 <span>{images.length}/{MAX_MENU_POPUP_IMAGES}</span></>}
                  </label>
                )}
                <p className="am-caption" data-upload-guidance="">{AD_IMAGE_GUIDANCE}</p>
                {missingImage && <p className="am-warn" role="status">광고 이미지를 한 장 이상 등록해야 손님에게 보여요.</p>}
              </div>
              <div className="am-ad-preview">
                <div className="am-ad-phone" data-off={!enabled || undefined} aria-hidden="true">
                  <div className="am-ad-screen">
                    <div className="am-ad-menu">{Array.from({ length: 12 }, (_, line) => <i key={line} />)}</div>
                    <div className="am-ad-dim" />
                    <div className="am-ad-pop" data-empty={!shownImage || undefined}>
                      {shownImage
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={shownImage.imageUrl} alt="" />
                        : <span className="am-ad-blank"><ImageIcon size={20} aria-hidden />광고 이미지</span>}
                      <span className="am-ad-close">✕</span>
                      {shownImage ? <span className="am-ad-dots">{shownImages.map((image, dot) => <i key={image.key} data-on={dot === shownIndex || undefined} />)}</span> : null}
                    </div>
                  </div>
                </div>
                {shownImages.length > 1 ? (
                  <div className="am-ad-pager">
                    <button type="button" className="am-btn am-btn-icon am-btn-sm" aria-label="이전 광고 이미지 보기" onClick={() => setPreviewIndex((shownIndex - 1 + shownImages.length) % shownImages.length)}><ChevronLeft size={16} aria-hidden /></button>
                    <span aria-live="polite">{shownIndex + 1} / {shownImages.length}</span>
                    <button type="button" className="am-btn am-btn-icon am-btn-sm" aria-label="다음 광고 이미지 보기" onClick={() => setPreviewIndex((shownIndex + 1) % shownImages.length)}><ChevronRight size={16} aria-hidden /></button>
                  </div>
                ) : null}
                <span className="am-caption">{!shownImage ? "이미지를 올리면 이 자리에 보여요" : enabled ? "손님 화면 예시" : "광고를 켜면 이렇게 보여요"}</span>
              </div>
            </div>
          </AmCard>
          <MenuEditorActionBar appearance="renewal" countChanges cancelLabel="수정 취소" formId="menu-popup-settings-form">
            <DirtySubmitButton formId="menu-popup-settings-form" className="am-btn am-btn-primary" data-editor-save-action disabled={uploadPending || missingImage}>저장</DirtySubmitButton>
            <MenuEditorSaveFeedback error={finalSaveError} issues={missingImage ? [{ message: "광고를 사용하려면 이미지를 한 장 이상 등록해 주세요." }] : []} />
          </MenuEditorActionBar>
        </fieldset>
      </form>
    );
  }

  return <form id="menu-popup-settings-form" action={updateMenuPopupSettingsAction}>
    <fieldset disabled={disabled} className="space-y-5">
      <input type="hidden" name="menuId" value={menuId} />
      <input type="hidden" name="popup_images" value={payload} />
      <label className="flex items-center gap-2 text-copy font-medium"><input type="checkbox" name="popup_enabled" checked={enabled} onChange={e => setEnabled(e.target.checked)} className="h-4 w-4 accent-zinc-950" />광고 사용</label>
      <p className="text-copy leading-relaxed text-zinc-600">메뉴판을 열면 처음에 표시됩니다. 이미지는 최대 3개이며 광고창 너비에 맞춰 표시됩니다. 화면 높이를 넘는 긴 이미지는 일부 잘릴 수 있으므로 미리보기에서 확인해주세요.</p>
      {images.map((image, index) => <div key={image.key} className="space-y-2">
        {imageInput(image, index)}
        <button type="button" className="site-button site-button-secondary" onClick={() => setImages(current => current.filter(entry => entry.key !== image.key))}>이미지 {index + 1} 제외</button>
      </div>)}
      {images.length < MAX_MENU_POPUP_IMAGES ? <button type="button" className="site-button site-button-secondary" onClick={addImage}>광고 이미지 추가 ({images.length}/3)</button> : null}
      <p className="text-support text-zinc-600">등록 순서대로 표시됩니다. 이미지는 저장 후 공개 메뉴판에 반영됩니다.</p>
      <MenuEditorActionBar><DirtySubmitButton formId="menu-popup-settings-form" className="site-button site-button-primary">광고 설정 저장</DirtySubmitButton><MenuEditorSaveFeedback error={finalSaveError} /></MenuEditorActionBar>
    </fieldset>
  </form>;
}
