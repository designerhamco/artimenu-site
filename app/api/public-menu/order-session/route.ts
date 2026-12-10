import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAllowedCheckoutModes, readMenuOrderSettings } from "@/lib/menu-order-settings";
import { isPostpayOrderRuntimeEnabledForSite } from "@/lib/postpay-order-runtime";
import { isCallRuntimeEnabledForSite } from "@/lib/call-runtime";
import { getDiningTemplateFeatures } from "@/lib/dining-product-tiers";
import { getMenuSiteAccessStateForMenuSite } from "@/lib/server/menu-site-access-service";
import { accessAllowsTierFeature } from "@/lib/service-tiers";
import { isUuid } from "@/lib/postpay-order-runtime";
import { TABLE_VISIT_SESSION_COOKIE, TABLE_VISIT_SESSION_COOKIE_SECURITY, getTableVisitSessionCookieMaxAge } from "@/lib/table-qr-session-tokens";
import { resolveTableVisitSession, extendTableOrderAccess, renewTableTerminalConnection } from "@/lib/server/table-visit-session-service";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
function response(body: unknown, status = 200) {
  return NextResponse.json(body, {status, headers:{"Cache-Control":"no-store","Vary":"Cookie"}});
}
async function visit(request: NextRequest, id: unknown) {
  if (!isUuid(id)) return null;
  return resolveTableVisitSession({expectedMenuSiteId:id,sessionToken:request.cookies.get(TABLE_VISIT_SESSION_COOKIE)?.value,userAgent:request.headers.get("user-agent")});
}
export async function GET(request: NextRequest) {
  const session = await visit(request, request.nextUrl.searchParams.get("menuSiteId"));
  if (!session) return response({ok:false,message:"기기 연결 또는 방문 확인 시간이 만료되었습니다. 다시 연결하거나 테이블 QR을 스캔해 주세요."},401);
  const [{ data: site, error }, access] = await Promise.all([
    createAdminClient().from("menu_sites").select("status,settings,template_key").eq("id",session.menuSiteId).maybeSingle(),
    getMenuSiteAccessStateForMenuSite({ menuSiteId: session.menuSiteId }),
  ]);
  if (error || !site) return response({ok:false},503);
  const settings = readMenuOrderSettings(site.settings);
  const checkout = getAllowedCheckoutModes(settings,session.channel ?? "customer");
  return response({ok:true, channel:session.channel, tableLabel:session.tableLabel, pointKind:session.pointKind,
    orderAllowed:site.status === "published" && accessAllowsTierFeature(access, "orders") && isPostpayOrderRuntimeEnabledForSite(session.menuSiteId) && getDiningTemplateFeatures(site.template_key).order && settings.orderEnabled && (checkout.postpay || checkout.prepayVisible) && session.orderAllowed !== false,
    callAllowed:site.status === "published" && accessAllowsTierFeature(access, "calls") && isCallRuntimeEnabledForSite(session.menuSiteId) && getDiningTemplateFeatures(site.template_key).smartCall && settings.callEnabled && session.callAllowed !== false,
    orderExpiresAt:session.orderExpiresAt,serverNow:new Date().toISOString()});
}
export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return response({ok:false},403);
  if (Number(request.headers.get("content-length"))>1024) return response({ok:false},413);
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length>1024) return response({ok:false},413);
    const body = JSON.parse(raw), session = await visit(request,body?.menuSiteId);
    if (body?.intent === "terminal-keepalive") {
      if (!session || session.channel !== "terminal") return response({ok:false},401);
      const renewed = await renewTableTerminalConnection(session)
        // A concurrent refresh may have won the conditional write. Revalidate before reusing it.
        ?? await visit(request, body.menuSiteId);
      if (!renewed || renewed.channel !== "terminal") return response({ok:false},401);
      const result = response({ok:true,channel:"terminal",expiresAt:renewed.expiresAt,serverNow:new Date().toISOString()});
      result.cookies.set(TABLE_VISIT_SESSION_COOKIE,request.cookies.get(TABLE_VISIT_SESSION_COOKIE)!.value,{
        ...TABLE_VISIT_SESSION_COOKIE_SECURITY,expires:new Date(renewed.expiresAt),
        maxAge:getTableVisitSessionCookieMaxAge(renewed.expiresAt,new Date(),"terminal"),
      });
      return result;
    }
    if (!session || session.channel !== "customer") return response({ok:false},401);
    const renewed = await extendTableOrderAccess(session);
    return response({ok:true,orderExpiresAt:renewed.orderExpiresAt,serverNow:new Date().toISOString()});
  } catch { return response({ok:false,message:"주문 이용 시간이 만료되었습니다. 테이블 QR을 다시 스캔해 주세요."},409); }
}
