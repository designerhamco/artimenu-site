/**
 * 템플릿 상세페이지 '쓸 수 있는 기능' 화면을 그 템플릿의 실제 미리보기에서 찍는다.
 * public/template-details/<템플릿>/ 에 그림을, lib/template-detail-shots.json 에 밝게 비출 자리를 적는다.
 *
 *   TEMPLATE_CAPTURE=1 npx next start -p 3322      (먼저 npm run build)
 *   npm run capture:template-details -- <템플릿,템플릿> [화면,화면]
 *     화면: design cover page images prices sale widget ad   (안 적으면 전부)
 *
 * 끝나면 모아 보기 그림의 자리와 '확인할 것'을 알려 준다. 그림은 반드시 눈으로 본다.
 * 템플릿마다 다른 색·글꼴·자리는 scripts/template-capture-options.json 에 적는다.
 */
import { chromium, type Page } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

import { catalogDesigns } from "../lib/catalog-designs";
import { getDetailFeaturePresentation } from "../lib/template-detail-features";
import { getPublicTemplateDetail } from "../lib/template-details";
import { CAPTURE_AD_IMAGE, capturePhoto, hasOptionPrices } from "../lib/template-capture-data";
import { buildStarterPreviewData } from "../lib/template-starter-preview";

const BASE = process.env.CAPTURE_BASE_URL ?? "http://localhost:3322";
const SHOTS = "lib/template-detail-shots.json";
const [idList, sceneList] = process.argv.slice(2);
const ids = (idList ?? "").split(",").filter(Boolean), only = sceneList?.split(",");
if (!ids.length) { console.log("템플릿 이름을 적어 주세요. 예: npm run capture:template-details -- cafe_van_gogh_a"); process.exit(1); }

type Look = { page: string; title: string; ink: string; sub: string; font?: "serif" | "sans" };
type Options = { looks?: string[]; auxiliary?: string; widgetTop?: boolean; saleScroll?: number };
const { looks: LOOKS, templates: OPTIONS } = JSON.parse(readFileSync("scripts/template-capture-options.json", "utf8")) as { looks: Record<string, Look>; templates: Record<string, Options> };
const FONTS = { serif: { ko: "nanum-myeongjo", en: "playfair-display" }, sans: { ko: "pretendard", en: "montserrat" } };
const shots = JSON.parse(readFileSync(SHOTS, "utf8")) as Record<string, { frames: string[]; spots: Record<string, number[]>; pages: string[] }>;
const notes: string[] = [];
type Box = { x: number; y: number; width: number; height: number } | null;
type Kind = "zoom" | "prices" | "sale" | "widget" | "ad" | "cover" | "still";
const percent = (box: NonNullable<Box>) => [box.x / 12.8, box.y / 7.2, box.width / 12.8, box.height / 7.2].map(value => +value.toFixed(2));

/** The page with the most menus (the first of them): a photo page would hide the colours that change. */
const fullestPage = (data: ReturnType<typeof buildStarterPreviewData>) => {
  const counts = data.pages.map(page => data.items.filter(item => data.categories.some(category => category.id === item.category_id && category.menu_page_id === page.id)).length);
  return counts.indexOf(Math.max(...counts)) + 1;
};

const targets = ids.map(id => {
  const design = catalogDesigns.find(entry => entry.id === id), detail = getPublicTemplateDetail(id);
  if (!design || !detail) throw new Error(`없는 템플릿이에요: ${id}`);
  const { album, info, supported } = getDetailFeaturePresentation(detail);
  const data = buildStarterPreviewData(design.templateKey as never, null, design.id === design.templateKey ? undefined : design.id);
  const photos = data.items.flatMap(item => { const url = capturePhoto(design.templateKey, item); return url ? [{ name: item.name, url }] : []; }).slice(0, 3);
  return { id, key: design.templateKey, standard: id !== design.templateKey, name: detail.name, album, info, supported, pages: data.pages.map(page => page.title), menuPage: fullestPage(data), photos, hasPrices: hasOptionPrices(data), covers: data.featuredSlides?.length ?? 0, options: OPTIONS[id] ?? {} };
});
type Target = typeof targets[number];

