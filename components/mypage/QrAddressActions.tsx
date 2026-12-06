"use client";

import { useState } from "react";
import { toast } from "sonner";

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
  appearance?: "renewal" | "compact";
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
