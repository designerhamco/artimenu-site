import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import { AmNoticeArticle } from "@/components/renewal/AmNoticeArticle";
import { createAnnouncementClient, getPublishedAnnouncementNeighbors } from "@/lib/server/announcement-service";
import {
  formatAnnouncementDate,
  getAnnouncementCategory,
} from "@/lib/announcements";
import AnnouncementContent from "@/components/support/AnnouncementContent";

export const metadata: Metadata = { title: "공지사항 | 아티메뉴 고객센터" };

export default async function AnnouncementDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  )
    notFound();
  const supabase = await createAnnouncementClient();
  const { data, error } = await supabase
    .from("support_announcements")
    .select("id,title,body,category,published_at")
    .eq("id", id)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .maybeSingle();
  if (error || !data) notFound();
  const neighbors = await getPublishedAnnouncementNeighbors(data.id, data.published_at);
  const toNeighbor = (item: typeof neighbors.previous) => item ? {
    href: `/faq/notices/${item.id}`, title: item.title,
    date: formatAnnouncementDate(item.published_at), dateTime: item.published_at ?? undefined,
  } : null;
  return (
    <>
      <OfficialSiteNavbar />
      <main className="am am-sup">
        <div className="am-sup-wrap">
          <AmNoticeArticle title={data.title} category={data.category} categoryLabel={getAnnouncementCategory(data.category)}
            date={formatAnnouncementDate(data.published_at)} dateTime={data.published_at ?? undefined}
            previous={neighbors.unavailable ? undefined : toNeighbor(neighbors.previous)}
            next={neighbors.unavailable ? undefined : toNeighbor(neighbors.next)}>
            <AnnouncementContent body={data.body} />
          </AmNoticeArticle>
        </div>
      </main>
      <Footer column="home" />
    </>
  );
}
