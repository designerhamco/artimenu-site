import { APPLICATION_KEEP_DAYS } from "./purchase-application";

export type ApplicationEmail = { subject: string; text: string; html: string };

const escapeHtml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

/** 본문 몇 줄과 버튼 하나. 버튼 주소는 서버가 만든 사이트 주소만 쓴다. */
function build(subject: string, lines: string[], button: string, href: string): ApplicationEmail {
  return {
    subject: `[아티메뉴] ${subject}`,
    text: [...lines, "", `${button}: ${href}`].join("\n"),
    html: `<div style="font-family:Arial,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;font-size:15px;line-height:1.7;color:#18181b">
<h1 style="font-size:20px;margin:0 0 16px">${escapeHtml(subject)}</h1>
${lines.map(line => `<p style="margin:0 0 8px">${escapeHtml(line)}</p>`).join("\n")}
<p style="margin:24px 0 0"><a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#18181b;color:#fff;text-decoration:none">${escapeHtml(button)}</a></p></div>`,
  };
}

const myMenus = (origin: string) => `${origin}/mypage?tab=menus`;

/** 운영자에게. 이름과 사업자번호는 메일에 넣지 않고 관리자 화면에서만 본다. */
export const buildApplicationReceivedEmail = (origin: string, applicationId: string) =>
  build("확인할 서류가 왔어요", ["새 구매 신청의 서류가 도착했어요.", "영업일 1일 안에 확인해 주세요."], "서류 확인하기", `${origin}/admin/purchase-applications?application=${applicationId}`);

export const buildApplicationApprovedEmail = (origin: string, menuName: string) =>
  build("확인이 끝났어요. 결제만 남았어요", [`${menuName} 신청의 서류를 확인했어요.`, `내 메뉴판에서 결제하면 바로 시작할 수 있어요. 신청 내용과 주소는 ${APPLICATION_KEEP_DAYS}일 동안 보관해요.`], "내 메뉴판에서 결제하기", myMenus(origin));

export const buildApplicationRejectedEmail = (origin: string, menuName: string, reason: string) =>
  build("서류를 다시 보내 주세요", [`${menuName} 신청의 서류를 확인하지 못했어요.`, `이유: ${reason}`, "문제가 있는 서류만 바꿔서 보내면 돼요."], "내 메뉴판에서 다시 보내기", myMenus(origin));

export const buildApplicationReminderEmail = (origin: string, menuName: string, until: string) =>
  build("결제만 하면 시작할 수 있어요", [`${menuName} 신청이 아직 결제를 기다리고 있어요.`, `${until}까지 결제하지 않으면 신청이 끝나고 주소도 다른 사람이 쓸 수 있어요.`], "내 메뉴판에서 결제하기", myMenus(origin));
