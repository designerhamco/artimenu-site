import type { SVGProps } from "react";
import { MessageCircle, SupportSparkle } from "./site-icon";

/** Support glyphs share Remix Line; tooltip bubbles retain their own component. */
export function SupportChatIcon(props: SVGProps<SVGSVGElement>) {
  return <MessageCircle {...props} />;
}
/** The floating launcher's own mark: a square-cornered chat bubble holding ArtiMenu's AI sparkle (2026-12-30). */
export function SupportAiChatIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false" {...props}>
      <path d="M7 5h18a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H14l-6 5v-5H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" fill="currentColor" />
      <path d="M16 7.5c.8 4.3 2.2 5.7 6.5 6.5-4.3.8-5.7 2.2-6.5 6.5-.8-4.3-2.2-5.7-6.5-6.5 4.3-.8 5.7-2.2 6.5-6.5Z" fill="var(--support-ai-spark, #e0459a)" />
    </svg>
  );
}
export function SupportSparkleIcon(props: SVGProps<SVGSVGElement>) {
  return <SupportSparkle {...props} />;
}
