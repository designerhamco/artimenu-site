import { NextResponse } from "next/server";

import { normalizeAccountName, validateAccountName } from "@/lib/account-name";
import { isDeletedAccountStatus } from "@/lib/account-status";
import { saveAccountName } from "@/lib/server/account-name";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 계정 이름 바꾸기 (2026-12-13). 본인 계정만, 서버에서 다시 검사한다. */
export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || isDeletedAccountStatus(user.app_metadata)) {
    return NextResponse.json({ ok: false, message: "다시 로그인해 주세요." }, { status: 401 });
  }

  const body = await request.json().catch(() => null) as { name?: unknown } | null;
  const name = normalizeAccountName(typeof body?.name === "string" ? body.name : "");
  const issue = validateAccountName(name);
  if (issue) return NextResponse.json({ ok: false, message: issue }, { status: 400 });

  try {
    await saveAccountName(user.id, name, "user");
  } catch (error) {
    console.error("[account-name] save failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, message: "계정 이름을 저장하지 못했어요. 잠시 후 다시 시도해 주세요." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, name });
}