/** The three changed designs: different from each other, set per template or the first three looks. */
function designs(target: Target) {
  const names = target.options.looks ?? ["cream", "navy", "green"];
  return names.map(name => {
    const look = LOOKS[name];
    if (!look) throw new Error(`없는 색 이름이에요: ${name}`);
    const { title, ink, sub, page } = look;
    return encodeURIComponent(JSON.stringify({ pageBackground: page, ...(target.options.auxiliary ? { auxiliaryBackground: target.options.auxiliary === "title" ? title : target.options.auxiliary } : {}),
      ...(target.info.multiPage ? { sidebarBackground: title, sidebarActive: page, sidebarText: "#ffffff" } : {}),
      textColors: { brand: target.options.auxiliary === "title" ? "#ffffff" : title, category: title, pageTitle: title, product: ink, price: title, supporting: sub, information: sub }, ...(look.font ? { fontFamily: FONTS[look.font] } : {}) }));
  });
}

function scenes(target: Target): [name: string, query: string, kind: Kind][] {
  const { info, supported, pages } = target;
  const from = info.display ? `&page=${target.menuPage}` : info.multiPage ? `&page=${Math.min(2, pages.length)}` : "";
  // A drawing at the top of a page would hide the menu whose colours change.
  const plain = `${from}${info.multiPage ? "&widgetsPreview=off" : ""}`;
  const list: [string, string, Kind][] = [["design-1", plain, "still"], ...designs(target).map((value, index): [string, string, Kind] => [`design-${index + 2}`, `${plain}&designPreview=${value}`, "still"])];
  if (info.display || info.multiPage) list.push(...pages.slice(0, 4).map((_, index): [string, string, Kind] => [`page-${index + 1}`, `&page=${index + 1}`, "still"]));
  if (supported.cover) list.push(info.multiPage ? ["cover-1", "", "still"] : ["cover", "&coverPreview=on&coverImagesPreview=on&featuredPreview=on", "cover"]);
  if (supported.images) list.push(["images-1", `${from}&imagesPreview=on`, "zoom"]);
  if (supported.prices && target.hasPrices) list.push(["prices", `${from && "&page=1"}&capture=prices`, "prices"]);
  list.push(["sale", `${from && "&page=1"}&timeSalesPreview=on&capture=sale`, "sale"]);
  if (supported.widgets) list.push(["widget", `${from && "&page=1"}&widgetsPreview=on&capture=widget${target.options.widgetTop ? "&captureTop=1" : ""}`, "widget"]);
  if (!info.display) list.push(["ad", "&popupPreview=on&capture=ad", "ad"]);
  return only ? list.filter(([name]) => only.some(part => name.startsWith(part))) : list;
}

