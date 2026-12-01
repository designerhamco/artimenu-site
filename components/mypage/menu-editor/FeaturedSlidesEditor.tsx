"use client";

import { FEATURED_SLIDES_RESET_EVENT } from "@/lib/menu-editor-events";
import { useEffect, useRef, useState } from "react";

import { CafeAStarterFeaturedEnabledSwitch } from "@/components/mypage/menu-editor/CafeAStarterCoverDraftFields";
import { useCafeAStarterResetCoordinator } from "@/components/mypage/menu-editor/CafeAStarterResetCoordinator";
import { ArrowDown, ArrowUp } from "@/app/components/ui/site-arrow";
import { ImageIcon, Plus } from "@/app/components/ui/site-icon";
import { Badge } from "@/app/components/ui/badge";
import { FieldMessage } from "@/app/components/ui/field-message";
import BasicEditorCard from "@/components/mypage/menu-editor/BasicEditorCard";
import HelpTooltip from "@/components/ui/HelpTooltip";
import MenuEditorSaveFeedback from "./MenuEditorSaveFeedback";
import ImageUploadField from "@/components/mypage/menu-editor/ImageUploadField";

export type FeaturedSlideDraft = {
  id: string;
  imageUrl: string | null;
  imagePath: string | null;
  featuredItemId: string | null;
  sortOrder: number;
};

export type FeaturedSlideItemOption = {
  id: string;
  label: string;
  categoryName: string;
  price: string;
  imageStatus: string;
};

type FeaturedSlideEdit = FeaturedSlideDraft & {
  mode: "image" | "linked";
};

type FeaturedSlidesEditorProps = {
  templateKey?: string | null;
  menuId: string;
  formId: string;
  initialSlides: FeaturedSlideDraft[];
  itemOptions: FeaturedSlideItemOption[];
  maxSlides: number;
  basic?: boolean;
  defaultFeaturedItemEnabled: boolean;
};

