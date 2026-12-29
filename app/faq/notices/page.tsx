import type { Metadata } from "next";
import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import AmNoticeBoard from "@/components/renewal/AmNoticeBoard";
import { AmSupportTop } from "@/components/renewal/AmSupport";

export const metadata: Metadata = {
  title: "공지사항 | ArtiMenu 고객센터",
  description: "아티메뉴의 서비스 안내, 업데이트와 점검 소식을 확인하세요.",
};

export default function AnnouncementsPage() {
  return (
    <>
      <OfficialSiteNavbar />
      <main className="am am-sup">
        <AmSupportTop active="/faq/notices" title="공지사항" lead="서비스 소식과 점검 일정을 알려드려요." />
        <div className="am-sup-body"><div className="am-sup-wrap"><AmNoticeBoard /></div></div>
      </main>
      <Footer column="home" />
    </>
  );
}
