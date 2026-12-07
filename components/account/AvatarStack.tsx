import Link from "next/link";
import ProfileAvatar from "@/components/account/ProfileAvatar";

export type AvatarStackPerson = { userId: string; name?: string | null; email?: string | null; imageUrl?: string | null; owner?: boolean; roleLabel: string };

/** Overlapped 28px profile circles (2026-12-07): at most `max`, then "+n". Names and roles are the hover title and
 *  the accessible name; with `href` the whole stack links there (staff management). Renders nothing without people. */
export default function AvatarStack({ people, label, href, max = 3 }: { people: readonly AvatarStackPerson[]; label: string; href?: string; max?: number }) {
  if (!people.length) return null;
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  const summary = `${label}: ${people.map(person => `${person.name || person.email || "이름 없음"} (${person.roleLabel})`).join(", ")}`;
  const content = <>
    {shown.map(person => <ProfileAvatar key={person.userId} userId={person.userId} imageUrl={person.imageUrl} name={person.name} email={person.email} owner={person.owner} />)}
    {rest > 0 ? <span className="site-avatar-stack-more" aria-hidden="true">+{rest}</span> : null}
  </>;
  return href
    ? <Link href={href} className="site-avatar-stack" title={summary} aria-label={summary}>{content}</Link>
    : <span className="site-avatar-stack" title={summary} role="img" aria-label={summary}>{content}</span>;
}
