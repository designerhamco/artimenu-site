"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Check, Copy, Download } from "@/app/components/ui/site-icon";
import QrDownloadButton from "@/components/mypage/QrDownloadButton";

function resolvePublicUrl(path: string, publicBaseUrl: string | null) {
  return new URL(path, publicBaseUrl ?? window.location.origin).toString();
}

export default function QrAddressActions({
  copyKey,
  feedbackLabel,
  fileName,
  path,
  publicBaseUrl,
  disabled = false,
  disabledReason,
  appearance,
}: {
  /** "renewal": am-* markup for the renewal QR dialog; "compact": just the two small am-* buttons (table rows). */
  appearance?: "renewal" | "compact" | "icons" | "ops";
  copyKey: string;
  feedbackLabel: string;
  fileName: string;
  path: string;
  publicBaseUrl: string | null;
  disabled?: boolean;
  disabledReason?: string | null;
}) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");
  const publicUrl = publicBaseUrl ? new URL(path, publicBaseUrl).toString() : path;

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(resolvePublicUrl(path, publicBaseUrl));
      setCopyStatus("copied");
      toast.success(`${feedbackLabel} 주소를 복사했습니다.`);
      window.setTimeout(() => setCopyStatus("idle"), 1800);
    } catch {
      setCopyStatus("error");
      toast.error("주소를 복사하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    }
  }

  // Store-operations QR cards (OpsSubC6 16): two 36px icon buttons.
  if (appearance === "icons") {
    return <>
      <button type="button" onClick={copyUrl} disabled={disabled} aria-label={`${feedbackLabel} 주소 복사`} title={disabled ? disabledReason ?? undefined : "주소 복사"} className="am-ops-ibtn" data-size="sm">
        {copyStatus === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </button>
      <QrDownloadButton feedbackLabel={feedbackLabel} fileName={fileName} path={path} publicBaseUrl={publicBaseUrl} disabled={disabled} disabledReason={disabledReason}
        className="am-ops-ibtn" icon={<Download aria-hidden="true" />} />
    </>;
  }
  // Store-operations 대표 메뉴 QR (OpsSubC6 16): the address on a gray line, then two equal buttons.
  if (appearance === "ops") {
    return <>
      <span className="am-ops-qrm-url" title={publicUrl}>{publicUrl.replace(/^https?:\/\//, "").replace(/\?mode=customer$/, "")}</span>
      <div className="am-ops-qrm-row" title={disabled ? disabledReason ?? undefined : undefined}>
        <button type="button" onClick={copyUrl} disabled={disabled} className="am-btn"><Copy aria-hidden="true" />{copyStatus === "copied" ? "복사 완료" : "주소 복사"}</button>
        <QrDownloadButton feedbackLabel={feedbackLabel} fileName={fileName} path={path} publicBaseUrl={publicBaseUrl} disabled={disabled} disabledReason={disabledReason}
          className="am-btn" icon={<><Download aria-hidden="true" />QR 받기</>} />
      </div>
      {disabled && disabledReason ? <p className="am-ops-qrm-why">{disabledReason}</p> : null}
    </>;
  }

  if (appearance === "compact") {
    return (
      <div className="am-qr-actions" title={disabled ? disabledReason ?? undefined : undefined}>
        <button type="button" onClick={copyUrl} disabled={disabled} aria-label={`${feedbackLabel} 주소 복사`} className="am-btn am-btn-sm">
          {copyStatus === "copied" ? "복사 완료" : copyStatus === "error" ? "다시 복사" : "주소 복사"}
        </button>
        <QrDownloadButton feedbackLabel={feedbackLabel} fileName={fileName} path={path} publicBaseUrl={publicBaseUrl} disabled={disabled} disabledReason={disabledReason} className="am-btn am-btn-sm" />
      </div>
    );
  }

  if (appearance === "renewal") {
    return (
      <div className="am-field">
        <label className="am-label" htmlFor={`qr-address-${copyKey}`}>연결 주소</label>
        <input id={`qr-address-${copyKey}`} readOnly value={publicUrl} className="am-input" />
        <div className="am-qr-actions">
          <button type="button" onClick={copyUrl} disabled={disabled} title={disabled ? disabledReason ?? undefined : undefined} className="am-btn">
            {copyStatus === "copied" ? "복사 완료" : copyStatus === "error" ? "다시 복사" : "주소 복사"}
          </button>
          <QrDownloadButton feedbackLabel={feedbackLabel} fileName={fileName} path={path} publicBaseUrl={publicBaseUrl} disabled={disabled} disabledReason={disabledReason} className="am-btn am-btn-primary" />
        </div>
        {disabled && disabledReason ? <p className="am-caption">{disabledReason}</p> : null}
      </div>
    );
  }

  return (
    <div className="site-field-stack">
      <label className="type-label" htmlFor={`qr-address-${copyKey}`}>
        연결 주소
      </label>
      <div className="site-stack-copy">
        <input
          id={`qr-address-${copyKey}`}
          readOnly
          value={publicUrl}
          className="site-field w-full"
        />
        <div className="site-action-row">
          <button
            type="button"
            onClick={copyUrl}
            disabled={disabled}
            title={disabled ? disabledReason ?? undefined : undefined}
            className="site-button site-button-outline"
          >
            {copyStatus === "copied" ? "복사 완료" : copyStatus === "error" ? "다시 복사" : "주소 복사"}
          </button>
          <QrDownloadButton
            feedbackLabel={feedbackLabel}
            fileName={fileName}
            path={path}
            publicBaseUrl={publicBaseUrl}
            disabled={disabled}
            disabledReason={disabledReason}
            className="site-button site-button-primary"
          />
        </div>
      </div>
      {disabled && disabledReason ? (
        <p className="type-body-sm site-copy-muted">{disabledReason}</p>
      ) : null}
    </div>
  );
}
