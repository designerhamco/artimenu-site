import { redirect } from "next/navigation";

/** 전체 메뉴판 호출 처리 was removed (2026-12-17, user: "요약 · 매출 두 가지만"): old links open 전체 메뉴판 요약. */
export default function Page() {
  redirect("/mypage/operations?site=all");
}
