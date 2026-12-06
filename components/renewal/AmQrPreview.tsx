"use client";
import { toDataURL } from "qrcode";
import { useEffect, useState } from "react";
import { buildCustomerMenuPath } from "@/lib/menu-customer-presentation";

/** On-screen picture of a menu QR (the same address QrDownloadButton encodes). Decorative: the address is shown as text beside it. */
export default function AmQrPreview({ path, publicBaseUrl, disabled = false }: { path: string; publicBaseUrl: string | null; disabled?: boolean }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const url = new URL(buildCustomerMenuPath(path), publicBaseUrl ?? window.location.origin).toString();
    toDataURL(url, { type: "image/png", width: 280, margin: 1, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#ffffff" } })
      .then(data => { if (alive) setSrc(data); }).catch(() => {});
    return () => { alive = false; };
  }, [path, publicBaseUrl]);
  return <span className="am-qr-preview" data-disabled={disabled || undefined} aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL, not a remote image */}
    {src ? <img src={src} alt="" width={140} height={140} /> : null}
  </span>;
}
