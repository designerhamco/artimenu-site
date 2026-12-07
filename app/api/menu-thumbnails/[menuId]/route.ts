import { NextResponse, type NextRequest } from "next/server";

import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { requireMenuSitePermission } from "@/lib/server/menu-site-access-service";
import { captureMenuThumbnail } from "@/lib/server/menu-thumbnail-service";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * 내 메뉴판 카드가 오래된 썸네일을 발견하면 부른다 (2026-12-07). 볼 수 있는 사람만 찍게 할 수 있고,
 * 이미 최신이거나 다른 요청이 찍는 중이면 아무것도 하지 않는다.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ menuId: string }> }) {
  const { menuId } = await params;
  try {
    await requireMenuSitePermission(menuId, "menu.read");
  } catch (error) {
    if (error instanceof MenuSiteAccessError) return NextResponse.json({ error: error.code }, { status: error.status });
    throw error;
  }

  try {
    const result = await captureMenuThumbnail({
      menuSiteId: menuId,
      origin: request.nextUrl.origin,
      vercelAuthCookie: request.cookies.get("_vercel_jwt")?.value,
    });
    return NextResponse.json({ status: result.status }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[menu-thumbnail] capture failed", menuId, error);
    return NextResponse.json({ error: "CAPTURE_FAILED" }, { status: 500 });
  }
}
