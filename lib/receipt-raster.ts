import type { ReceiptDocument } from "@/lib/receipt-document";

/**
 * Draws a receipt document (lib/receipt-document.ts) as a black-and-white picture and packs it as ESC/POS raster
 * bytes, for the Windows connector (windows-connector/), which only forwards bytes to the printer. Same layout and
 * numbers as the Android app's ReceiptRenderer.kt / EscPos.kt: 80mm rolls print 576 dots, 58mm rolls 384 dots.
 * The connector adds the initialise, feed and cut commands around each receipt.
 */
const BASE = 24;
const SIDE = 16;
const GAP = 6;
const SIZE_FACTORS = { s: 0.85, m: 1, l: 1.5, xl: 2.4 } as const;
const ROWS_PER_BLOCK = 240;

export type ReceiptFont = { px: number; bold: boolean };
export type ReceiptMeasure = (text: string, font: ReceiptFont) => number;
export type ReceiptDrawOp =
  | { kind: "text"; text: string; x: number; baseline: number; font: ReceiptFont }
  | { kind: "fill"; x: number; y: number; width: number; height: number }
  | { kind: "stroke"; x: number; y: number; width: number; height: number; line: number };

export function receiptDotWidth(paper: string): number {
  return paper === "58" ? 384 : 576;
}

function font(size: string | undefined, bold: boolean | undefined): ReceiptFont {
  return { px: BASE * (SIZE_FACTORS[(size ?? "m") as keyof typeof SIZE_FACTORS] ?? 1), bold: Boolean(bold) };
}

const lineHeight = (f: ReceiptFont) => f.px * 1.25;
const descent = (f: ReceiptFont) => f.px * 0.24;

/** Greedy wrap that prefers spaces and breaks inside a word only when one word is wider than the line. */
export function wrapReceiptText(text: string, f: ReceiptFont, maxWidth: number, measure: ReceiptMeasure): string[] {
  if (!text) return [""];
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let current = "";
    for (const word of paragraph.split(" ")) {
      const candidate = current ? `${current} ${word}` : word;
      if (measure(candidate, f) <= maxWidth) { current = candidate; continue; }
      if (current) lines.push(current);
      current = "";
      let rest = [...word];
      while (rest.length > 1 && measure(rest.join(""), f) > maxWidth) {
        let count = 1;
        while (count < rest.length && measure(rest.slice(0, count + 1).join(""), f) <= maxWidth) count += 1;
        lines.push(rest.slice(0, count).join(""));
        rest = rest.slice(count);
      }
      current = rest.join("");
    }
    lines.push(current);
  }
  return lines;
}

/** Lays the blocks out top to bottom: the picture's size and what to draw. */
export function layoutReceipt(document: ReceiptDocument, measure: ReceiptMeasure): { width: number; height: number; ops: ReceiptDrawOp[] } {
  const width = receiptDotWidth(document.paper);
  const inner = width - SIDE * 2;
  const ops: ReceiptDrawOp[] = [];
  let y = 8;
  for (const block of document.blocks) {
    if (block.type === "text") {
      const f = font(block.size, block.bold);
      for (const line of wrapReceiptText(block.text, f, inner, measure)) {
        const x = block.align === "center" ? (width - measure(line, f)) / 2 : SIDE;
        y += lineHeight(f);
        ops.push({ kind: "text", text: line, x, baseline: y - descent(f), font: f });
      }
      y += GAP;
    } else if (block.type === "pair") {
      const f = font(block.size, block.bold);
      const rightWidth = measure(block.right, f);
      wrapReceiptText(block.left, f, inner - rightWidth - 16, measure).forEach((line, index) => {
        y += lineHeight(f);
        ops.push({ kind: "text", text: line, x: SIDE, baseline: y - descent(f), font: f });
        if (index === 0) ops.push({ kind: "text", text: block.right, x: width - SIDE - rightWidth, baseline: y - descent(f), font: f });
      });
      y += GAP;
    } else if (block.type === "rule") {
      y += 8;
      ops.push({ kind: "fill", x: SIDE, y, width: inner, height: 2 });
      y += 2 + 12;
    } else if (block.type === "box") {
      const f = font("m", true);
      const top = y + 4;
      y = top + 10;
      for (const line of wrapReceiptText(block.text, f, inner - 24, measure)) {
        y += lineHeight(f);
        ops.push({ kind: "text", text: line, x: SIDE + 12, baseline: y - descent(f), font: f });
      }
      y += 10;
      ops.push({ kind: "stroke", x: SIDE, y: top, width: inner, height: y - top, line: 3 });
      y += GAP + 4;
    }
  }
  return { width, height: Math.ceil(y) + 16, ops };
}

