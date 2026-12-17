import { notFound } from "next/navigation";
import { AmOpsBrandMark, AmOpsShell, type AmOpsNavItem } from "@/components/renewal/AmOpsShell";
import { LkPage, LkTierPage } from "@/components/renewal/AmLk";

export const metadata = { title: "Lock fixture", robots: { index: false, follow: false } };
const SITE = "00000000-0000-4000-8000-0000000000c1";

/** Local sample data only: lock screens (editorial). ?tier=1 이용 범위, ?staff=1 직원, ?none=1 메뉴판 없음. */
export default async function LockFixture({ searchParams }: { searchParams: Promise<{ tier?: string; staff?: string; none?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const query = await searchParams;
  const items: AmOpsNavItem[] = query.none === "1" ? [{ key: "home", label: "요약", group: "home", href: "#", active: true }] : [
    { key: "home", label: "요약", group: "home", href: "#" },
    { key: "orders", label: "카운터", group: "live", href: "#" },
    { key: "kitchen", label: "주방", group: "live", href: "#", active: true },
    { key: "pickup", label: "픽업 요청", group: "live", href: "#" },
    { key: "calls", label: "호출 처리", group: "live", href: "#" },
    { key: "tables", label: "테이블 배치", group: "manage", href: "#" },
    { key: "sales", label: "매출", group: "manage", href: "#" },
    { key: "settings", label: "설정", group: "manage", href: "#" },
  ];
  const body = query.none === "1"
    ? <LkPage icon="box" title="운영할 메뉴판이 없어요" actions={[{ href: "#", label: "내 메뉴판 보기", primary: true }]}>베이직 · 다이닝 메뉴판을 만들면 주문 · 호출을 준비할 수 있어요. 직원은 사장님이 권한을 준 메뉴판만 보여요.</LkPage>
    : query.tier === "1"
      ? <LkTierPage title="주방은 ③ 매장 운영부터 쓸 수 있어요" footnote={query.staff === "1" ? undefined : "버튼을 누르면 ‘이용 범위 바꾸기’ 창이 열려요. 금액을 확인한 뒤 결제해요."}
          options={query.staff === "1" ? [] : [{ mark: "③", name: "매장 운영", monthlyIncrease: "+11,000원", highlights: ["②의 모든 기능", "테이블 주문 · 주방 화면 · 매출", "대기번호 자동 · 조리 완료 알림톡"], href: "#", recommended: true }]}>
          {query.staff === "1" ? "주방은 아직 이 매장에서 쓰지 않아요. 사장님이 이용 범위를 올리면 쓸 수 있어요." : "지금은 ② 메뉴판 + 호출을 쓰고 있어요. 올리면 바로 열리고, 이번 달은 남은 날만큼만 결제돼요."}
        </LkTierPage>
      : query.staff === "1"
        ? <LkPage title="주방은 아직 쓸 수 없어요" actions={[{ href: "#", label: "요약으로" }]}>사장님이 주문을 켜면 쓸 수 있어요.</LkPage>
        : <LkPage title="주방은 아직 쓸 수 없어요" actions={[{ href: "#", label: "주문 설정", primary: true }, { href: "#", label: "요약으로" }]}
            facts={[{ label: "메뉴판 공개", done: true }, { label: "테이블 · 키오스크 있음", done: true }, { label: "주문 받는 테이블 없음", done: false }, { label: "주문 받기 꺼짐", done: false }]}>
            메뉴판을 공개하고 테이블·키오스크를 등록한 뒤 주문을 켜면 쓸 수 있어요.
          </LkPage>;
  return <AmOpsShell canvas="muted" look="editorial" title={query.none === "1" ? "요약" : "주방"} items={items}
    brand={<AmOpsBrandMark name="메종 마레 성수" colorKey={SITE} />} selector={<span className="am-ops-site-name">메종 마레 성수</span>}>
    {body}
  </AmOpsShell>;
}