/** Runs in the page. `move` scrolls the part into view first; the second call measures it. */
function measure({ kind, move, album, phrase }: { kind: Kind; move: boolean; album: boolean; phrase: boolean }): Box {
  const dining = Boolean(document.querySelector(".aube-table-root"));
  const rect = (element: Element) => element.getBoundingClientRect();
  const on = (element: Element, x: number, y: number) => { const top = document.elementFromPoint(x, y); return Boolean(top && (element.contains(top) || top.contains(element))); };
  const seen = (element: Element) => { const r = rect(element); return r.width > 0 && r.height > 0 && r.x >= 0 && r.right <= 1282 && r.y >= 0 && r.bottom <= 712 && on(element, r.x + r.width / 2, r.y + r.height / 2); };
  const around = (boxes: DOMRect[]): Box => {
    if (!boxes.length) return null;
    const x = Math.min(...boxes.map(r => r.x)), y = Math.max(0, Math.min(...boxes.map(r => r.y)));
    return { x, y, width: Math.max(...boxes.map(r => r.right)) - x, height: Math.min(712, Math.max(...boxes.map(r => r.bottom))) - y };
  };
  const find = (list: Element[]) => {
    for (const element of list) {
      const r = rect(element);
      if (!r.width || r.x < 0 || r.x > 1270) continue;
      if (seen(element) && (!move || r.bottom < 650)) return element;
      if (move) { element.scrollIntoView({ block: "center" }); const now = rect(element); if (now.y >= 0 && now.y < 712 && on(element, now.x + now.width / 2, now.y + now.height / 2)) return element; }
    }
    return null;
  };
  // Keep the part clear of the fade and the notices at the bottom.
  const settle = (element: Element) => {
    // scrollIntoView also moves frames that a person cannot scroll: put those back.
    for (let frame = element.parentElement; frame; frame = frame.parentElement) if (/hidden|clip/.test(getComputedStyle(frame).overflowY)) frame.scrollTop = 0;
    let box = element.parentElement;
    while (box && box !== document.body && !(/auto|scroll/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight + 4)) box = box.parentElement;
    const own = box && box !== document.body ? box : null, frame = own ? rect(own) : { top: 0, bottom: 720 }, r = rect(element);
    const top = Math.max(own ? frame.top : 64, dining ? 60 : 0) + 8, low = Math.min(frame.bottom, 720) - (dining ? 176 : 112);
    let by = r.bottom > low ? r.bottom - low : r.top < top ? r.top - top : 0;
    if (by > 0 && r.top - by < top) by = Math.max(0, r.top - top);
    if (!dining && album && r.height > 470) by = r.bottom - 606;
    if (by) (own ?? document.scrollingElement!).scrollBy(0, by);
  };
  const words = [...document.querySelectorAll("body *")].filter(element => !element.children.length && element.textContent!.trim());

  if (kind === "widget") {
    const element = find([...document.querySelectorAll("[data-cafe-a-widget-block],[data-dining-widget]")]);
    if (!element) return null;
    if (move) settle(element);
    return around([rect(element)]);
  }
  if (kind === "sale") {
    // A multi-page sale may have words instead of a countdown: then the crossed-out price marks the item.
    const time = phrase ? find(words.filter(element => element.closest(".aube-table-item") && element.closest("del"))) : find(words.filter(element => { const text = element.textContent!.trim(); return (dining ? /^\d\d:\d\d:\d\d$/ : /^\d\d:\d\d:\d\d$|\d+시.*(부터|까지)|시부터|시까지|오전 .*까지|특별가/).test(text) && text.length < 40 && (!document.querySelector("[data-cafe-a-menu-item]") || Boolean(element.closest("[data-cafe-a-menu-item]"))); }));
    if (!time) return null;
    const priced = (element: Element) => [...element.querySelectorAll("*")].some(child => !child.children.length && /^[₩\s]*(\d{1,3}\.\d|\d{1,3}(,\d{3})+)\s*$/.test(child.textContent!));
    let item: Element = (phrase && time.closest(".aube-table-item")) || time;
    while (item.parentElement && !priced(item) && !(album && rect(item.parentElement).width > 460)) item = item.parentElement;
    while (album && !item.querySelector("img") && item.parentElement && rect(item.parentElement).width < 460 && rect(item.parentElement).height < 480) item = item.parentElement;
    if (phrase && rect(item).height > 470) item = item.querySelector(".aube-table-item-copy") ?? item;
    if (move) settle(item);
    while (!rect(item).width) item = item.parentElement!;
    const box = around([rect(item), rect(time)]);
    return box && box.width <= 760 && box.height <= 520 ? box : null;
  }
  // Prices: the option rows of the multi-page menu, or the option heads with up to four rows under them.
  const rows = [...document.querySelectorAll("[data-price-options]")], first = rows.length ? find(rows) : null;
  if (first) {
    const at = rect(first), visible = rows.filter(seen), column = visible.filter(row => Math.abs(rect(row).right - at.right) < 6).slice(0, 3), line = visible.filter(row => Math.abs(rect(row).bottom - at.bottom) < 30);
    if (album) return around(words.filter(word => (line.length >= column.length ? line : column).some(row => row.contains(word)) && rect(word).width).map(rect));
    const items = column.map(row => row.closest(".aube-table-item")).filter((item): item is Element => Boolean(item && rect(item).bottom < 628));
    return around((items.length ? items : column).map(rect));
  }
  const shown = words.filter(seen), heads = shown.filter(word => /^(HOT|ICE|REGULAR|LARGE|GLASS|BOTTLE|단품|세트|글라스|보틀|1피스|2피스|SINGLE|DOUBLE|\d+ ?(OZ|G|PCS?|ML)|S|M|L|R)$/i.test(word.textContent!.trim())).map(rect).sort((a, b) => a.y - b.y || a.x - b.x);
  if (!heads.length) return null;
  // Photo cards print the option beside its price: the whole line of cards is the part to look at.
  if (album) { const line = heads.filter(r => Math.abs(r.y - heads[0].y) < 8); return around([...line, ...shown.filter(word => /^[₩\s]*\d[\d.,]*$/.test(word.textContent!.trim())).map(rect).filter(r => Math.abs(r.y + r.height / 2 - line[0].y - line[0].height / 2) < 10)]); }
  const head = heads.filter(r => Math.abs(r.y - heads[0].y) < 8 && r.x - heads[0].x < 200), span = around(head)!;
  const prices = shown.filter(word => /^[₩R\s]*\d[\d.,]*$|^-$/.test(word.textContent!.trim())).map(rect).filter(r => r.right > span.x - 12 && r.x < span.x + span.width + 12 && r.y > span.y).sort((a, b) => a.y - b.y);
  const table: DOMRect[][] = [];
  for (const r of prices) {
    const last = table.at(-1);
    if (last && r.y - last[0].y <= 8) { last.push(r); continue; }
    if (table.length >= 4 || r.y > 590 || last && r.y - last[0].y > 190) break;
    table.push([r]);
  }
  return around([...head, ...table.flat()]);
}

