import "./tokens.css";
import "./renewal.css";
import "./ops.css";

import { LoadingState } from "@/app/components/ui/loading-state";

/**
 * Loading screen for store operations routes (2026-12-13): the work screen has no site header, so moving between
 * its pages shows its own gray screen instead of the My Page skeleton with the site header.
 */
export default function AmOpsLoading() {
  return <main className="am am-ops-shell am-ops-loading" data-page-layout="workspace">
    <div className="am-ops-top" aria-hidden="true" />
    <div className="am-ops-main"><LoadingState label="매장 운영 화면을 불러오는 중입니다." indicator="bar" /></div>
  </main>;
}
