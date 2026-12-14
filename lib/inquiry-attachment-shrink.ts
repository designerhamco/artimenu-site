import { INQUIRY_ATTACHMENT_MAX_EDGE, INQUIRY_ATTACHMENT_UPLOAD_MAX_BYTES } from "@/lib/inquiry-attachments";

const QUALITIES = [0.88, 0.78, 0.66];

/** 사진의 긴 쪽이 maxEdge 를 넘지 않게 줄인 크기. */
export function getInquiryPhotoTargetSize(width: number, height: number, maxEdge = INQUIRY_ATTACHMENT_MAX_EDGE) {
  const scale = Math.min(1, maxEdge / Math.max(width, height, 1));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

function toBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
}

/**
 * 브라우저에서 사진을 긴 쪽 2000px JPEG 로 줄인다 (휴대폰 원본 5~8MB → 보통 1MB 안쪽).
 * 투명한 부분은 흰색으로 채운다. 열 수 없는 형식(일부 브라우저의 HEIC 등)은 오류.
 */
export async function shrinkInquiryPhoto(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("이 사진은 열 수 없어요. JPG나 PNG로 바꿔 올려 주세요.");
  }
  try {
    const size = getInquiryPhotoTargetSize(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("사진을 줄이지 못했어요. 다시 시도해 주세요.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    for (const quality of QUALITIES) {
      const blob = await toBlob(canvas, quality);
      if (blob && blob.size <= INQUIRY_ATTACHMENT_UPLOAD_MAX_BYTES) return blob;
    }
    throw new Error("사진이 너무 커요. 다른 사진을 골라 주세요.");
  } finally {
    bitmap.close();
  }
}
