"use client";
import { useId, useState, useSyncExternalStore, useTransition } from "react";
import "@/components/renewal/ops-prepay.css";
import { amButtonClass, AmField, AmNotice } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmOpsCard, AmOpsChip, AmOpsSettingRow } from "@/components/renewal/AmOps";
import { useStepUp } from "@/components/renewal/AmStepUp";
import { AlertCircle, Check, Copy, Eye, EyeOff, Lock } from "@/app/components/ui/site-icon";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import { formatKoreanShortDateTime } from "@/lib/korean-date-time";
import { prepayStage, type PrepayActionResult, type PrepayEnvironment, type PrepayKeysInput, type PrepayProviderPage, type PrepayTestStart } from "@/lib/order-prepay-provider";

export type OrderPrepayActions = {
  save: (input: PrepayKeysInput) => Promise<PrepayActionResult>;
  disconnect: () => Promise<PrepayActionResult>;
  startTest: () => Promise<PrepayTestStart>;
};

type TossPaymentsGlobal = ((clientKey: string) => { payment: (options: { customerKey: string }) => { requestPayment: (request: Record<string, unknown>) => Promise<void> } }) & { ANONYMOUS: string };

const TEST_RESULTS: Record<string, { tone: "success" | "error" | "info"; text: string }> = {
  passed: { tone: "success", text: "테스트 결제를 통과했어요. 결제는 바로 취소했어요. 이제 실제 키를 넣을 수 있어요." },
  canceled: { tone: "info", text: "테스트 결제 창을 닫았어요. 다시 해 볼 수 있어요." },
  failed: { tone: "error", text: "테스트 결제를 마치지 못했어요. 키를 확인하고 다시 해 보세요." },
  mismatch: { tone: "error", text: "결제 정보가 맞지 않아 테스트를 멈췄어요. 다시 해 보세요." },
  expired: { tone: "error", text: "테스트 결제 시간이 지났어요. 다시 해 보세요." },
};

const noSubscribe = () => () => {};

function loadTossScript(): Promise<TossPaymentsGlobal> {
  const existing = (window as unknown as { TossPayments?: TossPaymentsGlobal }).TossPayments;
  if (existing) return Promise.resolve(existing);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://js.tosspayments.com/v2/standard";
    script.async = true;
    script.onload = () => {
      const loaded = (window as unknown as { TossPayments?: TossPaymentsGlobal }).TossPayments;
      if (loaded) resolve(loaded); else reject(new Error("TOSS_SDK"));
    };
    script.onerror = () => reject(new Error("TOSS_SDK"));
    document.head.appendChild(script);
  });
}

/**
 * 설정 › 온라인 결제 (사장님만, 시안 OpsPrepay 10 · 10-2 · 10-3 · 10-4). 사장님이 계약한 토스페이먼츠 키를 넣고,
 * 1,000원 테스트 결제(승인 후 바로 취소)를 통과하면 실제 키를 넣는다. 키 저장과 연결 끊기는 본인 확인을 거친다.
 * 손님 결제 버튼은 아직 없어서 손님 결제 방식은 잠겨 있다.
 */
