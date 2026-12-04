"use client";

import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";

import { Bell, CheckCircle2, Mail } from "@/app/components/ui/site-icon";
import { AmNotice } from "@/components/renewal";
import { AmFeedDay, AmScope, AmUnderlineTabs } from "@/components/renewal/account";
import { applyNotificationsReadAll, getNotificationsReadAll, NOTIFICATIONS_READ_ALL_EVENT, requestNotificationsReadAll } from "@/lib/notification-read-state";
import { formatNotificationDateTime, NOTIFICATION_DISPLAY_NOTICE, NOTIFICATION_FALLBACK_HREF } from "@/lib/notification-display-policy";
import type { Json } from "@/lib/supabase/types";

export type MypageNotificationEvent = {
  id: string | null;
  title: string | null;
  message: string | null;
  status: string | null;
  channel: string | null;
  sent_at: string | null;
  read_at: string | null;
  created_at: string | null;
  metadata: Json | null;
};

type NotificationHistorySectionProps = {
  events: MypageNotificationEvent[];
  userId: string;
  unreadCount?: number;
  /** Kept for callers; the My Page header already shows the tab title. */
  showIntro?: boolean;
  fallbackHref?: string;
};

type NotificationTab = "all" | "unread";

function getNotificationHref(metadata: Json | null, fallbackHref: string) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return fallbackHref;
  }

  const record = metadata as Record<string, Json | undefined>;
  const value = record.href ?? record.action_url;

  if (typeof value !== "string") {
    return fallbackHref;
  }

  const trimmed = value.trim();

  if (!trimmed || !trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallbackHref;
  }

  return trimmed;
}

/** Only email notices carry a delivery line; in-app notices are what this list is, so they say nothing. */
function getDeliveryLabel(event: MypageNotificationEvent) {
  if (event.channel !== "email") return null;
  if (event.status === "sent" || event.sent_at) return "이메일 발송 완료";
  if (event.status === "failed") return "이메일 발송 실패";
  if (event.status === "pending") return "이메일 발송 대기";
  return "이메일 고지";
}

const dayFormatter = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric", weekday: "short" });

/** "2026년 12월 4일 (목)" in Seoul time, as in the header notification popover. */
function dayLabel(value: string | null) {
  if (!value || !Number.isFinite(new Date(value).getTime())) return "날짜 없음";
  return dayFormatter.format(new Date(value));
}

function rowKey(event: MypageNotificationEvent, index: number) {
  return event.id ?? `${event.title}-${event.created_at}-${index}`;
}

/**
 * 알림 내역 (2026-12-04 renewal, Noti / NotiMobile / NotiStates canvas). The header notification popover's look at
 * page size inside one white card: underline tabs 전체 알림 / 읽지 않음 n, bold day headings, bell tiles (unread =
 * yellow with a red dot, read = gray), bold title, gray message, time (+ email delivery only), a floating "모두 읽음"
 * pill while anything is unread, and the 90-day notice at the bottom. Reading one, reading all and the destination
 * links are unchanged; the header popover keeps the shared NotificationPanel.
 */
