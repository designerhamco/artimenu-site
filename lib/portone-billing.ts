import "server-only";

import { portOneBillingChannelKey, portOneStoreId, requirePortOneApiSecret } from "@/lib/portone";

type PortOnePaymentResponse = {
  id?: string;
  paymentId?: string;
  status?: string;
  channel?: {
    type?: string;
    key?: string;
  };
  selectedChannel?: {
    type?: string;
    key?: string;
  };
  amount?: number | {
    total?: number;
    paid?: number;
    cancelled?: number;
    canceled?: number;
  };
  paidAmount?: number;
  cancelledAmount?: number;
  canceledAmount?: number;
};

type PortOneBillingKeyInfo = {
  status?: string;
  channels?: Array<{
    type?: string;
    key?: string;
  }>;
};

type PortOneBillingKeyInfoResponse = PortOneBillingKeyInfo & {
  billingKeyInfo?: PortOneBillingKeyInfo;
};

type PortOneCancellationResponse = {
  cancellation?: {
    id?: string;
    cancellationId?: string;
    status?: "FAILED" | "REQUESTED" | "SUCCEEDED" | string;
    amount?: number | {
      total?: number;
    };
  };
};

export type PortOneBillingPaymentResult = {
  paymentId: string;
  status: string;
  amount: number;
  rawPayment: PortOnePaymentResponse;
};

export type PortOnePaymentCancellationResult = {
  paymentId: string;
  cancellationId: string | null;
  status: "FAILED" | "REQUESTED" | "SUCCEEDED" | string;
  amount: number;
  rawCancellation: PortOneCancellationResponse;
};

export type PortOneSafeDebug = {
  path?: string;
  paymentId?: string;
  portoneStatus?: number;
  portoneType?: string;
  portoneCode?: string;
  portoneMessage?: string;
  hasStoreId?: boolean;
  hasBillingKey?: boolean;
  hasChannelKey?: boolean;
  orderName?: string;
  amount?: number;
  currency?: string;
  customerFields?: {
    hasId: boolean;
    hasEmail: boolean;
    hasFullName: boolean;
    hasPhoneNumber: boolean;
  };
  paymentStatus?: string;
  paymentAmount?: number;
  recheckAttempt?: number;
  recheckDelayMs?: number;
  currentCancellableAmount?: number;
};

export class PortOneBillingError extends Error {
  constructor(
    message: string,
    public safeDebug: PortOneSafeDebug = {},
    public status = 502
  ) {
    super(message);
  }
}

function getPaymentAmount(payment: PortOnePaymentResponse) {
  if (typeof payment.amount === "number") return payment.amount;
  if (typeof payment.amount?.total === "number") return payment.amount.total;
  if (typeof payment.amount?.paid === "number") return payment.amount.paid;
  if (typeof payment.paidAmount === "number") return payment.paidAmount;
  return null;
}

function getPaymentCancelledAmount(payment: PortOnePaymentResponse) {
  if (typeof payment.amount === "object") {
    if (typeof payment.amount.cancelled === "number") return payment.amount.cancelled;
    if (typeof payment.amount.canceled === "number") return payment.amount.canceled;
  }

  if (typeof payment.cancelledAmount === "number") return payment.cancelledAmount;
  if (typeof payment.canceledAmount === "number") return payment.canceledAmount;
  return null;
}

