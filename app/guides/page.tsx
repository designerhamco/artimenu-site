import type { Metadata } from "next";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import Footer from "@/app/components/layout/Footer";
import AmUsageGuide from "@/components/renewal/AmUsageGuide";
import { normalizeGuidePlan } from "@/lib/usage-guides";
import { AmSupportHelp } from "@/components/renewal/AmSupport";
import { isAiSupportChatEnabled } from "@/lib/ai-support-chat";

export const metadata: Metadata = {
  title: "이용가이드 | 아티메뉴",
  description:
    "메뉴판 만들기, 매장 화면에 띄우기, 매장 운영 방법을 30초 영상으로 하나씩 확인하세요.",
};
export default async function GuidesRoute({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string | string[] }>;
}) {
  const { plan } = await searchParams;
  return (
    <>
      <OfficialSiteNavbar />
      <main className="am am-sup">
        <AmUsageGuide
          initialPlan={normalizeGuidePlan(
            typeof plan === "string" ? plan : undefined,
          )}
          help={<AmSupportHelp variant="cards" aiEnabled={isAiSupportChatEnabled()} />}
        />
      </main>
      <Footer />
    </>
  );
}
