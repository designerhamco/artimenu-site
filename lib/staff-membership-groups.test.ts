import assert from "node:assert/strict";
import test from "node:test";

import { groupStaffMemberships } from "./staff-membership-groups";

test("직원 목록은 같은 사람의 메뉴판을 처음 나온 순서대로 묶는다", () => {
  const rows = [{ id: "1", user_id: "a" }, { id: "2", user_id: "b" }, { id: "3", user_id: "a" }];
  assert.deepEqual(groupStaffMemberships(rows), [
    { userId: "a", memberships: [rows[0], rows[2]] },
    { userId: "b", memberships: [rows[1]] },
  ]);
  assert.deepEqual(groupStaffMemberships([]), []);
});
