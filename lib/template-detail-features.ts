import { getCatalogDesign } from "./catalog-designs";
import { getTemplateCapabilities } from "./template-capabilities";
import { getTemplateDetailInfo, type PublicTemplateDetail } from "./template-details";
import shots from "./template-detail-shots.json";

/** A box on the screen in percent: left, top, width, height. */
export type DetailSpot = readonly [number, number, number, number];
export type DetailFrame = { image: string; label?: string };

/**
 * One feature of a template = one screen (2026-12-31):
 * - `frames`: still screens that keep changing (a single frame just stays)
 * - `spot`: the part to look at stays bright, the rest goes dark
 * - `tap`: the spot is pressed, then the next frame opens (product photo → large photo)
 * - `monitors`: the frames side by side on TVs
 * - `video`: the first frame is the poster
 */
export type TemplateDetailFeature = {
  id: string; label: string; title: string; description: string;
  kind: "frames" | "spot" | "tap" | "monitors" | "video";
  frames: readonly DetailFrame[]; spot?: DetailSpot; video?: string;
};

/** What the capture run found per template: the frame files and the boxes measured on the real screen. */
type Shots = { frames: string[]; spots: Partial<Record<string, number[]>>; pages: string[] };
const SHOTS = shots as Record<string, Shots>;

/** The video page of each Display design, played on its detail page. */
const DISPLAY_VIDEOS: Partial<Record<string, string>> = {
  display_menu_a: "/menu-templates/display_menu_a/summer-blue-iced-drink.mp4",
  display_burger_a: "/menu-templates/display_burger_a/burger.mp4",
  display_bakery_a: "/menu-templates/display_bakery_a/espresso.mp4",
};

export function getDetailFeaturePresentation(template: PublicTemplateDetail) {
  const info = getTemplateDetailInfo(template);
  const design = getCatalogDesign(template.key);
  const capabilities = getTemplateCapabilities(design?.templateKey ?? template.key);
  const album = design?.itemLayout === "album";
  return { album, info, supported: {
    cover: !info.display && capabilities.menuCover.coverMode !== "none",
    images: !info.display && capabilities.menuItemImages,
    prices: info.display || (!(album && !info.multiPage) && (capabilities.priceOptions || Boolean(capabilities.supportsBasicPriceColumns))),
    widgets: !info.display && capabilities.menuWidgets.enabled,
  } };
}

/**
 * The feature buttons of a template: only what the design supports, always shown on that template's own menu.
 * Call, order, languages and the pickup board are left out on purpose (the same for every template).
 */
