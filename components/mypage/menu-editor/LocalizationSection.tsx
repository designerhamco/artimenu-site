"use client";

import { AI_CREDIT_BALANCE_UPDATED_EVENT } from "@/lib/menu-editor-events";
import MenuEditorActionBar from "./MenuEditorActionBar";
import MenuEditorSaveFeedback from "./MenuEditorSaveFeedback";

import { Check, Sparkles } from "@/app/components/ui/site-icon";
import { AmCard } from "@/components/renewal";
import { ChevronDown, ChevronRight } from "@/app/components/ui/site-arrow";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";

import {
  generateMenuSiteTranslationDraftAction,
  translateMenuCategoryPartialAction,
  translateMenuHeroPartialAction,
  translateMenuItemPartialAction,
  updateLocalizationSettingsAction,
} from "@/app/mypage/menus/actions";
import AiUsageMeter from "@/components/mypage/menu-editor/AiUsageMeter";
import HelpTooltip from "@/components/ui/HelpTooltip";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import type { AiUsageSnapshot } from "@/lib/menu-ai-usage";
import { LOCALE_LABELS, TRANSLATABLE_LOCALES, type SupportedLocale } from "@/lib/locales";
import type {
  AutoTranslationDraftPatch,
  EditableTranslationField,
  EditableTranslationLocale,
  PartialTranslationResult,
  RecoverableAutoTranslationJob,
} from "@/lib/menu-localization-draft";
import { AI_FEATURE_CREDIT_COSTS, getFullTranslationCreditCost } from "@/lib/ai-credits";
import { getSafeTranslationErrorMessage } from "@/lib/menu-translation-errors";
import { getLocalizationSaveMode } from "@/lib/menu-localization-save-mode";
import { Badge } from "@/app/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/app/components/ui/tabs";

type TranslationJob = {
  status: string;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
} | null;

type LocalizationSectionProps = {
  basic?: boolean;
  finalSaveError?: string | null;
  menuId: string;
  enabledLocales: SupportedLocale[];
  aiUsage: AiUsageSnapshot;
  latestTranslationJob: TranslationJob;
  recoverableAutoTranslationJob?: RecoverableAutoTranslationJob | null;
  editableTranslationFields: EditableTranslationField[];
  localizationStructure?: "basic" | "display" | "default";
};

type TranslationTargetGroup = EditableTranslationField["group"];

const BASIC_LANGUAGE_LABELS = { en: "영어", zh: "중국어", ja: "일본어" } as const;

const STALE_TRANSLATION_JOB_MS = 5 * 60 * 1000;

function notifyAiCreditBalanceUpdated(usage?: { used: number; limit: number } | null) {
  if (!usage || typeof window === "undefined") return;

  window.dispatchEvent(
    new CustomEvent(AI_CREDIT_BALANCE_UPDATED_EVENT, {
      detail: {
        usedCredits: usage.used,
        totalCredits: usage.limit,
      },
    })
  );
}

function isStaleRunningJob(job: TranslationJob) {
  if (!job || (job.status !== "pending" && job.status !== "running")) return false;

  const startedAt = new Date(job.started_at ?? job.created_at).getTime();
  return Number.isFinite(startedAt) && Date.now() - startedAt > STALE_TRANSLATION_JOB_MS;
}

function getTranslationJobStatus(job: NonNullable<TranslationJob>) {
  if (job.status === "pending" || job.status === "running") {
    const isStale = isStaleRunningJob(job);

    return {
      label: isStale ? "처리 지연" : "번역 중",
      message: isStale
        ? "자동 번역 처리가 지연되고 있습니다. 잠시 후 새로고침하거나 다시 시도해주세요."
        : "자동 번역 중입니다. 메뉴 수에 따라 30초~2분 정도 걸릴 수 있어요. 완료될 때까지 창을 닫지 말아주세요.",
      tone: "text-amber-700 bg-amber-50 border-amber-100",
      isRunning: !isStale,
      isStale,
    };
  }

  return {
    label: "번역 실패",
    message: getSafeTranslationErrorMessage(job.error_message),
    tone: "text-red-700 bg-red-50 border-red-100",
    isRunning: false,
    isStale: false,
  };
}

function getDraftTranslationStatus({ hasDraftChanges, hasSavedTranslations }: { hasDraftChanges: boolean; hasSavedTranslations: boolean }) {
  if (hasDraftChanges) {
    return {
      label: "번역 초안 생성됨",
      message: "번역 초안이 생성되었습니다. 아래 직접 번역 수정 영역에서 확인한 뒤 저장하면 공개 메뉴판에 반영됩니다.",
      tone: "text-emerald-700 bg-emerald-50 border-emerald-100",
    };
  }

  if (hasSavedTranslations) {
    return {
      label: "저장된 번역 있음",
      message: "저장된 번역을 기준으로 공개 메뉴판에 표시됩니다. 필요한 경우 아래에서 수정할 수 있습니다.",
      tone: "text-emerald-700 bg-emerald-50 border-emerald-100",
    };
  }

  return {
    label: "번역 초안 없음",
    message: "아직 생성된 자동 번역 초안이 없습니다.",
    tone: "text-zinc-600 bg-zinc-50 border-zinc-100",
  };
}

function hasSavedTranslationValues(fields: EditableTranslationField[]) {
  return fields.some((field) => Object.values(field.translations).some((value) => value.trim().length > 0));
}

function HiddenMenuId({ menuId }: { menuId: string }) {
  return <input type="hidden" name="menuId" value={menuId} />;
}

function LocalizationSaveButton({ disabled = false, children = "저장", renewal = false }: { disabled?: boolean; children?: ReactNode; renewal?: boolean }) {
  const { pending, action } = useFormStatus();
  const isPending = pending && action === updateLocalizationSettingsAction;

  return (
    <button
      type="submit"
      disabled={disabled || isPending}
      data-editor-save-action={renewal ? "" : undefined}
      className={renewal ? "am-btn am-btn-primary" : "site-button site-button-primary shrink-0"}
    >
      {isPending ? (
        <>
          <LoadingSpinner className="h-4 w-4" />
          저장 중...
        </>
      ) : (
        children
      )}
    </button>
  );
}

function TranslationSubmitButton({
  disabled,
  pending,
  pendingLabel,
  onClick,
}: {
  disabled?: boolean;
  pending?: boolean;
  pendingLabel?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || pending}
      className="site-button site-button-primary shrink-0"
    >
      {pending ? (
        <>
          <LoadingSpinner className="h-4 w-4" />
          {pendingLabel ?? "번역 중..."}
        </>
      ) : (
        `전체 자동 번역 초안 만들기 · ${AI_FEATURE_CREDIT_COSTS.full_translation}크레딧`
      )}
    </button>
  );
}

function TranslationPendingMessage({ pending }: { pending?: boolean }) {
  if (!pending) return null;

  return (
    <p className="site-notice site-notice-warning mt-3 break-keep p-3 text-support font-medium leading-relaxed">
      AI가 메뉴판 전체를 번역하고 있습니다. 메뉴 수에 따라 1~3분 정도 걸릴 수 있으니 페이지를 닫거나 새로고침하지 말아주세요.
    </p>
  );
}

function getFieldKey(field: EditableTranslationField) {
  return `${field.entityType}:${field.entityId}:${field.field}`;
}

function buildInitialDraft(fields: EditableTranslationField[]) {
  return fields.reduce<Record<string, Record<EditableTranslationLocale, string>>>((result, field) => {
    result[getFieldKey(field)] = { ...field.translations };
    return result;
  }, {});
}

function getNormalizedLocales(locales: SupportedLocale[]) {
  return [...locales].sort().join(",");
}

type PartialTranslationPatch = {
  field: EditableTranslationField;
  value: string;
};

type FullTranslationDraftPatch = Pick<AutoTranslationDraftPatch, "entityType" | "entityId" | "field" | "locale" | "value">;

type TranslationRunMode = "all" | "single" | "retry_failed";

type LocaleTranslationState = {
  status: "idle" | "running" | "success" | "failed" | "skipped";
  message?: string;
  jobId?: string | null;
};

function createInitialLocaleTranslationStates(): Record<EditableTranslationLocale, LocaleTranslationState> {
  return TRANSLATABLE_LOCALES.reduce(
    (result, locale) => {
      result[locale] = { status: "idle" };
      return result;
    },
    {} as Record<EditableTranslationLocale, LocaleTranslationState>
  );
}

