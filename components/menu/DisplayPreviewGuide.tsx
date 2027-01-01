import { CircleHelp } from "@/app/components/ui/site-icon";

/** Only the reopen button lives in the toolbar. The hint itself must stay outside it: a modal inside the folded phone
    tools is not drawn but still blocks every touch on the page. */
export default function DisplayPreviewGuide({ tabIndex, onOpen }: { tabIndex?: number; onOpen: () => void }) {
  return <button type="button" className="site-icon-control site-preview-control site-preview-control-icon" data-icon-appearance="bare" aria-label="디스플레이 미리보기 안내" title="디스플레이 미리보기 안내" tabIndex={tabIndex} onClick={onOpen}><CircleHelp className="h-4 w-4" aria-hidden="true" /></button>;
}
