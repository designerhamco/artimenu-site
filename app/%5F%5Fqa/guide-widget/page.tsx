import { notFound } from "next/navigation";
import MenuPageRenderer from "@/components/menu/MenuPageRenderer";
import { buildStarterPreviewData } from "@/lib/template-starter-preview";

export const metadata = { title: "Guide widget fixture", robots: { index: false, follow: false } };

/** Local sample only: REAL MATCHA with the widget of the 이용가이드 '위젯 넣기' scene after its first category. `?widget=0` without it. */
export default async function GuideWidgetFixture({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const data = buildStarterPreviewData("cafe_design_a");
  const page = data.pages[0];
  data.timeSales = [];
  data.pageSettings = { ...data.pageSettings, menu_cover_enabled: false, featured_item_enabled: false };
  data.menuSite.page_settings = data.pageSettings;
  data.categories = data.categories.map((category, index) => ({ ...category, sort_order: index === 0 ? 0 : index + 1 }));
  data.widgets = (await searchParams).widget === "0" ? [] : [{
    id: "00000000-0000-4000-8000-000000000001", menuSiteId: data.menuSite.id, menuPageId: page.id, type: "image_text",
    title: "텀블러 할인", description: "텀블러를 가져오시면 500원 할인해 드려요.", imageUrl: "/menu-templates/cafe_design_a/malcha_present.jpg", imagePath: null,
    sortOrder: 1, visible: true, settings: { schemaVersion: 1, aspectRatio: "2:1", objectFit: "cover", objectPosition: "center", textAlign: "left", placement: "flow" },
  }];
  return <MenuPageRenderer {...data} mode="preview" previewDevice="mobile" />;
}
