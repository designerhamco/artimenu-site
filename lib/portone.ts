export const portOneStoreId = process.env.NEXT_PUBLIC_PORTONE_STORE_ID;
export const portOneChannelKey = process.env.NEXT_PUBLIC_PORTONE_CHANNEL_KEY;
export const portOneBillingChannelKey = process.env.NEXT_PUBLIC_PORTONE_BILLING_CHANNEL_KEY;
/** 대표자 휴대폰 본인인증 채널. 없으면 서류 확인만 쓴다. */
export const portOneIdentityChannelKey = process.env.NEXT_PUBLIC_PORTONE_IDENTITY_CHANNEL_KEY;
export const portOneApiSecret = process.env.PORTONE_API_SECRET;
export const portOneMockEnabled =
  process.env.NODE_ENV !== "production" && process.env.PORTONE_MOCK_ENABLED === "true";

export function getPublicPortOneConfig() {
  return {
    storeId: portOneStoreId ?? null,
    channelKey: portOneChannelKey ?? null,
    billingChannelKey: portOneBillingChannelKey ?? null,
    identityChannelKey: portOneIdentityChannelKey ?? null,
    mockEnabled: portOneMockEnabled,
  };
}

export function requirePortOneApiSecret() {
  if (!portOneApiSecret) {
    throw new Error("Missing PORTONE_API_SECRET.");
  }

  return portOneApiSecret;
}
