import QrAddressActions from "@/components/mypage/QrAddressActions";
import AmQrPreview from "@/components/renewal/AmQrPreview";
import "@/components/renewal/ops-qrpage.css";
import type { MenuQrDownloadData } from "@/lib/menu-qr-downloads";

/** 대표 메뉴 QR, editorial (2026-12-17, canvas RestE2 03): one white box with the big QR, its address, 주소 복사 and QR 받기. */
export default function RepresentativeQrCard({ data }: { data: Pick<MenuQrDownloadData, "menuSite" | "publicBaseUrl" | "canDownloadRepresentativeQr" | "representativeQrDisabledReason"> }) {
  const path = `/menu/${encodeURIComponent(data.menuSite.slug)}?mode=customer`;
  const published = data.menuSite.status === "published";
  return (
    <section className="am-qp-rep" aria-labelledby="ops-qr-main-title">
      <h2 id="ops-qr-main-title" className="am-qp-h">대표 메뉴 QR
        <span className="am-qp-dot" data-on={published ? "" : undefined}><i aria-hidden="true" />{published ? "공개 중" : "비공개"}</span></h2>
      <AmQrPreview path={path} publicBaseUrl={data.publicBaseUrl} disabled={!data.canDownloadRepresentativeQr} />
      <p className="am-qp-lead">테이블 없이 메뉴판만 보여 줘요. 입구 · 포스터 · SNS에 써요.</p>
      <QrAddressActions appearance="page" copyKey="representative" feedbackLabel="대표 메뉴" fileName={`arti-menu-${data.menuSite.slug}-qr.png`}
        path={path} publicBaseUrl={data.publicBaseUrl} disabled={!data.canDownloadRepresentativeQr} disabledReason={data.representativeQrDisabledReason} />
    </section>
  );
}
