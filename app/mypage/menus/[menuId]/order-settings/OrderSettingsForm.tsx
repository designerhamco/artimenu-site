"use client";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { useActionState, useEffect, useId, useState } from "react";
import { AmNotice } from "@/components/renewal";
import { AmOpsCard, AmOpsSettingRow, AmOpsSummary } from "@/components/renewal/AmOps";
import MenuEditorActionBar from "@/components/mypage/menu-editor/MenuEditorActionBar";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { EDITOR_SAVED_EVENT } from "@/lib/menu-editor-events";
import type { MenuOrderFulfillment, MenuOrderSettings, MenuOrderSettingsSection } from "@/lib/menu-order-settings";
import { updateOrderSettings, type OrderSettingsState } from "./actions";

type Checkout = NonNullable<MenuOrderSettings["customerCheckout"]>;
type Phone = NonNullable<MenuOrderSettings["customerPhone"]>;
const CHECKOUT_OPTIONS: Array<[Checkout, string, string?]> = [["off", "받지 않음"], ["postpay", "후결제만"], ["prepay", "선결제만", "준비 중"], ["both", "선결제 / 후결제"]];
const PHONE_OPTIONS: Array<[Phone, string]> = [["required", "필수"], ["optional", "선택"], ["hidden", "숨김"]];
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
  return <div className="am-ops-chips" role="group" aria-labelledby={labelledBy} data-cols={options.length > 3 ? 2 : options.length}>
    <input type="hidden" name={name} value={value} />
    {options.map(([key, text, hint]) => <button key={key} type="button" aria-pressed={value === key} disabled={disabled} data-soon={hint ? "" : undefined} onClick={() => onChange(key)}>
      {text}{hint ? <small> · {hint}</small> : null}
    </button>)}
  </div>;
}