export default function NotificationHistorySection({ events, userId, unreadCount, fallbackHref = NOTIFICATION_FALLBACK_HREF }: NotificationHistorySectionProps) {
  const [items, setItems] = useState(events);
  const router = useRouter();
  const [remainingUnread, setRemainingUnread] = useState(unreadCount);
  const [tab, setTab] = useState<NotificationTab>("all");
  const [readingAll, setReadingAll] = useState(false);
  const [readError, setReadError] = useState(false);
  const [readDone, setReadDone] = useState(false);
  const readPending = useRef(false);
  const restoreTabFocus = useRef(false);
  const baseId = useId();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Server refresh supplies the authoritative notification list and count.
    setItems(events);
    setRemainingUnread(unreadCount);
  }, [events, unreadCount]);

  useEffect(() => {
    const handleReadAll = (event: Event) => {
      const result = getNotificationsReadAll(event);
      if (!result || result.userId !== userId) return;
      setItems(current => applyNotificationsReadAll(current, result.readAt));
      setRemainingUnread(0);
      router.refresh();
    };
    window.addEventListener(NOTIFICATIONS_READ_ALL_EVENT, handleReadAll);
    return () => window.removeEventListener(NOTIFICATIONS_READ_ALL_EVENT, handleReadAll);
  }, [router, userId]);

  const unreadRows = items.filter(item => !item.read_at);
  const totalUnread = remainingUnread ?? unreadRows.length;
  const showReadAll = totalUnread > 0;

  useEffect(() => {
    if (!showReadAll && restoreTabFocus.current) {
      if (document.activeElement === document.body) document.getElementById(`${baseId}-tab-${tab}`)?.focus();
      restoreTabFocus.current = false;
    }
  }, [baseId, showReadAll, tab]);

  const markAsRead = async (notificationId: string) => {
    const event = items.find((item) => item.id === notificationId);

    if (!event || event.read_at) {
      return;
    }

    setItems((currentItems) =>
      currentItems.map((item) => item.id === notificationId ? { ...item, read_at: new Date().toISOString() } : item)
    );
    setRemainingUnread(count => count === undefined ? count : Math.max(0, count - 1));

    try {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error("read failed");
      }
    } catch {
      setRemainingUnread(count => count === undefined ? count : count + 1);
      setItems((currentItems) =>
        currentItems.map((item) => item.id === notificationId ? { ...item, read_at: event.read_at } : item)
      );
    }
  };

  const handleReadAll = async (trigger: HTMLButtonElement) => {
    if (readPending.current || totalUnread === 0) return;
    restoreTabFocus.current = document.activeElement === trigger;
    readPending.current = true;
    setReadingAll(true); setReadError(false); setReadDone(false);
    try { await requestNotificationsReadAll(); setReadDone(true); }
    catch { setReadError(true); }
    finally { readPending.current = false; setReadingAll(false); }
  };

  const activate = (event: MypageNotificationEvent, href: string) => (clickEvent: MouseEvent<HTMLAnchorElement>) => {
    clickEvent.preventDefault();
    const navigate = () => { if (href !== fallbackHref) window.location.assign(href); else router.refresh(); };
    if (event.id) void markAsRead(event.id).finally(navigate);
    else if (href !== fallbackHref) window.location.assign(href);
  };

  const rows = tab === "unread" ? unreadRows : items;
  const tabs: { value: NotificationTab; label: string; count?: number }[] = [
    { value: "all", label: "전체 알림" },
    { value: "unread", label: "읽지 않음", count: totalUnread },
  ];

  return (
    <AmScope>
      <section id="notification-history" className="am-card am-noti" data-flush="" aria-label="알림 내역">
        <AmUnderlineTabs label="알림 분류" idBase={baseId} value={tab} onChange={setTab} items={tabs} />

        <span className="sr-only" role="status">{readDone ? "모든 알림을 읽음으로 표시했습니다." : ""}</span>
        {readError ? (
          <div className="am-noti-error"><AmNotice tone="error" role="alert">알림을 읽음 처리하지 못했어요. 다시 시도해 주세요.</AmNotice></div>
        ) : null}

        <div className="am-noti-feed" id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${tab}`} data-read-all={showReadAll || undefined}>
          {rows.length ? rows.map((event, index) => {
            const day = dayLabel(event.created_at);
            const unread = !event.read_at;
            const href = getNotificationHref(event.metadata, fallbackHref);
            const delivery = getDeliveryLabel(event);
            return (
              <div key={rowKey(event, index)}>
                {index === 0 || dayLabel(rows[index - 1].created_at) !== day ? <AmFeedDay>{day}</AmFeedDay> : null}
                <a href={href} className="am-noti-item" data-unread={unread || undefined} onClick={activate(event, href)}>
                  <span className="am-noti-tile" aria-hidden="true"><Bell />{unread ? <i /> : null}</span>
                  <span className="am-noti-copy">
                    <span className="am-noti-title">{event.title ?? "알림"}{unread ? <span className="sr-only"> · 읽지 않음</span> : null}</span>
                    <span className="am-noti-message">{event.message ?? "알림 내용을 확인할 수 없습니다."}</span>
                    <span className="am-noti-meta">
                      <time dateTime={event.created_at ?? undefined}>{formatNotificationDateTime(event.created_at)}</time>
                      {delivery ? <span className="am-noti-mail"><Mail aria-hidden="true" />{delivery}</span> : null}
                    </span>
                  </span>
                </a>
              </div>
            );
          }) : tab === "unread" ? (
            <div className="am-blank">
              <CheckCircle2 className="am-blank-icon" aria-hidden="true" />
              <b>읽지 않은 알림이 없어요</b>
              <span>새로운 소식이 생기면 이곳에 표시돼요.</span>
            </div>
          ) : (
            <div className="am-blank">
              <Bell className="am-blank-icon" aria-hidden="true" />
              <b>새 알림이 없어요</b>
              <span>결제, 문의 답변, 이용 기간 안내가 생기면 이곳에 표시돼요.</span>
            </div>
          )}

          {showReadAll ? (
            <div className="am-noti-dock">
              <button type="button" className="am-noti-readall" disabled={readingAll} aria-busy={readingAll} onClick={event => { void handleReadAll(event.currentTarget); }}>
                {readingAll ? "읽음 처리 중..." : "모두 읽음"}
              </button>
            </div>
          ) : null}
        </div>

        <p className="am-noti-foot">{NOTIFICATION_DISPLAY_NOTICE}</p>
      </section>
    </AmScope>
  );
}
