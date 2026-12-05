import type { Metadata } from "next";

import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import SiteErrorScreen, { SiteErrorBackButton, SiteErrorHomeLink } from "@/components/layout/SiteErrorScreen";

export const metadata: Metadata = { title: "페이지를 찾을 수 없어요 | ArtiMenu" };

/** Site-wide 404 (sheet ⑥ 오류 화면) instead of the framework's black default page. */
export default function NotFound() {
  return (
    <>
      <OfficialSiteNavbar />
      <main className="site-page-spacing-compact min-h-screen bg-white text-zinc-950">
        <div className="site-container">
          <SiteErrorScreen code="404" title="페이지를 찾을 수 없어요" description={<>주소가 바뀌었거나 삭제된 페이지예요.<br />주소를 다시 확인해 주세요.</>}>
            <SiteErrorBackButton />
            <SiteErrorHomeLink />
          </SiteErrorScreen>
        </div>
      </main>
      <Footer />
    </>
  );
}
