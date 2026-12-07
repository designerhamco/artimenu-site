"use client";

import { toDataURL } from "qrcode";
import { buildCustomerMenuPath } from "@/lib/menu-customer-presentation";

/** The address a menu or table QR opens (customer presentation), on the public menu origin when one is configured. */
export function resolveQrUrl(path: string, publicBaseUrl: string | null) {
  return new URL(buildCustomerMenuPath(path), publicBaseUrl ?? window.location.origin).toString();
}

/** The address shown and copied beside a QR (same as QrAddressActions). */
export function resolveQrCopyUrl(path: string, publicBaseUrl: string | null) {
  return new URL(path, publicBaseUrl ?? window.location.origin).toString();
}

/** Same picture settings as the single QR download button (1024px PNG). */
export const QR_PNG_OPTIONS = {
  type: "image/png",
  width: 1024,
  margin: 2,
  errorCorrectionLevel: "M",
  color: { dark: "#18181b", light: "#ffffff" },
} as const;

export function renderQrPngDataUrl(url: string) {
  return toDataURL(url, QR_PNG_OPTIONS);
}

export async function renderQrPngBytes(url: string) {
  const dataUrl = await renderQrPngDataUrl(url);
  const binary = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export function saveDownload(href: string, fileName: string) {
  const link = document.createElement("a");
  link.href = href;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