/** What went wrong before: a product without its chip, and a representative price that ignores the running sale. */
const readCover = () => [...document.querySelectorAll(".cafe-a-featured-copy")].filter(element => element.getBoundingClientRect().width).map(element => ({ text: (element as HTMLElement).innerText.replace(/\s+/g, " "), price: /\d/.test(element.textContent ?? "") }));

const browser = await chromium.launch();
async function posters(target: Target) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } }), title = LOOKS[target.options.looks?.[0] ?? "cream"].title;
  const copy = ["오늘의 추천 메뉴", "이번 주 특별 메뉴", "새로 나왔어요"], tint = ["#F2E6D3", "#E4EBDD", "#E3E9F2"], images: Buffer[] = [];
  for (let i = 0; i < 3 && target.photos.length; i++) {
    const photo = target.photos[i % target.photos.length], image = (await sharp(join("public", photo.url)).resize(1080, 980, { fit: "cover" }).jpeg().toBuffer()).toString("base64");
    await page.setContent(`<style>*{margin:0;box-sizing:border-box}body{width:1080px;height:1350px;background:${tint[i]};color:#1c1a18;font-family:"Apple SD Gothic Neo","Noto Sans KR",sans-serif;text-align:center}img{display:block}h1{font-size:104px;letter-spacing:-.05em;margin-top:62px;font-weight:800}p{font-size:52px;margin-top:22px;color:${title};font-weight:600}</style><img src="data:image/jpeg;base64,${image}"><h1>${photo.name}</h1><p>${copy[i]}</p>`);
    images.push(await page.screenshot({ type: "jpeg", quality: 88 }));
  }
  await page.close();
  return images;
}

const ready = async (page: Page, target: Target) => {
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.querySelectorAll("body *")].slice(0, 400).some(element => Object.keys(element).some(name => name.startsWith("__reactFiber"))), undefined, { timeout: 15000 });
  await page.waitForTimeout(target.info.display ? 4200 : 2000);
};

