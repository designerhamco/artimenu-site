import { notFound } from "next/navigation";
import MenuPageRenderer from "@/components/menu/MenuPageRenderer";
import { buildInteractivePreviewConfig } from "@/lib/preview-order-config";
import { buildStarterPreviewData } from "@/lib/template-starter-preview";
import type { MenuPageData } from "@/lib/menu-page-data";

export const metadata = { title: "Japanese album draft", robots: { index: false, follow: false } };
const IMAGES: Record<string, string> = { SASHIMI: "moriawase", SUSHI: "salmon", MAKIMONO: "ebiroll", DONBURI: "kaisen" };

/** Draft only: AONAMI settings on the shared top-row album design. */
export default async function JapaneseAlbumDraft({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const query = await searchParams;
  const data = buildStarterPreviewData("restaurant_aonami_a") as MenuPageData;
  const settings = data.menuSite.settings as Record<string, unknown>;
  const pageSettings = data.menuSite.page_settings as Record<string, unknown>;
  const design = pageSettings.design as Record<string, unknown>;
  const path = "menu-sites/draft/draft/pattern-bands/f31efd05-4936-4887-8ae1-e6b34a109b34.webp";
  data.menuSite = { ...data.menuSite, template_key: "cafe_design_a", settings: { ...settings, menu_design_id: "basic-top-row-album" } as never,
    page_settings: { ...pageSettings, design: { ...design, patternBands: { enabled: true, thickness: 28, image: { imagePath: path, imageUrl: `https://draft.invalid/storage/v1/object/public/menu-images/${path}` } },
      appearance: { imageRadii: {}, chipShape: "template", albumImageRatio: query.ratio === "1" ? "1:1" : "5:4" } } } as never };
  const image = (name: string) => `/menu-templates/japanese-album-draft/${name}.webp`;
  const all = data.items, base = data.categories.find(category => category.name === "APPETIZER")!;
  const signature = { ...base, name: "SIGNATURE" };
  const pick = (name: string, photo: string, index: number, extra: object = {}) => ({ ...all.find(item => item.name === name)!, category_id: base.id, image_url: image(photo), sort_order: index, ...extra });
  data.categories = [signature, ...data.categories.filter(category => IMAGES[category.name])];
  data.items = [
    pick("모둠 사시미", "moriawase", 0), pick("연어", "salmon", 1, { name: "연어 스시", description: "숙성한 연어를 도톰하게 올린 스시 두 점" }),
    pick("카이센동", "kaisen", 2, { badge: "인기", badge_label: "인기" }), pick("새우튀김 롤", "ebiroll", 3),
    ...data.categories.slice(1).flatMap(category => all.filter(item => item.category_id === category.id && !["모둠 사시미", "카이센동", "새우튀김 롤"].includes(item.name)).slice(0, 4)
      .map(item => ({ ...item, image_url: image(IMAGES[category.name]) }))),
  ];
  const device = query.device === "mobile" ? "mobile" : query.device === "tablet" ? "tablet" : "pc";
  return <MenuPageRenderer mode="preview" previewDevice={device} orderCallConfig={buildInteractivePreviewConfig(data, query.service === "on", query.service === "on")} {...data} />;
}
