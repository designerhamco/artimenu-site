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
  return <PublicPickupBoard initialData={{
    menuSite: { id: "00000000-0000-4000-8000-000000000000", name: "샘플 매장", slug: "qa-pickup-board-fixture", templateKey: template },
    theme: resolvePickupBoardTheme({ templateKey: template, settings: design ? { menu_design_id: design } : {} }),
    businessDate: "2026-12-07",
    refreshedAtLabel: "12:30",
    waitingNumbers: [104, 105, 107, 108, 111],
    readyNumbers: [101, 102, 103],
  }} />;
}