function getLocaleTranslationStateLabel(state: LocaleTranslationState) {
  if (state.status === "running") return "번역 중";
  if (state.status === "success") return "완료";
  if (state.status === "failed") return "실패";
  if (state.status === "skipped") return "최신 상태";
  return "번역 전";
}

const defaultTranslationTargetLabels: Record<TranslationTargetGroup, string> = {
  site: "커버 이미지",
  pages: "페이지",
  categories: "카테고리",
  items: "메뉴 아이템",
  promotions: "특가세일",
  widgets: "위젯",
};

const basicTranslationTargetLabels = {
  site: "기본 정보",
  categories: "메뉴 그룹",
  items: "메뉴 목록",
  promotions: "특가세일",
  widgets: "위젯",
} satisfies Partial<Record<TranslationTargetGroup, string>>;

const displayTranslationTargetLabels = {
  site: "기본 정보",
  categories: "메뉴 그룹",
  items: "메뉴 목록",
  promotions: "특가세일",
  widgets: "위젯",
} satisfies Partial<Record<TranslationTargetGroup, string>>;

const partialTranslationFieldAliases: Record<string, string[]> = {
  restaurant_name: ["restaurant_name", "site_name", "name"],
  brand_description: ["brand_description", "hero_description", "cover_description", "description"],
  menu_cover_label: ["menu_cover_label", "hero_label", "cover_label", "label"],
  menu_cover_title: ["menu_cover_title", "hero_title", "cover_title", "title"],
  menu_cover_description: ["menu_cover_description", "hero_description", "cover_description", "description"],
  opening_hours: ["opening_hours", "footer_notice_1", "notice_1"],
  restaurant_address: ["restaurant_address", "footer_notice_2", "notice_2"],
  restaurant_phone: ["restaurant_phone", "footer_notice_3", "notice_3"],
  name: ["name", "title"],
  set_name: ["set_name", "secondary_name", "secondaryName", "subtitle"],
  description: ["description"],
  price_label: ["price_label"],
  portion_label: ["portion_label", "serving_label", "servingLabel", "portionLabel"],
  badge_label: ["badge_label"],
};

function getPartialTranslationValue(data: PartialTranslationResult, fieldName: string) {
  const record = data as Record<string, unknown>;
  const keys = partialTranslationFieldAliases[fieldName] ?? [fieldName];

  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }

  return null;
}

function getPartialTranslationPatches(fields: EditableTranslationField[], data: PartialTranslationResult) {
  return fields.reduce<PartialTranslationPatch[]>((patches, field) => {
    const value = getPartialTranslationValue(data, field.field);
    if (value) patches.push({ field, value });
    return patches;
  }, []);
}

function groupFieldsByEntity(fields: EditableTranslationField[]) {
  return fields.reduce<{ entityId: string; groupLabel: string; fields: EditableTranslationField[] }[]>((result, field) => {
    const existingGroup = result.find((group) => group.entityId === field.entityId);
    if (existingGroup) {
      existingGroup.fields.push(field);
    } else {
      result.push({ entityId: field.entityId, groupLabel: field.groupLabel, fields: [field] });
    }
    return result;
  }, []);
}

