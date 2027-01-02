import { normalizeTemplateKey } from "@/lib/templates";
import { isAubeTableTemplate } from "@/lib/aube-table";
import PublicMenuExperienceShell from "@/components/public-menu/PublicMenuExperienceShell";
import {
  getCustomTypographySettings,
  getTypographyCssVariables,
  mergeTypographySettings,
} from "@/lib/template-typography-presets";

import RealMatchaPaged from "./experimental/RealMatchaPaged";
import BasicMenuTemplate from "./BasicMenuTemplate";
import CafeBrewChapterA from "./CafeBrewChapterA";
import CafeRoundFocusA from "./CafeRoundFocusA";
import CafeSundayLineA from "./CafeSundayLineA";
import CafeDesignA from "./CafeDesignA";
import CafeMochaForestA from "./CafeMochaForestA";
import DisplayMenuA from "./DisplayMenuA";
import DiningAubeTableA from "./DiningAubeTableA";
import DiningAubeTableB from "./DiningAubeTableB";
import MultiPageMenuEngine from "./multi-page/MultiPageMenuEngine";
import type { PublicMenuTemplateProps } from "./types";
import type { ReactNode } from "react";

export default function MenuTemplateRenderer(props: PublicMenuTemplateProps) {
  const templateKey = normalizeTemplateKey(props.menuSite.template_key, props.menuSite.template_category);
  const storeName = props.menuSite.restaurant_name || props.menuSite.business_name || props.menuSite.name;
  const typographyStyle = isAubeTableTemplate(templateKey) || templateKey === "cafe_real_matcha_paged_test"
    ? getTypographyCssVariables(
        mergeTypographySettings(
          templateKey,
          getCustomTypographySettings(props.menuSite.settings, props.menuSite.page_settings),
        ),
        templateKey,
        props.locale,
      )
    : undefined;
  const withPublicMenuShell = (children: ReactNode) => (
    <PublicMenuExperienceShell
      templateKey={templateKey}
      storeName={storeName}
      currentLocale={props.locale}
      enabledLocales={props.enabledLocales}
      orderCallConfig={props.orderCallConfig}
      typographyStyle={typographyStyle}
      pagePresentation={props.pagePresentation}
      previewDevice={props.previewDevice}
    >
      {children}
    </PublicMenuExperienceShell>
  );

  switch (templateKey) {
    case "cafe_real_matcha_paged_test":
      return withPublicMenuShell(<RealMatchaPaged {...props} />);
    case "cafe_design_a":
      if (props.pagePresentation === "multi") {
        return withPublicMenuShell(<MultiPageMenuEngine {...props} />);
      }
      // The approved REAL MATCHA scroll experiment is now the formal Basic presentation.
      // Mobile still delegates to CafeDesignA inside RealMatchaPaged; multi-page stays above.
      return withPublicMenuShell(<RealMatchaPaged {...props} />);
    case "restaurant_hanago_a":
    case "fast_food_pauls_burger_a":
    case "restaurant_gnq_a":
    case "restaurant_toriclub_a":
    case "restaurant_aged_hanwoo_a":
      return withPublicMenuShell(<RealMatchaPaged {...props} />);
    case "cafe_mocha_forest_a":
      return withPublicMenuShell(<CafeMochaForestA {...props} />);
    case "cafe_sunday_line_a":
      return withPublicMenuShell(<CafeSundayLineA {...props} />);
    case "cafe_van_gogh_a":
    case "restaurant_aonami_a":
      return withPublicMenuShell(<CafeSundayLineA {...props} />);
    case "cafe_round_focus_a":
      return withPublicMenuShell(<CafeRoundFocusA {...props} />);
    case "restaurant_onue_a":
    case "fast_food_loop_bagel_a":
      return withPublicMenuShell(<CafeDesignA {...props} />);
    case "cafe_brew_chapter_a":
      return withPublicMenuShell(<CafeBrewChapterA {...props} />);
    case "dining_aube_table_a":
      return withPublicMenuShell(<DiningAubeTableA {...props} />);
    case "dining_aube_table_b":
      return withPublicMenuShell(<DiningAubeTableB {...props} />);
    case "dining_saladia_a":
      return withPublicMenuShell(<DiningAubeTableA {...props} layoutVariant="sidebar" themeVariant="saladia" />);
    case "dining_suachu_a":
      return withPublicMenuShell(<DiningAubeTableA {...props} themeVariant="suachu" />);
    case "dining_artiplate_a":
      return withPublicMenuShell(<DiningAubeTableA {...props} layoutVariant="sidebar" themeVariant="artiplate" />);
    case "dining_maison_hazel_a":
      return withPublicMenuShell(<DiningAubeTableA {...props} themeVariant="maison-hazel" />);
    case "dining_wild_crust_a":
      return withPublicMenuShell(<DiningAubeTableA {...props} themeVariant="wild-crust" />);
    case "cafe_noir_a":
      return withPublicMenuShell(<CafeDesignA {...props} />);
    case "display_menu_a":
    case "display_burger_a":
    case "display_bakery_a":
      return <DisplayMenuA {...props} />;
    case "cafe_design_b":
    case "cafe_design_c":
    case "fine_dining_design_a":
    case "fine_dining_design_b":
    case "casual_dining_design_a":
    case "casual_dining_design_b":
    case "fast_food_design_a":
    case "fast_food_design_b":
    case "brunch_design_a":
    case "brunch_design_b":
    default:
      return withPublicMenuShell(<BasicMenuTemplate {...props} />);
  }
}

export type { PublicMenuTemplateProps } from "./types";
