import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import { LoadingState } from "@/app/components/ui/loading-state";
import { AmSupportTop } from "@/components/renewal/AmSupport";

export default function NoticesLoading() {
  return (
    <>
      <OfficialSiteNavbar />
      <main className="am am-sup">
        <AmSupportTop active="/faq/notices" title="공지사항" lead="서비스 소식과 점검 일정을 알려드려요." />
        <div className="am-sup-body"><div className="am-sup-wrap"><LoadingState label="공지사항을 불러오는 중입니다." /></div></div>
      </main>
      <Footer />
    </>
  );
}
