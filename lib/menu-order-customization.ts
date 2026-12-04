export const PRODUCT_OPTION_LIMIT = 5;
export const PRODUCT_OPTION_NAME_LIMIT = 20;
export const ORDER_LINE_REQUEST_LIMIT = 60;

export const ORDER_OPTION_GROUP_LIMIT = 5;
export const ORDER_OPTION_CHOICE_LIMIT = 20;
export const ORDER_OPTION_PRICE_LIMIT = 1_000_000;
export const ORDER_OPTION_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,35}$/i;

export type MenuOrderOptionChoice = { id: string; name: string; price: number };

/** One named set of choices. `max` 1 = pick one; above 1 = pick several. */
export type MenuOrderOptionGroup = {
  id: string;
  name: string;
  required: boolean;
  max: number;
  priceColumnIds?: string[];
  choices: MenuOrderOptionChoice[];
};

export type MenuOrderCustomization = {
  title: string;
  choices: string[];
  allowRequest: boolean;
  priceColumnIds?: string[];
  groups?: MenuOrderOptionGroup[];
};

export const EMPTY_MENU_ORDER_CUSTOMIZATION: MenuOrderCustomization = {
  title: "",
  choices: [],
  allowRequest: false,
};

function hasControlCharacters(value: string) {
  return Array.from(value).some(character => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
}

export function parseMenuOrderCustomization(value: unknown): MenuOrderCustomization {
  if (!value || typeof value !== "object" || !("title" in value) || !("choices" in value) || !("allowRequest" in value)) {
    throw new Error("상품 옵션 설정을 확인해 주세요.");
  }
  const { title, choices, allowRequest } = value;
  if (typeof title !== "string" || typeof allowRequest !== "boolean" || !Array.isArray(choices)
    || choices.length > PRODUCT_OPTION_LIMIT || choices.some(choice => typeof choice !== "string")) {
    throw new Error("상품 옵션은 최대 5개까지 등록할 수 있어요.");
  }
  const names = choices.map((choice: string) => choice.trim()).filter(Boolean);
  const normalizedTitle = title.trim();
  if (normalizedTitle.length > PRODUCT_OPTION_NAME_LIMIT || names.some(name => name.length > PRODUCT_OPTION_NAME_LIMIT)) {
    throw new Error("옵션 제목과 선택지 이름을 20자 이하로 입력해 주세요.");
  }
  if (hasControlCharacters(normalizedTitle) || names.some(hasControlCharacters)) {
    throw new Error("옵션 제목과 선택지 이름은 한 줄로 입력해 주세요.");
  }
  if (new Set(names.map(name => name.toLowerCase())).size !== names.length) {
    throw new Error("같은 상품 옵션을 두 번 등록할 수 없어요.");
  }
  const priceColumnIds = "priceColumnIds" in value ? value.priceColumnIds : undefined;
  if (priceColumnIds !== undefined && (!Array.isArray(priceColumnIds)
    || priceColumnIds.length < 1 || priceColumnIds.length > 3
    || priceColumnIds.some(id => typeof id !== "string" || !/^[a-z0-9][a-z0-9_-]{0,95}$/i.test(id))
    || new Set(priceColumnIds).size !== priceColumnIds.length)) {
    throw new Error("상품 옵션을 적용할 가격 옵션을 선택해 주세요.");
  }
  const groups = "groups" in value && value.groups !== undefined ? parseOrderOptionGroups(value.groups) : [];
  if (groups.length > 0 && names.length > 0) throw new Error("주문 옵션 설정을 확인해 주세요.");
  return {
    title: normalizedTitle || (names.length > 0 ? "상품 옵션" : ""),
    choices: names,
    allowRequest,
    ...(priceColumnIds !== undefined && groups.length === 0 ? { priceColumnIds } : {}),
    ...(groups.length > 0 ? { groups } : {}),
  };
}

function isPriceColumnIdList(value: unknown): value is string[] {
  return Array.isArray(value) && value.length >= 1 && value.length <= 3
    && value.every(id => typeof id === "string" && /^[a-z0-9][a-z0-9_-]{0,95}$/i.test(id))
    && new Set(value).size === value.length;
}

function parseOrderOptionGroups(value: unknown): MenuOrderOptionGroup[] {
  if (!Array.isArray(value) || value.length > ORDER_OPTION_GROUP_LIMIT) {
    throw new Error(`옵션 묶음은 최대 ${ORDER_OPTION_GROUP_LIMIT}개까지 등록할 수 있어요.`);
  }
  const ids = new Set<string>();
  const takeId = (id: unknown) => {
    if (typeof id !== "string" || !ORDER_OPTION_ID_PATTERN.test(id) || ids.has(id)) throw new Error("주문 옵션 설정을 확인해 주세요.");
    ids.add(id);
    return id;
  };
  const groups = value.map((entry): MenuOrderOptionGroup => {
    if (!entry || typeof entry !== "object") throw new Error("주문 옵션 설정을 확인해 주세요.");
    const group = entry as Record<string, unknown>;
    const name = typeof group.name === "string" ? group.name.trim() : "";
    if (!name) throw new Error("옵션 묶음 이름을 입력해 주세요.");
    if (name.length > PRODUCT_OPTION_NAME_LIMIT || hasControlCharacters(name)) throw new Error("옵션 묶음 이름을 20자 이하 한 줄로 입력해 주세요.");
    if (typeof group.required !== "boolean" || !Array.isArray(group.choices)) throw new Error("주문 옵션 설정을 확인해 주세요.");
    if (group.choices.length < 1) throw new Error(`'${name}' 묶음에 선택지를 1개 이상 넣어 주세요.`);
    if (group.choices.length > ORDER_OPTION_CHOICE_LIMIT) throw new Error(`선택지는 묶음마다 최대 ${ORDER_OPTION_CHOICE_LIMIT}개까지 등록할 수 있어요.`);
    const choices = group.choices.map((choiceEntry): MenuOrderOptionChoice => {
      if (!choiceEntry || typeof choiceEntry !== "object") throw new Error("주문 옵션 설정을 확인해 주세요.");
      const choice = choiceEntry as Record<string, unknown>;
      const choiceName = typeof choice.name === "string" ? choice.name.trim() : "";
      if (!choiceName) throw new Error(`'${name}' 묶음의 선택지 이름을 입력해 주세요.`);
      if (choiceName.length > PRODUCT_OPTION_NAME_LIMIT || hasControlCharacters(choiceName)) throw new Error("선택지 이름을 20자 이하 한 줄로 입력해 주세요.");
      if (typeof choice.price !== "number" || !Number.isInteger(choice.price) || choice.price < 0 || choice.price > ORDER_OPTION_PRICE_LIMIT) {
        throw new Error("추가 금액은 0원 이상 100만원 이하의 숫자로 입력해 주세요.");
      }
      return { id: takeId(choice.id), name: choiceName, price: choice.price };
    });
    if (new Set(choices.map(choice => choice.name.toLowerCase())).size !== choices.length) {
      throw new Error(`'${name}' 묶음에 같은 선택지가 두 번 들어 있어요.`);
    }
    if (typeof group.max !== "number" || !Number.isInteger(group.max) || group.max < 1 || group.max > choices.length) {
      throw new Error(`'${name}' 묶음의 최대 선택 개수를 확인해 주세요.`);
    }
    if (group.priceColumnIds !== undefined && !isPriceColumnIdList(group.priceColumnIds)) {
      throw new Error("옵션 묶음을 적용할 가격 옵션을 선택해 주세요.");
    }
    return {
      id: takeId(group.id), name, required: group.required, max: group.max,
      ...(group.priceColumnIds !== undefined ? { priceColumnIds: group.priceColumnIds as string[] } : {}),
      choices,
    };
  });
  if (new Set(groups.map(group => group.name.toLowerCase())).size !== groups.length) {
    throw new Error("같은 이름의 옵션 묶음을 두 번 등록할 수 없어요.");
  }
  return groups;
}

/** Groups that apply to the selected price column (all groups when none is scoped). */
export function getApplicableOrderOptionGroups(
  config: Pick<MenuOrderCustomization, "groups"> | undefined,
  priceColumnId: string | undefined,
): MenuOrderOptionGroup[] {
  return (config?.groups ?? []).filter(group => !group.priceColumnIds || group.priceColumnIds.includes(priceColumnId ?? ""));
}

/** Validates picked choice ids against the applicable groups and returns the added price, or null when invalid. */
export function resolveOrderOptionChoices(
  groups: MenuOrderOptionGroup[],
  choiceIds: readonly string[],
): { price: number; lines: { group: string; choice: string; price: number }[] } | null {
  if (new Set(choiceIds).size !== choiceIds.length) return null;
  const picked = new Set(choiceIds);
  let matched = 0;
  let price = 0;
  const lines: { group: string; choice: string; price: number }[] = [];
  for (const group of groups) {
    const selected = group.choices.filter(choice => picked.has(choice.id));
    if (selected.length > group.max || (group.required && selected.length < 1)) return null;
    matched += selected.length;
    for (const choice of selected) {
      price += choice.price;
      lines.push({ group: group.name, choice: choice.name, price: choice.price });
    }
  }
  return matched === choiceIds.length ? { price, lines } : null;
}

export function hasOrderCustomizationContent(config: MenuOrderCustomization) {
  return config.choices.length > 0 || config.allowRequest || (config.groups?.length ?? 0) > 0;
}

/** Option groups of a Dining 코스 (menu_categories.course_order_groups). A course has no price columns, so no scope. */
export function parseCourseOrderGroups(value: unknown): MenuOrderOptionGroup[] {
  const groups = parseOrderOptionGroups(value ?? []);
  if (groups.some(group => group.priceColumnIds)) throw new Error("코스 옵션 설정을 확인해 주세요.");
  return groups;
}

export function readCourseOrderGroups(value: unknown): MenuOrderOptionGroup[] {
  try { return parseCourseOrderGroups(value); }
  catch { return []; }
}

export function readMenuOrderCustomization(value: unknown): MenuOrderCustomization {
  if (value == null) return EMPTY_MENU_ORDER_CUSTOMIZATION;
  try { return parseMenuOrderCustomization(value); }
  catch { return EMPTY_MENU_ORDER_CUSTOMIZATION; }
}

export function readOrderLineText(value: unknown, maxLength: number): string | null {
  if (value == null) return null;
  if (typeof value !== "string" || value.length > maxLength || hasControlCharacters(value)) {
    throw new Error("주문 옵션과 요청사항을 확인해 주세요.");
  }
  return value.trim() || null;
}

export function isOrderCustomizationValid(
  config: MenuOrderCustomization,
  choice: string | null,
  request: string | null,
) {
  if (choice && !config.choices.includes(choice)) return false;
  if (request && !config.allowRequest) return false;
  return config.choices.length === 0 || Boolean(choice || (!config.priceColumnIds && request));
}

export function getApplicableOrderCustomization(
  config: MenuOrderCustomization | undefined,
  priceColumnId: string | undefined,
): MenuOrderCustomization {
  if (!config || (config.priceColumnIds && !config.priceColumnIds.includes(priceColumnId ?? ""))) {
    return EMPTY_MENU_ORDER_CUSTOMIZATION;
  }
  return config;
}
