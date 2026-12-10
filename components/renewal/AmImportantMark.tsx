import { Star } from "@/app/components/ui/site-icon";
import type { ImportantTableMark } from "@/lib/important-table";

/** 중요 테이블 (store-operations renewal C): a black ★ placed right before a table name. */
export function AmImportantStar({ mark, size = 16 }: { mark: ImportantTableMark | null | undefined; size?: number }) {
  if (!mark) return null;
  const text = mark.memo ? `중요 테이블 · ${mark.memo}` : "중요 테이블";
  return <span className="am-ops-important-star" title={text}><Star filled size={size} aria-hidden="true" /><span className="sr-only">{text}</span></span>;
}

/** The memo box shown on kitchen tickets above 요청사항. Nothing without a memo. */
export function AmImportantMemo({ mark }: { mark: ImportantTableMark | null | undefined }) {
  if (!mark?.memo) return null;
  return <p className="am-ops-important-memo-box"><Star filled size={14} aria-hidden="true" /><span><span className="sr-only">중요 테이블 메모: </span>{mark.memo}</span></p>;
}
