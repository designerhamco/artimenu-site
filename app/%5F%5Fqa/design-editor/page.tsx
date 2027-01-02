import { isDisplayMenuTemplate } from "@/lib/display-template-keys";
import { notFound } from "next/navigation";
import MenuPreviewDeviceFrame from "@/components/menu/MenuPreviewDeviceFrame";
import { previewDesignDefaults } from "@/lib/menu-preview-design";
import { buildStarterPreviewData } from "@/lib/template-starter-preview";

export const metadata = { title: "Design editor fixture", robots: { index: false, follow: false } };

const noSave = async () => { "use server"; };

/** 디자인 편집 창 with a template's sample menu. Nothing is saved; the framed menu is supplied by scripts/capture-guide-design.mjs. */
export default async function DesignEditorFixture({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { template = "cafe_design_a" } = await searchParams;
  const data = buildStarterPreviewData(template as Parameters<typeof buildStarterPreviewData>[0]);
  const display = isDisplayMenuTemplate(template);
  return <MenuPreviewDeviceFrame device={display ? "pc" : "tablet"} orientation="landscape" menuId="guide" menuTemplateKey={template} query={{}}
    previewDesignDefaults={previewDesignDefaults(data)} displayPages={display ? data.pages.map(page => ({ id: page.id, title: page.title, split: false })) : undefined}
    designEditor={{ initialDraft: {}, backHref: "/guides", saveAction: noSave }} />;
}