/**
 * Packs a black-and-white picture into `GS v 0` raster blocks (8 dots a byte, left dot in the high bit), in bands
 * of 240 rows because small printers keep only a short buffer.
 */
export function encodeEscPosRaster(width: number, height: number, isBlack: (x: number, y: number) => boolean): Uint8Array {
  const bytesPerRow = Math.ceil(width / 8);
  const bands = Math.ceil(height / ROWS_PER_BLOCK);
  const out = new Uint8Array(bands * 8 + bytesPerRow * height);
  let at = 0;
  for (let top = 0; top < height; top += ROWS_PER_BLOCK) {
    const rows = Math.min(ROWS_PER_BLOCK, height - top);
    out.set([0x1d, 0x76, 0x30, 0x00, bytesPerRow & 0xff, (bytesPerRow >> 8) & 0xff, rows & 0xff, (rows >> 8) & 0xff], at);
    at += 8;
    for (let y = top; y < top + rows; y += 1) {
      for (let column = 0; column < bytesPerRow; column += 1) {
        let value = 0;
        for (let bit = 0; bit < 8; bit += 1) {
          const x = column * 8 + bit;
          if (x < width && isBlack(x, y)) value |= 0x80 >> bit;
        }
        out[at] = value;
        at += 1;
      }
    }
  }
  return out;
}

const FONT_FAMILY = `Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`;
const cssFont = (f: ReceiptFont) => `${f.bold ? 700 : 400} ${f.px}px ${FONT_FAMILY}`;

/** Browser only: draws [document] on a canvas and returns its ESC/POS raster bytes. */
export async function renderReceiptEscPos(document: ReceiptDocument): Promise<Uint8Array> {
  if (typeof window !== "undefined" && window.document.fonts) {
    await Promise.all([window.document.fonts.load(cssFont({ px: BASE, bold: false }), "가A1"), window.document.fonts.load(cssFont({ px: BASE, bold: true }), "가A1")]).catch(() => undefined);
  }
  const canvas = window.document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("영수증을 그리지 못했어요.");
  const measure: ReceiptMeasure = (text, f) => { context.font = cssFont(f); return context.measureText(text).width; };
  const layout = layoutReceipt(document, measure);
  canvas.width = layout.width;
  canvas.height = layout.height;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, layout.width, layout.height);
  context.fillStyle = "#000";
  context.strokeStyle = "#000";
  context.textBaseline = "alphabetic";
  for (const op of layout.ops) {
    if (op.kind === "text") {
      context.font = cssFont(op.font);
      context.fillText(op.text, op.x, op.baseline);
    } else if (op.kind === "fill") {
      context.fillRect(op.x, op.y, op.width, op.height);
    } else {
      context.lineWidth = op.line;
      context.strokeRect(op.x, op.y, op.width, op.height);
    }
  }
  const pixels = context.getImageData(0, 0, layout.width, layout.height).data;
  return encodeEscPosRaster(layout.width, layout.height, (x, y) => {
    const index = (y * layout.width + x) * 4;
    return (pixels[index] * 299 + pixels[index + 1] * 587 + pixels[index + 2] * 114) / 1000 < 128;
  });
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
}
