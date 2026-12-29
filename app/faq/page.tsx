import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import AmSupportFaq from "@/components/renewal/AmSupportFaq";
import { AmSupportHelp } from "@/components/renewal/AmSupport";
import { isAiSupportChatEnabled } from "@/lib/ai-support-chat";

export const metadata: Metadata = {
  title: "자주 묻는 질문 | ArtiMenu 고객센터",
  description:
    "아티메뉴 이용에 필요한 자주 묻는 질문과 답변을 찾아보세요.",
};

export default async function FAQPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  if (tab === "notices") redirect("/faq/notices");
  const enabled = isAiSupportChatEnabled();
  return (
    <>
      <OfficialSiteNavbar />
      <main className="am am-sup">
        <AmSupportFaq
          sideHelp={<AmSupportHelp variant="side" aiEnabled={enabled} />}
          bottomHelp={<AmSupportHelp variant="cards" aiEnabled={enabled} />}
        />
      </main>
      <Footer column="home" />
    </>
  );
}
