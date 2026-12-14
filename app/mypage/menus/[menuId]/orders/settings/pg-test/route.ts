import { NextResponse, type NextRequest } from "next/server";
import { finishOrderPrepayTest } from "@/lib/server/order-prepay-provider-service";
import { PREPAY_TEST_COOKIE } from "@/lib/order-prepay-test-ticket";

export const dynamic = "force-dynamic";

/** 토스 결제창이 돌아오는 곳 (테스트 결제 전용). 성공이면 승인 후 바로 취소, 실패면 그대로 설정으로 돌려보낸다. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ menuId: string }> }) {
  const { menuId } = await params;
  const url = request.nextUrl;
  const back = new URL(`/mypage/menus/${menuId}/orders/settings`, url.origin);
  back.searchParams.set("tab", "online");
  if (url.searchParams.get("result") === "fail") {
    back.searchParams.set("test", url.searchParams.get("code") === "PAY_PROCESS_CANCELED" ? "canceled" : "failed");
  } else {
    const outcome = await finishOrderPrepayTest(menuId, {
      paymentKey: url.searchParams.get("paymentKey"),
      orderId: url.searchParams.get("orderId"),
      amount: url.searchParams.get("amount"),
    }, request.cookies.get(PREPAY_TEST_COOKIE)?.value).catch(() => "failed" as const);
    back.searchParams.set("test", outcome);
  }
  const response = NextResponse.redirect(back, 303);
  response.cookies.set(PREPAY_TEST_COOKIE, "", { path: `/mypage/menus/${menuId}/orders/settings`, maxAge: 0 });
  return response;
}
