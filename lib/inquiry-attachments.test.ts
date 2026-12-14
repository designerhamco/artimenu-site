import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";

import { prepareInquiryAttachmentImage } from "./inquiry-attachment-image";
import { getInquiryPhotoTargetSize } from "./inquiry-attachment-shrink";
import {
  INQUIRY_ATTACHMENT_MAX_COUNT,
  createInquiryAttachmentPath,
  isOwnInquiryAttachmentPath,
  parseInquiryAttachments,
  validateInquiryAttachmentOriginal,
} from "./inquiry-attachments";

const userId = "d795dd7d-bd99-4e7e-a644-600e08643ddd";
const otherId = "1f0c6a52-6b0e-4d2d-9a3c-0b7e3c1d2e4f";
const path = (id = userId) => `${id}/0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d.webp`;

test("attachment paths stay inside the owner's folder", () => {
  assert.equal(isOwnInquiryAttachmentPath(userId, path()), true);
  assert.equal(isOwnInquiryAttachmentPath(userId, createInquiryAttachmentPath(userId)), true);
  for (const bad of [path(otherId), `${userId}/../${path(otherId)}`, `${path()}?x=1`, path().replace(".webp", ".png"), `a/${path()}`, 42, null]) {
    assert.equal(isOwnInquiryAttachmentPath(userId, bad), false, String(bad));
  }
});

test("saved attachments are parsed defensively and capped at three", () => {
  const item = (n: number) => ({ path: `${userId}/0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4${n}.webp`, name: `p${n}.jpg`, size: 1000, width: 10, height: 20 });
  const parsed = parseInquiryAttachments(JSON.stringify([item(1), item(1), { ...item(2), size: -1 }, item(3), item(4), item(5), item(6)]));
  assert.deepEqual(parsed.map(attachment => attachment.name), ["p1.jpg", "p3.jpg", "p4.jpg"]);
  assert.equal(parsed.length, INQUIRY_ATTACHMENT_MAX_COUNT);
  assert.deepEqual(parseInquiryAttachments("not json"), []);
  assert.deepEqual(parseInquiryAttachments(null), []);
  assert.equal(parseInquiryAttachments([{ ...item(1), name: "\u0000" }])[0].name, "첨부 사진");
});

test("original files: images up to 10MB, HEIC by extension", () => {
  assert.equal(validateInquiryAttachmentOriginal({ name: "a.jpg", type: "image/jpeg", size: 9 * 1024 * 1024 }), null);
  assert.equal(validateInquiryAttachmentOriginal({ name: "a.heic", type: "", size: 1000 }), null);
  assert.match(validateInquiryAttachmentOriginal({ name: "a.jpg", type: "image/jpeg", size: 11 * 1024 * 1024 }) ?? "", /10MB/);
  assert.match(validateInquiryAttachmentOriginal({ name: "a.pdf", type: "application/pdf", size: 1000 }) ?? "", /사진만/);
  assert.match(validateInquiryAttachmentOriginal({ name: "a.gif", type: "image/gif", size: 1000 }) ?? "", /사진만/);
});

test("photos are shrunk to a 2000px long edge without upscaling", () => {
  assert.deepEqual(getInquiryPhotoTargetSize(4032, 3024), { width: 2000, height: 1500 });
  assert.deepEqual(getInquiryPhotoTargetSize(1170, 2532), { width: 924, height: 2000 });
  assert.deepEqual(getInquiryPhotoTargetSize(800, 600), { width: 800, height: 600 });
});

test("the server re-encodes to WebP, limits the size and drops metadata", async () => {
  const input = await sharp({ create: { width: 3000, height: 1000, channels: 3, background: "#c33" } })
    .jpeg()
    .withMetadata({ exif: { IFD0: { Copyright: "secret-location" } } })
    .toBuffer();
  const result = await prepareInquiryAttachmentImage(new Uint8Array(input));
  assert.deepEqual([result.width, result.height], [2000, 667]);
  const metadata = await sharp(result.bytes).metadata();
  assert.equal(metadata.format, "webp");
  assert.equal(metadata.exif, undefined);
  await assert.rejects(prepareInquiryAttachmentImage(new TextEncoder().encode("not an image")), /사진을 읽을 수 없어요/);
});
