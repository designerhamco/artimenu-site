/**
 * A minimal .xlsx writer for 매출 엑셀 내려받기 (2026-12-30). An .xlsx file is a ZIP of small XML files, so the stored ZIP
 * writer of the QR dialog is enough — no spreadsheet library. Text goes in as inline strings (UTF-8, so Korean opens
 * correctly in Excel, Numbers and Google Sheets) and numbers as real number cells with a thousands separator.
 */
import { createStoredZip } from "./qr-zip";

export type XlsxCell = string | number | null | { value: string | number; bold?: boolean };
export type XlsxSheet = {
  name: string;
  rows: XlsxCell[][];
  /** Column widths in characters; columns left out use Excel's default. */
  widths?: number[];
  /** How many leading rows are headings (bold). */
  headRows?: number;
};

const escapeXml = (value: string) => value
  // Characters XML 1.0 does not allow would make Excel refuse the file.
  .replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A1-style column letters: 0 → A, 26 → AA. */
export function xlsxColumn(index: number) {
  let name = "";
  for (let value = index + 1; value > 0; value = Math.floor((value - 1) / 26)) name = String.fromCharCode(65 + ((value - 1) % 26)) + name;
  return name;
}

/** Sheet names: 31 characters at most, none of \ / ? * [ ] :, and no duplicates. */
export function xlsxSheetNames(names: readonly string[]) {
  const used = new Set<string>();
  return names.map((raw, index) => {
    const base = raw.replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 31) || `Sheet${index + 1}`;
    let name = base;
    for (let copy = 2; used.has(name.toLowerCase()); copy += 1) { const tail = ` (${copy})`; name = base.slice(0, 31 - tail.length) + tail; }
    used.add(name.toLowerCase());
    return name;
  });
}

// Style ids: 0 text, 1 bold text, 2 number (#,##0), 3 bold number.
function cellXml(cell: XlsxCell, ref: string, headRow: boolean) {
  if (cell === null || cell === "") return "";
  const value = typeof cell === "object" ? cell.value : cell;
  const bold = headRow || (typeof cell === "object" && cell.bold === true);
  if (typeof value === "number") return Number.isFinite(value) ? `<c r="${ref}" s="${bold ? 3 : 2}"><v>${value}</v></c>` : "";
  return `<c r="${ref}" t="inlineStr"${bold ? ' s="1"' : ""}><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
}

function sheetXml(sheet: XlsxSheet) {
  const cols = sheet.widths?.length ? `<cols>${sheet.widths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join("")}</cols>` : "";
  const rows = sheet.rows.map((row, rowIndex) => {
    const cells = row.map((cell, columnIndex) => cellXml(cell, `${xlsxColumn(columnIndex)}${rowIndex + 1}`, rowIndex < (sheet.headRows ?? 0))).join("");
    return cells ? `<row r="${rowIndex + 1}">${cells}</row>` : "";
  }).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${cols}<sheetData>${rows}</sheetData></worksheet>`;
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">`
  + `<fonts count="2"><font><sz val="11"/><name val="Malgun Gothic"/></font><font><b/><sz val="11"/><name val="Malgun Gothic"/></font></fonts>`
  + `<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>`
  + `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>`
  + `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>`
  + `<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>`
  + `<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="3" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs>`
  + `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

/** Builds the bytes of an .xlsx workbook with one worksheet per entry. */
export function createXlsx(sheets: readonly XlsxSheet[], date = new Date()): Uint8Array {
  if (!sheets.length) throw new Error("A workbook needs at least one sheet.");
  const encoder = new TextEncoder();
  const names = xlsxSheetNames(sheets.map(sheet => sheet.name));
  const head = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`;
  const files = [
    { path: "[Content_Types].xml", text: `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>` },
    { path: "_rels/.rels", text: `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { path: "xl/workbook.xml", text: `${head}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((name, index) => `<sheet name="${escapeXml(name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join("")}</sheets></workbook>` },
    { path: "xl/_rels/workbook.xml.rels", text: `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { path: "xl/styles.xml", text: STYLES },
    ...sheets.map((sheet, index) => ({ path: `xl/worksheets/sheet${index + 1}.xml`, text: sheetXml(sheet) })),
  ];
  return createStoredZip(files.map(file => ({ path: file.path, data: encoder.encode(file.text) })), date);
}
