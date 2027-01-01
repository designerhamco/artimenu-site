import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test from "node:test";

import { build } from "esbuild";

type Row = Record<string, unknown>;
const user = "11111111-1111-4111-8111-111111111111";
const stranger = "99999999-9999-4999-8999-999999999999";
const fixture = { profile: null as Row | null, open: null as Row | null, enabled: true, updates: [] as { values: Row; filters: Row }[] };
(globalThis as unknown as { __phoneCheck: typeof fixture }).__phoneCheck = fixture;

Object.assign(process.env, { NEXT_PUBLIC_PORTONE_STORE_ID: "store", NEXT_PUBLIC_PORTONE_IDENTITY_CHANNEL_KEY: "ours", PORTONE_API_SECRET: "test-secret" });

const stubs: Record<string, string> = {
  "server-only": "export {};",
  "@/lib/supabase/admin": `export function createAdminClient(){const f=globalThis.__phoneCheck;return {from(){
    const filters={};let values=null;const q={select:()=>q,update:v=>{values=v;return q},eq:(k,v)=>{filters[k]=v;return q},async maybeSingle(){
      const hit=f.profile&&Object.entries(filters).every(([k,v])=>f.profile[k]===v);
      if(values&&hit){f.updates.push({values,filters});Object.assign(f.profile,values)}
      return {data:hit?{...f.profile}:null,error:null}}};return q}}}`,
  "@/lib/server/purchase-application-service": `export class PurchaseApplicationError extends Error{constructor(m,status=400){super(m);this.status=status}}
    export const isRepresentativeCheckEnabled=()=>globalThis.__phoneCheck.enabled;export const getOpenPurchaseApplication=async()=>globalThis.__phoneCheck.open;`,
};
const bundle = await build({
  entryPoints: [fileURLToPath(new URL("./server/representative-phone-check-service.ts", import.meta.url))],
  bundle: true, platform: "node", format: "esm", write: false,
  plugins: [{ name: "stubs", setup(b) {
    b.onResolve({ filter: /.*/ }, args => args.path in stubs ? { path: args.path, namespace: "stub" } : undefined);
    b.onLoad({ filter: /.*/, namespace: "stub" }, args => ({ contents: stubs[args.path] }));
  } }],
});
const { startRepresentativePhoneCheck, completeRepresentativePhoneCheck } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString("base64")}`) as typeof import("./server/representative-phone-check-service");

const requests: { url: string; authorization: string | null }[] = [];
function setup(identity: { name?: string; status?: string; type?: string; http?: number } = {}) {
  Object.assign(fixture, {
    profile: { id: "profile", user_id: user, business_registration_number: "1234567890", representative_name: "홍길동", business_status: "계속사업자", verification_status: "verified", representative_checked_at: null },
    open: null, enabled: true, updates: [],
  });
  requests.length = 0;
  delete process.env.VERCEL_ENV;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    requests.push({ url, authorization: new Headers(init?.headers).get("authorization") });
    return Response.json({
      status: identity.status ?? "VERIFIED", id: new URL(url).pathname.split("/").pop(),
      channel: { type: identity.type ?? "LIVE", key: "ours" }, verifiedCustomer: { name: identity.name ?? "홍길동", ci: "private" },
    }, { status: identity.http ?? 200 });
  }) as typeof fetch;
}
async function issue() {
  const started = await startRepresentativePhoneCheck(user);
  assert.ok("identityVerificationId" in started);
  return started.identityVerificationId as string;
}

test("the representative's own phone records only the method and time", async () => {
  setup();
  const id = await issue();
  const result = await completeRepresentativePhoneCheck(user, id);
  assert.ok("checkedAt" in result);
  assert.deepEqual(requests, [{ url: `https://api.portone.io/identity-verifications/${id}?storeId=store`, authorization: "PortOne test-secret" }]);
  assert.equal(fixture.updates.length, 1);
  assert.deepEqual(Object.keys(fixture.updates[0].values).sort(), ["representative_check_method", "representative_checked_at"]);
  assert.equal(fixture.updates[0].values.representative_check_method, "phone");
  assert.equal(fixture.updates[0].filters.representative_name, "홍길동");
});

test("another person's phone is reported and never recorded", async () => {
  setup({ name: "김하나" });
  assert.deepEqual(await completeRepresentativePhoneCheck(user, await issue()), { nameDiffers: true });
  assert.equal(fixture.updates.length, 0);
});

test("unfinished, failed and made-up verifications are refused", async () => {
  for (const status of ["READY", "FAILED"]) {
    setup({ status });
    await assert.rejects(completeRepresentativePhoneCheck(user, await issue()), /끝나지 않았어요/);
  }
  setup({ http: 404 });
  await assert.rejects(completeRepresentativePhoneCheck(user, await issue()), /끝나지 않았어요/);
  setup({ http: 500 });
  await assert.rejects(completeRepresentativePhoneCheck(user, await issue()), /잠시 후/);
  setup();
  await assert.rejects(completeRepresentativePhoneCheck(user, "a".repeat(40)), /시간이 지났어요/);
  assert.equal(requests.length, 0);
  assert.equal(fixture.updates.length, 0);
});

test("a number issued to one account cannot be used by another", async () => {
  setup();
  const id = await issue();
  fixture.profile = { ...fixture.profile, id: "other-profile", user_id: stranger };
  await assert.rejects(completeRepresentativePhoneCheck(stranger, id), /시간이 지났어요/);
  assert.equal(fixture.updates.length, 0);
});

test("the live site refuses the test channel", async () => {
  setup({ type: "TEST" });
  const id = await issue();
  process.env.VERCEL_ENV = "production";
  await assert.rejects(completeRepresentativePhoneCheck(user, id), /끝나지 않았어요/);
  delete process.env.VERCEL_ENV;
  assert.ok("checkedAt" in await completeRepresentativePhoneCheck(user, id));
});

test("it needs the switch, a verified open business and no application in progress", async () => {
  setup(); fixture.enabled = false;
  await assert.rejects(startRepresentativePhoneCheck(user), /준비 중/);
  setup(); fixture.profile!.verification_status = "failed";
  await assert.rejects(startRepresentativePhoneCheck(user), /사업자 인증을 먼저/);
  setup(); fixture.profile!.business_status = "폐업자";
  await assert.rejects(startRepresentativePhoneCheck(user));
  setup(); fixture.open = { id: "application" };
  await assert.rejects(startRepresentativePhoneCheck(user), /진행 중인 신청/);
  setup(); fixture.profile!.representative_checked_at = "2027-01-01T00:00:00Z";
  assert.deepEqual(await startRepresentativePhoneCheck(user), { checkedAt: "2027-01-01T00:00:00Z" });
});
