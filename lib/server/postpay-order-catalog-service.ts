import "server-only";
import { EMPTY_MENU_ORDER_CUSTOMIZATION, readCourseOrderGroups, readMenuOrderCustomization } from "@/lib/menu-order-customization";
import { hasPaidTableOperationsAccess } from "@/lib/server/table-operations-eligibility-service";

import type { PublicMenuTemplateProps } from "@/components/menu-templates/types";
import { isMenuTimeSaleActive } from "@/lib/menu-time-sale-display";
import { getCourseOrderName } from "@/lib/order-option-copy";
import { getOrderPriceColumnOptions } from "@/lib/order-price-column-options";
import { findActiveTimeSale } from "@/lib/time-sale-targets";
import { createHash } from "node:crypto";

import type { PostpayOrderCatalogItem } from "@/components/public-menu/order-call/types";
import { isPostpayOrderRuntimeEnabledForSite } from "@/lib/postpay-order-runtime";
import { createAdminClient } from "@/lib/supabase/admin";

export function createPostpayCartScope(tableVisitSessionId: string) {
  return createHash("sha256")
    .update(tableVisitSessionId, "utf8")
    .digest("hex")
    .slice(0, 24);
}

export async function getPostpayOrderCatalog(
  menuSiteId: string,
  publicData?: Pick<
    PublicMenuTemplateProps,
    "categories" | "timeSales" | "menuSite" | "initialNowMs"
  > & Partial<Pick<PublicMenuTemplateProps, "items" | "priceOptions" | "locale">>,
  staffCategoryIds?: Map<string, string | null>,
): Promise<PostpayOrderCatalogItem[]> {
  if (!isPostpayOrderRuntimeEnabledForSite(menuSiteId) || !await hasPaidTableOperationsAccess(menuSiteId, "orders")) return [];

  const supabase = createAdminClient();
  const [itemsResult, groupsResult, valuesResult, coursesResult, priceOptionsResult] = await Promise.all([
    supabase
      .from("menu_items")
      .select(
        "id, name, price, price_label, category_id, image_url, sort_order, order_customization",
      )
      .eq("menu_site_id", menuSiteId)
      .eq("visible", true)
      .eq("price_visible", true)
      .eq("is_sold_out", false)
      .order("sort_order")
      .limit(500),
    supabase
      .from("menu_order_option_groups")
      .select(
        "id, menu_item_id, name, is_required, min_selections, max_selections, display_order",
      )
      .eq("menu_site_id", menuSiteId)
      .eq("status", "active")
      .order("display_order")
      .limit(1000),
    supabase
      .from("menu_order_option_values")
      .select("id, option_group_id, name, price_delta, display_order")
      .eq("menu_site_id", menuSiteId)
      .eq("status", "active")
      .order("display_order")
      .limit(5000),
    supabase.from("menu_categories").select("id, name, allow_course_order_request, course_order_groups")
      .eq("menu_site_id", menuSiteId).limit(500),
    // Menus priced by their own price options (e.g. Dining "Glass / Bottle").
    supabase.from("menu_item_price_options").select("id, menu_item_id, label, price, price_label, sort_order")
      .eq("menu_site_id", menuSiteId).eq("visible", true).order("sort_order").limit(5000),
  ]);

  if (itemsResult.error || groupsResult.error || valuesResult.error || coursesResult.error || priceOptionsResult.error) return [];

  const valuesByGroup = new Map<
    string,
    PostpayOrderCatalogItem["optionGroups"][number]["values"]
  >();
  for (const value of valuesResult.data ?? []) {
    const values = valuesByGroup.get(value.option_group_id) ?? [];
    values.push({
      id: value.id,
      name: value.name,
      priceDelta: value.price_delta,
    });
    valuesByGroup.set(value.option_group_id, values);
  }

  const groupsByItem = new Map<
    string,
    PostpayOrderCatalogItem["optionGroups"]
  >();
  for (const group of groupsResult.data ?? []) {
    const groups = groupsByItem.get(group.menu_item_id) ?? [];
    groups.push({
      id: group.id,
      name: group.name,
      isRequired: group.is_required,
      minSelections: group.min_selections,
      maxSelections: group.max_selections,
      values: valuesByGroup.get(group.id) ?? [],
    });
    groupsByItem.set(group.menu_item_id, groups);
  }

  // The page data carries the menu language; the database rows only the stored name.
  const localizedPriceOptions = new Map(publicData?.priceOptions?.map(option => [option.id, option.label]));
  const priceOptionsByItem = new Map<string, { id: string; name: string; sourceName?: string; price: number }[]>();
  for (const option of priceOptionsResult.data ?? []) {
    if (typeof option.price !== "number" || !Number.isInteger(option.price) || option.price <= 0) continue;
    const options = priceOptionsByItem.get(option.menu_item_id) ?? [];
    const name = localizedPriceOptions.get(option.id) || option.label;
    const sale = option.price_label?.trim() ? null
      : findActiveTimeSale(publicData?.timeSales ?? [], option.menu_item_id, option.id, option.price, publicData?.initialNowMs ?? Date.now());
    options.push({ id: option.id, name, ...(name !== option.label ? { sourceName: option.label } : {}), price: sale?.salePrice ?? option.price });
    priceOptionsByItem.set(option.menu_item_id, options);
  }

  const publicItems = new Map(publicData?.items?.map(item => [item.id, item]));
  const catalog: PostpayOrderCatalogItem[] = (itemsResult.data ?? [])
    .filter(
      (item) =>
        Number.isFinite(item.price) && item.price >= 0 && (
          !item.category_id || Boolean(publicData?.categories.some(
            (category) => category.id === item.category_id && category.visible !== false
              && !(category.course_price != null && category.course_price > 0),
          ))
        ),
    )
    .flatMap((item) => {
      const customization = readMenuOrderCustomization(item.order_customization);
      const groups = groupsByItem.get(item.id) ?? [];
      const publicItem = publicItems.get(item.id);
      const name = publicItem?.name || item.name;
      const names = { name, ...(name !== item.name ? { sourceName: item.name } : {}) };
      // 가격 옵션 컬럼(HOT / ICE)에 가격이 있으면 주문 옵션이 없어도 늘 하나를 고른다 (2026-12-29).
      const columnPricing = publicItem && getOrderPriceColumnOptions(
        publicItem,
        publicData?.categories.find(category => category.id === item.category_id),
        publicData?.timeSales ?? [],
        publicData?.initialNowMs ?? Date.now(),
      );
      if (columnPricing) {
        return [{
          id: item.id,
          ...names,
          price: columnPricing.price,
          imageUrl: item.image_url ?? undefined,
          optionGroups: [columnPricing.group, ...groups],
          customization,
        }];
      }
      if (customization.priceColumnIds) return [];
      // The order writer charges the picked price option: one option is the price, several ask the customer to pick.
      const priceOptions = priceOptionsByItem.get(item.id) ?? [];
      if (priceOptions.length > 0) {
        const price = Math.min(...priceOptions.map(option => option.price));
        return [{
          id: item.id,
          ...names,
          price,
          imageUrl: item.image_url ?? undefined,
          optionGroups: [
            ...(priceOptions.length > 1 ? [{
              id: item.id + "-price",
              name: "가격 옵션",
              isRequired: true,
              minSelections: 1,
              maxSelections: 1,
              values: priceOptions.map(option => ({
                id: option.id, name: option.name, ...(option.sourceName ? { sourceName: option.sourceName } : {}), priceDelta: option.price - price,
              })),
            }] : []),
            ...groups,
          ],
          customization,
        }];
      }
      return [{
        id: item.id,
        ...names,
        price: !item.price_label
          ? (publicData?.timeSales
              .filter((sale) =>
                isMenuTimeSaleActive(sale, publicData.initialNowMs),
              )
              .flatMap((sale) => sale.items)
              .find(
                (target) =>
                  target.menuItemId === item.id &&
                  target.priceColumnId == null &&
                  target.visible &&
                  target.salePrice != null &&
                  target.salePrice > 0 &&
                  target.salePrice < item.price,
              )?.salePrice ?? item.price)
          : item.price,
        imageUrl: item.image_url ?? undefined,
        optionGroups: groups,
        customization,
      }];
    });
  const courseSettings = new Map((coursesResult.data ?? []).map(course => [course.id, course]));
  for (const course of publicData?.categories ?? []) {
    if (
      course.visible !== false &&
      course.course_price_visible !== false &&
      course.course_price != null &&
      course.course_price > 0
    )
      catalog.push({
        id: "course:" + course.id,
        ...(() => {
          const name = getCourseOrderName(course.name, publicData?.locale);
          const storedName = courseSettings.get(course.id)?.name;
          const sourceName = storedName ? getCourseOrderName(storedName) : name;
          return { name, ...(sourceName !== name ? { sourceName } : {}) };
        })(),
        price: course.course_price,
        optionGroups: [],
        customization: (() => {
          const groups = readCourseOrderGroups(courseSettings.get(course.id)?.course_order_groups);
          return {
            ...EMPTY_MENU_ORDER_CUSTOMIZATION,
            allowRequest: courseSettings.get(course.id)?.allow_course_order_request === true,
            ...(groups.length > 0 ? { groups } : {}),
          };
        })(),
      });
  }
  if (staffCategoryIds) {
    for (const item of itemsResult.data ?? []) staffCategoryIds.set(item.id, item.category_id);
    for (const course of publicData?.categories ?? []) staffCategoryIds.set("course:" + course.id, course.id);
  }
  return catalog;
}
