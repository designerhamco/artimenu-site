"use client";
/*
 * 손님 선결제 결제창 (2026-12-14, 시안 CustPrepay 11-2). 서버가 준비한 값으로 토스페이먼츠 결제창 v2를 연다.
 * 카드와 간편결제를 한 창에서 고르게 한다(flowMode DEFAULT). 결과는 successUrl · failUrl로 돌아온다.
 */
type TossPaymentRequest = {
  method: "CARD"; amount: { currency: "KRW"; value: number }; orderId: string; orderName: string;
  successUrl: string; failUrl: string; card: { flowMode: "DEFAULT" };
};
type TossPaymentsGlobal = ((clientKey: string) => {
  payment: (options: { customerKey: unknown }) => { requestPayment: (request: TossPaymentRequest) => Promise<unknown> };
}) & { ANONYMOUS: unknown };

export type PreparedPrepayWindow = { clientKey: string; orderId: string; amount: number; orderName: string; successUrl: string; failUrl: string };

function loadTossPayments(): Promise<TossPaymentsGlobal> {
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

/** 결제창을 연다. 손님이 창을 닫으면 "closed", 창을 못 열면 "error". 정상이면 페이지가 결과 주소로 넘어간다. */
export async function openPrepayWindow(prepared: PreparedPrepayWindow): Promise<"redirect" | "closed" | "error"> {
  try {
    const TossPayments = await loadTossPayments();
    await TossPayments(prepared.clientKey).payment({ customerKey: TossPayments.ANONYMOUS }).requestPayment({
      method: "CARD",
      amount: { currency: "KRW", value: prepared.amount },
      orderId: prepared.orderId,
      orderName: prepared.orderName,
      successUrl: prepared.successUrl,
      failUrl: prepared.failUrl,
      card: { flowMode: "DEFAULT" },
    });
    return "redirect";
  } catch (error) {
    const code = (error as { code?: unknown } | null)?.code;
    return code === "USER_CANCEL" || code === "PAY_PROCESS_CANCELED" ? "closed" : "error";
  }
}
