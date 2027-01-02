/** Public designer-template titles; independent from editable customer store names. */
export const CATALOG_TEMPLATE_NAMES: Readonly<Record<string, { english: string; korean: string }>> = {
  cafe_design_a: { english: "REAL MATCHA", korean: "리얼맛차" },
  cafe_mocha_forest_a: { english: "MELLOW", korean: "멜로우" },
  cafe_sunday_line_a: { english: "MELLO CREMA", korean: "멜로크레마" },
  cafe_van_gogh_a: { english: "VAN GOGH", korean: "반고흐" },
  restaurant_aonami_a: { english: "AONAMI", korean: "아오나미" },
  restaurant_hanago_a: { english: "HANAGO", korean: "하나고" },
  fast_food_pauls_burger_a: { english: "PAUL'S BURGER", korean: "폴스버거" },
  restaurant_gnq_a: { english: "GNQ", korean: "지엔큐" },
  restaurant_toriclub_a: { english: "TORICLUB", korean: "토리클럽" },
  restaurant_aged_hanwoo_a: { english: "AGED HANWOO", korean: "숙성한우" },
  cafe_round_focus_a: { english: "ROSY ORANGE", korean: "로지오렌지" },
  fast_food_loop_bagel_a: { english: "LOOP BAGEL", korean: "루프베이글" },
  restaurant_onue_a: { english: "ONUE TABLE", korean: "온유 테이블" },
  dining_aube_table_a: { english: "AUBE TABLE", korean: "오브 테이블" },
  dining_aube_table_b: { english: "MAISON MARAIS", korean: "메종 마레" },
  dining_saladia_a: { english: "SALADIA", korean: "샐러디아" },
  dining_suachu_a: { english: "SUACHU", korean: "수아추" },
  dining_artiplate_a: { english: "ARTIPLATE", korean: "아티플레이트" },
  dining_maison_hazel_a: { english: "MAISON HAZEL", korean: "메종 헤이즐" },
  dining_wild_crust_a: { english: "WILD CRUST", korean: "와일드 크러스트" },
  display_menu_a: { english: "SUMMER BLUE", korean: "썸머 블루" },
  display_burger_a: { english: "RED BUN", korean: "레드번" },
  display_bakery_a: { english: "SLOW OVEN", korean: "슬로우 오븐" },
};

export function getCatalogTemplateName(templateKey: string, fallback: string) {
  const name = CATALOG_TEMPLATE_NAMES[templateKey];
  return name ? `${name.english}(${name.korean})` : fallback;
}
