import type { SVGProps } from "react";
import { MessageCircle, SupportSparkle } from "./site-icon";

/** Support glyphs share Remix Line; tooltip bubbles retain their own component. */
export function SupportChatIcon(props: SVGProps<SVGSVGElement>) {
  return <MessageCircle {...props} />;
}
/** The floating launcher's own mark: an outlined chat bubble that opens into ArtiMenu's AI sparkle (2026-12-30). */
export function SupportAiChatIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>
      <path d="M19 5.5h-6A8.5 8.5 0 0 0 4.5 14v1.5A8.5 8.5 0 0 0 9 23v4.5l5-3.5h4.5a8.5 8.5 0 0 0 8.5-8.5V15" />
      <path d="M11.5 15h.01M16 15h.01M20.5 15h.01" strokeWidth="3" />
      <path d="M25.5 1.5c.7 3.7 1.8 4.8 5.5 5.5-3.7.7-4.8 1.8-5.5 5.5-.7-3.7-1.8-4.8-5.5-5.5 3.7-.7 4.8-1.8 5.5-5.5Z" fill="currentColor" stroke="none" />
    </svg>
  );
}
export function SupportSparkleIcon(props: SVGProps<SVGSVGElement>) {
  return <SupportSparkle {...props} />;
}
