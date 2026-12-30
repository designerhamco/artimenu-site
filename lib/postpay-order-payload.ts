import { ORDER_LINE_REQUEST_LIMIT, ORDER_OPTION_ID_PATTERN, PRODUCT_OPTION_NAME_LIMIT, readOrderLineText } from "./menu-order-customization";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export const POSTPAY_ORDER_MAX_LINES = 20;
export const POSTPAY_ORDER_MAX_TOTAL_UNITS = 50;
export const POSTPAY_ORDER_MAX_LINE_UNITS = 20;
export const POSTPAY_ORDER_MAX_REQUEST_LENGTH = 300;
export const POSTPAY_ORDER_MAX_OPTIONS_PER_LINE = 20;
export const POSTPAY_ORDER_MAX_CHOICES_PER_LINE = 100;

export type PostpayOrderLineInput = {
  menuItemId?: string;
  menuCategoryId?: string;
  quantity: number;
  optionValueIds: string[];
  productOption?: string | null;
  lineRequest?: string | null;
  optionChoiceIds?: string[];
};

export type PostpayOrderInput = {
  menuSiteId: string;
  clientRequestId: string;
  requestText: string | null;
  lines: PostpayOrderLineInput[];
  notificationPhone?: string | null;
  repeatOrderId?: string | null;
  /** 손님 화면에 보인 합계. 서버의 지금 금액과 다르면 주문을 받지 않는다. 예전 화면은 보내지 않는다. */
  expectedTotal?: number;
};

export class InvalidPostpayOrderPayloadError extends Error {
  constructor(message = "주문 정보를 다시 확인해 주세요.") {
    super(message);
    this.name = "InvalidPostpayOrderPayloadError";
  }
}

function parsePositiveInteger(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

export function parsePostpayOrderPayload(value: unknown): PostpayOrderInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new InvalidPostpayOrderPayloadError();
  }

  const body = value as Record<string, unknown>;
  if (body.repeatOrderId != null && !isUuid(body.repeatOrderId)) throw new InvalidPostpayOrderPayloadError();
  if (body.notificationPhone != null && (typeof body.notificationPhone !== "string" || body.notificationPhone.length > 30)) throw new InvalidPostpayOrderPayloadError("휴대폰 번호를 확인해 주세요.");
  if (body.expectedTotal != null && (parsePositiveInteger(body.expectedTotal) === null || (body.expectedTotal as number) < 0)) throw new InvalidPostpayOrderPayloadError();
  if (!isUuid(body.menuSiteId) || !isUuid(body.clientRequestId) || !Array.isArray(body.lines)) {
    throw new InvalidPostpayOrderPayloadError();
  }
  if (body.lines.length < 1 || body.lines.length > POSTPAY_ORDER_MAX_LINES) {
    throw new InvalidPostpayOrderPayloadError("장바구니에는 1개 이상 20개 이하의 항목만 담을 수 있습니다.");
  }

  const requestText = typeof body.requestText === "string" ? body.requestText.trim() : null;
  if (requestText && requestText.length > POSTPAY_ORDER_MAX_REQUEST_LENGTH) {
    throw new InvalidPostpayOrderPayloadError("요청사항은 300자 이하로 입력해 주세요.");
  }

  let totalUnits = 0;
  const lines = body.lines.map((lineValue) => {
    if (!lineValue || typeof lineValue !== "object" || Array.isArray(lineValue)) {
      throw new InvalidPostpayOrderPayloadError();
    }
    const line = lineValue as Record<string, unknown>;
    const quantity = parsePositiveInteger(line.quantity);
    const optionValueIds = line.optionValueIds ?? [];
    if (
      !((isUuid(line.menuItemId) && line.menuCategoryId == null) || (isUuid(line.menuCategoryId) && line.menuItemId == null))
      || quantity === null
      || quantity < 1
      || quantity > POSTPAY_ORDER_MAX_LINE_UNITS
      || !Array.isArray(optionValueIds)
      || optionValueIds.length > POSTPAY_ORDER_MAX_OPTIONS_PER_LINE
      || optionValueIds.some((optionId) => !isUuid(optionId))
      || new Set(optionValueIds).size !== optionValueIds.length
    ) {
      throw new InvalidPostpayOrderPayloadError();
    }
    if (line.menuCategoryId && optionValueIds.length) throw new InvalidPostpayOrderPayloadError("코스 주문에는 개별 요리 옵션을 선택할 수 없습니다.");
    let productOption: string | null;
    let lineRequest: string | null;
    try {
      productOption = readOrderLineText(line.productOption, PRODUCT_OPTION_NAME_LIMIT);
      lineRequest = readOrderLineText(line.lineRequest, ORDER_LINE_REQUEST_LIMIT);
    } catch {
      throw new InvalidPostpayOrderPayloadError("주문 옵션과 요청사항을 확인해 주세요.");
    }
    const optionChoiceIds = line.optionChoiceIds ?? [];
    if (!Array.isArray(optionChoiceIds) || optionChoiceIds.length > POSTPAY_ORDER_MAX_CHOICES_PER_LINE
      || optionChoiceIds.some(id => typeof id !== "string" || !ORDER_OPTION_ID_PATTERN.test(id))
      || new Set(optionChoiceIds).size !== optionChoiceIds.length) {
      throw new InvalidPostpayOrderPayloadError("주문 옵션과 요청사항을 확인해 주세요.");
    }
    if (line.menuCategoryId && productOption) throw new InvalidPostpayOrderPayloadError("코스 주문에는 개별 요리 옵션을 선택할 수 없습니다.");
    totalUnits += quantity;
    return {
      ...(isUuid(line.menuItemId) ? {menuItemId:line.menuItemId} : {menuCategoryId:line.menuCategoryId as string}),
      quantity,
      optionValueIds: [...optionValueIds] as string[],
      ...(productOption ? { productOption } : {}),
      ...(lineRequest ? { lineRequest } : {}),
      ...(optionChoiceIds.length ? { optionChoiceIds: [...optionChoiceIds] as string[] } : {}),
    };
  });

  if (totalUnits > POSTPAY_ORDER_MAX_TOTAL_UNITS) {
    throw new InvalidPostpayOrderPayloadError("한 번에 최대 50개까지 주문할 수 있습니다.");
  }

  return {
    menuSiteId: body.menuSiteId,
    clientRequestId: body.clientRequestId,
    requestText: requestText || null,
    lines,
    ...(body.notificationPhone !== undefined ? { notificationPhone: body.notificationPhone as string | null } : {}),
    ...(body.repeatOrderId !== undefined ? { repeatOrderId: body.repeatOrderId as string | null } : {}),
    ...(body.expectedTotal != null ? { expectedTotal: body.expectedTotal as number } : {}),
  };
}
