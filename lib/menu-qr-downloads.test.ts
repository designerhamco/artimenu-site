import assert from "node:assert/strict";
import test from "node:test";

import {
  buildTableQrFileName, buildTableQrZipEntries, buildTableQrZipName, groupMenuQrTables, matchesMenuQrSearch,
  sanitizeQrFileName, shouldShowMenuQrRooms, type MenuQrTable,
} from "./menu-qr-downloads";
import { crc32, createStoredZip } from "./qr-zip";

const t = (id: string, label: string, roomId: string | null, status: MenuQrTable["status"] = "active"): MenuQrTable => ({ id, label, roomId, status, qrPath: `/table/${id}` });
const rooms = [{ id: "hall", name: "1층 홀" }, { id: "up", name: "2층" }, { id: "roof", name: "루프탑" }];
const tables = [t("a", "T1", "hall"), t("b", "T2", "hall", "disabled"), t("c", "201", "up"), t("d", "202", "up"), t("e", "창가", null), t("f", "구석", "gone")];

test("QR 팝업은 배치도 룸 순서로 묶고, 룸이 없거나 사라진 룸의 테이블은 맨 끝 룸 미지정으로 모은다", () => {
  const groups = groupMenuQrTables(rooms, tables);
  assert.deepEqual(groups.map(group => [group.name, group.tables.map(table => table.label)]), [
    ["1층 홀", ["T1", "T2"]], ["2층", ["201", "202"]], ["루프탑", []], ["룸 미지정", ["창가", "구석"]],
  ]);
  assert.equal(shouldShowMenuQrRooms(groups), true);
  // A store without rooms: one plain list, no room switch.
  const plain = groupMenuQrTables([], tables);
  assert.equal(plain.length, 1);
  assert.equal(shouldShowMenuQrRooms(plain), false);
  assert.equal(matchesMenuQrSearch("테라스 12", "스1"), true);
  assert.equal(matchesMenuQrSearch("T10", "t1"), true);
  assert.equal(matchesMenuQrSearch("T10", "2"), false);
});

test("모두 받기의 파일명은 룸과 테이블 이름을 담고, 겹치지 않으며, 꺼진 테이블은 빼고, 전체는 룸별 폴더로 나눈다", () => {
  const groups = groupMenuQrTables(rooms, [...tables, t("g", "T1", "hall"), t("h", "A/1", "up"), t("i", "A:1", "up")]);
  const all = buildTableQrZipEntries(groups, { folders: true }).map(entry => entry.path);
  assert.deepEqual(all, [
    "1층 홀/1층 홀_T1.png", "1층 홀/1층 홀_T1 (2).png",
    "2층/2층_201.png", "2층/2층_202.png", "2층/2층_A-1.png", "2층/2층_A-1 (2).png",
    "룸 미지정/룸 미지정_창가.png", "룸 미지정/룸 미지정_구석.png",
  ]);
  const one = buildTableQrZipEntries([groups[1]], { folders: false }).map(entry => entry.path);
  assert.deepEqual(one, ["2층_201.png", "2층_202.png", "2층_A-1.png", "2층_A-1 (2).png"]);
  // No rooms at all: just the table names.
  assert.deepEqual(buildTableQrZipEntries(groupMenuQrTables([], [t("x", "테이블 1", null)]), { folders: true }).map(entry => entry.path), ["테이블 1.png"]);

  assert.equal(buildTableQrZipName("maison", "전체", 74), "arti-menu-maison-전체-qr-74개.zip");
  assert.equal(buildTableQrZipName("maison", "2층", 59), "arti-menu-maison-2층-qr-59개.zip");
  assert.equal(buildTableQrFileName("maison", "201", "2층"), "arti-menu-maison-2층-201-qr.png");
  assert.equal(buildTableQrFileName("maison", "T1", null), "arti-menu-maison-T1-qr.png");
  assert.equal(sanitizeQrFileName(' ..a<b>c|d?\u0007 '), "a-b-c-d-");
  assert.equal(sanitizeQrFileName("..."), "QR");
});

test("압축 파일은 표준 ZIP 구조(UTF-8 이름, 무압축)로 만들고 파일 내용과 CRC가 맞다", () => {
  const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3]);
  const zip = createStoredZip([{ path: "2층/2층_201.png", data: png }, { path: "2층/2층_202.png", data: new Uint8Array([9]) }], new Date(2026, 11, 7, 19, 42, 10));
  const view = new DataView(zip.buffer);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint16(6, true), 0x0800);
  assert.equal(view.getUint16(8, true), 0);
  assert.equal(view.getUint32(14, true), crc32(png));
  const nameLength = view.getUint16(26, true);
  assert.equal(new TextDecoder().decode(zip.slice(30, 30 + nameLength)), "2층/2층_201.png");
  assert.deepEqual(zip.slice(30 + nameLength, 30 + nameLength + png.length), png);
  const end = zip.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054b50);
  assert.equal(view.getUint16(end + 10, true), 2);
  // Known CRC-32 check value.
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
});
