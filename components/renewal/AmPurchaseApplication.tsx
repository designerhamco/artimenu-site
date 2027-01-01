import "./renewal.css";
import "./purchase-application.css";

import Link from "next/link";
import type { ReactNode } from "react";

import { AlertCircle, Check } from "@/app/components/ui/site-icon";
import { amButtonClass } from "./button";

export type CheckRowState = "now" | "wait" | "busy" | "done" | "fail";

export function CheckBox({ id, children }: { id?: string; children: ReactNode }) {
  return <div id={id} className="am-pa-box">{children}</div>;
}

/** 사업자 확인, 대표자 확인처럼 순서대로 하는 일 한 줄 */
export function CheckRow({ mark, state, title, children, action, help }: { mark: ReactNode; state: CheckRowState; title: string; children: ReactNode; action?: ReactNode; help?: { text: ReactNode; actions: ReactNode } }) {
  return (
    <div className="am-pa-row" data-state={state}>
      <i className="am-pa-mark" aria-hidden="true">{state === "done" ? <Check /> : state === "fail" ? <AlertCircle /> : mark}</i>
      <div className="am-pa-copy" role="status"><b>{title}</b><span>{children}</span></div>
      {action ? <div className="am-pa-act">{action}</div> : null}
      {help ? <div className="am-pa-help"><p>{help.text}</p><div>{help.actions}</div></div> : null}
    </div>
  );
}

/** 서류를 보낸 뒤의 네 단계 */
export function ApplicationSteps({ receivedAt }: { receivedAt?: string }) {
  const steps: { title: string; text: string; state: CheckRowState }[] = [
    { title: "신청하고 서류 보내기", text: receivedAt ? `${receivedAt}에 받았어요.` : "서류를 받았어요.", state: "done" },
    { title: "서류 확인", text: "영업일 1일 안에 알려 드려요.", state: "busy" },
    { title: "결제하기", text: "확인이 끝나면 내 메뉴판에서 바로 결제해요. 지금은 결제되지 않아요.", state: "wait" },
    { title: "메뉴판 완성", text: "결제하면 내 메뉴판에서 바로 편집할 수 있어요.", state: "wait" },
  ];
  return (
    <ol className="am-pa-steps">
      {steps.map((step, index) => (
        <li key={step.title} data-state={step.state} aria-current={step.state === "busy" ? "step" : undefined}>
          <i className="am-pa-mark" aria-hidden="true">{step.state === "done" ? <Check /> : index + 1}</i>
          <div className="am-pa-copy"><b>{step.title}</b><span>{step.text}</span></div>
        </li>
      ))}
    </ol>
  );
}

/** 서류를 보낸 직후 */
export function ApplicationSent() {
  return (
    <div className="am am-pa-sent">
      <span className="am-pa-sent-mark" aria-hidden="true"><Check /></span>
      <h1>서류를 받았어요</h1>
      <p>진행 상태는 내 메뉴판에서 언제든 볼 수 있어요.<br />이 창은 닫아도 괜찮아요.</p>
      <ApplicationSteps />
      <Link className={amButtonClass({ variant: "primary", size: "lg" })} href="/mypage?tab=menus">내 메뉴판에서 보기</Link>
    </div>
  );
}
