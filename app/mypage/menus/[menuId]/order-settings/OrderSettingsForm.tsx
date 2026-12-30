"use client";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { useActionState, useEffect, useId, useState, useTransition, type ReactNode } from "react";
import { AmNotice } from "@/components/renewal";
import { StCard, StRow, StSummary } from "@/components/renewal/AmSt";
import MenuEditorActionBar from "@/components/mypage/menu-editor/MenuEditorActionBar";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { operationFeatureBlockedReason } from "@/lib/operation-feature-toggle-state";
import { EDITOR_SAVED_EVENT } from "@/lib/menu-editor-events";
import type { MenuOrderFulfillment, MenuOrderSettings, MenuOrderSettingsSection } from "@/lib/menu-order-settings";
import { STORE_TYPE_OPTIONS, storeTypeOption, type MenuStoreType } from "@/lib/store-type";
import { updateOperationFeature, type OperationFeatureUpdateResult } from "@/app/mypage/operations/actions";
import { updateOrderSettings, type OrderSettingsState } from "./actions";

type Checkout = NonNullable<MenuOrderSettings["customerCheckout"]>;
type Phone = NonNullable<MenuOrderSettings["customerPhone"]>;
const CHECKOUT_OPTIONS: Array<[Checkout, string, string?]> = [["off", "받지 않음"], ["postpay", "후결제만"], ["prepay", "선결제만"], ["both", "선결제 / 후결제"]];
const checkoutOptions = (prepayReady: boolean) => prepayReady ? CHECKOUT_OPTIONS : CHECKOUT_OPTIONS.map(([value, name]): [Checkout, string, string?] => value === "prepay" ? [value, name, "준비 중"] : [value, name]);
const PHONE_OPTIONS: Array<[Phone, string]> = [["required", "필수"], ["optional", "선택"], ["hidden", "받지 않음"]];
const FULFILLMENT_OPTIONS: Array<{ value: MenuOrderFulfillment; label: string; description: string; flow: string }> = [
  { value: "serving", label: "직원이 가져다줘요", description: "조리가 끝나면 직원이 자리로 가져가요.", flow: "접수하기 → 조리 → 서빙 완료" },
  { value: "pickup", label: "손님이 가지러 와요", description: "조리가 끝나면 손님을 불러요. 번호를 남긴 손님은 알림톡, 아니면 대기판에 번호가 떠요.", flow: "접수하기 → 조리 → 픽업 요청 → 픽업 완료" },
];
const REMINDER_OPTIONS: Array<["0" | "3" | "5", string]> = [["0", "끔"], ["3", "3분"], ["5", "5분"]];
const label = <T extends string>(options: Array<[T, string, string?]>, value: T) => {
  const option = options.find(([key]) => key === value);
  return option ? [option[1], option[2]].filter(Boolean).join(" · ") : value;
};

/** Segmented choice that submits like the old select (a hidden input with the same name). */
function Segment<T extends string>({ name, value, options, onChange, labelledBy, disabled }: {
  name: string; value: T; options: Array<[T, string, string?]>; onChange: (value: T) => void; labelledBy: string; disabled?: boolean;
}) {
  // data-cols: phones lay the chips out as an even grid (four → 2 × 2) on their own row.
  return <div className="am-st-chips" role="group" aria-labelledby={labelledBy} data-cols={options.length > 3 ? 2 : options.length}>
    <input type="hidden" name={name} value={value} />
    {options.map(([key, text, hint]) => <button key={key} type="button" aria-pressed={value === key} disabled={disabled} data-soon={hint ? "" : undefined} onClick={() => onChange(key)}>
      {text}{hint ? <small> · {hint}</small> : null}
    </button>)}
  </div>;
}

function SettingSwitch({ id, name, checked, onCheckedChange, disabled, describedBy, busy }: {
  id: string; name?: string; checked: boolean; onCheckedChange: (checked: boolean) => void; disabled?: boolean; describedBy?: string; busy?: boolean;
}) {
  return <SwitchPrimitive.Root id={id} name={name} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled}
    aria-describedby={describedBy} aria-busy={busy || undefined} className="am-switch"><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root>;
}

/**
 * 주문·호출 설정, store-operations renewal B (frame 03): cards of name·description / control rows, the saved values
 * on the right (orders), one save bar at the bottom. Same form fields, validation and save action as before.
 */
