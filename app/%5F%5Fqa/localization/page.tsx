import { notFound } from "next/navigation";
import LocalizationSection from "@/components/mypage/menu-editor/LocalizationSection";
import { buildCustomPhrases } from "@/lib/menu-custom-phrases";
import { getBuiltInTranslation } from "@/lib/menu-custom-translations";
import type { EditableTranslationField } from "@/lib/menu-localization-draft";

export const metadata = { title: "Localization fixture", robots: { index: false, follow: false } };

const usage = { used: 2, limit: 18, periodKey: "2026-12", remaining: 16 };

/** Local sample data only: 메뉴 편집 › 다국어 with owner-made option names. Do not press 저장 or AI 번역 here. */
export default function LocalizationFixture() {
  if (process.env.NODE_ENV === "production") notFound();
  const group = (id: string, name: string, choices: string[]) => ({ id, name, required: false, max: 1, choices: choices.map((choice, index) => ({ id: `${id}-${index}`, name: choice, price: 0 })) });
  const phrases = buildCustomPhrases({
    categories: [{ id: "coffee", name: "커피" }],
    items: [{ order_customization: { title: "", choices: [], allowRequest: false, groups: [group("a", "당도", ["덜 달게", "아주 달게"]), group("b", "원두 고르기", ["고소한 맛", "산미 있는 맛"])] } }],
    priceColumns: [{ category_id: "coffee", label: "보통 컵" }, { category_id: "coffee", label: "큰 컵" }],
    callItems: [{ label: "담요 주세요", active: true }], includeOptions: true, includeCallItems: true,
  });
  const fields: EditableTranslationField[] = [
    { entityType: "site", entityId: "site", field: "restaurant_name", group: "site", groupLabel: "기본 정보", label: "매장명", sourceText: "성수 커피", sourceHash: "h", translations: { en: "Seongsu Coffee", zh: "", ja: "" } },
    ...phrases.map((phrase): EditableTranslationField => ({
      entityType: "phrase", entityId: phrase.id, field: "text", group: "options", groupLabel: phrase.block, blockKey: phrase.blockKey, parentGroupLabel: phrase.section,
      label: phrase.label, sourceText: phrase.name, sourceHash: "h", maxLength: 60,
      translations: { en: getBuiltInTranslation(phrase.kind, phrase.name, "en"), zh: getBuiltInTranslation(phrase.kind, phrase.name, "zh"), ja: getBuiltInTranslation(phrase.kind, phrase.name, "ja") },
    })),
  ];
  return <main className="am am-editor" style={{ display: "block", width: "100%", maxWidth: 872, margin: "0 auto", padding: 16 }}>
    <LocalizationSection basic menuId="00000000-0000-4000-8000-0000000000c1" enabledLocales={["ko", "en", "ja"]}
      aiUsage={{ ai_translate_full: usage, ai_translate_partial: usage, ai_description: usage, ai_menu_cleanup: usage } as never}
      latestTranslationJob={null} editableTranslationFields={fields} localizationStructure="basic" />
  </main>;
}
