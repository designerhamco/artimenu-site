/**
 * Representative photos for designs that start with the representative area off (Firefly, 2027-01-02): a whole scene,
 * not a cut-out product photo. Shown when the area is turned on in the catalog preview; new menus are not changed.
 * Each photo names the menu it shows, so the product name and price match the picture.
 */
const COVERS: Record<string, readonly (readonly [file: string, menu: string])[]> = {
  restaurant_toriclub_a: [["negima", "네기마"], ["draft-beer", "생맥주"], ["tsukune", "츠쿠네"]],
  restaurant_gnq_a: [["xiaolongbao", "샤오롱바오"], ["beef-noodle", "대만식 우육면"], ["egg-tart", "에그타르트"]],
  fast_food_pauls_burger_a: [["classic-burger", "폴스 클래식 버거"], ["bacon-burger", "베이컨 치즈버거"], ["strawberry-shake", "딸기 밀크셰이크"]],
  restaurant_hanago_a: [["sashimi", "모둠 사시미"], ["kaisendon", "카이센동"], ["ebi-ten-roll", "새우튀김 롤"]],
  restaurant_aonami_a: [["sashimi", "모둠 사시미"], ["sake-don", "사케동"], ["unagi-don", "우나기동"]],
};

export const STARTER_COVER_KEYS = Object.keys(COVERS);

export function getStarterCoverPhotos(templateKey?: string | null) {
  return (COVERS[templateKey ?? ""] ?? []).map(([file, menu]) => ({ imageUrl: `/menu-templates/${templateKey}/covers/${file}.webp`, menu }));
}
