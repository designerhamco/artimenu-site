import { notFound } from "next/navigation";
import Link from "next/link";
import { AmOpsBrandMark, AmOpsShell, type AmOpsNavItem } from "@/components/renewal/AmOpsShell";
import StoreTypePicker from "@/components/mypage/StoreTypePicker";
import { SmBox, SmEmpty, SmLocked, SmNum, SmRows, SmSetup, SmSide, SmStatus, SmStrip, SmTodo, SmWork, smElapsed } from "@/components/renewal/AmSm";
import { AmOpsState } from "@/components/renewal/AmOps";
import AmOpsFullscreen from "@/components/renewal/AmOpsFullscreen";
import AmOpsClock from "@/components/renewal/AmOpsClock";
import OperationFeatureToggle from "@/components/mypage/OperationFeatureToggle";
import { AllMenuOperationsDashboardContent } from "@/components/mypage/AllMenuOperationsPage";
import AmOpsFavorites from "@/components/renewal/AmOpsFavorites";
import { BarChart3, ChefHat, Package, Pencil, QrCode } from "@/app/components/ui/site-icon";

export const metadata = { title: "Summary fixture", robots: { index: false, follow: false } };
const SITE = "00000000-0000-4000-8000-0000000000c1";

/** `?all=1`: the 전체 메뉴판 summary with three sample menus. */
function AllMenuSample() {
  const site = (id: string, name: string, templateKey: string) => ({ menuSiteId: id, name, templateKey, operationAccess: { orders: true, calls: true }, permissions: [] });
  const sites = [site(SITE, "메종 마레 성수", "cafe_design_a"), site(SITE.replace("c1", "c2"), "리얼 말차", "cafe_design_a"), site(SITE.replace("c1", "c3"), "오브테이블 서울숲 본점", "cafe_design_a")];
  const status = (on: boolean) => ({ published: true, settings: { orderEnabled: on, callEnabled: on }, runtime: { orders: true, calls: true }, canConfigure: true,
    activeTablesReady: on, receivingReady: { orders: on, calls: on }, permissions: { orders: true, calls: true, tables: true },
    tableCounts: { registered: on ? 6 : 0, active: on ? 6 : 0 }, kioskCounts: { registered: 0, active: 0 } });
  const source = (index: number) => ({ menuSiteId: sites[index].menuSiteId, menuSiteName: sites[index].name });
  const at = "2026-12-29T05:52:00.000Z";
  const order = (id: string, tableLabel: string, name: string, state: string, totalAmount: number) => ({ id, tableLabel, items: [{ name, quantity: 1 }], status: state, paymentStatus: "unpaid", totalAmount, createdAt: at });
  const call = (id: string, tableLabel: string, requestLabel: string, state: string) => ({ id, tableLabel, requestLabel, status: state, createdAt: at });
  return <AllMenuOperationsDashboardContent sites={sites as never} overviews={sites.map((item, index) => ({ site: item, status: status(index === 0), failed: false })) as never}
    orders={{ siteCount: 3, failures: [], sources: { o1: source(0), o2: source(2), o3: source(1) },
      orders: [order("o1", "테이블 4", "초콜릿과 헤이즐넛", "cooking", 19000), order("o2", "테이블 12", "한우 안심", "served", 275000), order("o3", "키오스크 1", "말차 라떼", "ready", 6500)] } as never}
    calls={{ siteCount: 3, failures: [], sources: { c1: source(0), c2: source(2) }, calls: [call("c1", "테이블 3", "물 주세요", "pending"), call("c2", "테이블 12", "계산 요청", "cancelled")] } as never} />;
}