export default function OrderPrepaySettings({ menuId, initial, actions, testResult }: {
  menuId: string;
  initial: PrepayProviderPage;
  actions?: OrderPrepayActions;
  testResult?: string;
}) {
  const prefix = useId();
  const stepUp = useStepUp();
  const [page, setPage] = useState(initial);
  const [feedback, setFeedback] = useState<PrepayActionResult>();
  const [notice, setNotice] = useState<{ text: string; event: number }>();
  const [busy, start] = useTransition();
  const [testing, setTesting] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  const live = page.available ? page.live : null;
  const test = page.available ? page.test : null;
  const stage = page.available ? prepayStage(page) : "none";
  const testPassed = Boolean(test?.testPassedAt);
  const [environment, setEnvironment] = useState<PrepayEnvironment>(testPassed && !live ? "live" : "test");
  const [clientKey, setClientKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");
  const result = testResult ? TEST_RESULTS[testResult] : undefined;

  if (!page.available) {
    return <section className="am-ops-prepay" aria-label="온라인 결제">
      <AmOpsCard flush title="온라인 결제"><div className="am-ops-srow-note">
        <AmNotice tone={page.reason === "load-failed" ? "warning" : "info"} role="status">
          {page.reason === "not-ready" ? "온라인 결제 연결을 준비하고 있어요. 열리면 여기서 결제 키를 넣을 수 있어요."
            : page.reason === "owner-only" ? "온라인 결제는 사장님이 연결해요."
              : "연결 정보를 불러오지 못했어요. 잠시 뒤 새로고침해 주세요."}
        </AmNotice>
      </div></AmOpsCard>
    </section>;
  }

  const disabled = !actions || busy || testing;
  const liveLocked = !testPassed;
  const fieldError = (field: PrepayActionResult["field"]) => feedback?.field === field ? feedback?.error : undefined;
  const rejected = feedback?.providerCode ? feedback : undefined;
  const plainError = feedback?.error && !feedback.field && !rejected ? feedback.error : undefined;
  const webhookUrl = (summary: { webhookToken: string } | null) => summary && origin ? `${origin}/api/pg/webhook/${summary.webhookToken}` : "";

  function apply(next: PrepayActionResult) {
    setFeedback(next.error ? next : undefined);
    if (next.page) setPage(next.page);
    if (next.notice) setNotice({ text: next.notice, event: Date.now() });
  }
  async function save() {
    if (!actions || disabled) return;
    if (!(await stepUp.ensure("결제 키 저장"))) return;
    start(async () => {
      const next = await actions.save({ environment, clientKey, secretKey, webhookSecret });
      apply(next);
      if (!next.error) { setClientKey(""); setSecretKey(""); setWebhookSecret(""); setShowSecret(false); }
    });
  }
  async function disconnect() {
    if (!actions || disabled) return;
    if (!(await stepUp.ensure("온라인 결제 연결 끊기"))) return;
    start(async () => {
      const next = await actions.disconnect();
      apply(next);
      if (!next.error) { setConfirmOff(false); setEnvironment("test"); }
    });
  }
  async function runTest() {
    if (!actions || disabled) return;
    setFeedback(undefined);
    setTesting(true);
    try {
      const started = await actions.startTest();
      if (started.error || !started.clientKey || !started.orderId) { setFeedback({ error: started.error ?? "테스트 결제를 시작하지 못했어요." }); return; }
      const TossPayments = await loadTossScript();
      const base = `${window.location.origin}/mypage/menus/${menuId}/orders/settings/pg-test`;
      await TossPayments(started.clientKey).payment({ customerKey: TossPayments.ANONYMOUS }).requestPayment({
        method: "CARD",
        amount: { currency: "KRW", value: started.amount },
        orderId: started.orderId,
        orderName: started.orderName,
        successUrl: base,
        failUrl: `${base}?result=fail`,
      });
    } catch {
      setFeedback({ error: "결제창을 열지 못했어요. 잠시 뒤 다시 해 보세요." });
    } finally {
      setTesting(false);
    }
  }
  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); setNotice({ text: "주소를 복사했어요.", event: Date.now() }); } catch { setNotice({ text: "복사하지 못했어요. 주소를 길게 눌러 복사해 주세요.", event: Date.now() }); }
  }

  const steps = [
    { label: "키 확인", done: stage !== "none", at: test?.verifiedAt },
    { label: "테스트 결제", done: testPassed || stage === "live", at: test?.testPassedAt },
    { label: "실제 키 연결", done: stage === "live", at: live?.verifiedAt },
    { label: "손님 결제 켜기", done: false, at: null },
  ];
  const current = steps.findIndex(step => !step.done);
  const stateChip = stage === "live" ? <AmOpsChip tone="success">사용 중</AmOpsChip> : stage === "test" ? <AmOpsChip tone="info">테스트 키 연결됨</AmOpsChip> : <AmOpsChip>연결 전</AmOpsChip>;

  const keyForm = <AmOpsCard flush title={stage === "none" ? "키 넣기" : stage === "live" ? "키 바꾸기" : testPassed ? "실제 키 넣기" : "키 넣기"}>
    <div className="am-ops-prepay-form">
      {rejected ? <p className="am-ops-prepay-band" role="alert"><AlertCircle aria-hidden="true" /><span>{rejected.error}</span></p> : null}
      <div className="am-ops-prepay-envrow">
        <div className="am-ops-chips" role="group" aria-label="키 종류">
          <button type="button" aria-pressed={environment === "test"} disabled={disabled} onClick={() => setEnvironment("test")}>테스트 키</button>
          <button type="button" aria-pressed={environment === "live"} disabled={disabled || liveLocked} onClick={() => setEnvironment("live")}>{liveLocked ? <Lock aria-hidden="true" /> : null}실제 키</button>
        </div>
        {liveLocked ? <span className="am-ops-prepay-hint">테스트 결제를 통과하면 실제 키를 넣을 수 있어요</span> : null}
      </div>
      {fieldError("environment") ? <p className="am-error" role="alert">{fieldError("environment")}</p> : null}
      <AmField htmlFor={`${prefix}-ck`} label="클라이언트 키" error={fieldError("clientKey")} errorId={`${prefix}-ck-error`}>
        <input id={`${prefix}-ck`} className="am-input" value={clientKey} onChange={event => setClientKey(event.target.value)} disabled={disabled} autoComplete="off" spellCheck={false}
          placeholder={environment === "test" ? "test_ck_로 시작" : "live_ck_로 시작"} aria-invalid={Boolean(fieldError("clientKey"))} aria-describedby={fieldError("clientKey") ? `${prefix}-ck-error` : undefined} />
      </AmField>
      <AmField htmlFor={`${prefix}-sk`} label="시크릿 키" error={fieldError("secretKey")} errorId={`${prefix}-sk-error`}>
        <div className="am-ops-prepay-secret">
          <input id={`${prefix}-sk`} className="am-input" type={showSecret ? "text" : "password"} value={secretKey} onChange={event => setSecretKey(event.target.value)} disabled={disabled} autoComplete="off" spellCheck={false}
            placeholder={environment === "test" ? "test_sk_로 시작" : "live_sk_로 시작"} aria-invalid={Boolean(fieldError("secretKey"))} aria-describedby={fieldError("secretKey") ? `${prefix}-sk-error` : undefined} />
          <button type="button" className={amButtonClass({ size: "icon" })} aria-label={showSecret ? "시크릿 키 가리기" : "시크릿 키 보기"} aria-pressed={showSecret} onClick={() => setShowSecret(value => !value)}>{showSecret ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
        </div>
      </AmField>
      <AmField htmlFor={`${prefix}-wk`} label="웹훅 보안 키 · 선택">
        <input id={`${prefix}-wk`} className="am-input" type="password" value={webhookSecret} onChange={event => setWebhookSecret(event.target.value)} disabled={disabled} autoComplete="off" spellCheck={false} placeholder="개발자센터 › 웹훅에서 받은 보안 키" />
      </AmField>
      <div className="am-ops-prepay-foot">
        <span>저장하면 키는 암호화돼요. 화면에는 끝 4자리만 보여요.</span>
        <button type="button" className={amButtonClass({ variant: "primary" })} disabled={disabled || !clientKey.trim() || !secretKey.trim() || (environment === "live" && liveLocked)} aria-busy={busy} onClick={save}>{busy ? "확인 중" : "연결 확인하고 저장"}</button>
      </div>
    </div>
  </AmOpsCard>;

  return <section className="am-ops-prepay" aria-label="온라인 결제">
    <ActionFeedbackToast message={notice?.text} eventKey={notice?.event} />
    {stepUp.dialog}
    <div className="am-ops-prepay-main">
      {result ? <AmNotice tone={result.tone} role="status">{result.text}</AmNotice> : null}
      {plainError ? <AmNotice tone="error" role="alert">{plainError}</AmNotice> : null}
      {stage === "none" ? <AmOpsCard flush title="결제 회사" meta={stateChip}>
        <div className="am-ops-prepay-pg" role="radiogroup" aria-label="결제 회사">
          <label className="am-ops-prepay-pgopt" data-on="true"><input type="radio" name={`${prefix}-pg`} defaultChecked /><span><b>토스페이먼츠</b><small>토스페이먼츠와 계약한 매장. 카드 · 간편결제 · 계좌이체</small></span></label>
          <label className="am-ops-prepay-pgopt" data-disabled="true"><input type="radio" name={`${prefix}-pg`} disabled /><span><b>다른 결제 회사 <AmOpsChip>준비 중</AmOpsChip></b><small>KG이니시스 · NICE · KCP 등은 포트원으로 연결해요</small></span></label>
        </div>
      </AmOpsCard> : <AmOpsCard flush title="연결 단계" meta={stateChip}>
        <ol className="am-ops-prepay-steps">
          {steps.map((step, index) => <li key={step.label} data-state={step.done ? "done" : index === current ? "now" : "later"} aria-current={index === current ? "step" : undefined}>
            <i aria-hidden="true">{step.done ? <Check /> : index + 1}</i><b>{step.label}</b>
            <span>{step.done ? (step.at ? `${formatKoreanShortDateTime(step.at)} 완료` : "완료") : index === current ? "지금 할 일" : "다음에"}</span>
          </li>)}
        </ol>
      </AmOpsCard>}
      {stage === "test" ? <AmOpsCard flush title="테스트 결제" meta={testPassed ? <AmOpsChip tone="success">통과</AmOpsChip> : undefined}>
        <AmOpsSettingRow label="1,000원 테스트 결제 해 보기" description="토스페이먼츠 결제창이 열려요. 테스트 키라 실제로 돈이 나가지 않고, 결제하면 바로 취소까지 해요.">
          <button type="button" className={amButtonClass({ variant: testPassed ? "outline" : "primary" })} disabled={disabled} aria-busy={testing} onClick={runTest}>{testing ? "여는 중" : testPassed ? "다시 해 보기" : "테스트 결제 해 보기"}</button>
        </AmOpsSettingRow>
      </AmOpsCard> : null}
      {stage === "live" && live ? <AmOpsCard flush title="연결 정보" meta={stateChip}>
        <AmOpsSettingRow label="토스페이먼츠 · 실제 키" description={`${live.clientKeyMasked} · sk ••••${live.secretLast4}${live.verifiedAt ? ` · ${formatKoreanShortDateTime(live.verifiedAt)} 연결` : ""}`}><span /></AmOpsSettingRow>
        <AmOpsSettingRow label="결제 취소" description="조리 전 주문만, 전체 금액을 취소해요. 돈은 토스페이먼츠가 손님 카드로 돌려줘요."><span /></AmOpsSettingRow>
        <AmOpsSettingRow label="연결 끊기" description="끊으면 손님은 나중에 결제로 주문해요. 지난 결제 기록은 남아요.">
          <button type="button" className={amButtonClass({ variant: "danger", size: "sm" })} disabled={disabled} onClick={() => setConfirmOff(true)}>연결 끊기</button>
        </AmOpsSettingRow>
      </AmOpsCard> : null}
      {stage === "live" ? <details className="am-ops-fold"><summary><b>키 바꾸기</b><span>새 키를 넣으면 지금 키를 바꿔요</span></summary><div className="am-ops-fold-body">{keyForm}</div></details> : keyForm}
      {stage !== "none" ? <AmOpsCard flush title="웹훅 주소" meta={<AmOpsChip>손님 결제와 함께 열려요</AmOpsChip>}>
        <AmOpsSettingRow label={<span className="am-ops-prepay-url">{webhookUrl(live ?? test)}</span>} description="토스페이먼츠 개발자센터 › 웹훅 › 웹훅 등록에 넣고 ‘결제 상태 변경’을 고르세요. 손님이 결제 중 창을 닫아도 주문을 놓치지 않게 해 줘요.">
          <button type="button" className={amButtonClass({ size: "sm" })} disabled={!origin} onClick={() => copy(webhookUrl(live ?? test))}><Copy aria-hidden="true" />주소 복사</button>
        </AmOpsSettingRow>
      </AmOpsCard> : null}
      <AmOpsCard flush title="손님 결제 방식" meta={<AmOpsChip><Lock aria-hidden="true" />손님 결제 버튼 준비 중</AmOpsChip>}>
        <AmOpsSettingRow label="QR 메뉴에서 주문할 때" description="실제 키를 연결하고 손님 결제 버튼이 열리면 고를 수 있어요. 지금은 나중에 결제예요.">
          <div className="am-ops-chips" role="group" aria-label="손님 결제 방식">
            <button type="button" aria-pressed="true" disabled>나중에 결제</button>
            <button type="button" aria-pressed="false" disabled>먼저 결제</button>
            <button type="button" aria-pressed="false" disabled>손님이 고르기</button>
          </div>
        </AmOpsSettingRow>
      </AmOpsCard>
      {stage === "test" && actions ? <div className="am-ops-prepay-off"><button type="button" className="am-ops-prepay-link" disabled={disabled} onClick={() => setConfirmOff(true)}>테스트 연결 끊기</button></div> : null}
    </div>
    <aside className="am-ops-prepay-aside">
      {stage !== "none" ? <AmOpsCard flush title="지금 연결">
        <dl className="am-ops-summary">
          <div><dt>결제 회사</dt><dd>토스페이먼츠</dd></div>
          <div><dt>키</dt><dd>{(live ?? test) ? `${live ? "실제" : "테스트"} · sk ••••${(live ?? test)!.secretLast4}` : "-"}</dd></div>
          <div><dt>확인한 시각</dt><dd>{(live ?? test)?.verifiedAt ? formatKoreanShortDateTime((live ?? test)!.verifiedAt!) : "-"}</dd></div>
        </dl>
      </AmOpsCard> : null}
      <AmOpsCard flush title="키는 어디서 찾나요?">
        <div className="am-ops-prepay-help">
          <ol><li>토스페이먼츠 <b>개발자센터</b>에 로그인</li><li><b>API 키</b> 메뉴에서 <b>API 개별 연동 키</b>를 열어요</li><li>클라이언트 키(ck)와 시크릿 키(sk)를 복사해 넣어요</li></ol>
          <p className="am-ops-prepay-warn">결제위젯 키(gck · gsk)는 쓸 수 없어요</p>
        </div>
      </AmOpsCard>
      <AmOpsCard flush title="알아 두세요">
        <ul className="am-ops-prepay-help"><li>결제한 돈은 토스페이먼츠가 <b>매장 계좌</b>로 정산해요</li><li>수수료와 정산일은 매장과 토스페이먼츠의 계약대로예요</li><li>아티메뉴는 결제를 확인하고 주문을 만드는 일만 해요</li></ul>
      </AmOpsCard>
    </aside>
    <AmDialog open={confirmOff} onOpenChange={setConfirmOff} title="온라인 결제 연결을 끊을까요?" size="sm" surface="ops" busy={busy}
      footer={<><button type="button" className={amButtonClass()} disabled={busy} onClick={() => setConfirmOff(false)}>돌아가기</button><button type="button" className={amButtonClass({ variant: "danger-fill" })} disabled={busy} aria-busy={busy} onClick={disconnect}>{busy ? "끊는 중" : "연결 끊기"}</button></>}>
      <ul className="am-ops-prepay-help"><li>손님은 지금부터 <b>나중에 결제</b>로 주문해요</li><li>저장한 키는 지워져요. 다시 쓰려면 키를 새로 넣어요</li><li>지난 결제와 취소 기록은 남아요</li></ul>
    </AmDialog>
  </section>;
}
