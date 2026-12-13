import "server-only";

import type { AccountNameSource } from "@/lib/account-name";
import { createAdminClient } from "@/lib/supabase/admin";

/** app_metadata에 계정 이름을 적는다. GoTrue는 app_metadata를 병합하므로 다른 키(consents 등)는 그대로 남는다. */
export async function saveAccountName(userId: string, name: string, source: AccountNameSource) {
  const { error } = await createAdminClient().auth.admin.updateUserById(userId, {
    app_metadata: { account_name: name, account_name_source: source },
  });
  if (error) throw new Error(error.message);
}
