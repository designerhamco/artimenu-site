import { createHmac, timingSafeEqual } from "node:crypto";

export const PREPAY_TEST_COOKIE = "am_pg_test";
const TICKET_TTL_MS = 30 * 60 * 1000;

export type PrepayTestTicket = { menuId: string; orderId: string; amount: number; exp: number };

/** 테스트 결제 표: 결제창을 연 사람·메뉴판·주문 ID·금액을 서명해 쿠키에 담는다. 결과 주소의 값과 대조한다. */
export function signPrepayTestTicket(ticket: Omit<PrepayTestTicket, "exp">, key: Buffer, now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ ...ticket, exp: now + TICKET_TTL_MS }), "utf8").toString("base64url");
  const mac = createHmac("sha256", key).update(`pg-test:${body}`).digest("base64url");
  return `${body}.${mac}`;
}

export function readPrepayTestTicket(value: string | undefined, key: Buffer, now = Date.now()): PrepayTestTicket | null {
  if (!value) return null;
  const [body, mac] = value.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", key).update(`pg-test:${body}`).digest();
  const given = Buffer.from(mac, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const ticket = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as PrepayTestTicket;
    if (typeof ticket.menuId !== "string" || typeof ticket.orderId !== "string" || !Number.isInteger(ticket.amount) || ticket.exp < now) return null;
    return ticket;
  } catch {
    return null;
  }
}
