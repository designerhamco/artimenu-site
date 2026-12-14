import sharp from "sharp";

import { INQUIRY_ATTACHMENT_MAX_EDGE } from "./inquiry-attachments";

const INPUT_FORMATS = new Set(["jpeg", "png", "webp"]);

/**
 * 올라온 사진을 다시 그려 저장할 모양으로 만든다: 방향 바로잡기, 긴 쪽 2000px 이하, WebP.
 * sharp 는 기본으로 EXIF(위치 정보 포함) 를 남기지 않는다.
 */
export async function prepareInquiryAttachmentImage(bytes: Uint8Array) {
  try {
    const image = sharp(bytes, { limitInputPixels: 60_000_000, failOn: "error" });
    const metadata = await image.metadata();
    if (!metadata.format || !INPUT_FORMATS.has(metadata.format) || (metadata.pages ?? 1) > 1) {
      throw new Error("invalid image");
    }
    const { data, info } = await image
      .rotate()
      .resize(INQUIRY_ATTACHMENT_MAX_EDGE, INQUIRY_ATTACHMENT_MAX_EDGE, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    return { bytes: new Uint8Array(data), width: info.width, height: info.height };
  } catch {
    throw new Error("사진을 읽을 수 없어요. JPG나 PNG 사진으로 다시 올려 주세요.");
  }
}
