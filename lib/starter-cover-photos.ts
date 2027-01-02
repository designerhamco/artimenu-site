/**
 * Representative photos for designs that start with the representative area off (Firefly, 2027-01-02): a whole scene,
 * not a cut-out product photo. New menus get them as saved slides, so turning the area on is enough to show them.
 * Each photo names the menu it shows, so the product name and price match the picture, and its text chip:
 * every representative product shows one (a menu that already has a chip keeps its own).
 * MELLOW photos are 4:5: its phone layout shows the whole picture, so another ratio leaves empty sides.
 */
const COVERS: Record<string, readonly (readonly [file: string, menu: string, chip: string])[]> = {
  restaurant_toriclub_a: [["negima", "네기마", "인기"], ["draft-beer", "생맥주", "추천"], ["tsukune", "츠쿠네", "추천"]],
  restaurant_gnq_a: [["xiaolongbao", "샤오롱바오", "추천"], ["beef-noodle", "대만식 우육면", "인기"], ["egg-tart", "에그타르트", "추천"]],
  fast_food_pauls_burger_a: [["classic-burger", "폴스 클래식 버거", "인기"], ["bacon-burger", "베이컨 치즈버거", "추천"], ["strawberry-shake", "딸기 밀크셰이크", "추천"]],
  restaurant_hanago_a: [["sashimi", "모둠 사시미", "추천"], ["kaisendon", "카이센동", "인기"], ["ebi-ten-roll", "새우튀김 롤", "추천"]],
  restaurant_aonami_a: [["sashimi", "모둠 사시미", "추천"], ["sake-don", "사케동", "인기"], ["unagi-don", "우나기동", "추천"]],
  cafe_mocha_forest_a: [["forest-mocha", "포레스트 모카", "시그니처"], ["hazelnut-cream-latte", "헤이즐넛 크림 라떼", "베스트"], ["dark-chocolate-brownie", "다크 초콜릿 브라우니", "추천"]],
  cafe_van_gogh_a: [["margherita", "마르게리타", "인기"], ["burrata", "부라타 카프레제", "추천"], ["tiramisu", "티라미수", "추천"]],
};

export const STARTER_COVER_KEYS = Object.keys(COVERS);

export function getStarterCoverPhotos(templateKey?: string | null) {
  return (COVERS[templateKey ?? ""] ?? []).map(([file, menu, chip]) => ({ imageUrl: `/menu-templates/${templateKey}/covers/${file}.webp`, menu, chip }));
}
