import { notFound } from "next/navigation";
import PublicPickupBoard from "@/app/pickup/[slug]/PublicPickupBoard";
import { resolvePickupBoardTheme } from "@/lib/pickup-board-theme";

export const metadata = { title: "Pickup board fixture", robots: { index: false, follow: false } };

/** Local sample data only: the customer pickup board in a chosen template's colours. Never reads a customer menu. */
export default async function PickupBoardFixture({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const query = await searchParams;
  const template = typeof query.template === "string" ? query.template : "cafe_round_focus_a";
  const design = typeof query.design === "string" ? query.design : undefined;
  // ?accent=1E5BB8 simulates a colour the owner saved in the design editor (category ink; Dining page-title ink).
  const accent = typeof query.accent === "string" ? `#${query.accent}` : undefined;
  const textColors = accent ? (template.startsWith("dining_") ? { pageTitle: accent } : { category: accent }) : undefined;
  // ?guide=1: the 이용가이드 pickup scene, REAL MATCHA calling 1056.
  const guide = query.guide === "1";
  const newest = Number(query.from) || (query.numbers === "many" ? 119 : 103);
  return <PublicPickupBoard initialData={{
    menuSite: { id: "00000000-0000-4000-8000-000000000000", name: guide ? "REAL MATCHA" : "샘플 매장", slug: "qa-pickup-board-fixture", templateKey: template },
    theme: resolvePickupBoardTheme({ templateKey: template, settings: design ? { menu_design_id: design } : {}, pageSettings: textColors ? { design: { textColors, diningTextColorGroupsVersion: 3 } } : {} }),
    businessDate: "2026-12-07",
    refreshedAtLabel: "12:30",
    // ?numbers=empty or ?numbers=many shows the empty board or a busy rush; &from=1061 starts from that order number (four digits and up).
    waitingNumbers: guide ? [1057] : query.numbers === "empty" ? [] : query.numbers === "many" ? Array.from({ length: 18 }, (_, i) => newest + 1 + i) : [1, 2, 4, 5, 8].map((step) => newest + step),
    readyNumbers: guide ? [1056] : query.numbers === "empty" ? [] : query.numbers === "many" ? Array.from({ length: 11 }, (_, i) => newest - i) : [newest, newest - 1, newest - 2],
  }} />;
}
