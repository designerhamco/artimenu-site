import type { AlimtalkSentLog } from "@/lib/server/order-alimtalk-auto-service";

const STATUS: Record<AlimtalkSentLog["rows"][number]["status"], { label: string; tone: string }> = {
  sent: { label: "보냄", tone: "success" }, failed: { label: "실패", tone: "danger" }, pending: { label: "보내는 중", tone: "info" },
};
const time = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false });

/** 오늘 보낸 알림톡 (OpsSubC2 08-2): the newest 20 of today, under the customer's message bubble. Read only. */
export default function OrderAlimtalkSentLog({ log }: { log: AlimtalkSentLog }) {
  return <section className="am-ops-card am-ops-sentlog-card" aria-label="오늘 보낸 알림톡">
    <h4 className="type-item-title">오늘 보낸 알림톡 <span>{log.total}건{log.failed ? ` · 실패 ${log.failed}` : ""}</span></h4>
    {log.rows.length ? <ul className="am-ops-sentlog">
      {log.rows.map(row => <li key={row.id}>
        <time dateTime={row.at}>{time.format(new Date(row.at))}</time>
        <span><b>{row.table}</b>{row.orderNumber ? <small> #{row.orderNumber}</small> : null}</span>
        <span className="am-ops-chip" data-tone={STATUS[row.status].tone}>{STATUS[row.status].label}</span>
      </li>)}
    </ul> : <p className="am-ops-sentlog-empty">오늘은 아직 보낸 알림톡이 없어요.</p>}
  </section>;
}