function SettingSwitch({ id, name, checked, onCheckedChange, disabled, describedBy }: {
  id: string; name: string; checked: boolean; onCheckedChange: (checked: boolean) => void; disabled?: boolean; describedBy?: string;
}) {
  return <SwitchPrimitive.Root id={id} name={name} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled}
    aria-describedby={describedBy} className="am-switch"><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root>;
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
  published,
}: {
  menuId: string;
  settings: MenuOrderSettings;
  section: MenuOrderSettingsSection;
  activeTablesReady: boolean | null;
  published: boolean;
  runtime: {calls:boolean;orders:boolean};
}) {
  const formId = useId(), ids = useId();
  const featureKey = section === "orders" ? "orderEnabled" : "callEnabled";
  const savedCheckout: Checkout = settings.customerCheckout ?? (settings.mobilePrepayVisible ? "both" : "postpay");
  const savedPhone: Phone = settings.customerPhone ?? "required";
  const [featureEnabled, setFeatureEnabled] = useState(published && settings[featureKey]);
  const [customerCheckout, setCustomerCheckout] = useState<Checkout>(savedCheckout);
  const [customerPhone, setCustomerPhone] = useState<Phone>(savedPhone);
  const [terminalOrderEnabled, setTerminalOrderEnabled] = useState(settings.terminalOrderEnabled !== false);
  const savedReminder = String(settings.acceptReminderMinutes ?? 0) as "0" | "3" | "5";
  const [autoAccept, setAutoAccept] = useState(settings.autoAccept !== false);
  const [acceptReminder, setAcceptReminder] = useState(savedReminder);
  const savedFulfillment: MenuOrderFulfillment = settings.fulfillment ?? "serving";
  const [fulfillment, setFulfillment] = useState(savedFulfillment);
  const [state, action, pending] = useActionState(updateOrderSettings, { status: "idle", message: "" } as OrderSettingsState);
  useEffect(() => { if (state.status === "success") window.dispatchEvent(new Event(EDITOR_SAVED_EVENT)); }, [state]);
  const reset = () => {
    setFeatureEnabled(published && settings[featureKey]); setCustomerCheckout(savedCheckout);
    setCustomerPhone(savedPhone); setTerminalOrderEnabled(settings.terminalOrderEnabled !== false);
    setAutoAccept(settings.autoAccept !== false); setAcceptReminder(savedReminder);
    setFulfillment(savedFulfillment);
  };
  const featureLabel = section === "orders" ? "주문" : "호출";
  const canTurnOn = published && activeTablesReady === true;
  const blockedId = `${ids}-blocked`;
  const blocked = !published ? "메뉴판이 비공개라 주문·호출은 꺼져 있어요. 메뉴판을 공개한 뒤 켜 주세요."
    : activeTablesReady === null ? "테이블·키오스크 상태를 확인한 뒤 켤 수 있어요. 이미 켜진 기능은 끌 수 있어요."
      : activeTablesReady === false ? "사용 중인 테이블·키오스크를 준비한 뒤 켤 수 있어요. 이미 켜진 기능은 끌 수 있어요."
        : !runtime[section] && !featureEnabled ? "기능 연결이 끝나면 켤 수 있어요." : null;
  const summary = section === "orders" ? <AmOpsSummary rows={[
    ["주문", canTurnOn && settings.orderEnabled ? "켜짐" : "꺼짐"],
    ["결제 방식", label(CHECKOUT_OPTIONS, savedCheckout)],
    ["휴대폰 번호", label(PHONE_OPTIONS, savedPhone)],
    ["공용 단말 후결제", settings.terminalOrderEnabled !== false ? "켜짐" : "꺼짐"],
    ["음식 전달", savedFulfillment === "pickup" ? "픽업" : "서빙"],
    ["자동 접수", settings.autoAccept !== false ? "켜짐" : "꺼짐"],
  ]} /> : null;

  return (
    <form id={formId} action={action} className="am-ops-settings" data-summary={Boolean(summary)}>
      <input type="hidden" name="menuId" value={menuId} />
      <input type="hidden" name="section" value={section} />
      <div className="am-ops-settings-cards">
        {state.status === "error" ? <AmNotice tone="error" role="alert">{state.message}</AmNotice> : null}
        {state.status === "success" ? <AmNotice tone="success" role="status">{state.message}</AmNotice> : null}
        <AmOpsCard title={`전체 ${featureLabel}`} flush>
          <AmOpsSettingRow htmlFor={`${ids}-feature`} label={`전체 ${featureLabel} 사용`}
            description={section === "orders" ? "모든 테이블·키오스크의 주문을 함께 켜거나 꺼요. 기기별 허용은 테이블·키오스크에서 따로 켜요." : "모든 테이블·키오스크의 호출을 함께 켜거나 꺼요. 기기별 허용은 아래에서 따로 켜요."}>
            <SettingSwitch id={`${ids}-feature`} name={featureKey} checked={canTurnOn && featureEnabled} onCheckedChange={setFeatureEnabled}
              disabled={pending || !canTurnOn || (!runtime[section] && !featureEnabled)} describedBy={blocked ? blockedId : undefined} />
          </AmOpsSettingRow>
          {blocked ? <div id={blockedId} className="am-ops-srow-note"><AmNotice tone="info">{blocked}</AmNotice></div> : null}
        </AmOpsCard>
        {section === "orders" ? <>
          <AmOpsCard title="음식 전달 방식" meta="매장 전체에 하나만 정해요">
            <input type="hidden" name="fulfillmentPresent" value="1" />
            <div className="am-ops-opt2" role="radiogroup" aria-label="음식 전달 방식">
              {FULFILLMENT_OPTIONS.map(option => <label key={option.value} data-on={fulfillment === option.value ? "" : undefined}>
                <input type="radio" name="fulfillment" value={option.value} checked={fulfillment === option.value} disabled={pending} onChange={() => setFulfillment(option.value)} />
                <span><b>{option.label}</b><span>{option.description}</span><span className="am-ops-opt2-flow">{option.flow}</span></span>
              </label>)}
            </div>
          </AmOpsCard>
          <AmOpsCard title="주문 접수" flush>
            <input type="hidden" name="acceptSettingsPresent" value="1" />
            <AmOpsSettingRow htmlFor={`${ids}-accept`} label="자동 접수"
              description="켜면 손님 주문이 바로 주방 ‘조리 전’에 들어가요. 끄면 카운터에서 접수한 주문만 주방에 보여요.">
              <SettingSwitch id={`${ids}-accept`} name="autoAccept" checked={autoAccept} onCheckedChange={setAutoAccept} disabled={pending} />
            </AmOpsSettingRow>
            <AmOpsSettingRow label={<span id={`${ids}-reminder`}>접수 안 된 주문 다시 알리기</span>}
              description={autoAccept ? "자동 접수를 끄면 고를 수 있어요" : "접수하지 않은 주문이 있으면 이 기기에서 알림음을 다시 울려요"}>
              <Segment name="acceptReminderMinutes" value={acceptReminder} options={REMINDER_OPTIONS} onChange={setAcceptReminder} labelledBy={`${ids}-reminder`} disabled={pending || autoAccept} />
            </AmOpsSettingRow>
          </AmOpsCard>
          <AmOpsCard title="손님 휴대폰 · QR" flush help={<span className="am-ops-help"><InfoTooltip label="손님 휴대폰·QR 주문 안내">
            <p>모든 테이블의 손님 휴대폰·QR 주문에 적용돼요. 화면 크기와 회전에 따라 결제 방식이 바뀌지 않아요.</p>
            <p>주문 권한 1시간 · 만료 5분 전 연장 안내 · 완전 만료 후 QR 재스캔 · 같은 브라우저의 내역 확인 24시간</p>
          </InfoTooltip></span>}>
            <AmOpsSettingRow label={<span id={`${ids}-checkout`}>결제 방식</span>} description="화면 크기·회전과 관계없이 같아요">
              <Segment name="customerCheckout" value={customerCheckout} options={CHECKOUT_OPTIONS} onChange={setCustomerCheckout} labelledBy={`${ids}-checkout`} disabled={pending} />
            </AmOpsSettingRow>
            {customerCheckout === "prepay" ? <div className="am-ops-srow-note"><AmNotice tone="warning" role="status">실제 선결제는 아직 준비 중이에요. 선결제만 고르면 손님 휴대폰으로는 주문을 받을 수 없어요. 공용 단말 설정은 따로 적용돼요.</AmNotice></div> : null}
            <AmOpsSettingRow label={<span id={`${ids}-phone`}>휴대폰 번호 입력</span>} description="주문마다 입력란을 보여 주고, 이전 번호를 미리 넣어 줘요">
              <Segment name="customerPhone" value={customerPhone} options={PHONE_OPTIONS} onChange={setCustomerPhone} labelledBy={`${ids}-phone`} disabled={pending} />
            </AmOpsSettingRow>
          </AmOpsCard>
          <AmOpsCard title="매장 공용 단말" flush help={<span className="am-ops-help"><InfoTooltip label="매장 공용 단말 주문 안내">
            <p>연결된 모든 매장 태블릿·키오스크에 적용되는 상위 스위치예요. 켜져 있어도 테이블·키오스크에서 해당 기기의 주문을 허용해야 해요. 손님 휴대폰·QR 설정과 별개이며 전화번호는 받지 않아요.</p>
            <p>장바구니가 있는 상태로 마지막 조작 후 2분간 쓰지 않으면 주문하지 않은 상품만 비워요. 30초 전에 안내하고, ‘계속 이용하기’를 누르면 다시 2분 동안 쓸 수 있어요. 이미 접수된 주문은 그대로예요.</p>
          </InfoTooltip></span>}>
            <AmOpsSettingRow htmlFor={`${ids}-terminal`} label="태블릿·키오스크 후결제" description="기기별 허용은 테이블·키오스크에서 따로 켜요">
              <SettingSwitch id={`${ids}-terminal`} name="terminalOrderEnabled" checked={terminalOrderEnabled} onCheckedChange={setTerminalOrderEnabled} disabled={pending} />
            </AmOpsSettingRow>
          </AmOpsCard>
        </> : null}
      </div>
      {summary}
      <MenuEditorActionBar appearance="renewal" countChanges formId={formId} pending={pending} cancelLabel="수정 취소" cancelDescription="저장하지 않은 수정만 버리고 마지막 저장 상태로 돌아가요." onCancel={reset}>
        <button type="submit" form={formId} className="am-btn am-btn-primary" data-editor-save-action disabled={pending}>{pending ? "저장 중…" : "저장"}</button>
      </MenuEditorActionBar>
    </form>
  );
}