async function capture(target: Target, [name, query, kind]: [string, string, Kind], ads: Buffer[]) {
  const say = (text: string) => notes.push(`${target.id} · ${name}: ${text}`), dir = `public/template-details/${target.id}`;
  mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.25, reducedMotion: "reduce", locale: "ko-KR" }), page = await context.newPage();
  // tsx wraps named functions with __name, which does not exist inside the page.
  await page.addInitScript("globalThis.__name = value => value");
  const shot = async (file: string) => { await sharp(await page.screenshot({ type: "png" })).webp({ quality: 74 }).toFile(`${dir}/${file}.webp`); };
  let phrase = false;
  const find = (move: boolean) => page.evaluate(measure, { kind, move, album: target.album, phrase });
  await page.route(`**${CAPTURE_AD_IMAGE}*`, route => route.fulfill({ body: ads[Number(/(\d)\.jpg/.exec(route.request().url())![1]) - 1], contentType: "image/jpeg" }));
  const open = async (search: string) => { await page.goto(`${BASE}/templates/${target.key}/preview?${target.standard ? `design=${target.id}&` : ""}device=${target.info.display ? "pc" : "tablet"}&orientation=landscape&view=actual&embedded=1${search.includes("&capture=") ? "" : "&capture=1"}${search}`, { waitUntil: "load", timeout: 60000 }); await ready(page, target); };
  try {
    await open(query);
    if (kind === "still") await shot(name);
    if (kind === "cover") {
      const dots = page.locator("[data-cafe-a-cover-indicators] button:visible"), count = Math.min(3, target.covers);
      if (count < 3) say(`대표 사진이 ${count}장이에요 (3장 권장)`);
      for (let i = 0; i < count; i++) {
        if (count > 1) { await dots.nth(i).click({ force: true }); await page.waitForTimeout(900); }
        await shot(`cover-${i + 1}`);
        const [copy] = await page.evaluate(readCover);
        if (!copy?.price) say(`${i + 1}번째 사진에 대표 상품이나 가격이 없어요`);
      }
    }
    if (kind === "ad") {
      if (!ads.length) { say("자기 상품 사진이 없어 광고 그림을 만들 수 없어요"); return; }
      for (let i = 1; i <= 3; i++) {
        await shot(`ad-${i}`);
        if (i < 3) { await page.locator("[role=dialog] button[aria-label*='다음'], button[aria-label*='광고'][aria-label*='다음']").first().click({ timeout: 2000 }); await page.waitForTimeout(1100); }
      }
    }
    if (kind === "zoom") {
      const pick = (move: boolean) => page.evaluate(({ move }) => {
        const all = [...document.querySelectorAll<HTMLElement>("button[aria-label*='크게 보기']")].filter(button => button.getBoundingClientRect().width);
        const clear = (button: HTMLElement) => { const r = button.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.y > 0 && r.bottom < 690 && button.contains(top); };
        if (move && !all.some(clear)) for (const button of all) { button.scrollIntoView({ block: "center" }); if (clear(button)) break; }
        const list = all.filter(clear), button = list[Math.min(1, list.length - 1)];
        if (!button) return null;
        button.dataset.pick = "1"; const r = button.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      }, { move });
      await pick(true); await page.waitForTimeout(500);
      const box = await pick(false);
      if (!box) { say("크게 볼 상품 사진을 못 찾았어요"); return; }
      await shot("images-1"); shots[target.id].spots.images = percent(box);
      await page.locator("[data-pick='1']").first().click(); await page.waitForSelector("[role=dialog] img", { timeout: 6000 }); await page.waitForTimeout(1200);
      await shot("images-2");
    }
    if (kind === "prices" || kind === "sale" || kind === "widget") {
      // In a menu with pages, look for the first page that has it.
      const look = async () => { for (let number = 1; !(await find(true)) && number < target.pages.length && query.includes("&page="); number++) await open(query.replace(/&page=\d+/, `&page=${number + 1}`)); return find(false); };
      if (!(await look()) && kind === "sale" && target.info.multiPage) { phrase = true; await open(query); await look(); }
      if (kind === "sale" && target.options.saleScroll) await page.evaluate(by => { for (const element of document.querySelectorAll("body *")) if (/auto|scroll/.test(getComputedStyle(element).overflowY) && element.scrollHeight > element.clientHeight + 40 && element.clientWidth > 800) element.scrollTop += by; }, target.options.saleScroll);
      await page.waitForTimeout(600);
      const box = await find(false);
      if (!box) { say("보여 줄 자리를 못 찾았어요. 샘플 메뉴에 이 기능이 들어 있는지 봐 주세요"); return; }
      await shot(name); shots[target.id].spots[name] = percent(box);
    }
    const gray = await page.evaluate(() => [...document.images].some(image => {
      const r = image.getBoundingClientRect(), y = r.y + Math.min(r.height / 2, 30);
      return image.currentSrc.includes("placeholder") && r.width > 20 && y > 0 && y < 660 && image.parentElement!.contains(document.elementFromPoint(r.x + r.width / 2, y));
    }));
    if (gray) say("회색 사진 자리가 보여요. 자기 사진을 넣어 주세요");
  } catch (error) { say(`찍지 못했어요 (${String(error).split("\n")[0]})`); } finally { await context.close(); }
}

