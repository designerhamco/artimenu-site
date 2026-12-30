"use client";

import { useId, useMemo, useState, type CSSProperties } from "react";

import { FontSelect } from "@/app/components/ui/font-select";
import KoreanFontAssets from "@/components/menu-templates/shared/KoreanFontAssets";
import ScriptAwareText from "@/components/menu-templates/shared/ScriptAwareText";
import { isAubeTableTemplate as isAubeTableTemplateKey } from "@/lib/aube-table";
import { getTemplateCapabilities } from "@/lib/template-capabilities";
import {
  ENGLISH_FONT_CATEGORY_OPTIONS,
  KOREAN_FONT_CATEGORY_OPTIONS,
  KOREAN_FONT_OPTIONS,
  getAvailableEnglishFontsForTemplate,
  getEnglishFontOption,
  getFontLoadAssets,
  getKoreanFontOption,
  getSafeEnglishFontValueForTemplate,
  type EnglishFontOption,
  type EnglishFontValue,
  type FontCategoryKey,
  type FontOption,
  type KoreanFontOption,
  type KoreanFontValue,
} from "@/lib/font-options";
import {
  TYPOGRAPHY_ROLE_KEYS,
  createDefaultTypographyRoleSettings,
  getFontSizeScaleOptionsForTemplate,
  getTypographyCssVariables,
  getTypographyRoleFontLoadAssets,
  isDisplayTypographyTemplate,
  normalizeFontSizeScaleKeyForTemplate,
  withCommonTypographyFonts,
  type FontSizeScaleKey,
  type TypographyRoleSettings,
} from "@/lib/template-typography-presets";
import PreviewColorPicker from "@/components/menu/PreviewColorPicker";
import { getDiningTextColorDefaults, getMenuTextColorGroups, getMenuTextColorLabel, getMenuTextColorDescription, resolvedMenuTextColors, type MenuTextColors } from "@/lib/menu-text-colors";
import type { TemplateType } from "@/lib/template-types";

type TypographySettingsFormProps = {
  formId: string;
  initialFont: KoreanFontOption;
  initialEnglishFont: EnglishFontOption;
  defaultFont: KoreanFontOption;
  defaultEnglishFont: EnglishFontOption;
  hasCustomKoreanFont: boolean;
  hasCustomEnglishFont: boolean;
  initialFontSizeScale: FontSizeScaleKey;
  initialRoleSettings: TypographyRoleSettings;
  pageSettings?: unknown;
  templateType: TemplateType;
  templateKey?: string | null;
};

const CAFE_A_SCRIPT_FONT_VAR_FALLBACKS = {
  brand: {
    ko: "var(--menu-role-brand-font-ko, var(--menu-font-ko))",
    en: "var(--menu-role-brand-font-en, var(--menu-font-en))",
    family: "var(--menu-role-brand-font-family, inherit)",
  },
  category: {
    ko: "var(--menu-role-category-font-ko, var(--menu-font-ko))",
    en: "var(--menu-role-category-font-en, var(--menu-font-en))",
    family: "var(--menu-role-category-font-family, inherit)",
  },
  itemName: {
    ko: "var(--menu-role-item-name-font-ko, var(--menu-font-ko))",
    en: "var(--menu-role-item-name-font-en, var(--menu-font-en))",
    family: "var(--menu-role-item-name-font-family, inherit)",
  },
  supporting: {
    ko: "var(--menu-role-supporting-font-ko, var(--menu-font-ko))",
    en: "var(--menu-role-supporting-font-en, var(--menu-font-en))",
    family: "var(--menu-role-supporting-font-family, inherit)",
  },
  price: {
    ko: "var(--menu-role-price-font-ko, var(--menu-font-ko))",
    en: "var(--menu-role-price-font-en, var(--menu-font-en))",
    family: "var(--menu-role-price-font-family, inherit)",
  },
} as const;

type CafeAScriptFontRole = keyof typeof CAFE_A_SCRIPT_FONT_VAR_FALLBACKS;

function getCafeAMiniPreviewScriptStyle(role: CafeAScriptFontRole, extraStyle: CSSProperties = {}): CSSProperties {
  const fonts = CAFE_A_SCRIPT_FONT_VAR_FALLBACKS[role];

  return {
    "--cafe-a-script-ko-font": fonts.ko,
    "--cafe-a-script-en-font": fonts.en,
    fontFamily: fonts.family,
    ...extraStyle,
  } as CSSProperties;
}