/** Local sample data only: 요약 (?empty=1 nothing to do, ?setup=1 운영 시작하기, ?all=1 전체 메뉴판). Saves nothing. */
export default async function SummaryFixture({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const query = await searchParams;
  // 이용가이드 '주문 받기 켜기' 촬영용: ?guide=before is a ready store with 주문 받기 off, ?guide=on just switched on, ?guide=after with one new order.
  const guide = query.guide === "before" || query.guide === "on" || query.guide === "after", on = query.guide !== "before", shop = guide ? "REAL MATCHA" : "메종 마레 성수";
  const empty = query.empty === "1" || guide, setup = query.setup === "1", typed = query.type === "counter";
  const items: AmOpsNavItem[] = [
    { key: "home", label: "요약", group: "home", href: "#", active: true },
    { key: "orders", label: "카운터", group: "live", href: "#" },
    { key: "kitchen", label: "주방", group: "live", href: "#" },
    { key: "pickup", label: "픽업 요청", group: "live", href: "#" },
    { key: "calls", label: "호출 처리", group: "live", href: "#" },
    { key: "tables", label: "테이블 배치", group: "manage", href: "#" },
    { key: "sales", label: "매출", group: "manage", href: "#" },
    { key: "settings", label: "설정", group: "manage", href: "#" },
  ];
  const todos = query.guide === "after" ? [{ key: "wait", tone: "accent" as const, title: "접수 기다리는 주문 1건", detail: "테이블 1", action: { href: "#", label: "접수하러" } }] : empty || setup ? [] : [
    { key: "wait", tone: "accent" as const, title: "접수 기다리는 주문 3건", detail: "T4 · T7 · T12", action: { href: "#", label: "접수하러" } },
    { key: "late", tone: "danger" as const, title: "늦은 주문 1건", late: `${smElapsed(2729)} · 늦음`, detail: "#50 테이블4 · 초콜릿과 헤이즐넛", action: { href: "#", label: "주방 보기" } },
    { key: "call", tone: "accent" as const, title: "기다리는 호출 2건", detail: "T3 물 주세요 · T9 앞접시", action: { href: "#", label: "호출 처리" } },
    { key: "pay", tone: "neutral" as const, title: "서빙 끝 · 결제 남음 2건", detail: "T2 · T8", action: { href: "#", label: "카운터" } },
  ];
  const favorites = [
    { key: "soldout", label: "메뉴 품절 처리", href: "#", icon: <Package /> },
    { key: "edit", label: "메뉴판 편집", href: "#", icon: <Pencil /> },
    { key: "sales", label: "매출", href: "#", icon: <BarChart3 /> },
    { key: "qr", label: "테이블 QR 인쇄", href: "#", icon: <QrCode /> },
    { key: "kitchen", label: "주방 화면", href: "#", icon: <ChefHat />, newWindow: true },
  ];
  return <AmOpsShell canvas="muted" look="editorial" title="요약" meta="12월 17일 (목)" items={items}
    tools={<Link href="#" className="am-sm-headbtn"><ChefHat aria-hidden="true" />주방 화면</Link>}
    brand={<AmOpsBrandMark name={shop} colorKey={SITE} />} selector={<span className="am-ops-site-name">{shop}</span>}
    status={<><button type="button" className="am-ops-live"><span className="am-ops-live-text">실시간 · 방금</span></button>
      {(["orders", "calls"] as const).map(feature => <AmOpsState key={feature} on={!setup && on} control><OperationFeatureToggle menuId={SITE} feature={feature} enabled={!setup && on && feature === "orders"} canEnable activeTablesReady={!setup} toolbarLabel={feature === "orders" ? "주문 받기" : "호출 받기"} /></AmOpsState>)}
      <AmOpsClock /><AmOpsFullscreen labelled /></>}>
    {query.all === "1" ? <AllMenuSample /> : <div className="am-sm">
      {setup ? <SmSetup steps={[
        typed ? { label: "카운터 매장", detail: <>카페 · 베이커리 · <StoreTypePicker menuId={SITE} value="counter" label="바꾸기" link /></>, state: "done" }
          : { label: "우리 매장 손님은 주로?", detail: "고르면 카운터가 알맞게 열려요", state: "now", button: <StoreTypePicker menuId={SITE} label="선택하기" primary /> },
        { label: "메뉴판 공개", detail: "손님이 메뉴판을 볼 수 있어요", state: "done" },
        { label: "테이블 배치", detail: "테이블마다 QR이 생겨요", state: typed ? "now" : "todo", action: { href: "#", label: "테이블 배치하러 가기" } },
        { label: "주문 · 호출 켜기", detail: "테이블을 등록하면 켤 수 있어요", state: "todo" },
        { label: "알림 · 프린터", detail: "선택 · 새 주문 소리, 영수증", state: "todo", optional: true, action: { href: "#", label: "설정하러 가기" } },
      ]} /> : null}
      <SmStrip label="오늘 숫자">
        <SmNum label="처리할 주문" hot={!empty || query.guide === "after"} value={query.guide === "after" ? "1" : empty ? "0" : "7"} unit="건" sub={setup || !on ? "주문을 켜면 여기에 보여요" : query.guide === "on" ? "처리할 주문이 없어요" : guide ? "접수 전 1" : "접수 전 3 · 조리 전 1 · 조리 중 2 · 서빙 대기 1"} href="#" />
        <SmNum label="기다리는 호출" hot={!empty} value={empty ? "0" : "2"} unit="건" sub={empty ? "기다리는 호출이 없어요" : "가장 오래된 것 4분 전"} href="#" />
        <SmNum label="오늘 결제 완료" value={guide ? "0" : "1,284,000"} unit="원" sub={guide ? "아직 결제가 없어요" : "결제 41건 · 미결제 2건"} href="#" />
        <SmNum label="오늘 들어온 주문" off={setup} value={setup ? "–" : guide ? query.guide === "after" ? "1" : "0" : "48"} unit={setup ? undefined : "건"} sub={guide ? undefined : "결제 1건 평균 31,317원"} />
      </SmStrip>
      {setup ? <SmLocked items={[{ key: "kitchen", label: "주방 화면", copy: "주문이 들어오면 조리 순서대로 보여요" }, { key: "sales", label: "매출", copy: "날짜 · 메뉴별 매출을 모아 봐요" }]} /> : null}
      <SmWork>
        <SmBox title="지금 할 일" count={todos.length}><SmTodo items={todos} empty="다 처리했어요 · 새 일이 생기면 여기에 떠요" /></SmBox>
        <SmSide>
          <SmBox title="최근 주문" tools={<Link href="#">카운터로</Link>}>
            {query.guide === "after" ? <SmRows label="최근 주문" kind="orders"><li><span data-cell="time">18:40</span><span data-cell="table">테이블 1</span><span data-cell="text">버터 크루아상 외 1개</span><SmStatus tone="accent">접수 전</SmStatus><span data-cell="amount">8,300</span></li></SmRows>
              : empty ? <SmEmpty>진행 중인 주문이 없어요</SmEmpty> : <SmRows label="최근 주문" kind="orders">
              {[["14:52", "T4", "트러플 리조또 외 2개", "accent", "접수 전", "68,000"], ["14:48", "T7", "한우 안심", "info", "조리 중", "52,000"], ["14:40", "T2", "초콜릿과 헤이즐넛", "neutral", "서빙 완료 · 미결제", "18,000"]].map(([t, table, text, tone, label, amount]) => <li key={t}>
                <span data-cell="time">{t}</span><span data-cell="table">{table}</span><span data-cell="text">{text}</span>
                <SmStatus tone={tone as "accent"}>{label}</SmStatus><span data-cell="amount">{amount}</span></li>)}
            </SmRows>}
          </SmBox>
          <SmBox title="최근 호출" tools={<Link href="#">호출 처리로</Link>}>
            {empty ? <SmEmpty>들어온 호출이 없어요</SmEmpty> : <SmRows label="최근 호출" kind="calls">
              <li><span data-cell="time">2분 전</span><span data-cell="table">T3</span><span data-cell="text">물 주세요</span><SmStatus tone="accent">기다리는 중</SmStatus></li>
              <li><span data-cell="time">9분 전</span><span data-cell="table">T9</span><span data-cell="text">앞접시 주세요</span><SmStatus tone="success">처리 완료</SmStatus></li>
            </SmRows>}
          </SmBox>
        </SmSide>
      </SmWork>
      <AmOpsFavorites options={favorites} />
    </div>}
  </AmOpsShell>;
}