const pixels = (file: string) => sharp(file).resize(160, 90, { fit: "fill" }).removeAlpha().raw().toBuffer();
const queue: (() => Promise<void>)[] = [];
for (const target of targets) {
  shots[target.id] = { frames: [], spots: shots[target.id]?.spots ?? {}, pages: target.pages };
  const list = scenes(target), ads = list.some(([, , kind]) => kind === "ad") ? await posters(target) : [];
  queue.push(...list.map(scene => () => capture(target, scene, ads)));
}
await Promise.all([1, 2, 3, 4, 5, 6].map(async () => { for (let job; (job = queue.shift());) await job(); }));
await browser.close();

for (const { id } of targets) {
  const dir = `public/template-details/${id}`, files = existsSync(dir) ? readdirSync(dir).filter(file => file.endsWith(".webp")).sort() : [];
  // Two cover screens that look the same are shown once.
  const kept: string[] = [];
  for (const file of files) {
    const data = await pixels(join(dir, file)); let same = false;
    for (const other of file.startsWith("cover-") ? kept.filter(name => name.startsWith("cover-")) : []) { const before = await pixels(join(dir, `${other}.webp`)); same ||= data.reduce((sum, value, index) => sum + Math.abs(value - before[index]), 0) / data.length < 0.8; }
    if (!same) kept.push(file.slice(0, -5));
  }
  shots[id].frames = kept;
  const tiles = await Promise.all(kept.map(async (name, index) => ({ input: await sharp(join(dir, `${name}.webp`)).resize(480, 270).composite(shots[id].spots[name.replace(/-1$/, "")] && !/-2$/.test(name) ? [{ input: Buffer.from(`<svg width="480" height="270"><rect x="${shots[id].spots[name.replace(/-1$/, "")][0]}%" y="${shots[id].spots[name.replace(/-1$/, "")][1]}%" width="${shots[id].spots[name.replace(/-1$/, "")][2]}%" height="${shots[id].spots[name.replace(/-1$/, "")][3]}%" fill="none" stroke="#FF4600" stroke-width="3"/></svg>`) }] : []).toBuffer(), left: (index % 4) * 488, top: Math.floor(index / 4) * 278 })));
  const sheet = join(tmpdir(), `template-capture-${id}.jpg`);
  await sharp({ create: { width: 1944, height: Math.ceil(kept.length / 4) * 278, channels: 3, background: "#888" } }).composite(tiles).jpeg({ quality: 88 }).toFile(sheet);
  console.log(`모아 보기 ${id}: ${sheet}`);
}
writeFileSync(SHOTS, `{\n${Object.keys(shots).sort().map(id => `  "${id}": ${JSON.stringify(shots[id])}`).join(",\n")}\n}\n`);
console.log(notes.length ? `\n확인할 것\n${notes.map(note => `- ${note}`).join("\n")}` : "\n걸린 것이 없어요. 모아 보기 그림을 눈으로 확인해 주세요.");
