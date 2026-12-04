"use client";

import { useLinkStatus } from "next/link";

/**
 * Invisible marker placed inside a `<Link>`. While that link's navigation is waiting for the server it carries
 * `data-pending`, and renewal.css styles the parent link through `:has()` so a click shows at once.
 */
export default function AmLinkPending() {
  const { pending } = useLinkStatus();
  return <span className="am-link-pending" data-pending={pending ? "true" : undefined} aria-hidden="true" />;
}