function TranslationEditorGroup({
  title,
  fields,
  activeLocale,
  draftValues,
  onDraftChange,
  partialUsage,
  pendingPartialEntityKey,
  onPartialTranslate,
}: {
  title: string;
  fields: EditableTranslationField[];
  activeLocale: EditableTranslationLocale;
  draftValues: Record<string, Record<EditableTranslationLocale, string>>;
  onDraftChange: (field: EditableTranslationField, value: string) => void;
  partialUsage?: { used: number; limit: number };
  pendingPartialEntityKey?: string | null;
  onPartialTranslate?: (fields: EditableTranslationField[]) => void;
}) {
  if (fields.length === 0) return null;
  const groupedFields = groupFieldsByEntity(fields);
  const isPartialUsageExceeded = partialUsage ? partialUsage.used >= partialUsage.limit : false;

  return (
    <div className="site-section site-editor-subpanel p-4">
      <h4 className="type-label text-zinc-950">{title}</h4>
      <div className="mt-4 space-y-4">
        {groupedFields.map((group) => {
          const partialEntityType = group.fields[0]?.entityType;
          const canUsePartialTranslation =
            partialEntityType === "site" || partialEntityType === "category" || partialEntityType === "item";
          return (
            <div key={group.entityId} className="site-section site-editor-subpanel p-4">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-copy font-medium text-zinc-950">{group.groupLabel}</p>
                {onPartialTranslate && canUsePartialTranslation ? (
                  <button
                    type="button"
                    disabled={Boolean(pendingPartialEntityKey) || isPartialUsageExceeded}
                    onClick={() => onPartialTranslate(group.fields)}
                    className="site-button site-button-outline inline-flex items-center justify-center"
                  >
                    {pendingPartialEntityKey === `${group.fields[0]?.entityType}:${group.entityId}` ? (
                      <>
                        <LoadingSpinner className="h-3 w-3" />
                        번역 중...
                      </>
                    ) : (
                      "AI 번역 · 1크레딧"
                    )}
                  </button>
                ) : null}
              </div>
              <div className="space-y-4">
                {group.fields.map((field) => {
                  const key = getFieldKey(field);
                  const value = draftValues[key]?.[activeLocale] ?? "";
                  const Input = field.multiline ? "textarea" : "input";
                  const maxLength = field.maxLength;

                  return (
                    <div key={key} className="grid gap-3 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                      <div>
                        <p className="text-support font-medium uppercase text-zinc-600">{field.label}</p>
                        <p className="mt-2 whitespace-pre-wrap break-keep text-copy font-medium leading-relaxed text-zinc-800">{field.sourceText}</p>
                      </div>
                      <label>
                        <span className="text-support font-medium uppercase text-zinc-600">{LOCALE_LABELS[activeLocale]}</span>
                        <Input
                          value={value}
                          onChange={(event) => onDraftChange(field, event.target.value)}
                          maxLength={maxLength}
                          rows={field.multiline ? 3 : undefined}
                          className="mt-2 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-copy font-semibold leading-relaxed text-zinc-900 outline-none transition focus:border-zinc-950"
                        />
                        {maxLength ? (
                          <span className="mt-1 block text-right text-support font-medium text-zinc-600">
                            {value.length} / {maxLength}
                          </span>
                        ) : null}
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TranslationEditorItemGroups({
  fields,
  activeLocale,
  draftValues,
  onDraftChange,
  partialUsage,
  pendingPartialEntityKey,
  onPartialTranslate,
  title = "메뉴 아이템",
}: {
  fields: EditableTranslationField[];
  activeLocale: EditableTranslationLocale;
  draftValues: Record<string, Record<EditableTranslationLocale, string>>;
  onDraftChange: (field: EditableTranslationField, value: string) => void;
  partialUsage?: { used: number; limit: number };
  pendingPartialEntityKey?: string | null;
  onPartialTranslate?: (fields: EditableTranslationField[]) => void;
  title?: string;
}) {
  const categoryGroups = useMemo(() => {
    const groups = new Map<string, EditableTranslationField[]>();
    fields.forEach((field) => {
      const label = field.parentGroupLabel ?? "기타";
      groups.set(label, [...(groups.get(label) ?? []), field]);
    });
    return [...groups.entries()].map(([categoryLabel, categoryFields]) => ({
      categoryLabel,
      itemGroups: groupFieldsByEntity(categoryFields),
    }));
  }, [fields]);
  const firstCategoryLabel = categoryGroups[0]?.categoryLabel ?? "";
  const [openCategoryLabels, setOpenCategoryLabels] = useState(() => new Set(firstCategoryLabel ? [firstCategoryLabel] : []));

  if (fields.length === 0) return null;

  return (
    <div className="site-section site-editor-subpanel p-4">
      <h4 className="type-label text-zinc-950">{title}</h4>
      <div className="mt-4 space-y-3">
        {categoryGroups.map((category) => {
          const isOpen = openCategoryLabels.has(category.categoryLabel);
          const itemCount = category.itemGroups.length;

          return (
            <div key={category.categoryLabel} className="site-section">
              <button
                type="button"
                onClick={() =>
                  setOpenCategoryLabels((current) => {
                    const next = new Set(current);
                    if (next.has(category.categoryLabel)) {
                      next.delete(category.categoryLabel);
                    } else {
                      next.add(category.categoryLabel);
                    }
                    return next;
                  })
                }
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
              >
                <span className="break-words text-copy font-medium text-zinc-950">{category.categoryLabel} ({itemCount})</span>
                <span className="text-copy font-medium text-zinc-600">{isOpen ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}</span>
              </button>
              {isOpen ? (
                <div className="space-y-4 border-t border-zinc-100 p-4">
                  {category.itemGroups.map((group) => (
                    <TranslationEditorGroup
                      key={group.entityId}
                      title={group.groupLabel}
                      fields={group.fields}
                      activeLocale={activeLocale}
                      draftValues={draftValues}
                      onDraftChange={onDraftChange}
                      partialUsage={partialUsage}
                      pendingPartialEntityKey={pendingPartialEntityKey}
                      onPartialTranslate={onPartialTranslate}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReadOnlyTranslationFields({ fields }: { fields: EditableTranslationField[] }) {
  if (fields.length === 0) {
    return (
      <p className="break-keep rounded-lg bg-zinc-50 p-4 text-copy font-medium leading-relaxed text-zinc-600">
        이 영역에 표시할 원문이 없습니다.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {fields.map((field) => {
        const Input = field.multiline ? "textarea" : "input";

        return (
          <label key={getFieldKey(field)} className="block rounded-lg border border-zinc-100 bg-white p-4">
            <span className="text-support font-medium uppercase text-zinc-600">{field.groupLabel} · {field.label}</span>
            <Input
              value={field.sourceText}
              readOnly
              rows={field.multiline ? 3 : undefined}
              className="mt-2 w-full cursor-default resize-none rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-copy font-semibold leading-relaxed text-zinc-700 outline-none"
            />
          </label>
        );
      })}
    </div>
  );
}

function ReadOnlyItemGroups({ fields }: { fields: EditableTranslationField[] }) {
  const categoryGroups = useMemo(() => {
    const groups = new Map<string, EditableTranslationField[]>();
    fields.forEach((field) => {
      const label = field.parentGroupLabel ?? "기타";
      groups.set(label, [...(groups.get(label) ?? []), field]);
    });
    return [...groups.entries()];
  }, [fields]);
  const firstCategoryLabel = categoryGroups[0]?.[0] ?? "";
  const [openCategoryLabels, setOpenCategoryLabels] = useState(() => new Set(firstCategoryLabel ? [firstCategoryLabel] : []));

  if (fields.length === 0) return <ReadOnlyTranslationFields fields={fields} />;

  return (
    <div className="space-y-3">
      {categoryGroups.map(([categoryLabel, categoryFields]) => {
        const isOpen = openCategoryLabels.has(categoryLabel);
        const itemCount = groupFieldsByEntity(categoryFields).length;
        return (
          <div key={categoryLabel} className="site-section">
            <button
              type="button"
              onClick={() =>
                setOpenCategoryLabels((current) => {
                  const next = new Set(current);
                  if (next.has(categoryLabel)) next.delete(categoryLabel);
                  else next.add(categoryLabel);
                  return next;
                })
              }
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <span className="break-words text-copy font-medium text-zinc-950">{categoryLabel} ({itemCount})</span>
              <span className="text-copy font-medium text-zinc-600">{isOpen ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}</span>
            </button>
            {isOpen ? <div className="border-t border-zinc-100 p-4"><ReadOnlyTranslationFields fields={categoryFields} /></div> : null}
          </div>
        );
      })}
    </div>
  );
}

function LocalizationSectionContent({
  basic = false,
  finalSaveError,
  menuId,
  enabledLocales,
  aiUsage,
  latestTranslationJob,
  recoverableAutoTranslationJob,
  editableTranslationFields,
  localizationStructure = "default",
}: LocalizationSectionProps) {
  const partialTranslationUsage = aiUsage.ai_translate_partial;
  const initialAiCreditUsage = {
    used: Math.max(aiUsage.ai_translate_full.used, partialTranslationUsage.used),
    limit: Math.max(aiUsage.ai_translate_full.limit, partialTranslationUsage.limit),
  };
  const [localFullUsage, setLocalFullUsage] = useState({
    used: initialAiCreditUsage.used,
    limit: initialAiCreditUsage.limit,
  });
  const isUsageExceeded = localFullUsage.used >= localFullUsage.limit;
  const [localPartialUsage, setLocalPartialUsage] = useState({
    used: initialAiCreditUsage.used,
    limit: initialAiCreditUsage.limit,
  });
  const [selectedLocales, setSelectedLocales] = useState<SupportedLocale[]>(enabledLocales);
  const [activeLocale, setActiveLocale] = useState<SupportedLocale>(() => basic ? enabledLocales.find((locale) => locale !== "ko") ?? "en" : "ko");
  // "번역 필요" view keeps the rows that were empty when it was chosen, so a row does not vanish while typing in it.
  const [rowFilter, setRowFilter] = useState<"all" | "needed">("all");
  const [neededKeys, setNeededKeys] = useState<Set<string>>(() => new Set());
  const [activeTargetGroup, setActiveTargetGroup] = useState<TranslationTargetGroup>("site");
  const [draftValues, setDraftValues] = useState(() => buildInitialDraft(editableTranslationFields));
  const [pendingTranslationRun, setPendingTranslationRun] = useState<"all" | EditableTranslationLocale | null>(null);
  const [localeTranslationStates, setLocaleTranslationStates] = useState(createInitialLocaleTranslationStates);
  const [pendingPartialEntityKey, setPendingPartialEntityKey] = useState<string | null>(null);
  const [overwriteRequest, setOverwriteRequest] = useState<EditableTranslationField[] | null>(null);
  const [appliedRecoveryJobId, setAppliedRecoveryJobId] = useState<string | null>(null);
  const translationTargetLabels = useMemo<Partial<Record<TranslationTargetGroup, string>>>(
    () => {
      if (localizationStructure === "basic") return basicTranslationTargetLabels;
      if (localizationStructure === "display") return displayTranslationTargetLabels;
      return defaultTranslationTargetLabels;
    },
    [localizationStructure]
  );
  const translationTargetGroups = useMemo(
    () =>
      (Object.keys(translationTargetLabels) as TranslationTargetGroup[]).filter((group) => {
        if (group !== "widgets" && group !== "promotions") return true;
        return editableTranslationFields.some((field) => field.group === group);
      }),
    [editableTranslationFields, translationTargetLabels]
  );
  const initialDraftValues = useMemo(() => buildInitialDraft(editableTranslationFields), [editableTranslationFields]);
  const translationDraftPayload = useMemo(
    () =>
      editableTranslationFields.map((field) => ({
        entityType: field.entityType,
        entityId: field.entityId,
        field: field.field,
        sourceHash: field.sourceHash,
        translations: draftValues[getFieldKey(field)] ?? field.translations,
      })),
    [draftValues, editableTranslationFields]
  );
  const hasTargetLocales = selectedLocales.some((locale) => locale !== "ko");
  const isGeneratingFullDraft = pendingTranslationRun !== null;
  const isTranslationDisabled = isGeneratingFullDraft || isUsageExceeded || !hasTargetLocales;
  const hasLocaleChanges = getNormalizedLocales(selectedLocales) !== getNormalizedLocales(enabledLocales);
  const hasTranslationChanges = JSON.stringify(draftValues) !== JSON.stringify(initialDraftValues);
  const localizationSaveMode = getLocalizationSaveMode({ hasLocaleChanges, hasTranslationChanges });
  const savedTranslationsExist = hasSavedTranslationValues(editableTranslationFields);
  const translationStatus =
    latestTranslationJob && (latestTranslationJob.status === "pending" || latestTranslationJob.status === "running" || latestTranslationJob.status === "failed")
      ? getTranslationJobStatus(latestTranslationJob)
      : getDraftTranslationStatus({
          hasDraftChanges: hasTranslationChanges,
          hasSavedTranslations: savedTranslationsExist,
        });
  const fieldsByGroup = useMemo(
    () =>
      editableTranslationFields.reduce<Record<EditableTranslationField["group"], EditableTranslationField[]>>(
        (result, field) => {
          result[field.group].push(field);
          return result;
        },
        { site: [], pages: [], categories: [], items: [], promotions: [], widgets: [] }
      ),
    [editableTranslationFields]
  );
  const activeTargetFields = fieldsByGroup[activeTargetGroup];
  const selectedTargetLocaleLabels = selectedLocales
    .filter((locale) => locale !== "ko")
    .map((locale) => LOCALE_LABELS[locale])
    .join(" / ");
  const recoveryLocaleLabels = recoverableAutoTranslationJob?.targetLocales
    .map((locale) => LOCALE_LABELS[locale])
    .join(" / ");

  function toggleLocale(locale: EditableTranslationLocale) {
    if (basic && selectedLocales.includes(locale) && activeLocale === locale) {
      const next = selectedLocales.find((item) => item !== "ko" && item !== locale);
      if (next) setActiveLocale(next);
    } else if (basic && !selectedLocales.includes(locale) && !selectedLocales.some((item) => item !== "ko")) {
      setActiveLocale(locale);
    }
    setSelectedLocales((current) => {
      if (current.includes(locale)) {
        return current.filter((item) => item !== locale);
      }

      return ["ko", ...TRANSLATABLE_LOCALES.filter((item) => item === locale || current.includes(item))];
    });
  }

  function updateDraft(field: EditableTranslationField, value: string) {
    setDraftValues((current) => ({
      ...current,
      [getFieldKey(field)]: {
        ...(current[getFieldKey(field)] ?? field.translations),
        [activeLocale as EditableTranslationLocale]: value,
      },
    }));
  }

  function applyPartialTranslation(patches: PartialTranslationPatch[], locale: EditableTranslationLocale) {
    setDraftValues((current) => {
      const nextValues = { ...current };

      patches.forEach(({ field, value }) => {
        nextValues[getFieldKey(field)] = {
          ...(nextValues[getFieldKey(field)] ?? field.translations),
          [locale]: value,
        };
      });

      return nextValues;
    });
  }

  function applyFullTranslationDraft(patches: FullTranslationDraftPatch[]) {
    const fieldByKey = new Map(editableTranslationFields.map((field) => [`${field.entityType}:${field.entityId}:${field.field}`, field]));

    setDraftValues((current) => {
      const nextValues = { ...current };

      patches.forEach((patch) => {
        const field = fieldByKey.get(`${patch.entityType}:${patch.entityId}:${patch.field}`);
        if (!field) return;

        const currentValue = nextValues[getFieldKey(field)]?.[patch.locale] ?? field.translations[patch.locale] ?? "";
        if (currentValue.trim().length > 0) return;

        nextValues[getFieldKey(field)] = {
          ...(nextValues[getFieldKey(field)] ?? field.translations),
          [patch.locale]: patch.value,
        };
      });

      return nextValues;
    });
  }

  function applyRecoverableTranslationDraft(job: RecoverableAutoTranslationJob) {
    applyFullTranslationDraft(job.patches);
    setAppliedRecoveryJobId(job.jobId);
    toast.success("최근 자동 번역 결과를 불러왔습니다. 다국어 설정 저장을 눌러 반영해주세요.");
  }

  function applyAiCreditUsage(usage?: { used: number; limit: number } | null) {
    if (!usage) return;
    setLocalFullUsage(usage);
    setLocalPartialUsage(usage);
    notifyAiCreditBalanceUpdated(usage);
  }

  async function runTranslationDraft({
    mode,
    locale,
    retryOfJobId,
  }: {
    mode: TranslationRunMode;
    locale?: EditableTranslationLocale;
    retryOfJobId?: string | null;
  }) {
    const isAllRun = mode === "all";
    if (isGeneratingFullDraft) return;

    const targetLocales = isAllRun
      ? selectedLocales.filter((item): item is EditableTranslationLocale => item !== "ko")
      : locale
      ? [locale]
      : [];
    if (targetLocales.length === 0) {
      toast.error("자동 번역을 실행할 외국어를 먼저 선택해주세요.");
      return;
    }

    const usage = isAllRun ? localFullUsage : localPartialUsage;
    const cost = isAllRun ? getFullTranslationCreditCost(targetLocales.length) : AI_FEATURE_CREDIT_COSTS.partial_translation;
    if (usage.used >= usage.limit) {
      toast.error(`AI 크레딧이 부족합니다. ${isAllRun ? "전체 자동 번역" : "언어별 자동 번역"}은 ${cost}크레딧이 필요합니다. 현재 보유 AI 크레딧: ${Math.max(0, usage.limit - usage.used)}개`);
      return;
    }

    setPendingTranslationRun(isAllRun ? "all" : targetLocales[0]);
    setLocaleTranslationStates((current) => {
      const nextStates = { ...current };
      targetLocales.forEach((targetLocale) => {
        nextStates[targetLocale] = { status: "running", jobId: retryOfJobId ?? current[targetLocale]?.jobId ?? null };
      });
      return nextStates;
    });

    try {
      const result = await generateMenuSiteTranslationDraftAction({
        menuId,
        targetLocales,
        mode,
        retryOfJobId: retryOfJobId ?? undefined,
      });

      setLocaleTranslationStates((current) => {
        const nextStates = { ...current };
        const returnedLocales = new Set<EditableTranslationLocale>();
        result.localeResults?.forEach((localeResult) => {
          returnedLocales.add(localeResult.locale);
          nextStates[localeResult.locale] = {
            status: localeResult.status,
            message: localeResult.userMessage ?? undefined,
            jobId: result.jobId ?? nextStates[localeResult.locale]?.jobId ?? null,
          };
        });
        targetLocales.forEach((targetLocale) => {
          if (!returnedLocales.has(targetLocale) && !result.ok) {
            nextStates[targetLocale] = {
              status: "failed",
              message: result.message,
              jobId: result.jobId ?? nextStates[targetLocale]?.jobId ?? null,
            };
          }
        });
        return nextStates;
      });

      if (!result.ok) {
        toast.error(result.message);
        applyAiCreditUsage(result.usage);
        return;
      }

      applyFullTranslationDraft(result.data);
      if (result.jobId && result.data.length > 0) {
        setAppliedRecoveryJobId(result.jobId);
      }
      applyAiCreditUsage(result.usage);
      if (result.overallStatus === "partial_success") {
        toast.warning(result.message);
      } else {
        toast.success(result.message);
      }
    } catch {
      toast.error("전체 자동 번역 초안 생성 중 오류가 발생했습니다. 다시 시도해주세요.");
      setLocaleTranslationStates((current) => {
        const nextStates = { ...current };
        targetLocales.forEach((targetLocale) => {
          nextStates[targetLocale] = { status: "failed", message: "자동 번역 초안 생성 중 오류가 발생했습니다." };
        });
        return nextStates;
      });
    } finally {
      setPendingTranslationRun(null);
    }
  }

  async function runPartialTranslation(fields: EditableTranslationField[]) {
    const locale = activeLocale;
    const firstField = fields[0];

    if (!firstField || locale === "ko") return;
    if (firstField.entityType !== "item" && firstField.entityType !== "category" && firstField.entityType !== "site") return;
    if (localPartialUsage.used >= localPartialUsage.limit) {
      toast.error(`AI 크레딧이 부족합니다. 부분 자동 번역은 1크레딧이 필요합니다. 현재 보유 AI 크레딧: ${Math.max(0, localPartialUsage.limit - localPartialUsage.used)}개`);
      return;
    }

    setPendingPartialEntityKey(`${firstField.entityType}:${firstField.entityId}`);

    try {
      const result =
        firstField.entityType === "site"
          ? await translateMenuHeroPartialAction({
              menuId,
              targetLocale: locale,
            })
          : firstField.entityType === "category"
          ? await translateMenuCategoryPartialAction({
              menuId,
              categoryId: firstField.entityId,
              targetLocale: locale,
            })
          : await translateMenuItemPartialAction({
              menuId,
              itemId: firstField.entityId,
              targetLocale: locale,
            });

      if (!result.ok) {
        toast.error(result.message);
        applyAiCreditUsage(result.usage);
        return;
      }

      const patches = getPartialTranslationPatches(fields, result.data);
      if (patches.length === 0) {
        toast.error("번역 결과가 비어 있어 기존 번역을 변경하지 않았습니다.");
        return;
      }

      applyPartialTranslation(patches, locale);
      applyAiCreditUsage(result.usage);
      toast.success(result.message);
    } catch {
      toast.error("부분 자동 번역 중 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setPendingPartialEntityKey(null);
      setOverwriteRequest(null);
    }
  }

  function requestPartialTranslation(fields: EditableTranslationField[]) {
    if (activeLocale === "ko") return;
    if (pendingPartialEntityKey) return;
    const hasExistingDraft = fields.some((field) => {
      const value = draftValues[getFieldKey(field)]?.[activeLocale] ?? "";
      return value.trim().length > 0;
    });

    if (hasExistingDraft) {
      setOverwriteRequest(fields);
      return;
    }

    void runPartialTranslation(fields);
  }

  if (basic) {
    // Basic 다국어 tab (2026-12-02, LangB canvas): one card for languages + status + AI, one card for checking/editing.
    const targetLocales = selectedLocales.filter((locale): locale is EditableTranslationLocale => locale !== "ko");
    const editLocale = (activeLocale !== "ko" && targetLocales.includes(activeLocale as EditableTranslationLocale) ? activeLocale : targetLocales[0]) as EditableTranslationLocale | undefined;
    const valueOf = (field: EditableTranslationField, locale: EditableTranslationLocale) => draftValues[getFieldKey(field)]?.[locale] ?? "";
    const localeChip = (locale: EditableTranslationLocale): { tone: string; label: string } => {
      if (!selectedLocales.includes(locale)) return { tone: "none", label: "사용 안 함" };
      const state = localeTranslationStates[locale];
      if (state.status === "running") return { tone: "draft", label: "번역 중" };
      if (state.status === "failed") return { tone: "fail", label: "번역 실패" };
      const total = editableTranslationFields.length;
      const filled = editableTranslationFields.filter((field) => valueOf(field, locale).trim()).length;
      const changed = editableTranslationFields.some((field) => valueOf(field, locale) !== (initialDraftValues[getFieldKey(field)]?.[locale] ?? ""));
      if (changed) return { tone: "draft", label: "초안 · 저장 필요" };
      if (total > 0 && filled === total) return { tone: "done", label: "저장됨" };
      if (filled > 0) return { tone: "none", label: `일부 번역 ${filled}/${total}` };
      return { tone: "none", label: "번역 전" };
    };
    const groupFields = fieldsByGroup[activeTargetGroup] ?? [];
    const neededFields = editLocale ? groupFields.filter((field) => !valueOf(field, editLocale).trim()) : [];
    const visibleFields = rowFilter === "needed" ? groupFields.filter((field) => neededKeys.has(getFieldKey(field))) : groupFields;
    // One credit per language (2026-12-03). AI translation runs only on saved languages, so the buttons wait for a save.
    const fullCost = getFullTranslationCreditCost(targetLocales.length);
    const mustSaveLocales = hasLocaleChanges;
    const entityBlocks = (fields: EditableTranslationField[]) => groupFieldsByEntity(fields).map((group) => {
      const entityType = group.fields[0]?.entityType;
      const canPartial = entityType === "site" || entityType === "category" || entityType === "item";
      const pendingKey = `${entityType}:${group.entityId}`;
      return (
        <div key={group.entityId} className="am-l10n-entity">
          <div className="am-l10n-entity-head">
            <strong>{group.groupLabel}</strong>
            {canPartial && editLocale && (
              <button type="button" className="am-ai-link" disabled={Boolean(pendingPartialEntityKey) || localPartialUsage.used >= localPartialUsage.limit}
                onClick={() => requestPartialTranslation(group.fields)}>
                {pendingPartialEntityKey === pendingKey ? <><LoadingSpinner className="h-3 w-3" />번역 중…</> : <><Sparkles size={14} aria-hidden="true" />AI 번역 · {AI_FEATURE_CREDIT_COSTS.partial_translation}</>}
              </button>
            )}
          </div>
          {group.fields.map((field) => {
            const key = getFieldKey(field);
            const value = editLocale ? valueOf(field, editLocale) : "";
            const Input = field.multiline ? "textarea" : "input";
            const empty = !value.trim();
            return (
              <div key={key} className="am-l10n-row">
                <div className="am-l10n-orig">
                  <span className="am-l10n-k">{field.label} · 한국어</span>
                  <span className="am-l10n-v">{field.sourceText}</span>
                </div>
                <label className="am-l10n-input">
                  <span className="am-l10n-k">
                    {empty ? <span className="am-l10n-need">번역 필요</span> : <span>{editLocale ? LOCALE_LABELS[editLocale] : ""}</span>}
                    {field.maxLength ? <span className="am-counter">{value.length}/{field.maxLength}</span> : null}
                  </span>
                  <Input value={value} maxLength={field.maxLength} rows={field.multiline ? 2 : undefined}
                    className={field.multiline ? "am-textarea" : "am-input"} data-empty={empty || undefined}
                    aria-label={`${group.groupLabel} ${field.label} ${editLocale ? LOCALE_LABELS[editLocale] : ""} 번역`}
                    placeholder="번역을 입력하세요"
                    onChange={(event) => updateDraft(field, event.target.value)} />
                </label>
              </div>
            );
          })}
        </div>
      );
    });
    const itemsByCategory = activeTargetGroup === "items"
      ? [...visibleFields.reduce((map, field) => map.set(field.parentGroupLabel ?? "기타", [...(map.get(field.parentGroupLabel ?? "기타") ?? []), field]), new Map<string, EditableTranslationField[]>()).entries()]
      : [];

    return (
      <div className="am-form">
        <form id="localization-settings-form" action={updateLocalizationSettingsAction} className="am-form">
          <HiddenMenuId menuId={menuId} />
          <input type="hidden" name="localization_save_mode" value={localizationSaveMode} />
          <input type="hidden" name="translation_draft" value={JSON.stringify(translationDraftPayload)} />
          {appliedRecoveryJobId ? <input type="hidden" name="translation_recovery_job_id" value={appliedRecoveryJobId} /> : null}
          <AmCard title="언어" data-l10n-languages=""
            help={<>한국어는 기본 언어예요. 언어를 꺼도 저장된 번역은 지워지지 않아요. AI 번역은 언어 하나당 {AI_FEATURE_CREDIT_COSTS.partial_translation}크레딧이에요(선택한 언어 모두 번역도 언어 수만큼). 항목별 AI 번역도 {AI_FEATURE_CREDIT_COSTS.partial_translation}크레딧이에요. 언어를 새로 고르면 먼저 저장한 뒤 번역할 수 있어요. 빈 칸부터 채우고, 이미 입력한 번역은 바꾸지 않아요.</>}
            tools={<button type="button" className="am-btn am-btn-sm site-button-ai" disabled={isTranslationDisabled || mustSaveLocales} onClick={() => void runTranslationDraft({ mode: "all" })}>
              {pendingTranslationRun === "all" ? <><LoadingSpinner className="h-3 w-3" />번역 중…</> : <><Sparkles size={16} aria-hidden="true" />선택한 언어 모두 AI 번역{targetLocales.length > 0 ? ` · ${fullCost}` : ""}</>}
            </button>}>
            <div className="am-lang-tiles">
              <div className="am-lang-tile" data-base="">
                <span className="am-lang-top"><span className="am-lang-name"><strong>한국어</strong><span>기본 언어</span></span><span className="am-lang-chip" data-tone="none">고정</span></span>
              </div>
              {TRANSLATABLE_LOCALES.map((locale) => {
                const enabled = selectedLocales.includes(locale);
                const chip = localeChip(locale);
                const state = localeTranslationStates[locale];
                const isPending = pendingTranslationRun === locale;
                return (
                  <div key={locale} className="am-lang-tile" data-on={enabled || undefined}>
                    <label className="am-lang-top">
                      <span className="am-lang-name"><strong>{BASIC_LANGUAGE_LABELS[locale]}</strong><span>{LOCALE_LABELS[locale]}</span></span>
                      <input type="checkbox" name="enabled_locales" value={locale} checked={enabled} onChange={() => toggleLocale(locale)} className="am-lang-check" />
                    </label>
                    <span className="am-lang-bottom">
                      <span className="am-lang-chip" data-tone={chip.tone}>{chip.label}</span>
                      {enabled && (
                        <button type="button" className="am-ai-link" disabled={isGeneratingFullDraft || mustSaveLocales || localPartialUsage.used >= localPartialUsage.limit}
                          onClick={() => void runTranslationDraft({ mode: state.status === "failed" ? "retry_failed" : "single", locale, retryOfJobId: state.status === "failed" ? state.jobId ?? null : null })}>
                          {isPending ? <><LoadingSpinner className="h-3 w-3" />번역 중…</> : <><Sparkles size={14} aria-hidden="true" />{state.status === "failed" ? "다시 시도" : "AI 번역"} · {AI_FEATURE_CREDIT_COSTS.partial_translation}</>}
                        </button>
                      )}
                    </span>
                    {state.status === "failed" && state.message ? <p className="am-error">{state.message}</p> : null}
                  </div>
                );
              })}
            </div>
            {mustSaveLocales && <p className="am-warn" role="status">언어 선택이 바뀌었어요. 아래 저장을 누른 뒤 AI 번역을 쓸 수 있어요.</p>}
            <p className="am-note">AI 번역은 초안이에요. 저장을 눌러야 손님 메뉴판에 반영돼요.</p>
            {isGeneratingFullDraft && <p className="am-warn" role="status">AI가 메뉴판을 번역하고 있어요. 메뉴 수에 따라 1~3분 걸릴 수 있으니 이 화면을 닫지 말아 주세요.</p>}
            {(localFullUsage.used >= localFullUsage.limit || localPartialUsage.used >= localPartialUsage.limit) && <p className="am-warn">AI 크레딧이 부족하면 AI 번역을 실행할 수 없어요.</p>}
          </AmCard>

          {recoverableAutoTranslationJob && appliedRecoveryJobId !== recoverableAutoTranslationJob.jobId ? (
            <div className="am-confirm am-confirm-neutral" role="status">
              <span>최근 AI 번역 결과 {recoverableAutoTranslationJob.applicableRowCount}개를 다시 불러올 수 있어요. 비어 있는 칸만 채워요.</span>
              <button type="button" className="am-btn am-btn-sm" onClick={() => applyRecoverableTranslationDraft(recoverableAutoTranslationJob)}>불러오기</button>
            </div>
          ) : null}

          <AmCard title="번역 확인·수정" data-l10n-editor=""
            help="한국어 원문은 기본 정보·메뉴판 구성 탭에서 고쳐요. 여기서는 번역만 확인하고 고쳐요.">
            {!editLocale ? (
              <p className="am-empty">번역할 언어를 위에서 먼저 골라 주세요.</p>
            ) : editableTranslationFields.length === 0 ? (
              <p className="am-empty">번역할 문구가 없어요. 한국어 메뉴 정보를 먼저 저장해 주세요.</p>
            ) : (
              <>
                <div className="am-segment" role="group" aria-label="번역 언어">
                  {targetLocales.map((locale) => {
                    const chip = localeChip(locale);
                    return <button key={locale} type="button" aria-pressed={editLocale === locale} onClick={() => { setActiveLocale(locale); setRowFilter("all"); }}>
                      {LOCALE_LABELS[locale]}{chip.tone === "draft" && chip.label !== "번역 중" ? <em className="am-l10n-seg-note">초안</em> : null}
                    </button>;
                  })}
                </div>
                <div className="am-l10n-tools">
                  <div className="am-chip-row" role="group" aria-label="번역 항목">
                    {translationTargetGroups.map((group) => (
                      <button key={group} type="button" className="am-chip" aria-pressed={activeTargetGroup === group} onClick={() => { setActiveTargetGroup(group); setRowFilter("all"); }}>
                        {translationTargetLabels[group]} <em>{fieldsByGroup[group].length}</em>
                      </button>
                    ))}
                  </div>
                  <div className="am-segment am-l10n-view" role="group" aria-label="보기">
                    <button type="button" aria-pressed={rowFilter === "all"} onClick={() => setRowFilter("all")}>전체 <em>{groupFields.length}</em></button>
                    <button type="button" aria-pressed={rowFilter === "needed"} onClick={() => { setNeededKeys(new Set(neededFields.map(getFieldKey))); setRowFilter("needed"); }}>번역 필요 <em className="am-l10n-need-count" data-zero={neededFields.length === 0 || undefined}>{neededFields.length}</em></button>
                  </div>
                </div>
                {visibleFields.length === 0 ? (
                  <p className="am-empty">{rowFilter === "needed" ? "이 항목은 모두 번역했어요." : "이 항목에 번역할 문구가 없어요."}</p>
                ) : activeTargetGroup === "items" ? (
                  itemsByCategory.map(([category, fields]) => (
                    <section key={category} className="am-l10n-category">
                      <p className="am-l10n-category-title" role="heading" aria-level={3}>{category}</p>
                      {entityBlocks(fields)}
                    </section>
                  ))
                ) : (
                  <div className="am-l10n-list">{entityBlocks(visibleFields)}</div>
                )}
              </>
            )}
          </AmCard>

          <MenuEditorActionBar appearance="renewal" dirty={hasLocaleChanges || hasTranslationChanges} cancelLabel="수정 취소">
            <LocalizationSaveButton renewal disabled={!hasLocaleChanges && !hasTranslationChanges}>저장</LocalizationSaveButton>
            <MenuEditorSaveFeedback error={finalSaveError} />
          </MenuEditorActionBar>
        </form>

        {overwriteRequest ? (
          <div className="site-management-scope site-dialog-overlay fixed inset-0 z-50 flex items-center justify-center px-4">
            <div role="dialog" aria-modal="true" aria-label="기존 번역 교체 확인" className="site-dialog site-dialog-panel w-full max-w-sm p-5">
              <h3 className="type-content-title text-zinc-950">기존 번역을 AI 번역으로 바꿀까요?</h3>
              <p className="site-dialog-description mt-3 break-keep font-bold leading-relaxed">저장 전까지 손님 메뉴판에는 반영되지 않아요.</p>
              <div className="mt-5 flex justify-end gap-2">
                <button type="button" onClick={() => setOverwriteRequest(null)} disabled={Boolean(pendingPartialEntityKey)} className="site-button site-button-outline">취소</button>
                <button type="button" onClick={() => void runPartialTranslation(overwriteRequest)} disabled={Boolean(pendingPartialEntityKey)} className="site-button site-button-primary inline-flex items-center justify-center">
                  {pendingPartialEntityKey ? <><LoadingSpinner className="h-4 w-4" />번역 중...</> : "AI 번역으로 바꾸기 · 1크레딧"}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form id="localization-settings-form" action={updateLocalizationSettingsAction} className="space-y-6">
        <HiddenMenuId menuId={menuId} />
        <input type="hidden" name="localization_save_mode" value={localizationSaveMode} />
        <input type="hidden" name="translation_draft" value={JSON.stringify(translationDraftPayload)} />
        {appliedRecoveryJobId ? <input type="hidden" name="translation_recovery_job_id" value={appliedRecoveryJobId} /> : null}
        <section className={basic ? "site-stack-group" : "site-section site-editor-subpanel p-5"}>
          {!basic && (
            <>
              <h3 className="type-content-title text-zinc-950">다국어 설정</h3>
              <p className="mt-2 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
                공개 메뉴판에서 사용할 언어를 선택하고, AI로 번역 초안을 만들 수 있습니다.
              </p>
            </>
          )}
          <div className={basic ? "site-stack-block" : "mt-5"}>
            <div className="site-action-row">
              <h4 className="type-label">사용할 언어</h4>
              {basic && <HelpTooltip label="사용할 언어 도움말">한국어는 기본 언어입니다. 선택한 언어는 다국어 설정 저장 후 메뉴판에 표시되며, 언어를 꺼도 기존 번역은 유지됩니다.</HelpTooltip>}
            </div>
            {!basic && <p className="mt-2 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
              한국어는 기본 언어로 항상 사용됩니다. 선택한 언어는 하단 저장 후 공개 메뉴판의 언어 선택에 반영됩니다.
            </p>}
          <div className={basic ? "site-basic-editor-language-grid" : "mt-4 grid gap-3 md:grid-cols-2"}>
            {basic ? (
              <div className="site-choice site-choice-control site-editor-choice" data-fixed="true">
                <span className="type-label">{LOCALE_LABELS.ko}</span>
                <span className="type-caption site-copy-muted">기본</span>
              </div>
            ) : (
              <label className="flex items-center justify-between gap-4 rounded-lg border border-zinc-100 bg-zinc-50 p-4 text-copy font-medium text-zinc-600">
                <span>{LOCALE_LABELS.ko}</span>
                <span className="text-support text-emerald-700">항상 사용</span>
                <input type="checkbox" checked disabled className="h-4 w-4 accent-zinc-950" />
              </label>
            )}
            {TRANSLATABLE_LOCALES.map((locale) => (
              <label key={locale} className={basic ? "site-choice site-choice-control site-editor-choice type-label" : "flex items-center justify-between gap-4 rounded-lg border border-zinc-100 bg-zinc-50 p-4 text-copy font-medium text-zinc-700"}>
                <span>{basic ? BASIC_LANGUAGE_LABELS[locale] : LOCALE_LABELS[locale]}</span>
                <input
                  type="checkbox"
                  name="enabled_locales"
                  value={locale}
                  checked={selectedLocales.includes(locale)}
                  onChange={() => toggleLocale(locale)}
                  className={basic ? "sr-only" : "h-4 w-4 accent-zinc-950"}
                />
                {basic && <Check className="site-editor-choice-mark" aria-hidden />}
              </label>
            ))}
          </div>
          {!basic && <p className="mt-4 break-keep type-footnote text-zinc-600">
            언어를 꺼도 기존 번역 데이터는 삭제되지 않습니다. 다시 켜면 저장된 번역을 재사용할 수 있습니다.
          </p>}
          </div>

          <div className={basic ? "site-stack-copy" : "mt-6 border-t border-zinc-100 pt-5"}>
            <div className={basic ? "site-stack-group" : "flex flex-col justify-between gap-4 md:flex-row md:items-start"}>
            {basic ? (
              <div className="site-action-row">
                <h3 className="type-label">자동 번역</h3>
                <HelpTooltip label="자동 번역 도움말">
                  전체 자동 번역은 {AI_FEATURE_CREDIT_COSTS.full_translation}크레딧, 언어별·항목별 번역은 1크레딧이 차감됩니다. 빈 번역 칸부터 채웁니다. 공개 전에 실제 매장 정보와 일치하는지 확인하고, AI 입력창에는 민감정보나 타인의 개인정보를 입력하지 마세요.
                </HelpTooltip>
              </div>
            ) : (
              <div>
                <h3 className="type-content-title text-zinc-950">AI 번역 크레딧</h3>
                <p className="mt-2 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
                  선택한 외국어의 번역 초안을 생성합니다. 메뉴 수에 따라 보통 1~3분 정도 걸릴 수 있습니다.
                  생성된 번역은 아래 “번역 확인 및 수정” 영역에서 확인하고 저장 후 공개 메뉴판에 반영됩니다.
                </p>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <AiUsageMeter label="전체 자동 번역" used={localFullUsage.used} limit={localFullUsage.limit} />
                  <AiUsageMeter label="부분 자동 번역" used={localPartialUsage.used} limit={localPartialUsage.limit} />
                </div>
                <p className="mt-3 break-keep type-footnote text-zinc-600">
                  전체 자동 번역 초안이 실제로 생성되거나 항목별 AI 번역이 성공했을 때 계정 AI 크레딧이 차감됩니다.
                </p>
                <p className="mt-2 break-keep type-footnote text-zinc-600">
                  AI가 생성한 번역은 참고용 초안입니다. 공개 전 실제 메뉴 정보와 일치하는지 직접 확인해주세요.
                </p>
                <p className="mt-2 break-keep type-footnote text-zinc-600">
                  주민등록번호, 카드번호, 계좌번호, 민감정보, 제3자의 개인정보는 AI 입력창에 입력하지 마세요.
                </p>
                {!hasTargetLocales && (
                  <p className="mt-3 break-keep text-copy font-medium leading-relaxed text-amber-700">자동 번역을 실행하려면 영어, 중국어, 일본어 중 하나 이상을 사용 설정해주세요.</p>
                )}
                {localFullUsage.used >= localFullUsage.limit ? (
                  <p className="mt-3 break-keep text-copy font-medium leading-relaxed text-red-700">
                    AI 크레딧이 부족합니다. 전체 자동 번역은 {AI_FEATURE_CREDIT_COSTS.full_translation}크레딧이 필요합니다. 현재 보유 AI 크레딧: {Math.max(0, localFullUsage.limit - localFullUsage.used)}개
                  </p>
                ) : null}
                <p className={`mt-4 inline-flex rounded-full border px-3 py-1 text-support font-medium ${translationStatus.tone}`}>
                  {translationStatus.label}
                </p>
                <p className="mt-3 break-keep text-copy font-medium text-zinc-600">{translationStatus.message}</p>
              </div>
            )}
            <div className={basic ? "site-basic-editor-translation-actions site-stack-copy" : "flex shrink-0 flex-col items-stretch gap-3 md:min-w-[18rem] md:items-end"}>
              <div className="site-action-row" data-distribution={basic ? undefined : "end"}>
                <TranslationSubmitButton
                  disabled={isTranslationDisabled}
                  pending={pendingTranslationRun === "all"}
                  pendingLabel={selectedTargetLocaleLabels ? `${selectedTargetLocaleLabels} 번역 중...` : undefined}
                  onClick={() => void runTranslationDraft({ mode: "all" })}
                />
              </div>
              <div className={basic ? "site-basic-editor-translation-cards" : "grid gap-2 sm:grid-cols-3 md:w-full"}>
                {TRANSLATABLE_LOCALES.map((locale) => {
                  const state = localeTranslationStates[locale];
                  const isEnabled = selectedLocales.includes(locale);
                  const isPending = pendingTranslationRun === locale;
                  const isSingleDisabled = isGeneratingFullDraft || !isEnabled || localPartialUsage.used >= localPartialUsage.limit;

                  return (
                    <div key={locale} className={basic ? "site-editor-translation-card site-stack-copy" : "site-section site-editor-subpanel p-2"}>
                      {basic ? (
                        <span className="type-label">{BASIC_LANGUAGE_LABELS[locale]} · {getLocaleTranslationStateLabel(state)}</span>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-support font-medium text-zinc-700">{LOCALE_LABELS[locale]}</span>
                          <Badge>{getLocaleTranslationStateLabel(state)}</Badge>
                        </div>
                      )}
                      <button
                        type="button"
                        disabled={isSingleDisabled}
                        onClick={() =>
                          void runTranslationDraft({
                            mode: state.status === "failed" ? "retry_failed" : "single",
                            locale,
                            retryOfJobId: state.status === "failed" ? state.jobId ?? null : null,
                          })
                        }
                        className={basic ? "site-button site-button-ai site-button-compact" : "site-button site-button-outline mt-2"}
                      >
                        {isPending ? (
                          <>
                            <LoadingSpinner className="h-3 w-3" />
                            번역 중...
                          </>
                        ) : state.status === "failed" ? (
                          "다시 시도 · 1크레딧"
                        ) : (
                          "자동 번역 · 1크레딧"
                        )}
                      </button>
                      {state.status === "failed" && state.message ? (
                        <p className="mt-2 break-keep text-support font-medium leading-relaxed text-red-600">{state.message}</p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
              {basic && (localFullUsage.used >= localFullUsage.limit || localPartialUsage.used >= localPartialUsage.limit) && (
                <p className="type-caption site-copy-muted">보유 AI 크레딧이 부족하면 자동 번역을 실행할 수 없습니다.</p>
              )}
              {basic && translationStatus.message && <p className="type-caption site-copy-muted">{translationStatus.message}</p>}
              <TranslationPendingMessage pending={isGeneratingFullDraft} />
            </div>
            </div>
          </div>
        </section>

        {recoverableAutoTranslationJob && appliedRecoveryJobId !== recoverableAutoTranslationJob.jobId ? (
          <section className="rounded-lg border border-emerald-100 bg-emerald-50 p-5">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h3 className="type-item-title text-emerald-900">최근 자동 번역 결과가 있습니다.</h3>
                <p className="mt-2 break-keep text-copy font-medium leading-relaxed text-emerald-800">
                  {recoveryLocaleLabels ? `${recoveryLocaleLabels} 자동 번역 결과` : "최근 자동 번역 결과"}를 다시 불러올 수 있습니다.
                  기존에 입력한 번역은 덮어쓰지 않고 비어 있는 칸만 채웁니다.
                </p>
                <p className="mt-2 break-keep text-support font-medium leading-relaxed text-emerald-700">
                  적용 가능 {recoverableAutoTranslationJob.applicableRowCount}개
                  {recoverableAutoTranslationJob.staleRowCount > 0
                    ? ` · 원문이 변경되어 제외될 결과 ${recoverableAutoTranslationJob.staleRowCount}개`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => applyRecoverableTranslationDraft(recoverableAutoTranslationJob)}
                className="site-button site-button-outline inline-flex shrink-0 items-center justify-center"
              >
                최근 자동 번역 결과 불러오기
              </button>
            </div>
          </section>
        ) : null}

        <section className={basic ? "site-stack-copy" : "site-section site-editor-subpanel p-5"}>
          <h3 className={basic ? "type-label" : "type-content-title text-zinc-950"}>번역 확인 및 수정</h3>
          {!basic && <>
          <p className="mt-2 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
            {localizationStructure === "basic"
              ? "기본 정보, 메뉴 그룹, 메뉴 목록의 번역을 확인하고 필요한 문구만 직접 수정할 수 있습니다. 저장 후 공개 메뉴판의 언어 선택에 반영됩니다."
              : localizationStructure === "display"
              ? "기본 정보, 메뉴 그룹, 메뉴 목록의 번역을 확인하고 필요한 문구만 직접 수정할 수 있습니다. 저장 후 디스플레이 미리보기와 공개 화면에 반영됩니다."
              : "자동 번역 초안을 확인하고 필요한 문구만 직접 수정할 수 있습니다. 저장 후 공개 메뉴판에 반영됩니다."}
          </p>
          <p className="mt-2 break-keep type-footnote text-zinc-600">
            항목별 AI 번역은 각 항목 옆의 AI 번역 버튼으로 사용할 수 있으며, 부분 자동 번역은 1크레딧이 차감됩니다.
          </p>
          <p className="mt-2 break-keep type-footnote text-zinc-600">
            전체 자동 번역은 {AI_FEATURE_CREDIT_COSTS.full_translation}크레딧, 부분 자동 번역은 {AI_FEATURE_CREDIT_COSTS.partial_translation}크레딧이 필요합니다. AI 크레딧이 부족하면 번역을 실행할 수 없습니다.
          </p>
          <p className="mt-2 break-keep text-support font-medium leading-relaxed text-amber-700">
            자동 번역 초안은 비어 있는 번역 칸에만 채워지며, 이미 입력한 번역은 유지됩니다.
          </p>
          </>}
          <div className={basic ? "site-editor-translation-surface" : undefined}>
          <Tabs purpose="state" value={activeLocale} onValueChange={value => setActiveLocale(value as SupportedLocale)} className="mt-5">
            <TabsList size="md" aria-label="번역 언어 선택">
              {(["ko", ...TRANSLATABLE_LOCALES] as SupportedLocale[]).map((locale) => (
                <TabsTrigger key={locale} value={locale}>
                  {locale === "ko" ? "한국어 원문" : LOCALE_LABELS[locale]}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value={activeLocale}>
              <Tabs purpose="category" value={activeTargetGroup} onValueChange={value => setActiveTargetGroup(value as TranslationTargetGroup)} className="mt-4">
                <TabsList size="sm" aria-label="번역 항목 선택">
                  {translationTargetGroups.map((group) => (
                    <TabsTrigger key={group} value={group}>{translationTargetLabels[group]}</TabsTrigger>
                  ))}
                </TabsList>
                <TabsContent value={activeTargetGroup}>
                  {activeLocale === "ko" ? (
                    <div className="space-y-4">
                      <p className="break-keep rounded-lg bg-zinc-50 p-4 text-copy font-medium leading-relaxed text-zinc-600">
                        {localizationStructure === "basic"
                          ? "한국어 원문은 기본 정보와 메뉴 관리 탭에서 수정해주세요. 이 탭에서는 자동 번역 결과를 확인하고 필요한 문구만 직접 수정할 수 있습니다."
                          : localizationStructure === "display"
                          ? "한국어 원문은 기본 정보와 메뉴 관리 탭의 메뉴 그룹, 메뉴 목록에서 수정해주세요. 이 탭에서는 번역 기준 원문만 확인할 수 있습니다."
                          : "한국어 원문은 기본 정보, 커버 이미지, 메뉴 관리 탭에서 수정해주세요. 이 탭에서는 번역 기준 원문만 확인할 수 있습니다."}
                      </p>
                      {activeTargetGroup === "items" ? <ReadOnlyItemGroups fields={activeTargetFields} /> : <ReadOnlyTranslationFields fields={activeTargetFields} />}
                    </div>
                  ) : editableTranslationFields.length === 0 ? (
                    <p className="break-keep rounded-lg bg-zinc-50 p-4 text-copy font-medium leading-relaxed text-zinc-600">
                      번역할 수 있는 문구가 없습니다. 한국어 메뉴 정보를 먼저 저장해주세요.
                    </p>
                  ) : (
                    <div className="space-y-5">
                      {activeTargetGroup === "items" ? (
                        <TranslationEditorItemGroups
                          fields={activeTargetFields}
                          activeLocale={activeLocale}
                          draftValues={draftValues}
                          onDraftChange={updateDraft}
                          partialUsage={localPartialUsage}
                          pendingPartialEntityKey={pendingPartialEntityKey}
                          onPartialTranslate={requestPartialTranslation}
                          title={translationTargetLabels.items ?? "메뉴 아이템"}
                        />
                      ) : (
                        <TranslationEditorGroup
                          title={translationTargetLabels[activeTargetGroup] ?? activeTargetGroup}
                          fields={activeTargetFields}
                          activeLocale={activeLocale}
                          draftValues={draftValues}
                          onDraftChange={updateDraft}
                          partialUsage={activeTargetGroup === "site" || activeTargetGroup === "categories" ? localPartialUsage : undefined}
                          pendingPartialEntityKey={pendingPartialEntityKey}
                          onPartialTranslate={activeTargetGroup === "site" || activeTargetGroup === "categories" ? requestPartialTranslation : undefined}
                        />
                      )}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </TabsContent>
          </Tabs>
          </div>
        </section>

<MenuEditorActionBar dirty={hasLocaleChanges || hasTranslationChanges}>
          <LocalizationSaveButton disabled={!hasLocaleChanges && !hasTranslationChanges}>다국어 설정 저장</LocalizationSaveButton>
          <MenuEditorSaveFeedback error={finalSaveError} />
          {!basic && <p className="basis-full break-keep text-center text-support font-medium leading-relaxed text-zinc-600">
            언어 설정과 번역 내용을 저장합니다. 저장 후 미리보기와 공개 메뉴판에 반영됩니다.
          </p>}
        </MenuEditorActionBar>
      </form>

      {overwriteRequest ? (
        <div className="site-management-scope site-dialog-overlay fixed inset-0 z-50 flex items-center justify-center px-4">
          <div role="dialog" aria-modal="true" aria-label="기존 번역 교체 확인" className="site-dialog site-dialog-panel w-full max-w-sm p-5">
            <h3 className="type-content-title text-zinc-950">기존 번역 내용을 AI 번역 결과로 바꿀까요?</h3>
            <p className="site-dialog-description mt-3 break-keep font-bold leading-relaxed">
              저장 전까지 공개 메뉴판에는 반영되지 않습니다.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOverwriteRequest(null)}
                disabled={Boolean(pendingPartialEntityKey)}
                className="site-button site-button-outline"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => void runPartialTranslation(overwriteRequest)}
                disabled={Boolean(pendingPartialEntityKey)}
                className="site-button site-button-primary inline-flex items-center justify-center"
              >
                {pendingPartialEntityKey ? (
                  <>
                    <LoadingSpinner className="h-4 w-4" />
                    번역 중...
                  </>
                ) : (
                  "AI 번역으로 바꾸기 · 1크레딧"
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}

    </div>
  );
}

export default function LocalizationSection(props: LocalizationSectionProps) {
  const resetKey = `${getNormalizedLocales(props.enabledLocales)}:${props.latestTranslationJob?.completed_at ?? ""}:${props.recoverableAutoTranslationJob?.jobId ?? ""}:${props.editableTranslationFields
    .map((field) => `${getFieldKey(field)}:${field.sourceHash}:${field.translations.en}:${field.translations.zh}:${field.translations.ja}`)
    .join("|")}`;

  return <LocalizationSectionContent key={resetKey} {...props} />;
}