function createSlideId() {
  return globalThis.crypto?.randomUUID?.() ?? `featured-slide-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeSlides(slides: FeaturedSlideDraft[]) {
  return slides.slice(0, 5).map((slide, index) => ({
    ...slide,
    sortOrder: index,
  }));
}

function getCompletionLabel(slide: FeaturedSlideDraft) {
  if (slide.imageUrl) return "";
  return "이미지를 등록해야 공개 메뉴판에 표시됩니다.";
}

export default function FeaturedSlidesEditor({
  menuId,
  formId,
  initialSlides,
  itemOptions,
  maxSlides,
  basic = false,
  defaultFeaturedItemEnabled,
}: FeaturedSlidesEditorProps) {
  const coordinator = useCafeAStarterResetCoordinator();
  const resetSnapshot = coordinator?.snapshot ?? null;
  const [slides, setSlides] = useState(() => normalizeSlides(initialSlides));
  const [editing, setEditing] = useState<FeaturedSlideEdit | null>(null);
  const [uploadPending, setUploadPending] = useState(false);
  const hiddenInputRef = useRef<HTMLInputElement | null>(null);
  const effectiveItemOptions = resetSnapshot
    ? (() => {
        const categoryNameById = new Map(resetSnapshot.categories.map((category) => [category.id, category.name]));
        return resetSnapshot.items
          .filter((item) => item.visible)
          .map((item) => ({
            id: item.id,
            label: item.name,
            categoryName: categoryNameById.get(item.categoryId) ?? "미분류",
            price: item.price || item.priceColumnValues.find((value) => value.visible)?.price || "문의",
            imageStatus: item.imageUrl ? "이미지 있음" : "이미지 없음",
          }));
      })()
    : itemOptions;
  const itemOptionIds = new Set(effectiveItemOptions.map((item) => item.id));

  useEffect(() => {
    if (!resetSnapshot) return;
    const frameId = window.requestAnimationFrame(() => {
      setSlides(normalizeSlides(resetSnapshot.featuredSlides));
      setEditing(null);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [coordinator?.resetKey, resetSnapshot]);

  useEffect(() => {
    const input = hiddenInputRef.current;
    if (!input) return;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, [slides]);

  useEffect(() => {
    function handleReset(event: Event) {
      const detail = (event as CustomEvent<{ formId?: string; slides?: FeaturedSlideDraft[] }>).detail;
      if (detail?.formId !== formId || !Array.isArray(detail.slides)) return;
      setSlides(normalizeSlides(detail.slides));
      setEditing(null);
    }

    window.addEventListener(FEATURED_SLIDES_RESET_EVENT, handleReset);
    return () => window.removeEventListener(FEATURED_SLIDES_RESET_EVENT, handleReset);
  }, [formId]);

  const effectiveMaxSlides = Math.max(1, Math.min(5, Math.trunc(maxSlides)));
  const selectedItemIds = slides.map((slide) => slide.featuredItemId).filter((id): id is string => Boolean(id));
  const duplicateItemIds = new Set(selectedItemIds.filter((id, index) => selectedItemIds.indexOf(id) !== index));

  function updateSlide(slideId: string, updater: (slide: FeaturedSlideDraft) => FeaturedSlideDraft) {
    setSlides((current) => normalizeSlides(current.map((slide) => (slide.id === slideId ? updater(slide) : slide))));
  }

  function moveSlide(index: number, direction: -1 | 1) {
    setSlides((current) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.length) return current;
      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return normalizeSlides(next);
    });
  }

  if (basic) {
    const registered = editing && slides.some((slide) => slide.id === editing.id);
    const editorIndex = editing ? slides.findIndex((slide) => slide.id === editing.id) : -1;
    const displayIndex = editorIndex < 0 ? slides.length + 1 : editorIndex + 1;
    const linkedItemId = editing?.mode === "linked" ? editing.featuredItemId : null;
    const itemUnavailable = Boolean(linkedItemId && !itemOptionIds.has(linkedItemId));
    const takenItems = new Set(slides.filter((slide) => slide.id !== editing?.id).map((slide) => slide.featuredItemId));
    const itemTaken = Boolean(linkedItemId && takenItems.has(linkedItemId));
    const categoryGroups = new Map<string, FeaturedSlideItemOption[]>();
    for (const item of effectiveItemOptions) {
      const group = categoryGroups.get(item.categoryName) ?? [];
      group.push(item);
      categoryGroups.set(item.categoryName, group);
    }

    const editorPanel = editing && (
      <div className="site-featured-slide-editor site-stack-block">
        <fieldset className="site-field-stack">
          <legend className="type-label site-editor-choice-legend">표시 방식</legend>
          <div className="site-tabs site-tabs-outline site-tab-size-md" data-purpose="state" role="group" aria-label="표시 방식">
            <button type="button" className="site-tab" aria-pressed={editing.mode === "image"}
              onClick={() => setEditing((current) => current && { ...current, mode: "image" })}>이미지만</button>
            <button type="button" className="site-tab" aria-pressed={editing.mode === "linked"}
              onClick={() => setEditing((current) => current && { ...current, mode: "linked" })}>이미지 + 대표 상품</button>
          </div>
        </fieldset>
        <div className="site-basic-editor-fields">
          <div className="site-field-stack" data-editor-span={editing.mode === "image" ? "full" : undefined}>
            <ImageUploadField
              key={editing.id}
              editorLayout
              guidanceInTooltip
              compactRow
              label={`대표 이미지 ${displayIndex}`}
              menuId={menuId}
              target="site-cover-draft"
              currentUrl={editing.imageUrl}
              description="1:1 정사각형 원본을 권장해요. 디자인과 기기에 따라 일부가 잘릴 수 있으니 중요한 내용은 가운데에 배치해 주세요."
              fileGuidance="PNG, JPG, WebP · 최대 5MB"
              uploadSuccessMessage="새 대표 이미지를 불러왔습니다."
              deleteConfirmTitle="이 대표 이미지를 삭제할까요?"
              deleteConfirmDescription="최종 저장을 눌러야 공개 메뉴판에 반영됩니다."
              onUploadPendingChange={setUploadPending}
              onDraftImageChange={({ imageUrl, imagePath }) => setEditing((current) =>
                current?.id === editing.id ? { ...current, imageUrl, imagePath } : current)}
            />
            <p className="type-caption site-copy-muted">PNG, JPG, WebP · 최대 5MB · 1:1 권장</p>
          </div>
          {editing.mode === "linked" && <div className="site-field-stack">
            <div className="site-action-row">
              <label className="type-label" htmlFor="basic-featured-item">{`대표 상품 ${displayIndex}`}</label>
              <HelpTooltip label="대표 상품 도움말">상품을 고르면 대표 이미지 위에 상품명, 설명, 배지, 가격이 함께 표시됩니다. 같은 상품은 한 번만 연결할 수 있어요.</HelpTooltip>
            </div>
            <select id="basic-featured-item" className="site-field site-input" value={editing.featuredItemId ?? ""}
              aria-invalid={itemUnavailable || itemTaken ? true : undefined}
              onChange={(event) => setEditing({ ...editing, featuredItemId: event.target.value || null })}>
              <option value="">{effectiveItemOptions.length ? "대표 상품을 선택하세요" : "연결할 수 있는 상품이 없어요"}</option>
              {itemUnavailable && <option value={editing.featuredItemId ?? ""} disabled>숨겨졌거나 삭제된 상품</option>}
              {Array.from(categoryGroups, ([category, items]) => (
                <optgroup key={category} label={category}>
                  {items.map((item) => <option key={item.id} value={item.id} disabled={takenItems.has(item.id)}>{item.label}</option>)}
                </optgroup>
              ))}
            </select>
            {itemUnavailable && <FieldMessage>선택한 상품을 표시할 수 없습니다. 다른 상품을 고르거나 이미지만 표시하세요.</FieldMessage>}
            {itemTaken && <FieldMessage>다른 대표 이미지에 연결된 상품입니다.</FieldMessage>}
          </div>}
        </div>
        <div className="site-action-row" data-distribution="end">
          <MenuEditorSaveFeedback issues={[
            ...(!editing.imageUrl ? [{ message: "대표 이미지를 등록해 주세요." }] : []),
            ...(editing.mode === "linked" && !linkedItemId ? [{ message: "연결할 대표 상품을 선택해 주세요." }] : []),
            ...(itemUnavailable ? [{ message: "선택한 상품을 사용할 수 없습니다. 다른 상품을 선택해 주세요." }] : []),
            ...(itemTaken ? [{ message: "이미 다른 이미지에 연결된 상품입니다. 다른 상품을 선택해 주세요." }] : []),
          ]} />
          <button type="button" className="site-button site-button-outline" disabled={uploadPending} onClick={() => setEditing(null)}>취소</button>
          {registered && (
            <button type="button" className="site-button site-button-outline-danger" disabled={uploadPending} onClick={() => {
              setSlides((current) => normalizeSlides(current.filter((entry) => entry.id !== editing.id)));
              setEditing(null);
            }}>삭제</button>
          )}
          <button type="button" className="site-button site-button-primary" disabled={uploadPending || !editing.imageUrl || (editing.mode === "linked" && !linkedItemId) || itemUnavailable || itemTaken}
            onClick={() => {
              const slide: FeaturedSlideDraft = {
                id: editing.id,
                imageUrl: editing.imageUrl,
                imagePath: editing.imagePath,
                sortOrder: editing.sortOrder,
                featuredItemId: linkedItemId,
              };
              setSlides((current) => {
                if (registered) return normalizeSlides(current.map((entry) => entry.id === slide.id ? slide : entry));
                return current.length < effectiveMaxSlides ? normalizeSlides([...current, slide]) : current;
              });
              setEditing(null);
            }}>{registered ? "적용" : "추가"}</button>
        </div>
      </div>
    );

    const slideRow = (slide: FeaturedSlideDraft | FeaturedSlideEdit, index: number, isEditing: boolean, isNew = false) => {
      const item = effectiveItemOptions.find((option) => option.id === slide.featuredItemId);
      const linked = isNew ? (slide as FeaturedSlideEdit).mode === "linked" : Boolean(slide.featuredItemId);
      const title = isNew ? "새 대표 이미지" : item?.label ?? (slide.featuredItemId ? "숨겨졌거나 삭제된 상품" : "대표 이미지");
      return (
        <div className="site-featured-slide-row" data-editing={isEditing || undefined}>
          {!isNew && (
            <div className="site-featured-slide-order">
              <button type="button" className="site-button site-button-outline site-button-icon" data-icon-size="compact" aria-label={`대표 이미지 ${index + 1} 위로`} disabled={index === 0 || Boolean(editing)} onClick={() => moveSlide(index, -1)}><ArrowUp aria-hidden /></button>
              <button type="button" className="site-button site-button-outline site-button-icon" data-icon-size="compact" aria-label={`대표 이미지 ${index + 1} 아래로`} disabled={index === slides.length - 1 || Boolean(editing)} onClick={() => moveSlide(index, 1)}><ArrowDown aria-hidden /></button>
            </div>
          )}
          <div className="site-featured-slide-thumb" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {slide.imageUrl ? <img src={slide.imageUrl} alt="" /> : <ImageIcon size={20} />}
          </div>
          <div className="site-featured-slide-copy site-stack-detail">
            <p className="type-item-title">{index + 1}. {title}</p>
            <p className="site-featured-slide-meta type-body-sm site-copy-muted">
              <Badge tone={linked ? "tag" : "neutral"}>{linked ? "이미지 + 대표 상품" : "이미지만"}</Badge>
              {item && <span>{item.categoryName} · {item.price}</span>}
            </p>
          </div>
          {isEditing ? (
            <p className="type-label site-featured-slide-state">{isNew ? "추가 중" : "수정 중"}</p>
          ) : (
            <div className="site-action-row site-featured-slide-actions" data-wrap="nowrap">
              <button type="button" className="site-button site-button-outline site-button-compact" disabled={Boolean(editing)} onClick={() => setEditing({ ...slide, mode: slide.featuredItemId ? "linked" : "image" })}>수정</button>
              <button type="button" className="site-button site-button-outline-danger site-button-compact" disabled={Boolean(editing)} onClick={() => setSlides((current) => normalizeSlides(current.filter((entry) => entry.id !== slide.id)))}>삭제</button>
            </div>
          )}
        </div>
      );
    };

    return (
      <BasicEditorCard
        title="대표 이미지·상품"
        audience="customer"
        count={`${slides.length}/${effectiveMaxSlides}`}
        data-featured-image-editor=""
        tools={(
          <button type="button" className="site-button site-button-outline site-button-compact" data-featured-slide-add=""
            disabled={Boolean(editing) || slides.length >= effectiveMaxSlides}
            onClick={() => setEditing({ mode: "image", id: createSlideId(), imageUrl: null, imagePath: null, featuredItemId: null, sortOrder: slides.length })}>
            <Plus size={16} aria-hidden="true" />추가
          </button>
        )}
      >
        <input ref={hiddenInputRef} type="hidden" name="featured_slides" value={JSON.stringify(slides)} readOnly />
        <input type="hidden" name="featured_slides_product_mode" value="per-slide" />
        {slides.length === 0 && !editing ? <p className="type-body-sm site-copy-muted">아직 등록된 대표 이미지가 없어요.</p> : (
          <ol className="site-featured-slide-list">
            {slides.map((slide, index) => {
              const isEditing = editing?.id === slide.id;
              return (
                <li key={slide.id} className="site-featured-slide" data-editing={isEditing || undefined}>
                  {slideRow(slide, index, isEditing)}
                  {isEditing && editorPanel}
                </li>
              );
            })}
            {editing && !registered && (
              <li className="site-featured-slide" data-editing="true">
                {slideRow(editing, slides.length, true, true)}
                {editorPanel}
              </li>
            )}
          </ol>
        )}
      </BasicEditorCard>
    );
  }

  return (
    <div className="grid gap-4">
      <input ref={hiddenInputRef} type="hidden" name="featured_slides" value={JSON.stringify(slides)} readOnly />
      <section className="site-section site-editor-subpanel p-5" data-featured-image-editor="">
        <div>
          <h3 className="type-content-title text-zinc-950">대표 이미지</h3>
          <p className="mt-2 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
            메뉴판 대표 영역에 보여줄 이미지를 최대 {effectiveMaxSlides}개까지 등록하고 순서를 정할 수 있습니다.
            <span className="mt-1 block text-support text-zinc-600">
              디자인과 기기에 따라 이미지가 중앙 기준으로 일부 잘릴 수 있습니다. 등록 후 미리보기에서 표시 영역을 확인해 주세요.
            </span>
          </p>
        </div>

        <div className="mt-5 grid gap-4">
          {slides.length === 0 && (
            <div className="site-section site-editor-subpanel p-5 text-copy font-medium text-zinc-600">
              아직 등록된 대표 이미지가 없습니다.
            </div>
          )}

          {slides.map((slide, index) => {
            const completionLabel = getCompletionLabel(slide);

            return (
              <section key={slide.id} className="site-section site-editor-subpanel p-4">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="type-label text-zinc-950">대표 이미지 {index + 1}</h4>
                    {completionLabel && <p className="mt-1 break-keep text-support font-medium text-amber-700">{completionLabel}</p>}
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => moveSlide(index, -1)}
                      disabled={index === 0}
                      className="site-button site-button-outline"
                    >
                      위로
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSlide(index, 1)}
                      disabled={index === slides.length - 1}
                      className="site-button site-button-outline"
                    >
                      아래로
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlides((current) => normalizeSlides(current.filter((item) => item.id !== slide.id)))}
                      className="site-button site-button-outline-danger"
                    >
                      삭제
                    </button>
                  </div>
                </div>

                <ImageUploadField
                  key={`${slide.id}:${slide.imageUrl ?? ""}`}
                  label={`대표 이미지 ${index + 1}`}
                  menuId={menuId}
                  target="site-cover-draft"
                  currentUrl={slide.imageUrl}
                  description="이 순서에 표시할 대표 이미지를 등록해주세요. 상품 선택과 관계없이 이미지 단독으로 사용할 수 있습니다."
                  uploadSuccessMessage="새 대표 이미지는 저장 후 공개 메뉴판에 반영됩니다."
                  deleteConfirmTitle="이 대표 이미지를 삭제할까요?"
                  deleteConfirmDescription="삭제해도 저장 전까지 공개 메뉴판에는 반영되지 않습니다."
                  onDraftImageChange={(draft) =>
                    updateSlide(slide.id, (current) => ({
                      ...current,
                      imageUrl: draft.imageUrl,
                      imagePath: draft.imagePath,
                    }))
                  }
                />
              </section>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="break-keep text-support font-medium text-zinc-600">
            {slides.length}/{effectiveMaxSlides}개 사용 중
          </p>
          <button
            type="button"
            onClick={() =>
              setSlides((current) =>
                current.length >= effectiveMaxSlides
                  ? current
                  : normalizeSlides([
                      ...current,
                      { id: createSlideId(), imageUrl: null, imagePath: null, featuredItemId: null, sortOrder: current.length },
                    ])
              )
            }
            disabled={slides.length >= effectiveMaxSlides}
            className="site-button site-button-primary"
          >
            대표 이미지 추가
          </button>
          {slides.length >= effectiveMaxSlides && (
            <p className="basis-full break-keep text-right text-support font-medium text-amber-700">
              대표 이미지는 최대 {effectiveMaxSlides}개까지 등록할 수 있습니다.
            </p>
          )}
        </div>
      </section>

      <section className="site-section site-editor-subpanel p-5" data-featured-product-editor="">
        <div>
          <h3 className="type-content-title text-zinc-950">대표 상품</h3>
          <p className="mt-2 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
            등록한 각 대표 이미지 위에 상품명·설명·배지·가격을 함께 보여줄지 선택합니다.
          </p>
        </div>

        <div className="site-section site-editor-subpanel mt-5 p-4">
          <CafeAStarterFeaturedEnabledSwitch
            defaultChecked={defaultFeaturedItemEnabled}
            formId={formId}
            label="대표 상품 정보 표시"
          />
          <p className="mt-2 break-keep text-support font-medium leading-relaxed text-zinc-600">
            끄면 대표 이미지만 표시됩니다. 등록한 이미지와 상품 연결 정보는 삭제되지 않습니다.
          </p>
        </div>

        <div className="mt-4 grid gap-4">
          {slides.length === 0 ? (
            <div className="site-section site-editor-subpanel p-5 text-copy font-medium text-zinc-600">
              먼저 위의 대표 이미지 영역에서 이미지를 추가해주세요.
            </div>
          ) : slides.map((slide, index) => {
            const completionLabel = getCompletionLabel(slide);
            const selectedItemIsInvalid = Boolean(slide.featuredItemId && !itemOptionIds.has(slide.featuredItemId));
            const selectedItemIsDuplicate = Boolean(slide.featuredItemId && duplicateItemIds.has(slide.featuredItemId));
            const takenItemIds = new Set(slides.filter((_, slideIndex) => slideIndex !== index).map((item) => item.featuredItemId).filter(Boolean));

            return (
              <section key={slide.id} className="rounded-lg border border-zinc-100 bg-white p-4">
              <div className="mb-3">
                <div>
                  <h4 className="type-label text-zinc-950">대표 이미지 {index + 1}의 상품</h4>
                  {completionLabel && <p className="mt-1 break-keep text-support font-medium text-amber-700">이미지를 등록한 뒤 공개 메뉴판에 표시됩니다.</p>}
                  {selectedItemIsInvalid && (
                    <p className="mt-1 break-keep text-support font-medium text-red-600">
                      선택된 대표 상품이 삭제되었거나 숨김 처리되었습니다. 다른 상품을 선택해주세요.
                    </p>
                  )}
                  {selectedItemIsDuplicate && (
                    <p className="mt-1 break-keep text-support font-medium text-red-600">같은 대표 상품은 한 번만 선택할 수 있습니다.</p>
                  )}
                </div>
              </div>

              <label className="text-support font-medium uppercase text-zinc-600" htmlFor={`featured-slide-item-${slide.id}`}>
                연결할 대표 상품
              </label>
              <select
                id={`featured-slide-item-${slide.id}`}
                value={slide.featuredItemId ?? ""}
                onChange={(event) => updateSlide(slide.id, (current) => ({ ...current, featuredItemId: event.target.value || null }))}
                className="site-field mt-2 w-full border-zinc-200 px-4 py-3 text-zinc-900 transition"
              >
                <option value="">상품 정보 없이 이미지로만 표시</option>
                {selectedItemIsInvalid && slide.featuredItemId && (
                  <option value={slide.featuredItemId} disabled>
                    선택된 상품 · 숨김 또는 삭제됨
                  </option>
                )}
                {effectiveItemOptions.map((item) => (
                  <option key={item.id} value={item.id} disabled={takenItemIds.has(item.id)}>
                    {item.label} · {item.categoryName} · {item.price} · {item.imageStatus}
                  </option>
                ))}
              </select>
              <p className="mt-2 break-keep text-support font-medium leading-relaxed text-zinc-600">
                선택하지 않으면 해당 순서에는 이미지만 표시됩니다. 같은 상품은 한 번만 연결할 수 있습니다.
              </p>
              </section>
            );
          })}
        </div>
      </section>
    </div>
  );
}
