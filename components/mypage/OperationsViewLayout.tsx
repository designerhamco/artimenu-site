import type { ReactNode } from "react";

/** Store operations (renewal C) put the title and tools in the work bar; this only stacks the page body. */
export default function OperationsViewLayout({ children }: { title?: string; selectable?: boolean; help?: ReactNode; children: ReactNode }) {
  return <div className="am-ops-viewstack">{children}</div>;
}
