import "server-only";

import { BUSINESS_STOP_MESSAGES, getBusinessStopReason } from "@/lib/business-operating-status";
import { portOneApiSecret, portOneIdentityChannelKey, portOneStoreId } from "@/lib/portone";
import { createIdentityVerificationId, isIssuedIdentityVerificationId, isSamePersonName, readVerifiedName } from "@/lib/representative-phone-check";
import { PurchaseApplicationError, getOpenPurchaseApplication, isRepresentativeCheckEnabled } from "@/lib/server/purchase-application-service";
import { createAdminClient } from "@/lib/supabase/admin";

function requireConfig() {
  if (!isRepresentativeCheckEnabled() || !portOneStoreId || !portOneIdentityChannelKey || !portOneApiSecret) {
    throw new PurchaseApplicationError("휴대폰 본인인증은 아직 준비 중이에요.", 503);
  }
  return { storeId: portOneStoreId, channelKey: portOneIdentityChannelKey, secret: portOneApiSecret };
}

async function requireProfile(userId: string) {
  const { data: profile, error } = await createAdminClient().from("business_profiles")
    .select("id, business_registration_number, representative_name, business_status, verification_status, representative_checked_at")
    .eq("user_id", userId).maybeSingle();
  if (error) throw new PurchaseApplicationError("사업자 정보를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  if (!profile || profile.verification_status !== "verified") throw new PurchaseApplicationError("사업자 인증을 먼저 마쳐 주세요.", 403);
  const stopReason = getBusinessStopReason(profile.business_status);
  if (stopReason) throw new PurchaseApplicationError(BUSINESS_STOP_MESSAGES[stopReason], 403);
  return profile;
}

export async function startRepresentativePhoneCheck(userId: string) {
  const { secret } = requireConfig();
  const profile = await requireProfile(userId);
  if (profile.representative_checked_at) return { checkedAt: profile.representative_checked_at };
  if (await getOpenPurchaseApplication(userId)) throw new PurchaseApplicationError("이미 진행 중인 신청이 있어요. 내 메뉴판에서 확인해 주세요.", 409);
  return { identityVerificationId: createIdentityVerificationId(secret, { userId, businessProfileId: profile.id }) };
}

/** 화면이 보낸 결과는 믿지 않고 포트원에서 다시 읽는다. 인증한 사람의 정보는 저장하지 않는다. */
export async function completeRepresentativePhoneCheck(userId: string, identityVerificationId: string) {
  const { storeId, channelKey, secret } = requireConfig();
  const profile = await requireProfile(userId);
  if (profile.representative_checked_at) return { checkedAt: profile.representative_checked_at };
  if (!isIssuedIdentityVerificationId(secret, { userId, businessProfileId: profile.id }, identityVerificationId)) {
    throw new PurchaseApplicationError("인증 시간이 지났어요.", 400);
  }

  const response = await fetch(`https://api.portone.io/identity-verifications/${encodeURIComponent(identityVerificationId)}?storeId=${encodeURIComponent(storeId)}`, {
    headers: { Authorization: `PortOne ${secret}` },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (response?.status === 404) throw new PurchaseApplicationError("인증이 끝나지 않았어요.", 400);
  if (!response?.ok) {
    console.error("[representative-phone-check] lookup failed", response?.status ?? "network");
    throw new PurchaseApplicationError("본인인증 결과를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.", 502);
  }
  const name = readVerifiedName(await response.json(), {
    id: identityVerificationId,
    channelKey,
    allowTestChannel: process.env.VERCEL_ENV !== "production",
  });
  if (!name) throw new PurchaseApplicationError("인증이 끝나지 않았어요.", 400);
  if (!isSamePersonName(name, profile.representative_name)) return { nameDiffers: true as const };

  const checkedAt = new Date().toISOString();
  const { data, error } = await createAdminClient().from("business_profiles")
    .update({ representative_check_method: "phone", representative_checked_at: checkedAt })
    .eq("id", profile.id).eq("user_id", userId)
    .eq("business_registration_number", profile.business_registration_number)
    .eq("representative_name", profile.representative_name)
    .select("id").maybeSingle();
  if (error) throw new PurchaseApplicationError("본인인증 결과를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  if (!data) throw new PurchaseApplicationError("사업자 정보가 바뀌었어요. 사업자 인증부터 다시 해 주세요.", 409);
  return { checkedAt };
}
