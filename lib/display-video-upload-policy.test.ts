import assert from "node:assert/strict";
import test from "node:test";

import {
  DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES,
  DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB,
  DISPLAY_VIDEO_UPLOAD_RECOMMENDED_DURATION,
  DISPLAY_VIDEO_UPLOAD_RECOMMENDED_FILE_SIZE_MB,
  DISPLAY_VIDEO_ORPHAN_GRACE_MS,
  getNewDisplayVideoFileProblem,
  getOrphanDisplayVideoPaths,
  getUploadedDisplayVideoPaths,
  isDisplayVideoCountAllowed,
  isDisplayVideoUploadIncluded,
} from "./display-video-upload-policy";

test("활성 Display 월·연 구독에는 동영상 파일 업로드를 기본 포함한다", () => {
  for (const productKey of ["business_display_monthly", "business_display_yearly"]) {
    assert.equal(
      isDisplayVideoUploadIncluded({
        templateKey: "display_menu_a",
        productKey,
        accessReason: "active",
        canEdit: true,
      }),
      true,
    );
  }
});

test("다른 서비스·비활성 lifecycle·읽기 전용 접근은 fail closed 한다", () => {
  const cases = [
    { templateKey: "cafe_design_a", productKey: "business_display_monthly", accessReason: "active", canEdit: true },
    { templateKey: "display_menu_a", productKey: "business_basic_single_monthly", accessReason: "active", canEdit: true },
    { templateKey: "display_menu_a", productKey: "business_display_monthly", accessReason: "inactive_entitlement", canEdit: true },
    { templateKey: "display_menu_a", productKey: "business_display_monthly", accessReason: "active", canEdit: false },
  ] as const;

  cases.forEach((input) => assert.equal(isDisplayVideoUploadIncluded(input), false));
});

test("초기 비용 보호용 동영상 제한을 고정한다", () => {
  assert.equal(DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES, 2);
  assert.equal(DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB, 30);
  assert.equal(DISPLAY_VIDEO_UPLOAD_RECOMMENDED_FILE_SIZE_MB, 20);
  assert.equal(DISPLAY_VIDEO_UPLOAD_RECOMMENDED_DURATION, "5~15초");
});

function promotionVideo(videoPath: string | null) {
  return { pageType: "promotion", promotion: { mediaType: "video", videoPath, videoSource: videoPath ? "upload" : null } };
}

test("직접 올린 영상 경로는 프로모션 영상 페이지에서만 중복 없이 센다", () => {
  const paths = getUploadedDisplayVideoPaths([
    promotionVideo("menu-sites/m/draft/display-videos/a.mp4"),
    promotionVideo("menu-sites/m/draft/display-videos/a.mp4"),
    promotionVideo("menu-sites/m/draft/display-videos/b.mp4"),
    promotionVideo(null),
    { pageType: "menu", promotion: { mediaType: "video", videoPath: "menu-sites/m/draft/display-videos/c.mp4" } },
  ]);
  assert.deepEqual([...paths].sort(), ["menu-sites/m/draft/display-videos/a.mp4", "menu-sites/m/draft/display-videos/b.mp4"]);
});

test("영상 개수는 한도까지 허용하고, 예전에 넘긴 메뉴판은 늘리지만 않으면 저장할 수 있다", () => {
  assert.equal(isDisplayVideoCountAllowed(DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES, 0), true);
  assert.equal(isDisplayVideoCountAllowed(DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES + 1, 0), false);
  assert.equal(isDisplayVideoCountAllowed(DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES + 1, DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES + 1), true);
  assert.equal(isDisplayVideoCountAllowed(DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES + 2, DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES + 1), false);
});

test("쓰이지 않는 영상 파일은 하루가 지난 것만 정리 대상이다", () => {
  const nowMs = Date.parse("2026-12-07T12:00:00Z");
  const old = new Date(nowMs - DISPLAY_VIDEO_ORPHAN_GRACE_MS - 1000).toISOString();
  const fresh = new Date(nowMs - 60_000).toISOString();
  const folder = "menu-sites/m/draft/display-videos";
  const result = getOrphanDisplayVideoPaths({
    folder,
    nowMs,
    referencedPaths: new Set([`${folder}/used.mp4`]),
    files: [
      { name: "used.mp4", created_at: old },
      { name: "old.mp4", created_at: old },
      { name: "fresh.mp4", created_at: fresh },
      { name: "unknown.mp4", created_at: null },
      { name: ".emptyFolderPlaceholder", created_at: old },
    ],
  });
  assert.deepEqual(result, [`${folder}/old.mp4`]);
});

test("새로 쓰는 영상 파일은 이 메뉴판 폴더에 있고 MP4·최대 크기 안이어야 한다", () => {
  const folder = "menu-sites/m/draft/display-videos";
  const max = DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB * 1024 * 1024;
  const files = [
    { name: "ok.mp4", metadata: { size: max, mimetype: "video/mp4" } },
    { name: "big.mp4", metadata: { size: max + 1, mimetype: "video/mp4" } },
    { name: "mov.mp4", metadata: { size: 1000, mimetype: "video/quicktime" } },
    { name: "nometa.mp4", metadata: null },
  ];
  const check = (path: string) => getNewDisplayVideoFileProblem({ folder, newPaths: [path], files })?.reason ?? null;

  assert.equal(check(`${folder}/ok.mp4`), null);
  assert.equal(check(`${folder}/big.mp4`), "too_large");
  assert.equal(check(`${folder}/mov.mp4`), "not_mp4");
  assert.equal(check(`${folder}/nometa.mp4`), "too_large");
  assert.equal(check(`${folder}/gone.mp4`), "missing");
  assert.equal(check("menu-sites/other/draft/display-videos/x.mp4"), "foreign");
});
