import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Fragment, createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { ContentPanel } from "../app/components/ui/content-panel";
import { DetailGrid, DetailField } from "../app/components/ui/detail-grid";
import AccountPageContent from "../components/mypage/AccountPageContent";
import BillingHistoryPanel, { type BillingHistoryEntry, type UnpaidSubscriptionEntry } from "../components/mypage/BillingHistoryPanel";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const render = (element: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(h(AppRouterContext.Provider, { value: { push() {}, refresh() {} } as never }, element));

test("account shell owns exactly one shared title boundary before the sidebar and content", () => {
  const html = render(h(AccountPageContent, { title: "내 메뉴판", sidebar: h("nav", null, "계정 메뉴"), children: h("h2", null, "직원 관리") }));
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  assert.match(html, /class="site-container"/);
  assert.ok(html.indexOf('aria-label="현재 위치"') < html.indexOf("<h1"));
  assert.match(html, /<h1[^>]*>내 메뉴판<\/h1>/);
  assert.ok(html.indexOf("<h1") < html.indexOf("계정 메뉴"));
  assert.ok(html.indexOf("계정 메뉴") < html.indexOf("직원 관리"));
  for (const path of ["app/mypage/page.tsx", "app/mypage/staff/page.tsx"]) {
    assert.match(read(path), /<AccountPageContent sidebar=/);
    assert.doesNotMatch(read(path), /site-gutter site-page-spacing-compact/);
  }
});

test("detail fields retain semantic labels and unshortened values on one shared surface", () => {
  const html = render(h(ContentPanel, null, h(DetailGrid, { columns: 3, children: [
    h(DetailField, { key: "email", label: "로그인 이메일", children: "a-very-long-account-address@example.com" }),
    h(DetailField, { key: "id", label: "사용자 ID", full: true, children: "account-1234567890" })] })));
  assert.match(html, /<dl class="site-detail-grid" data-columns="3">/);
  assert.match(html, /<dt[^>]*>로그인 이메일<\/dt><dd[^>]*>a-very-long-account-address@example.com<\/dd>/);
  assert.match(html, /data-full="true"/);
  assert.equal((html.match(/class="site-content-panel"/g) ?? []).length, 1);
});

test("staff permissions are edited in one dialog and keep hand-set values", () => {
  // 2026-12-04 renewal: permissions are edited in the 권한 설정 dialog; the page hands it the saved values and both actions.
  const staff = read("app/mypage/staff/page.tsx");
  const permissionDialog = read("app/mypage/staff/StaffPermissionDialog.tsx");
  assert.match(staff, /effectivePermissions=\{customizable\}/);
  assert.match(permissionDialog, /<input type="checkbox" name="permissions" value=\{permission\} checked=\{shown.has\(permission\) && !locked\}/);
  // Role-decided permissions are submitted unchanged so hand-set values survive 권한 저장.
  assert.match(permissionDialog, /<input key=\{permission\} type="hidden" name="permissions" value=\{permission\} \/>/);
  assert.match(permissionDialog, /<input type="hidden" name="membershipId" value=\{membershipId\} \/>/);
  for (const action of ["updateStaffMembershipRoleAction", "updateStaffMembershipPermissionsAction", "revokeStaffMembershipAction", "resendStaffInvitationAction", "cancelStaffInvitationAction"]) {
    assert.match(staff, new RegExp(`(?:action|roleAction|permissionsAction)=\\{${action}\\}`));
  }
});

const entry: BillingHistoryEntry = {
  id: "payment-1", productName: "아티메뉴 베이직", productKey: "basic-monthly", serviceType: "basic", serviceTypeLabel: "베이직·다이닝", billingMethod: "monthly", billingMethodLabel: "월결제", paymentMethod: "card", paymentMethodLabel: "카드 결제", statusBucket: "paid", statusLabel: "결제 완료", statusTone: "success", serviceStatusBucket: "active", serviceStatusLabel: "이용 중", serviceStatusTone: "success", paymentStatusBucket: "paid", paymentStatusLabel: "결제 완료", paymentStatusTone: "success", paidAt: "2026-11-01T00:00:00Z", paidAtLabel: "2026. 11. 01.", amountLabel: "₩9,900", originalAmountLabel: "₩9,900", refundAmountLabel: "₩1,000", pgLabel: "PG", paymentIdLabel: "payment-1", menuName: "가게 A", menuSlug: "shop-a", menuPath: "/menu/shop-a", renewalLabel: "다음 결제일", renewalDateLabel: "2026. 12. 01.", supportMessage: "구독 상태 안내",
};

test("a free trial without a payment can still be managed, and restored after it ended", () => {
  const trial: UnpaidSubscriptionEntry = {
    id: "trial-1", productName: "아티메뉴 베이직 월결제", menuName: "가게 B", menuPath: "/menu/shop-b", amountLabel: "₩4,900", dateLabel: "첫 결제 전", methodLabel: "30일 무료 체험",
    statusLabel: "무료 체험 중", statusTone: "success", message: "그 전에 해지하면 결제되지 않아요.", restoreSubscription: null,
    subscriptionManagement: { subscriptionId: "trial-1", productName: "아티메뉴 베이직 월결제", menuName: "가게 B", menuStatus: "공개중", amountLabel: "₩4,900", billingCycleLabel: "월결제", nextBillingLabel: "2027.01.20", periodEndLabel: "2027.01.20", status: "active", statusLabel: "이용 중", cancelAtPeriodEnd: false, cancelRequestedLabel: "-", pgLabel: "PG", serviceEntitlementLabel: "이용 중", canManage: true, defaultOpen: false, billingMethod: "monthly", freeTrial: true },
  };
  const html = render(h(BillingHistoryPanel, { entries: [], unpaidSubscriptions: [trial] }));
  for (const text of ["첫 결제 전", "30일 무료 체험", "무료 체험 중", "그 전에 해지하면 결제되지 않아요.", "구독 관리", "1 / 1건"]) assert.ok(html.includes(text), text);
  assert.doesNotMatch(html, /조건에 맞는 결제내역이 없어요/);
  const ended = render(h(BillingHistoryPanel, { entries: [], unpaidSubscriptions: [{ ...trial, subscriptionManagement: null, restoreSubscription: { menuSiteId: "b", menuName: "가게 B", menuPath: "/menu/shop-b", serviceTypeLabel: "베이직", retentionLabel: "", options: [] } }] }));
  assert.ok(ended.includes("재구독·복구"));
  const page = read("app/mypage/page.tsx");
  assert.match(page, /unpaidSubscriptions=\{unpaidSubscriptionEntries\}/);
  assert.match(read("components/mypage/SubscriptionManagementModal.tsx"), /첫 결제 없이 해지하기/);
});

test("billing records render every existing field and action at management body size instead of catalog card size", () => {
  const html = render(h(BillingHistoryPanel, { entries: [entry] }));
  // 2026-12-04 renewal: one row per payment (date first, list form "2026.11.01" / "9,900원"); the remaining facts
  // (결제 시각, 갱신일, 결제수단, 정기결제…) open in 결제 상세.
  for (const text of ["아티메뉴 베이직", "2026.11.01", "가게 A", "/menu/shop-a", "월결제", "9,900원", "결제 완료", "환불 ", "1,000원", "구독 상태 안내", "결제 상세"]) assert.ok(html.includes(text), text);
  assert.doesNotMatch(html, /site-record-card-main|site-record-card\b|site-offer-body|site-detail-grid|site-field-grid/);
  assert.match(html, /class="am-pay-row"/);
  assert.match(html, /aria-label="결제 시작일"/);
  assert.match(html, /aria-label="결제 종료일"/);
  assert.doesNotMatch(html, />초기화</);
  const source = read("components/mypage/BillingHistoryPanel.tsx");
  for (const text of ["entry.renewalDateLabel", "entry.paymentMethodLabel", "이전 체험 상품", ">초기화<"]) assert.ok(source.includes(text), text);
});

test("shared layouts define bounded columns and wrapping; favorites add no empty status row", () => {
  const css = read("styles/site-spacing.css");
  assert.match(css, /\.site-detail-field > :is\(dt, dd\)[^}]*overflow-wrap: anywhere/);
  assert.match(css, /@media \(min-width: 640px\)[^]*?\.site-detail-grid/);
  assert.match(css, /\.site-content-panel\[data-surface="danger"\] \{ border: 0; background: var\(--ui-error-surface\)/);
  assert.match(read("components/mypage/FavoriteTemplates.tsx"), /message \? <AmNotice tone="error" role="alert">/);
  assert.match(read("components/mypage/FavoriteTemplates.tsx"), /<AmTemplateCard/);
});

test("compact menu records keep status and history actions without dates", async () => {
  const { default: MenuSummaryCard } = await import("../components/mypage/MenuSummaryCard");
  const name = "아주 긴 메뉴판 이름 Very Long Store Menu";
  const html = render(h(MenuSummaryCard, {
    cardKey: "ended-menu", name, meta: "베이직", lifecycle: "deleted",
    thumbnail: h("span", null, "메뉴판 썸네일"), chips: h("span", null, "종료됨"),
    status: "보관 기간이 종료되어 복구할 수 없습니다.",
    billingAction: h("a", { href: "/mypage?tab=payments&billingQuery=%2Fmenu%2Fended-menu", className: "am-btn" }, "결제내역"),
  }));
  for (const text of [name, "종료됨", "복구할 수 없습니다", "결제내역"]) assert.ok(html.includes(text), text);
  assert.match(html, /<article[^>]*aria-labelledby="menu-card-ended-menu"[^>]*data-menu-lifecycle="deleted"/);
  assert.doesNotMatch(html, /site-notice|site-menu-card-actions|편집하기|QR 관리|이용 종료일|보관 종료일/);
});

test("a card's billing link initializes the existing history search", () => {
  const html = render(h(BillingHistoryPanel, { entries: [entry], initialQuery: "/menu/shop-a" }));
  assert.match(html, /value="\/menu\/shop-a"/);
  assert.match(html, /가게 A/);
  assert.match(html, /결제 상세/);
});

test("recovery starts with an outlined button and keeps the deadline in the closed dialog", async () => {
  const { default: MenuRecoveryGuide } = await import("../components/mypage/MenuRecoveryGuide");
  const html = render(h(MenuRecoveryGuide, { menuName: "보관 메뉴판", deadlineLabel: "2026. 12. 02.", billingHref: "/mypage?tab=payments" }));
  assert.match(html, /class="am-btn"/);
  assert.match(html, /aria-haspopup="dialog"/);
  assert.doesNotMatch(html, /2026\. 12\. 02\./);
});

test("billing exposes menu schedules without requiring a matching payment", () => {
  const menuSchedules = [{ key: "trial", menuName: "이전 체험", menuPath: "/menu/old-trial", dates: [{ label: "체험 종료일", value: "2027. 06. 03." }] }];
  const matching = render(h(BillingHistoryPanel, { entries: [], menuSchedules, initialQuery: "/menu/old-trial" }));
  assert.match(matching, /메뉴판 이용 일정/);
  const unmatched = render(h(BillingHistoryPanel, { entries: [], menuSchedules, initialQuery: "다른 메뉴판" }));
  assert.doesNotMatch(unmatched, /메뉴판 이용 일정/);
});

test("menu card action rows preserve order, public navigation and disabled QR access", async () => {
  const { default: MenuSummaryCard } = await import("../components/mypage/MenuSummaryCard");
  const { default: MenuQrDownloadModal } = await import("../components/mypage/MenuQrDownloadModal");
  const html = render(h(MenuSummaryCard, {
    cardKey: "actions", name: "가게", meta: "다이닝 · 원본: 본점", lifecycle: "active",
    thumbnail: h("span", null, "썸네일"),
    details: [{ label: "시작일", value: "2026. 10. 02." }, { label: "다음 결제일", value: "-" }],
    primaryAction: h("button", null, "편집하기"),
    secondaryActions: h(Fragment, null,
      h("button", null, "미리보기"),
      h("a", { href: "/menu/shop", target: "_blank", rel: "noopener noreferrer" }, "공개 메뉴판 보기"),
      h(MenuQrDownloadModal, { menuSiteId: "menu", menuName: "가게", disabled: true, disabledReason: "공개 후 이용할 수 있습니다." })),
  }));
  const labels = ["편집하기", "미리보기", "공개 메뉴판 보기", "QR 관리"];
  assert.deepEqual(labels.map(label => html.indexOf(label)), labels.map(label => html.indexOf(label)).sort((a, b) => a - b));
  // One supporting line carries service and connection text; the public address is not repeated.
  assert.match(html, /<p class="type-caption site-copy-muted site-menu-card-meta" title="다이닝 · 원본: 본점">다이닝 · 원본: 본점<\/p>/);
  assert.match(html, /<dt>시작일<\/dt><dd>2026\. 10\. 02\.<\/dd>/);
  assert.match(html, /<div class="site-menu-card-actions">[\s\S]*미리보기[\s\S]*QR 관리/);
  assert.doesNotMatch(html, /주소 복사/);
  assert.match(html, /href="\/menu\/shop" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /disabled="" title="공개 후 이용할 수 있습니다\."/);
  assert.match(html, /data-site-icon="qr-code-line"/);
  const qr = render(h(MenuQrDownloadModal, { menuSiteId: "menu", menuName: "가게", showIcon: false }));
  assert.match(qr, /QR 관리/);
  assert.match(qr, /aria-haspopup="dialog"/);
  assert.doesNotMatch(qr, /<svg/);
  const ended = render(h(MenuSummaryCard, {
    cardKey: "ended-actions", name: "종료", meta: "디스플레이", lifecycle: "deleted",
    thumbnail: null, primaryAction: h("button", null, "편집하기"), secondaryActions: h("button", null, "QR 관리"),
  }));
  assert.doesNotMatch(ended, /편집하기|QR 관리/);
});