type FontDropdownProps<Value extends string> = {
  label: string;
  description: string;
  name: string;
  options: readonly FontOption<Value>[];
  categoryOptions: readonly { key: FontCategoryKey; label: string }[];
  value: Value | "";
  defaultOption: FontOption<Value>;
  formId: string;
  onChange: (value: Value | "") => void;
};

function FontPicker<Value extends string>({
  label,
  description,
  name,
  options,
  categoryOptions,
  value,
  defaultOption,
  formId,
  onChange,
}: FontDropdownProps<Value>) {
  const [selectedCategory, setSelectedCategory] = useState<FontCategoryKey | "all">("all");
  const labelId = useId();
  const selectedOption = value ? options.find((option) => option.value === value) ?? defaultOption : defaultOption;
  const filteredOptions = useMemo(
    () => selectedCategory === "all" ? options : options.filter((option) => option.category === selectedCategory),
    [options, selectedCategory],
  );

  return (
    <section className="site-section site-editor-subpanel p-4" aria-labelledby={labelId}>
      <input form={formId} type="hidden" name={name} value={value} />
      <div className="flex flex-col gap-3">
        <div>
          <h4 id={labelId} className="type-label text-zinc-950">{label}</h4>
          <p className="mt-1 break-keep text-support font-medium leading-relaxed text-zinc-600">{description}</p>
          <p className="mt-2 break-keep text-support font-medium leading-relaxed text-zinc-600">
            현재 적용: <span className="text-zinc-700">{value ? selectedOption.label : `템플릿 기본값 · ${defaultOption.label}`}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2" aria-label={`${label} 카테고리 필터`}>
          {[{ key: "all" as const, label: "전체" }, ...categoryOptions].map((category) => {
            const selected = selectedCategory === category.key;

            return (
              <button
                key={category.key}
                type="button"
                onClick={() => setSelectedCategory(category.key)}
                className="site-filter" aria-pressed={selected}
              >
                {category.label}
              </button>
            );
          })}
        </div>
        <FontSelect label={label} script={name === "korean_font_key" ? "ko" : "en"} options={filteredOptions} defaultOption={defaultOption} selectedOption={selectedOption} value={value} onChange={onChange} />
      </div>
    </section>
  );
}

function getRoleSettingInputValue(value: string | null) {
  return value ?? "";
}