export function getTemplateDetailFeatures(template: PublicTemplateDetail): TemplateDetailFeature[] {
  const shot = SHOTS[template.key];
  if (!shot) return [];
  const { album, info, supported } = getDetailFeaturePresentation(template);
  const has = (name: string) => shot.frames.includes(name);
  const frame = (name: string, label?: string): DetailFrame => ({ image: `/template-details/${template.key}/${name}.webp`, ...(label ? { label } : {}) });
  const run = (prefix: string, labels: readonly (string | undefined)[] = []) => [1, 2, 3, 4].filter(n => has(`${prefix}-${n}`)).map(n => frame(`${prefix}-${n}`, labels[n - 1]));
  const spot = (name: string) => shot.spots[name] as unknown as DetailSpot | undefined;
  const pages = run("page", shot.pages);

  const design: TemplateDetailFeature = { id: "design", label: "디자인 편집", kind: "frames", title: "색과 글꼴을 우리 매장답게",
    description: "배경색, 글자색, 한글·영문 글꼴을 직접 골라요. 바꾼 모습을 바로 보면서 정할 수 있어요.", frames: run("design", ["원래 디자인", "배경색 · 글자색", "색과 글꼴 함께", "또 다른 색과 글꼴"]) };
  const prices = (title: string): TemplateDetailFeature => ({ id: "prices", label: "가격 옵션", kind: "spot", title,
    description: "같은 메뉴라도 구성마다 다른 가격을 나란히 보여줘요. 옵션 이름은 자유롭게 정해요.", frames: has("prices") ? [frame("prices")] : [], spot: spot("prices") });
  const sale: TemplateDetailFeature = { id: "sale", label: "기간 할인", kind: "spot", title: "정해 둔 시간에만 할인 가격",
    description: "시간이 되면 할인 가격이 저절로 나타나고, 끝나면 원래 가격으로 돌아가요.", frames: has("sale") ? [frame("sale")] : [], spot: spot("sale") };
  const images: TemplateDetailFeature = { id: "images", label: "상품 이미지", kind: "tap", title: "사진을 누르면 크게 보여요",
    description: album ? "메뉴마다 큰 사진을 보여주고, 누르면 화면 가득 자세히 볼 수 있어요." : "메뉴 옆에 사진을 넣고, 누르면 화면 가득 자세히 볼 수 있어요.", frames: has("images-2") ? run("images") : [], spot: spot("images") };
  const widget: TemplateDetailFeature = { id: "widget", label: "위젯", kind: "spot", title: "메뉴 사이에 매장 소식",
    description: "사진과 글을 묶어 이벤트나 안내를 원하는 자리에 넣어요.", frames: has("widget") ? [frame("widget")] : [], spot: spot("widget") };
  const ad: TemplateDetailFeature = { id: "ad", label: "광고", kind: "frames", title: "첫 화면에 띄우는 광고",
    description: "메뉴판을 열면 팝업으로 먼저 알려요. 이미지는 3장까지 차례로 넘어가요.", frames: run("ad") };

  const video = DISPLAY_VIDEOS[template.key];
  const features: (TemplateDetailFeature | false)[] = info.display ? [
    design,
    { id: "screens", label: "화면 구성", kind: "frames", title: "페이지마다 다른 화면 구성", description: "메뉴만 가득 채우거나, 사진과 반반 나누거나, 이미지 한 장으로 채워요.", frames: pages },
    // Only the templates whose own menu has a video page (always the last one, after the still pages above).
    video !== undefined && { id: "video", label: "홍보 영상", kind: "video", title: "영상으로 시선을 끌어요", description: "영상 페이지를 넣으면 소리 없이 반복 재생돼요. MP4를 올리거나 링크를 붙여 넣어요.",
      frames: [{ image: `/template-details/${template.key}/video.jpg` }], video },
    { id: "multi", label: "TV 여러 대", kind: "monitors", title: "TV마다 다른 페이지를", description: "디스플레이 하나로 TV 여러 대에 페이지를 나눠 띄워요.", frames: pages.slice(0, 3) },
    prices("옵션마다 다른 가격을 한 줄에"), sale,
  ] : info.multiPage ? [
    supported.cover && { id: "cover", label: "커버 페이지", kind: "frames", title: "첫 화면은 커버 페이지로", description: "매장 이름과 소개를 담은 커버가 먼저 손님을 맞고, 넘기면 메뉴가 나와요.",
      frames: [frame("cover-1", "커버"), ...pages.slice(0, 1)] },
    { id: "pages", label: "페이지 구성", kind: "frames", title: "페이지를 나눠 차례로", description: "코스, 단품, 음료처럼 페이지를 나누고 한 줄이나 두 줄로 보여줘요.", frames: pages },
    design, supported.images && images, supported.prices && prices("잔과 병처럼 옵션마다 다른 가격"), sale, supported.widgets && widget, ad,
  ] : [
    design,
    supported.cover && { id: "cover", label: "대표 영역", kind: "frames", title: "대표 메뉴를 사진으로 먼저", description: "인기 메뉴나 새 메뉴 사진을 메뉴판 앞자리에서 차례로 보여줘요.", frames: run("cover") },
    supported.images && images, supported.prices && prices("옵션마다 다른 가격을 한 줄에"), sale, supported.widgets && widget, ad,
  ];
  // A highlight without a measured box, or a feature without its screen, is not shown.
  return features.filter((item): item is TemplateDetailFeature => Boolean(item && item.frames.length && (item.kind !== "spot" && item.kind !== "tap" || item.spot)));
}