function assertPaidPayment({
  payment,
  paymentId,
  amount,
  requestSummary,
}: {
  payment: PortOnePaymentResponse;
  paymentId: string;
  amount: number;
  requestSummary: PortOneSafeDebug;
}) {
  const verifiedPaymentId = payment.id ?? payment.paymentId ?? paymentId;
  const paidAmount = getPaymentAmount(payment);

  if (verifiedPaymentId !== paymentId) {
    logPortOneBillingDebug("portone_first_payment_failed", { ...requestSummary, portoneMessage: "payment id mismatch" });
    throw new PortOneBillingError("PortOne billing payment id mismatch.", {
      ...requestSummary,
      paymentStatus: payment.status,
      paymentAmount: paidAmount ?? undefined,
      portoneMessage: "payment id mismatch",
    });
  }

  if (payment.status !== "PAID") {
    logPortOneBillingDebug("portone_first_payment_failed", { ...requestSummary, portoneMessage: `payment is not paid: ${payment.status ?? "unknown"}` });
    throw new PortOneBillingError(`PortOne billing payment is not paid: ${payment.status ?? "unknown"}`, {
      ...requestSummary,
      paymentStatus: payment.status,
      paymentAmount: paidAmount ?? undefined,
      portoneMessage: requestSummary.portoneMessage ?? `payment is not paid: ${payment.status ?? "unknown"}`,
    });
  }

  if (paidAmount !== amount) {
    logPortOneBillingDebug("portone_first_payment_failed", { ...requestSummary, portoneMessage: `amount mismatch: ${paidAmount ?? "unknown"}` });
    throw new PortOneBillingError(`PortOne billing amount mismatch: ${paidAmount ?? "unknown"}`, {
      ...requestSummary,
      paymentStatus: payment.status,
      paymentAmount: paidAmount ?? undefined,
      portoneMessage: `amount mismatch: ${paidAmount ?? "unknown"}`,
    });
  }
}

function getString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function getRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function getFirstString(...values: unknown[]) {
  for (const value of values) {
    const valueString = getString(value);
    if (valueString) return valueString;
  }

  return undefined;
}

function normalizePhoneNumber(value: string | null | undefined) {
  const digits = (value ?? "").replace(/\D/g, "");
  return digits || undefined;
}

