import QrAddressActions from "@/components/mypage/QrAddressActions";
import { AmOpsCard } from "@/components/renewal/AmOps";
import AmQrPreview from "@/components/renewal/AmQrPreview";
import type { MenuQrDownloadData } from "@/lib/menu-qr-downloads";

/** 대표 메뉴 QR (store-operations renewal B frame 04): the QR picture beside its address, copy and download. */
export default function RepresentativeQrCard({ data }: { data: Pick<MenuQrDownloadData, "menuSite" | "publicBaseUrl" | "canDownloadRepresentativeQr" | "representativeQrDisabledReason"> }) {
  const path = `/menu/${encodeURIComponent(data.menuSite.slug)}?mode=customer`;
  return (
    <AmOpsCard title="대표 메뉴 QR" meta="매장 입구 · 포스터 · SNS용">
      <div className="am-ops-qrbig">
        <AmQrPreview path={path} publicBaseUrl={data.publicBaseUrl} disabled={!data.canDownloadRepresentativeQr} />
        <QrAddressActions
          appearance="renewal"
          copyKey="representative"
          feedbackLabel="대표 메뉴"
          fileName={`arti-menu-${data.menuSite.slug}-qr.png`}
          path={path}
          publicBaseUrl={data.publicBaseUrl}
          disabled={!data.canDownloadRepresentativeQr}
          disabledReason={data.representativeQrDisabledReason}
        />
      </div>
    </AmOpsCard>
  );
}
