import Link from "next/link";
import ProfileAvatar from "@/components/account/ProfileAvatar";
import HelpTooltip from "@/components/ui/HelpTooltip";

export type AvatarStackPerson = {
  userId: string;
  name?: string | null;
  email?: string | null;
  imageUrl?: string | null;
  owner?: boolean;
  roleLabel: string;
  /** Checklist labels ("주문 보기", "조리 단계 변경"…); omitted for the owner, who can do everything. */
  permissions?: readonly string[];
};

/**
 * Overlapped 28px profile circles (2026-12-07): at most `max`, then "+n". Hovering (mouse) or pressing (touch,
 * keyboard) opens a white card listing every person — avatar, name (owner-given nickname or e-mail), role · e-mail
 * and what they can do — with a link to staff management. Renders nothing without people.
 */
export default function AvatarStack({ people, label, href, max = 3 }: { people: readonly AvatarStackPerson[]; label: string; href?: string; max?: number }) {
  if (!people.length) return null;
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  const summary = `${label} ${people.length}명: ${people.map(person => `${person.name || person.email || "이름 없음"} (${person.roleLabel})`).join(", ")}`;
  return (
    <HelpTooltip label={summary} heading={`${label} ${people.length}명`} side="bottom" align="end" hover
      trigger={<button type="button" className="site-avatar-stack" aria-label={summary}>
        {shown.map(person => <ProfileAvatar key={person.userId} userId={person.userId} imageUrl={person.imageUrl} name={person.name} email={person.email} owner={person.owner} />)}
        {rest > 0 ? <span className="site-avatar-stack-more" aria-hidden="true">+{rest}</span> : null}
      </button>}>
      <ul className="site-people-list">
        {people.map(person => {
          const title = person.name || person.email || "이름 없음";
          const meta = [person.roleLabel, person.name ? person.email : null].filter(Boolean).join(" · ");
          return (
            <li key={person.userId} className="site-people-row">
              <ProfileAvatar userId={person.userId} imageUrl={person.imageUrl} name={person.name} email={person.email} owner={person.owner} />
              <div className="site-people-text">
                <b>{title}</b>
                <span>{meta}</span>
                <span className="site-people-can">{person.owner ? "모든 권한" : person.permissions?.length ? person.permissions.join(" · ") : "메뉴판 보기만"}</span>
              </div>
            </li>
          );
        })}
      </ul>
      {href ? <Link href={href} className="site-people-link">직원 관리에서 바꾸기</Link> : null}
    </HelpTooltip>
  );
}
