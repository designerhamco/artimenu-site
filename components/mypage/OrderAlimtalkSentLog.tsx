import type { AlimtalkSentLog } from "@/lib/server/order-alimtalk-auto-service";

const STATUS: Record<AlimtalkSentLog["rows"][number]["status"], { label: string; tone: string }> = {
  sent: { label: "보냄", tone: "success" }, failed: { label: "실패", tone: "danger" }, pending: { label: "보내는 중", tone: "info" },
  blocked: { label: "못 보냄 · 잔액 부족", tone: "danger" },
};
/** Saved failure reasons in the owner's words; an unknown or missing one shows only 실패. */
const REASONS: Record<string, string> = {
  prepare: "준비 실패", changed: "주문이 바뀜", channel: "채널이 바뀜", rejected: "카카오 거절", no_response: "응답 없음", provider: "받지 못함",
};
const time = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false });

/** 오늘 보낸 알림톡 (OpsSubC2 08-2): the newest 20 of today, under the customer's message bubble. Read only. */
export default function OrderAlimtalkSentLog({ log }: { log: AlimtalkSentLog }) {
  return <section className="am-ops-card am-ops-sentlog-card" aria-label="오늘 보낸 알림톡">
    <h4 className="type-item-title">오늘 보낸 알림톡 <span>{log.total}건{log.failed ? ` · 실패 ${log.failed}` : ""}{log.blocked ? ` · 못 보냄 ${log.blocked}` : ""}</span></h4>
    {log.rows.length ? <ul className="am-ops-sentlog">
      {log.rows.map(row => <li key={row.id}>
        <time dateTime={row.at}>{time.format(new Date(row.at))}</time>
        <span><b>{row.table}</b>{row.orderNumber ? <small> #{row.orderNumber}</small> : null}</span>
        <span className="am-ops-chip" data-tone={STATUS[row.status].tone}>{STATUS[row.status].label}{row.status === "failed" && row.reason && REASONS[row.reason] ? ` · ${REASONS[row.reason]}` : ""}</span>
      </li>)}
    </ul> : <p className="am-ops-sentlog-empty">오늘은 아직 보낸 알림톡이 없어요.</p>}
    {log.blocked ? <p className="am-ops-sentlog-empty">못 보낸 건은 돈이 빠지지 않아요. 충전 뒤 다시 보내지는 않아요 — 이미 부른 손님이라서요.</p> : null}
  </section>;
}
