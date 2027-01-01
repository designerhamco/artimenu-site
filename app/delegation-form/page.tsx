import type { Metadata } from "next";
import { notFound } from "next/navigation";

import SitePage from "@/components/layout/SitePage";
import DelegationForm from "@/components/purchase-application/DelegationForm";
import { isRepresentativeCheckEnabled } from "@/lib/server/purchase-application-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "위임장 | 아티메뉴", robots: { index: false, follow: false } };

export default function DelegationFormPage() {
  if (!isRepresentativeCheckEnabled()) notFound();
  return <SitePage title="위임장 양식"><DelegationForm /></SitePage>;
}