function sanitizePortOneMessage(value: string | undefined) {
  if (!value) return undefined;

  return value
    .replace(/billing-key-[A-Za-z0-9_-]+/g, "billing-key-***")
    .replace(/channel-key-[A-Za-z0-9_-]+/g, "channel-key-***")
    .replace(/store-[A-Za-z0-9_-]+/g, "store-***")
    .replace(/"billingKey"\s*:\s*"[^"]+"/g, '"billingKey":"***"')
    .replace(/"channelKey"\s*:\s*"[^"]+"/g, '"channelKey":"***"')
    .replace(/"storeId"\s*:\s*"[^"]+"/g, '"storeId":"***"')
    .replace(/\n\{[\s\S]*$/, "")
    .slice(0, 500);
}

function sanitizePortOnePath(value: string) {
  return value.replace(/\/billing-keys\/[^/?]+/g, "/billing-keys/***");
}

function logPortOneBillingDebug(event: string, debug: PortOneSafeDebug) {
  if (process.env.NODE_ENV === "production") return;

  console.info(`[portone-billing] ${event}`, JSON.stringify(debug));
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getSafePortOneErrorDebug(response: Response, requestSummary?: PortOneSafeDebug) {
  const text = await response.text();
  let parsed: unknown = null;

  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }

  const record = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  const error = getRecord(record.error);
  const failure = getRecord(record.failure);
  const responseBody = getRecord(record.response);
  const responseError = getRecord(responseBody.error);

  return {
    ...requestSummary,
    portoneStatus: response.status,
    portoneType: getFirstString(record.type, error.type, failure.type, responseError.type),
    portoneCode: getFirstString(record.code, error.code, failure.code, responseError.code),
    portoneMessage: sanitizePortOneMessage(getFirstString(record.message, error.message, failure.message, responseError.message) || (text && text.length < 300 ? text : undefined)),
  } satisfies PortOneSafeDebug;
}

async function requestPortOne(
  path: string,
  init: RequestInit,
  requestSummary?: PortOneSafeDebug,
  errorMessage = "PortOne 빌링키 첫 결제 요청에 실패했습니다."
) {
  const apiSecret = requirePortOneApiSecret();
  const safeRequestSummary = { ...requestSummary, path: sanitizePortOnePath(path) };
  logPortOneBillingDebug("request_start", safeRequestSummary);
  const response = await fetch(`https://api.portone.io${path}`, {
    ...init,
    headers: {
      Authorization: `PortOne ${apiSecret}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const safeDebug = await getSafePortOneErrorDebug(response, safeRequestSummary);
    logPortOneBillingDebug("request_failed", safeDebug);
    throw new PortOneBillingError(errorMessage, safeDebug, 502);
  }

  logPortOneBillingDebug("request_success", { ...safeRequestSummary, portoneStatus: response.status });
  return response;
}

export async function assertPortOneBillingKeyUsesConfiguredTestChannel({ billingKey }: { billingKey: string }) {
  const configuredChannelKey = portOneBillingChannelKey;
  const requestSummary = {
    hasBillingKey: Boolean(billingKey),
    hasChannelKey: Boolean(configuredChannelKey),
  } satisfies PortOneSafeDebug;

  if (!configuredChannelKey) {
    throw new PortOneBillingError("PortOne 정기결제 채널 환경변수가 필요합니다.", requestSummary, 500);
  }

  const response = await requestPortOne(
    `/billing-keys/${encodeURIComponent(billingKey)}`,
    { method: "GET" },
    requestSummary,
    "PortOne 빌링키 채널을 확인하지 못했습니다.",
  );
  const payload = (await response.json()) as PortOneBillingKeyInfoResponse;
  const billingKeyInfo = payload.billingKeyInfo ?? payload;
  const configuredChannel = (billingKeyInfo.channels ?? []).find(
    (channel) => channel.key === configuredChannelKey,
  );

  if (billingKeyInfo.status !== "ISSUED" || configuredChannel?.type !== "TEST") {
    throw new PortOneBillingError(
      "개별 갱신 검수는 발급 상태의 PortOne TEST 채널 빌링키에서만 실행할 수 있습니다.",
      {
        ...requestSummary,
        portoneType: configuredChannel?.type ?? "UNKNOWN",
      },
      409,
    );
  }
}

export function assertPortOnePaymentUsesTestChannel(payment: PortOnePaymentResponse) {
  const selectedChannel = payment.channel ?? payment.selectedChannel;

  if (selectedChannel?.type !== "TEST") {
    throw new PortOneBillingError(
      "개별 갱신 검수 결제가 PortOne TEST 채널인지 확인하지 못했습니다.",
      {
        paymentStatus: payment.status,
        paymentAmount: getPaymentAmount(payment) ?? undefined,
        portoneType: selectedChannel?.type ?? "UNKNOWN",
      },
      409,
    );
  }
}

export function getPortOnePaymentAmountSummary(payment: PortOnePaymentResponse) {
  const total = typeof payment.amount === "number" ? payment.amount : payment.amount?.total ?? null;
  const paid = typeof payment.amount === "object" && typeof payment.amount.paid === "number"
    ? payment.amount.paid
    : typeof payment.paidAmount === "number"
      ? payment.paidAmount
      : null;
  const cancelled = getPaymentCancelledAmount(payment);

  return { total, paid, cancelled };
}

function getCancellationAmount(cancellation: NonNullable<PortOneCancellationResponse["cancellation"]>, fallbackAmount: number) {
  if (typeof cancellation.amount === "number") return cancellation.amount;
  if (typeof cancellation.amount?.total === "number") return cancellation.amount.total;
  return fallbackAmount;
}

export async function getPortOnePayment({ paymentId }: { paymentId: string }) {
  const requestSummary = { paymentId } satisfies PortOneSafeDebug;
  const paymentResponse = await requestPortOne(`/payments/${encodeURIComponent(paymentId)}`, {
    method: "GET",
  }, requestSummary, "PortOne 결제 조회에 실패했습니다.");

  return (await paymentResponse.json()) as PortOnePaymentResponse;
}

export async function cancelPortOnePayment({
  paymentId,
  amount,
  reason,
  currentCancellableAmount,
}: {
  paymentId: string;
  amount: number;
  reason: string;
  currentCancellableAmount?: number;
}) {
  const storeId = portOneStoreId;
  const requestSummary = {
    paymentId,
    hasStoreId: Boolean(storeId),
    amount,
    currency: "KRW",
    currentCancellableAmount,
  } satisfies PortOneSafeDebug;

  if (!storeId) {
    throw new PortOneBillingError("PortOne Store ID 환경변수가 필요합니다.", requestSummary, 500);
  }

  logPortOneBillingDebug("portone_payment_cancel_request_start", requestSummary);
  const response = await requestPortOne(`/payments/${encodeURIComponent(paymentId)}/cancel`, {
    method: "POST",
    body: JSON.stringify({
      storeId,
      amount,
      reason,
      requester: "CUSTOMER",
      ...(typeof currentCancellableAmount === "number" ? { currentCancellableAmount } : {}),
    }),
  }, requestSummary, "PortOne 결제 취소 요청에 실패했습니다.");
  const rawCancellation = (await response.json()) as PortOneCancellationResponse;
  const cancellation = rawCancellation.cancellation ?? {};
  const status = cancellation.status ?? "UNKNOWN";
  const cancellationId = cancellation.id ?? cancellation.cancellationId ?? null;
  const cancelledAmount = getCancellationAmount(cancellation, amount);

  logPortOneBillingDebug("portone_payment_cancel_response", {
    ...requestSummary,
    portoneStatus: response.status,
    paymentStatus: status,
    paymentAmount: cancelledAmount,
  });

  return {
    paymentId,
    cancellationId,
    status,
    amount: cancelledAmount,
    rawCancellation,
  } satisfies PortOnePaymentCancellationResult;
}

export async function payWithBillingKey({
  paymentId,
  billingKey,
  orderName,
  amount,
  customer,
}: {
  paymentId: string;
  billingKey: string;
  orderName: string;
  amount: number;
  customer: {
    id: string;
    name?: string;
    email?: string | null;
    phoneNumber?: string | null;
  };
}) {
  const storeId = portOneStoreId;
  const channelKey = portOneBillingChannelKey;
  const normalizedPhoneNumber = normalizePhoneNumber(customer.phoneNumber);
  const customerInput = {
    id: customer.id,
    ...(customer.name ? { name: { full: customer.name } } : {}),
    ...(customer.email ? { email: customer.email } : {}),
    ...(normalizedPhoneNumber ? { phoneNumber: normalizedPhoneNumber } : {}),
  };
  const requestSummary = {
    paymentId,
    hasStoreId: Boolean(storeId),
    hasBillingKey: Boolean(billingKey),
    hasChannelKey: Boolean(channelKey),
    orderName,
    amount,
    currency: "KRW",
    customerFields: {
      hasId: Boolean(customerInput.id),
      hasEmail: Boolean(customer.email),
      hasFullName: Boolean(customer.name),
      hasPhoneNumber: Boolean(normalizedPhoneNumber),
    },
  } satisfies PortOneSafeDebug;

  if (!storeId) {
    throw new PortOneBillingError("PortOne Store ID 환경변수가 필요합니다.", requestSummary, 500);
  }

  if (!channelKey) {
    throw new PortOneBillingError("PortOne 정기결제 채널 환경변수가 필요합니다.", requestSummary, 500);
  }

  logPortOneBillingDebug("portone_first_payment_request_start", requestSummary);
  let firstPaymentRequestError: unknown = null;

  try {
    await requestPortOne(`/payments/${encodeURIComponent(paymentId)}/billing-key`, {
      method: "POST",
      headers: {
        "Idempotency-Key": paymentId,
      },
      body: JSON.stringify({
        storeId,
        billingKey,
        channelKey,
        orderName,
        customer: customerInput,
        amount: {
          total: amount,
        },
        currency: "KRW",
        productCount: 1,
      }),
    }, requestSummary);
    logPortOneBillingDebug("portone_first_payment_response", { ...requestSummary, portoneStatus: 200 });
  } catch (error) {
    firstPaymentRequestError = error;
    const safeDebug =
      error instanceof PortOneBillingError
        ? error.safeDebug
        : { ...requestSummary, portoneMessage: error instanceof Error ? error.message : "unknown" };

    logPortOneBillingDebug("portone_first_payment_response_uncertain", {
      ...requestSummary,
      ...safeDebug,
      portoneMessage: "first payment request failed; verifying payment status before failing",
    });
  }

  let paymentResponse: Response;

  try {
    if (firstPaymentRequestError) {
      logPortOneBillingDebug("portone_first_payment_verify_after_failure_start", requestSummary);
    }

    paymentResponse = await requestPortOne(`/payments/${encodeURIComponent(paymentId)}`, {
      method: "GET",
    }, requestSummary);
  } catch (error) {
    if (firstPaymentRequestError) {
      throw firstPaymentRequestError;
    }

    throw error;
  }

  let payment = (await paymentResponse.json()) as PortOnePaymentResponse;
  let paidAmount = getPaymentAmount(payment);

  if (firstPaymentRequestError && payment.status !== "PAID") {
    const recheckDelaysMs = [1000, 3000, 5000];

    for (const [index, delayMs] of recheckDelaysMs.entries()) {
      logPortOneBillingDebug("portone_first_payment_delayed_recheck_start", {
        ...requestSummary,
        paymentStatus: payment.status,
        paymentAmount: paidAmount ?? undefined,
        recheckAttempt: index + 1,
        recheckDelayMs: delayMs,
      });

      await wait(delayMs);

      const recheckResponse = await requestPortOne(`/payments/${encodeURIComponent(paymentId)}`, {
        method: "GET",
      }, requestSummary);
      const recheckedPayment = (await recheckResponse.json()) as PortOnePaymentResponse;
      const recheckedAmount = getPaymentAmount(recheckedPayment);

      logPortOneBillingDebug("portone_first_payment_delayed_recheck_result", {
        ...requestSummary,
        paymentStatus: recheckedPayment.status,
        paymentAmount: recheckedAmount ?? undefined,
        recheckAttempt: index + 1,
      });

      payment = recheckedPayment;
      paidAmount = recheckedAmount;

      if (payment.status === "PAID") break;
    }
  }

  const verificationSummary = firstPaymentRequestError instanceof PortOneBillingError
    ? { ...requestSummary, ...firstPaymentRequestError.safeDebug }
    : requestSummary;
  assertPaidPayment({ payment, paymentId, amount, requestSummary: verificationSummary });

  if (firstPaymentRequestError) {
    logPortOneBillingDebug("portone_first_payment_verify_after_failure_paid", { ...requestSummary, portoneStatus: 200 });
  }

  logPortOneBillingDebug("portone_first_payment_done", { ...requestSummary, portoneStatus: 200 });
  return {
    paymentId,
    status: "PAID",
    amount,
    rawPayment: payment,
  } satisfies PortOneBillingPaymentResult;
}

export async function getPaidBillingPayment({
  paymentId,
  orderName,
  amount,
}: {
  paymentId: string;
  orderName: string;
  amount: number;
}) {
  const requestSummary = {
    paymentId,
    orderName,
    amount,
    currency: "KRW",
  } satisfies PortOneSafeDebug;
  const paymentResponse = await requestPortOne(`/payments/${encodeURIComponent(paymentId)}`, {
    method: "GET",
  }, requestSummary);
  const payment = (await paymentResponse.json()) as PortOnePaymentResponse;

  assertPaidPayment({ payment, paymentId, amount, requestSummary });
  logPortOneBillingDebug("portone_existing_payment_verified_paid", { ...requestSummary, portoneStatus: 200 });

  return {
    paymentId,
    status: "PAID",
    amount,
    rawPayment: payment,
  } satisfies PortOneBillingPaymentResult;
}