export default function OrderSettingsForm({
  menuId,
  settings,
  runtime,
  section,
  activeTablesReady,
  receivingReady = true,
  published,
  prepayReady = false,
  extra,
}: {
  prepayReady?: boolean;
  /** Shown after the order cards (주문 tab): the 조리 담당 switches. */
  extra?: ReactNode;
  menuId: string;
  settings: MenuOrderSettings;
  section: MenuOrderSettingsSection;
  activeTablesReady: boolean | null;
  receivingReady?: boolean | null;
  published: boolean;
  runtime: {calls:boolean;orders:boolean};
}) {
  const formId = useId(), ids = useId();
  const featureKey = section === "orders" ? "orderEnabled" : "callEnabled";
  const savedCheckout: Checkout = settings.customerCheckout ?? (settings.mobilePrepayVisible ? "both" : "postpay");
  const savedPhone: Phone = settings.customerPhone ?? "required";
  // The same switch as the top bar's (2026-12-31): it always shows the saved value and saves at once, so it is not part of this form.
  const savedFeature = settings[featureKey];
  const [featurePending, startFeature] = useTransition();
  const [nextFeature, setNextFeature] = useState(savedFeature);
  const [featureResult, setFeatureResult] = useState<OperationFeatureUpdateResult | null>(null);
  const featureEnabled = featurePending ? nextFeature : savedFeature;
  const changeFeature = (enabled: boolean) => {
    setNextFeature(enabled);
    startFeature(async () => {
      try {
        setFeatureResult(await updateOperationFeature({ menuId, feature: section, enabled, expectedEnabled: savedFeature }));
      } catch {
        setFeatureResult({ status: "error", message: "저장하지 못했어요. 연결을 확인하고 다시 시도해 주세요." });
      }
    });
  };
  const [customerCheckout, setCustomerCheckout] = useState<Checkout>(savedCheckout);
  const [customerPhone, setCustomerPhone] = useState<Phone>(savedPhone);
  const savedTerminalPhone: Phone = settings.terminalPhone ?? "hidden";
  const [terminalPhone, setTerminalPhone] = useState<Phone>(savedTerminalPhone);
  const savedReminder = String(settings.acceptReminderMinutes ?? 0) as "0" | "3" | "5";
  const [autoAccept, setAutoAccept] = useState(settings.autoAccept !== false);
  const [acceptReminder, setAcceptReminder] = useState(savedReminder);
  const savedFulfillment: MenuOrderFulfillment = settings.fulfillment ?? "serving";
  const [fulfillment, setFulfillment] = useState(savedFulfillment);
  const [storeType, setStoreType] = useState<MenuStoreType | undefined>(settings.storeType);
  const [state, action, pending] = useActionState(updateOrderSettings, { status: "idle", message: "" } as OrderSettingsState);
  // After a save the page reads the saved values again (2026-12-18, user: 저장했다는데 화면은 새로고침해야 바뀜).
  const router = useRouter();
  useEffect(() => { if (state.status === "success") { window.dispatchEvent(new Event(EDITOR_SAVED_EVENT)); router.refresh(); } }, [state, router]);
  const reset = () => {
    setCustomerCheckout(savedCheckout);
    setCustomerPhone(savedPhone); setTerminalPhone(savedTerminalPhone);
    setAutoAccept(settings.autoAccept !== false); setAcceptReminder(savedReminder);
    setFulfillment(savedFulfillment); setStoreType(settings.storeType);
  };
  const featureLabel = section === "orders" ? "주문" : "호출";
  const canTurnOn = published && activeTablesReady === true && receivingReady === true;
  const blockedId = `${ids}-blocked`;
  // The cause, then what fixes it, with a link to where (2026-12-14, user: "원인과 이렇게 고쳐야 쓸 수 있어").
  const blocked = operationFeatureBlockedReason({ feature: section, published, activeTablesReady, receivingReady, canEnable: runtime[section] || featureEnabled });
  const blockedLink = blocked?.link === "publish" ? { href: `/mypage/menus/${menuId}/edit?tab=publish`, label: "공개 설정으로 가기" }
    : blocked?.link === "tables" ? { href: `/mypage/menus/${menuId}/tables`, label: "테이블 배치로 가기" } : null;
  // 주문 and 결제 are two tabs of this one form (2026-12-17); each part has its own 지금 적용 중.
  const summary = section === "orders" ? <div className="am-st-aside">
    <div data-part="order" className="am-st-part"><StSummary rows={[
      ["주문 받기", canTurnOn && settings.orderEnabled ? "켜짐" : "꺼짐"],
      ["매장 유형", settings.storeType ? storeTypeOption(settings.storeType).short : "고르지 않음"],
      ["음식 전달", savedFulfillment === "pickup" ? "픽업" : "서빙"],
      ["자동 접수", settings.autoAccept !== false ? "켜짐" : "꺼짐"],
      ...(settings.autoAccept !== false ? [] : [["다시 알리기", label(REMINDER_OPTIONS, savedReminder)] as [string, string]]),
      ["휴대폰 번호", label(PHONE_OPTIONS, savedPhone)],
      ["태블릿 번호", label(PHONE_OPTIONS, savedTerminalPhone)],
    ]} /></div>
    <div data-part="pay" className="am-st-part"><StSummary rows={[
      ["손님 휴대폰", label(CHECKOUT_OPTIONS, savedCheckout)],
      ["태블릿 · 키오스크", "후결제"],
    ]} /></div>
  </div> : null;

  return (
    <form id={formId} action={action} className="am-st-settings" data-summary={Boolean(summary)}>
      <input type="hidden" name="menuId" value={menuId} />
      <input type="hidden" name="section" value={section} />
      <div className="am-st-settings-cards">
        {/* Saved / failed as a toast at the bottom like the other store-operations screens, so the cards never move. */}
        <ActionFeedbackToast message={state.status === "idle" ? undefined : state.message} tone={state.status === "error" ? "error" : "success"} eventKey={state} />
        <ActionFeedbackToast message={featureResult?.status === "error" ? featureResult.message : undefined} tone="error" eventKey={featureResult} />
        <div data-part="order" className="am-st-part">
        <StCard title={`${featureLabel} 받기`} flush>
          <StRow htmlFor={`${ids}-feature`} label="매장 전체"
            description={section === "orders" ? "위쪽 막대의 '주문 받기'와 같은 스위치예요. 누르면 바로 저장돼요. 끄면 모든 테이블에서 주문이 멈춰요." : "위쪽 막대의 '호출 받기'와 같은 스위치예요. 누르면 바로 저장돼요. 끄면 모든 테이블에서 호출이 멈춰요."}>
            <SettingSwitch id={`${ids}-feature`} checked={canTurnOn && featureEnabled} onCheckedChange={changeFeature} busy={featurePending}
              disabled={pending || featurePending || !canTurnOn || (!runtime[section] && !featureEnabled)} describedBy={blocked ? blockedId : undefined} />
          </StRow>
          {blocked ? <div id={blockedId} className="am-st-srow-note"><AmNotice tone="warning">{blocked.text}{blockedLink ? <> <Link href={blockedLink.href} className="am-link">{blockedLink.label}</Link></> : null}</AmNotice></div> : null}
        </StCard>
        </div>
        {section === "orders" ? <>
          <div data-part="order" className="am-st-part">
          {/* 매장 유형 (2026-12-18, canvas StoreTypeE 05): a title and one short line each; the rest in the help. */}
          <StCard title="우리 매장 손님은 주로" help={<InfoTooltip label="우리 매장 손님은 주로 도움말">
            카운터가 처음 열리는 모습이 바뀌어요. 카운터 매장은 주문 번호 목록으로, 나머지는 테이블 배치도로 열려요. 어떤 유형이든 모든 주문 방식은 그대로 쓸 수 있어요.
          </InfoTooltip>}>
            <input type="hidden" name="storeTypePresent" value="1" />
            <div className="am-st-opt2" data-cols="3" role="radiogroup" aria-label="우리 매장 손님은 주로">
              {STORE_TYPE_OPTIONS.map(option => <label key={option.value} data-on={storeType === option.value ? "" : undefined}>
                <input type="radio" name="storeType" value={option.value} checked={storeType === option.value} disabled={pending} onChange={() => setStoreType(option.value)} />
                <span><b>{option.label}</b><span>{option.description}</span></span>
              </label>)}
            </div>
          </StCard>
          <StCard title="음식 전달 방식">
            <input type="hidden" name="fulfillmentPresent" value="1" />
            <div className="am-st-opt2" role="radiogroup" aria-label="음식 전달 방식">
              {FULFILLMENT_OPTIONS.map(option => <label key={option.value} data-on={fulfillment === option.value ? "" : undefined}>
                <input type="radio" name="fulfillment" value={option.value} checked={fulfillment === option.value} disabled={pending} onChange={() => setFulfillment(option.value)} />
                <span><b>{option.label}</b><span>{option.description}</span><span className="am-st-opt2-flow">{option.flow}</span></span>
              </label>)}
            </div>
          </StCard>
          <StCard title="주문 접수" flush>
            <input type="hidden" name="acceptSettingsPresent" value="1" />
            <StRow htmlFor={`${ids}-accept`} label="자동 접수"
              description="켜면 ‘접수하기’를 누르지 않아도 손님 주문이 바로 주방 ‘조리 전’으로 넘어가요.">
              <SettingSwitch id={`${ids}-accept`} name="autoAccept" checked={autoAccept} onCheckedChange={setAutoAccept} disabled={pending} />
            </StRow>
            <StRow label={<span id={`${ids}-reminder`}>접수 안 된 주문 다시 알리기</span>}
              description={autoAccept ? "자동 접수를 끄면 고를 수 있어요" : "접수하지 않은 주문이 있으면 알림음을 다시 울려요"}>
              <Segment name="acceptReminderMinutes" value={acceptReminder} options={REMINDER_OPTIONS} onChange={setAcceptReminder} labelledBy={`${ids}-reminder`} disabled={pending || autoAccept} />
            </StRow>
          </StCard>
          </div>
          {/* 기기별로 묶음 (2026-12-14), 결제 탭으로 (2026-12-17, user: 결제 방식은 결제에서). */}
          <div data-part="pay" className="am-st-part">
          <StCard title="결제 방식" flush help={<span className="am-st-help"><InfoTooltip label="결제 방식 안내">
            <p>모든 테이블에 함께 적용돼요. 테이블마다 휴대폰 · 태블릿 주문을 받을지는 테이블 배치에서 따로 켜요.</p>
            <p>손님 휴대폰: 주문 권한 1시간 · 만료 5분 전 연장 안내 · 완전 만료 후 QR 재스캔 · 같은 브라우저의 내역 확인 24시간</p>
            <p>태블릿·키오스크: 장바구니가 있는 상태로 2분간 쓰지 않으면 주문하지 않은 상품을 비워요. 30초 전에 안내해요.</p>
          </InfoTooltip></span>}>
            <input type="hidden" name="terminalOrderEnabled" value="on" />
            <StRow label={<span id={`${ids}-checkout`}>손님 휴대폰 (QR)</span>} description="손님이 돈 내는 방법을 골라요">
              <Segment name="customerCheckout" value={customerCheckout} options={checkoutOptions(prepayReady)} onChange={setCustomerCheckout} labelledBy={`${ids}-checkout`} disabled={pending} />
            </StRow>
            {(customerCheckout === "prepay" || customerCheckout === "both") && !prepayReady ? <div className="am-st-srow-note"><AmNotice tone="warning" role="status">아래 &lsquo;연결 단계&rsquo;에서 토스 키를 연결해야(사장님) 손님이 휴대폰으로 결제할 수 있어요. {customerCheckout === "prepay" ? "그 전에는 손님 휴대폰으로 주문을 받을 수 없어요." : "그 전에는 매장에서 결제만 보여요."}</AmNotice></div> : null}
            <StRow label="매장 태블릿·키오스크" description="여러 손님이 함께 쓰는 기기라 나중에 결제만 돼요">
              <span className="am-st-srow-value">후결제</span>
            </StRow>
          </StCard>
          </div>
          <div data-part="order" className="am-st-part">
          <StCard title="손님 휴대폰 번호" flush>
            <StRow label={<span id={`${ids}-phone`}>손님 휴대폰 (QR)</span>} description="이전에 쓴 번호를 미리 넣어 줘요">
              <Segment name="customerPhone" value={customerPhone} options={PHONE_OPTIONS} onChange={setCustomerPhone} labelledBy={`${ids}-phone`} disabled={pending} />
            </StRow>
            <StRow label={<span id={`${ids}-tphone`}>매장 태블릿·키오스크</span>} description="앞 손님 번호는 남기지 않고 주문마다 지워요">
              <Segment name="terminalPhone" value={terminalPhone} options={PHONE_OPTIONS} onChange={setTerminalPhone} labelledBy={`${ids}-tphone`} disabled={pending} />
            </StRow>
            <div className="am-st-srow-note"><AmNotice tone={fulfillment === "pickup" ? "warning" : "info"}>
              조리 완료 알림톡은 번호를 남긴 손님에게만 가요.{fulfillment === "pickup" ? " 키오스크에서 손님 번호를 받으면, 음식이 나왔을 때 알림톡으로 가지러 오라고 알릴 수 있어요." : null}
            </AmNotice></div>
          </StCard>
          {extra}
          </div>
        </> : null}
      </div>
      {summary}
      <MenuEditorActionBar appearance="renewal" surface="settings" countChanges formId={formId} pending={pending} cancelLabel="수정 취소" cancelDescription="저장하지 않은 수정만 버리고 마지막 저장 상태로 돌아가요." onCancel={reset}>
        <button type="submit" form={formId} className="am-btn am-btn-primary" data-editor-save-action disabled={pending}>{pending ? "저장 중…" : "저장"}</button>
      </MenuEditorActionBar>
    </form>
  );
}
