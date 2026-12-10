import QrAddressActions from "@/components/mypage/QrAddressActions";
import AmQrPreview from "@/components/renewal/AmQrPreview";
import "@/components/renewal/ops-live.css";
import "@/components/renewal/ops-qr.css";
import type { MenuQrDownloadData } from "@/lib/menu-qr-downloads";

/** 대표 메뉴 QR (store operations C, OpsSubC6 16): one white box with the big QR, its address, 주소 복사 and QR 받기. */
export default function RepresentativeQrCard({ data }: { data: Pick<MenuQrDownloadData, "menuSite" | "publicBaseUrl" | "canDownloadRepresentativeQr" | "representativeQrDisabledReason"> }) {
  const path = `/menu/${encodeURIComponent(data.menuSite.slug)}?mode=customer`;
  const published = data.menuSite.status === "published";
  return (
    <section className="am-ops-qrm" aria-labelledby="ops-qr-main-title">
      <h2 id="ops-qr-main-title" className="type-item-title">대표 메뉴 QR
        <span className="am-ops-qrm-state" data-on={published ? "" : undefined}>{published ? "공개 중" : "비공개"}</span></h2>
      <AmQrPreview path={path} publicBaseUrl={data.publicBaseUrl} disabled={!data.canDownloadRepresentativeQr} />
      <p className="am-ops-qrm-lead">테이블 없이 메뉴판만 보여 줘요.<br />입구 · 포스터 · SNS에 써요.</p>
      <QrAddressActions appearance="ops" copyKey="representative" feedbackLabel="대표 메뉴" fileName={`arti-menu-${data.menuSite.slug}-qr.png`}
        path={path} publicBaseUrl={data.publicBaseUrl} disabled={!data.canDownloadRepresentativeQr} disabledReason={data.representativeQrDisabledReason} />
    </section>
  );
}