export default function TypographySettingsForm({
  formId,
  initialFont,
  initialEnglishFont,
  defaultFont,
  defaultEnglishFont,
  hasCustomKoreanFont,
  hasCustomEnglishFont,
  initialFontSizeScale,
  initialRoleSettings,
  templateType,
  templateKey,
  pageSettings,
}: TypographySettingsFormProps) {
  const isDisplayTypography = isDisplayTypographyTemplate(templateKey);
  const isAubeTableTemplate = isAubeTableTemplateKey(templateKey);
  const showRoleTypographyControl = isAubeTableTemplate || templateKey === "cafe_design_a" || templateKey === "restaurant_onue_a" || templateKey === "cafe_mocha_forest_a" || templateKey === "cafe_sunday_line_a" || templateKey === "cafe_van_gogh_a" || templateKey === "restaurant_aonami_a" || templateKey === "restaurant_hanago_a" || templateKey === "fast_food_pauls_burger_a" || templateKey === "restaurant_gnq_a" || templateKey === "restaurant_toriclub_a" || templateKey === "cafe_round_focus_a" || templateKey === "fast_food_loop_bagel_a";
  const isSundayLineTemplate = templateKey === "cafe_sunday_line_a" || templateKey === "cafe_van_gogh_a";
  const isRoundFocusTemplate = templateKey === "cafe_round_focus_a";
  const isMochaForestTemplate = templateKey === "cafe_mocha_forest_a";
  const cafeAMiniPreviewBrandText = isRoundFocusTemplate
    ? "로지 오렌지 ROSY ORANGE"
    : templateKey === "cafe_sunday_line_a"
      ? "멜로크레마 Mello Crema 2026"
      : isSundayLineTemplate
        ? "반고흐 VAN GOGH 2026"
        : isMochaForestTemplate
          ? "MELLOW mellow 2026"
          : "리얼 맛차 REAL MATCHA 2026";
  const cafeAMiniPreviewDescriptionText = isRoundFocusTemplate
    ? "시트러스와 Deep 스피릿이 어우러지는 칵테일 바입니다."
    : templateKey === "cafe_sunday_line_a"
      ? "부드러운 Cream과 깊은 커피 향을 전하는 카페입니다."
      : isSundayLineTemplate
        ? "좋은 원두와 Simple 디저트를 준비하는 로스터리입니다."
        : isMochaForestTemplate
          ? "깊은 로스팅 향과 초콜릿 풍미를 담은 카페입니다."
          : "좋은 맛차와 Organic 재료를 사용하는 카페입니다.";
  const showFontSizeControl = getTemplateCapabilities(templateKey).typographyFontSizeControl === "simple";
  const fontSizeScaleOptions = getFontSizeScaleOptionsForTemplate(templateKey);
  const initialDisplaySafeFontSizeScale = normalizeFontSizeScaleKeyForTemplate(initialFontSizeScale, templateKey);
  const englishFontOptions = useMemo(() => getAvailableEnglishFontsForTemplate(templateKey), [templateKey]);
  const safeDefaultEnglishFont = useMemo(
    () => getEnglishFontOption(getSafeEnglishFontValueForTemplate(templateKey, defaultEnglishFont.value)) ?? defaultEnglishFont,
    [defaultEnglishFont, templateKey],
  );
  const [selectedFontValue, setSelectedFontValue] = useState<KoreanFontValue | "">(hasCustomKoreanFont ? initialFont.value : "");
  const [selectedEnglishFontValue, setSelectedEnglishFontValue] = useState<EnglishFontValue | "">(
    hasCustomEnglishFont ? getSafeEnglishFontValueForTemplate(templateKey, initialEnglishFont.value) : "",
  );
  const [selectedFontSizeScale, setSelectedFontSizeScale] = useState<FontSizeScaleKey>(initialDisplaySafeFontSizeScale);
  const [selectedRoleSettings, setSelectedRoleSettings] = useState<TypographyRoleSettings>(showRoleTypographyControl ? withCommonTypographyFonts(initialRoleSettings) : initialRoleSettings);
  const [textColors, setTextColors] = useState<MenuTextColors>(() => resolvedMenuTextColors(pageSettings, isAubeTableTemplate));
  const safeSelectedEnglishFontValue = selectedEnglishFontValue
    ? getSafeEnglishFontValueForTemplate(templateKey, selectedEnglishFontValue)
    : "";
  const previewKoreanFont = useMemo(() => getKoreanFontOption(selectedFontValue) ?? defaultFont, [defaultFont, selectedFontValue]);
  const previewEnglishFont = useMemo(
    () => getEnglishFontOption(safeSelectedEnglishFontValue) ?? safeDefaultEnglishFont,
    [safeDefaultEnglishFont, safeSelectedEnglishFontValue],
  );
  const previewTypographySettings = useMemo(
    () => ({
      korean_font_key: previewKoreanFont.value,
      english_font_key: previewEnglishFont.value,
      font_size_scale_key: selectedFontSizeScale,
      typography_roles: selectedRoleSettings,
    }),
    [previewEnglishFont.value, previewKoreanFont.value, selectedFontSizeScale, selectedRoleSettings],
  );
  const previewTypographyStyle = useMemo(() => getTypographyCssVariables(previewTypographySettings, templateKey), [previewTypographySettings, templateKey]);
  const editorFontAssets = useMemo(
    () => [getFontLoadAssets(previewKoreanFont), getFontLoadAssets(previewEnglishFont), ...getTypographyRoleFontLoadAssets(selectedRoleSettings)],
    [previewEnglishFont, previewKoreanFont, selectedRoleSettings],
  );
  const getColorAwareMiniStyle = (role: CafeAScriptFontRole, extraStyle: CSSProperties = {}) => getCafeAMiniPreviewScriptStyle(role, {
    ...extraStyle, ...((textColors[role === "itemName" || role === "price" ? "product" : role] ?? selectedRoleSettings[role].color) ? { color: textColors[role === "itemName" || role === "price" ? "product" : role] ?? selectedRoleSettings[role].color! } : {}),
  });
  const isPriceList = templateType === "price_list";

  return (
    <div className="mt-5 space-y-5">
      <KoreanFontAssets assets={editorFontAssets} />
      <div className="space-y-5">
        {showRoleTypographyControl ? (
          <>
            <input form={formId} type="hidden" name="common_fonts_present" value="1" />
            <input form={formId} type="hidden" name="text_colors_present" value="1" />
            {isAubeTableTemplate ? <><input form={formId} type="hidden" name="dining_text_colors_present" value="1" /><input form={formId} type="hidden" name="dining_shared_descriptions" value="1" /></> : null}
            {getMenuTextColorGroups(isAubeTableTemplate).map(group => <input key={group} form={formId} type="hidden" name={`text_color_${group}`} value={textColors[group] ?? ""} />)}
            <input form={formId} type="hidden" name="font_size_scale_key" value={selectedFontSizeScale} />
            <div className="grid gap-4 xl:grid-cols-2" data-editor-common-fonts>
              <FontPicker label="공통 한글 서체" description="가게명·카테고리·메뉴에 공통 적용됩니다. 설명과 안내사항은 영문도 이 서체를 사용합니다." name="korean_font_key" options={KOREAN_FONT_OPTIONS} categoryOptions={KOREAN_FONT_CATEGORY_OPTIONS} value={selectedFontValue} defaultOption={defaultFont} formId={formId} onChange={setSelectedFontValue} />
              <FontPicker label="공통 영문 서체" description="가게명·카테고리·메뉴의 영문과 숫자에 공통 적용됩니다." name="english_font_key" options={englishFontOptions} categoryOptions={ENGLISH_FONT_CATEGORY_OPTIONS} value={safeSelectedEnglishFontValue} defaultOption={safeDefaultEnglishFont} formId={formId} onChange={setSelectedEnglishFontValue} />
            </div>
            <section className="site-section site-editor-subpanel p-4">
              {TYPOGRAPHY_ROLE_KEYS.map((role) => {
                const setting = selectedRoleSettings[role];
                const roleColor = setting.color;

                return (
                  <div key={`typography-role-hidden-${role}`} hidden>
                    <input form={formId} type="hidden" name={`typography_role_${role}_font_ko_key`} value={getRoleSettingInputValue(setting.font_ko_key)} />
                    <input form={formId} type="hidden" name={`typography_role_${role}_font_en_key`} value={getRoleSettingInputValue(setting.font_en_key)} />
                    <input form={formId} type="hidden" name={`typography_role_${role}_color`} value={getRoleSettingInputValue(roleColor)} />
                  </div>
                );
              })}
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                <div>
                  <h4 className="type-label text-zinc-950">글자 설정</h4>
                  <p className="mt-1 break-keep text-support font-medium leading-relaxed text-zinc-600">
                    서체는 공통으로 적용하고, 글자색은 역할과 표시 영역에 따라 조정합니다.
                  </p>
                  <p className="mt-2 break-keep text-support font-medium leading-relaxed text-zinc-600">
                    현재 템플릿 기본 폰트: 한글 <span className="text-zinc-700">{defaultFont.label}</span> · 영문/숫자 <span className="text-zinc-700">{safeDefaultEnglishFont.label}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { setSelectedRoleSettings(createDefaultTypographyRoleSettings()); setTextColors({}); }}
                  className="site-button site-button-outline inline-flex shrink-0 items-center justify-center"
                >
                  글자 설정 초기화
                </button>
              </div>
              <div className="site-section site-editor-subpanel mt-4 divide-y divide-zinc-100">
                {getMenuTextColorGroups(isAubeTableTemplate).map(group => {
                  const role = group === "brand" || group === "category" ? group : group === "pageTitle" ? "category" : group === "product" ? "itemName" : group === "price" ? "price" : "supporting";
                  return <div key={group} className="grid gap-3 px-3 py-3 lg:grid-cols-[minmax(8rem,1fr)_minmax(8rem,0.8fr)] lg:items-center">
                    <div><p className="text-copy font-medium text-zinc-800">{getMenuTextColorLabel(group, isAubeTableTemplate)}</p><p className="mt-1 break-keep text-support leading-relaxed text-zinc-600">{getMenuTextColorDescription(group, isAubeTableTemplate)}</p></div>
                    <PreviewColorPicker label="글자색" accessibleLabel={`${getMenuTextColorLabel(group, isAubeTableTemplate)} 글자색`} value={textColors[group]} defaultColor={(group === "pageTitle" ? selectedRoleSettings.category.color ?? getDiningTextColorDefaults(templateKey).pageTitle : group === "sectionDescription" ? selectedRoleSettings.supporting.color ?? getDiningTextColorDefaults(templateKey).sectionDescription : group === "price" ? (isAubeTableTemplate ? selectedRoleSettings.price.color ?? getDiningTextColorDefaults(templateKey).price : textColors.product ?? selectedRoleSettings.price.color) : selectedRoleSettings[role].color) ?? "#191C1B"} disabled={false} onChange={color => setTextColors(current => ({ ...current, [group]: color }))} />
                  </div>;
                })}
              </div>
            </section>
          </>
        ) : (
          <>
            <div className="grid gap-4 xl:grid-cols-2">
              <FontPicker
                label="한글 폰트"
                description="카테고리명과 한글 메뉴명에 우선 적용됩니다."
                name="korean_font_key"
                options={KOREAN_FONT_OPTIONS}
                categoryOptions={KOREAN_FONT_CATEGORY_OPTIONS}
                value={selectedFontValue}
                defaultOption={defaultFont}
                formId={formId}
                onChange={setSelectedFontValue}
              />
              <FontPicker
                label="영문 / 숫자 폰트"
                description="영문 보조명, 가격, HOT/ICE, 텍스트칩에 적용됩니다."
                name="english_font_key"
                options={englishFontOptions}
                categoryOptions={ENGLISH_FONT_CATEGORY_OPTIONS}
                value={safeSelectedEnglishFontValue}
                defaultOption={safeDefaultEnglishFont}
                formId={formId}
                onChange={setSelectedEnglishFontValue}
              />
            </div>
            <p className="break-keep text-support font-medium leading-relaxed text-zinc-600">
              고객에게는 폰트 이름만 표시됩니다. 웹폰트 주소와 CSS font-family 값은 코드에서 관리합니다.
            </p>

            <div>
              <div className="flex flex-col justify-between gap-2 md:flex-row md:items-end">
                <div>
                  <p className="text-support font-medium uppercase text-zinc-600">글자 크기</p>
                  <p className="mt-2 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
                    {showFontSizeControl
                      ? "메뉴판에 표시되는 메뉴명, 설명, 가격의 전체 크기를 조정합니다."
                      : "이 템플릿은 화면 크기와 메뉴 수에 맞춰 글자 크기와 간격이 자동으로 조정됩니다."}
                  </p>
                  {showFontSizeControl ? (
                    <>
                      <p className="mt-1 break-keep text-support font-medium leading-relaxed text-zinc-600">
                        {isDisplayTypography
                          ? "디스플레이 화면에서는 선택한 크기에 맞춰 글자와 간격이 자동으로 조정됩니다."
                          : "기본 크기는 대부분의 매장에 적합합니다. 글자를 크게 하면 멀리서 보기 좋지만 한 화면에 보이는 메뉴 수는 줄어들 수 있습니다."}
                      </p>
                      <p className="mt-1 break-keep text-support font-medium leading-relaxed text-zinc-600">
                        화면 크기와 메뉴 수에 따라 글자 크기는 자동으로 보정됩니다.
                      </p>
                    </>
                  ) : null}
                </div>
              </div>
              {showFontSizeControl ? (
                <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3" role="radiogroup" aria-label="글자 크기">
                  {fontSizeScaleOptions.map((option) => (
                    <label
                      key={option.key}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-none border px-4 py-3 transition xl:flex-col xl:items-start xl:justify-center ${
                        selectedFontSizeScale === option.key
                          ? "border-zinc-950 bg-zinc-950 text-white"
                          : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
                      }`}
                    >
                      <input
                        form={formId}
                        type="radio"
                        name="font_size_scale_key"
                        value={option.key}
                        checked={selectedFontSizeScale === option.key}
                        onChange={() => setSelectedFontSizeScale(option.key)}
                        className="sr-only"
                      />
                      <span className="break-keep text-copy font-medium leading-tight">{option.label}</span>
                      <span className={`menu-font-en text-support font-medium ${selectedFontSizeScale === option.key ? "text-white/70" : "text-zinc-600"}`}>
                        {option.description}
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <input form={formId} type="hidden" name="font_size_scale_key" value="m" />
              )}
            </div>
          </>
        )}

        <section
          className="menu-typography cafe-a-typography rounded-none border border-zinc-200 bg-white p-5 text-zinc-950"
          style={{
            ...previewTypographyStyle,
            fontFamily: "var(--menu-font-ko)",
          } as CSSProperties}
        >
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <h4 className="type-label text-zinc-950">미니 프리뷰</h4>
              <p className="mt-1 break-keep text-support font-medium leading-relaxed text-zinc-600">
                저장 전 선택값이 이 작은 메뉴보드 조각에만 즉시 반영됩니다.
              </p>
            </div>
            <p className="menu-font-en text-support font-medium uppercase text-zinc-600">
              Font Preview
            </p>
          </div>
          <div className="mt-4 overflow-hidden rounded-none border border-[#DDE8E7] bg-[#F8FEFD] p-4 shadow-sm">
            <div>
              <p
                className="break-keep text-[length:var(--site-type-28)] font-bold uppercase leading-none"
                style={getColorAwareMiniStyle("brand", {
                  color: "var(--menu-role-brand-color, #191c1b)",
                })}
              >
                <ScriptAwareText text={cafeAMiniPreviewBrandText} />
              </p>
              <p
                className="mt-2 break-keep text-support font-semibold leading-relaxed text-[#66726f]"
                style={getCafeAMiniPreviewScriptStyle("supporting", {color:textColors.representative ?? selectedRoleSettings.supporting.color ?? "#66726f"})}
              >
                <span style={{ fontFamily: "var(--menu-font-ko)" }}>{cafeAMiniPreviewDescriptionText}</span>
              </p>
            </div>
            <div className="mt-5 grid grid-cols-[minmax(0,1fr)_2.75rem_2.75rem] items-end gap-3">
              <h5
                className="type-label break-keep uppercase"
                style={getColorAwareMiniStyle("category", {
                  color: "var(--menu-role-category-color, #191c1b)",
                })}
              >
                <ScriptAwareText text={isPriceList ? "시그니처 SIGNATURE CARE" : "시그니처 SIGNATURE COFFEE"} />
              </h5>
              {["HOT", "ICE"].map((label) => (
                <span
                  key={label}
                  className="text-center text-support font-medium uppercase"
                  style={getColorAwareMiniStyle("category", {
                    color: "var(--menu-role-category-color, #191c1b)",
                  })}
                >
                  <ScriptAwareText text={label} />
                </span>
              ))}
            </div>
            <div className="mt-2 border-b border-[#9AA29F]" />
            <div className="mt-3 space-y-3">
              {[
                { name: isPriceList ? "프리미엄 Care" : "제주 말차 Latte", en: isPriceList ? "PREMIUM CARE" : "JEJU MATCHA LATTE", desc: "제주 말차와 부드러운 Cream", hot: "-", ice: "6.5", badge: "SIGNATURE" },
                { name: isPriceList ? "밸런스 관리" : "바닐라 라떼 VANILLA LATTE", en: isPriceList ? "BALANCE CARE" : "VANILLA LATTE", desc: "부드러운 우유와 은은한 Vanilla", hot: "6.0", ice: "6.5", badge: "BEST" },
              ].map((item) => (
                <div key={item.en} className="grid grid-cols-[minmax(0,1fr)_2.75rem_2.75rem_auto] items-start gap-3">
                  <div className="min-w-0">
                    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
                      <p
                        className="break-keep font-bold leading-tight text-[#17211F]"
                        style={getColorAwareMiniStyle("itemName")}
                      >
                        <ScriptAwareText text={item.name} />
                      </p>
                      <p
                        className="min-w-0 break-words font-bold uppercase leading-tight text-[#5F6F6B]"
                        style={getColorAwareMiniStyle("supporting")}
                      >
                        <ScriptAwareText text={item.en} />
                      </p>
                    </div>
                    <p
                      className="mt-1 break-keep text-support font-normal leading-snug text-[#3F4945]"
                      style={getColorAwareMiniStyle("supporting")}
                    >
                      <ScriptAwareText text={item.desc} />
                    </p>
                  </div>
                  <span
                    className="text-center font-bold leading-none text-[#17211F]"
                    style={getColorAwareMiniStyle("price")}
                  >
                    <ScriptAwareText text={item.hot} />
                  </span>
                  <span
                    className="text-center font-bold leading-none text-[#17211F]"
                    style={getColorAwareMiniStyle("price")}
                  >
                    <ScriptAwareText text={item.ice} />
                  </span>
                  <span
                    className="rounded-none bg-[#191C1B] px-1.5 py-0.5 text-support font-medium uppercase text-white"
                    style={getCafeAMiniPreviewScriptStyle("supporting")}
                  >
                    <ScriptAwareText text={item.badge} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
