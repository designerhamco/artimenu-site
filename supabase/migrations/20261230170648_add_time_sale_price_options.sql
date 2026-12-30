-- Dining 기간할인 (2026-12-31): a sale can also lower one price option of a menu
-- (R / L, Glass / Bottle; menu_item_price_options), and the order writer charges it.
-- Apply BEFORE deploying the code: without it an option sale cannot be saved.
-- Existing sales keep price_option_id = null and behave as before.
begin;
set local lock_timeout = '5s';

alter table public.menu_promotion_items
  add column if not exists price_option_id uuid null
    constraint menu_promotion_items_price_option_id_fkey
    references public.menu_item_price_options(id) on delete cascade;

alter table public.menu_promotion_items
  add constraint menu_promotion_items_one_price_target_check
  check (price_column_id is null or price_option_id is null);

create index if not exists menu_promotion_items_price_option_id_idx
  on public.menu_promotion_items (price_option_id) where price_option_id is not null;

create unique index if not exists menu_promotion_items_unique_option_price_target_idx
  on public.menu_promotion_items (promotion_id, menu_item_id, price_option_id)
  where price_option_id is not null;

drop index if exists public.menu_promotion_items_unique_single_price_target_idx;
create unique index menu_promotion_items_unique_single_price_target_idx
  on public.menu_promotion_items (promotion_id, menu_item_id)
  where price_column_id is null and price_option_id is null;

-- The option must belong to the same menu, and the menu to the sale's site.
create or replace function public.validate_menu_promotion_item_price_option()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.price_option_id is not null and not exists (
    select 1
    from public.menu_item_price_options price_option
    join public.menu_items item on item.id = price_option.menu_item_id
    join public.menu_promotions promotion on promotion.id = new.promotion_id
    where price_option.id = new.price_option_id
      and price_option.menu_item_id = new.menu_item_id
      and price_option.menu_site_id = promotion.menu_site_id
      and item.menu_site_id = promotion.menu_site_id
  ) then
    raise exception 'promotion target price option must belong to the same menu item and site';
  end if;
  return new;
end;
$$;

drop trigger if exists validate_menu_promotion_item_price_option on public.menu_promotion_items;
create trigger validate_menu_promotion_item_price_option
  before insert or update on public.menu_promotion_items
  for each row execute function public.validate_menu_promotion_item_price_option();
revoke execute on function public.validate_menu_promotion_item_price_option() from public, anon, authenticated;

-- Dining menus may sit on a page without a category, so the category is optional here.
drop policy if exists "menu_promotion_items_select_public_active" on public.menu_promotion_items;

create policy "menu_promotion_items_select_public_active"
  on public.menu_promotion_items
  for select
  to anon, authenticated
  using (
    visible = true
    and exists (
      select 1
      from public.menu_promotions
      join public.menu_sites on menu_sites.id = menu_promotions.menu_site_id
      join public.menu_items on menu_items.id = menu_promotion_items.menu_item_id
      left join public.menu_categories on menu_categories.id = menu_items.category_id
      left join public.menu_pages on menu_pages.id = coalesce(menu_categories.menu_page_id, menu_items.menu_page_id)
      where menu_promotions.id = menu_promotion_items.promotion_id
        and public.is_menu_promotion_active_now(
          menu_promotions.active,
          menu_promotions.starts_at,
          menu_promotions.ends_at,
          menu_promotions.schedule_type,
          menu_promotions.daily_start_time,
          menu_promotions.daily_end_time,
          menu_promotions.timezone,
          now()
        )
        and menu_sites.status = 'published'
        and menu_items.visible = true
        and menu_items.price_visible = true
        and (menu_items.category_id is null or (menu_categories.visible = true and menu_categories.menu_site_id = menu_promotions.menu_site_id))
        and coalesce(menu_pages.visible, true) = true
        and menu_items.menu_site_id = menu_promotions.menu_site_id
        and (
          menu_promotion_items.price_option_id is null
          or exists (
            select 1
            from public.menu_item_price_options
            where menu_item_price_options.id = menu_promotion_items.price_option_id
              and menu_item_price_options.menu_item_id = menu_items.id
              and menu_item_price_options.visible = true
              and menu_item_price_options.price is not null
          )
        )
        and (
          menu_promotion_items.price_column_id is null
          or exists (
            select 1
            from public.menu_category_price_columns
            join public.menu_item_price_column_values
              on menu_item_price_column_values.price_column_id = menu_category_price_columns.id
             and menu_item_price_column_values.menu_item_id = menu_promotion_items.menu_item_id
            where menu_category_price_columns.id = menu_promotion_items.price_column_id
              and menu_category_price_columns.visible = true
              and menu_category_price_columns.menu_site_id = menu_promotions.menu_site_id
              and menu_category_price_columns.category_id = menu_items.category_id
              and menu_item_price_column_values.price_column_id = menu_promotion_items.price_column_id
              and menu_item_price_column_values.visible = true
              and menu_item_price_column_values.price is not null
          )
        )
    )
  );

create or replace function private.write_postpay_order(
  p_menu_site_id uuid,
  p_table_visit_session_id uuid,
  p_client_request_id uuid,
  p_request_text text,
  p_lines jsonb,
  p_staff_table_id uuid,
  p_staff_user_id uuid,
  p_notification_phone text,
  p_expected_total integer
)
returns table (
  order_id uuid,
  order_number bigint,
  order_status text,
  payment_status text,
  total_amount integer,
  is_duplicate boolean
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_existing public.menu_customer_orders%rowtype;
  v_table_id uuid;
  v_total_units integer := 0;
  v_order public.menu_customer_orders%rowtype;
  v_order_item_id uuid;
  v_line jsonb;
  v_line_number bigint;
  v_menu_item_id uuid;
  v_menu_category_id uuid;
  v_quantity integer;
  v_item_name text;
  v_base_price integer;
  v_item_category_id uuid;
  v_price_column_id uuid;
  v_price_value_id uuid;
  v_price_column_label text;
  v_variant record;
  v_legacy_price_count integer;
  v_option_json jsonb;
  v_option_ids uuid[];
  v_option_count integer;
  v_distinct_option_count integer;
  v_resolved_option_count integer;
  v_option_price integer;
  v_unit_price integer;
  v_line_total integer;
  v_customization jsonb;
  v_choice_json jsonb;
  v_group jsonb;
  v_group_rows jsonb;
  v_group_selected integer;
  v_group_price bigint;
  v_choice_matched integer;
  v_choice_price bigint;
  v_choice_rows jsonb;
  v_choices jsonb;
  v_product_option text;
  v_line_request text;
  v_subtotal bigint := 0;
begin
  if p_menu_site_id is null or p_client_request_id is null or
    (p_table_visit_session_id is null and (p_staff_table_id is null or p_staff_user_id is null or p_expected_total is null)) or
    (p_table_visit_session_id is not null and p_staff_table_id is not null) then
    raise exception using errcode = '22023', message = 'Missing order identity.';
  end if;

  if p_request_text is not null and (
    p_request_text <> btrim(p_request_text)
    or char_length(p_request_text) not between 1 and 300
  ) then
    raise exception using errcode = '22023', message = 'Invalid order request.';
  end if;

  if p_lines is null
    or jsonb_typeof(p_lines) <> 'array'
    or jsonb_array_length(p_lines) not between 1 and 20
  then
    raise exception using errcode = '22023', message = 'An order must contain between 1 and 20 lines.';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(coalesce(p_table_visit_session_id::text, 'staff:' || p_menu_site_id::text) || ':' || p_client_request_id::text, 0)
  );

  select existing_order.*
    into v_existing
  from public.menu_customer_orders as existing_order
  where (existing_order.table_visit_session_id = p_table_visit_session_id or
    (p_table_visit_session_id is null and existing_order.table_visit_session_id is null))
    and existing_order.client_request_id = p_client_request_id
    and existing_order.menu_site_id = p_menu_site_id;

  if found then
    if p_staff_table_id is not null and v_existing.menu_table_id <> p_staff_table_id then
      raise exception using errcode = '22023', message = 'Invalid retry target.';
    end if;
    return query
      select
        v_existing.id,
        v_existing.order_number,
        v_existing.status,
        v_existing.payment_status,
        v_existing.total_amount,
        true;
    return;
  end if;

  if p_staff_table_id is not null then
    -- A staff order belongs to the operating point without granting a customer visit access.
    select t.id into v_table_id
    from public.menu_tables t
    join public.menu_sites m on m.id = t.menu_site_id
    where t.id = p_staff_table_id and t.menu_site_id = p_menu_site_id
      and t.status = 'active' and m.status = 'published' and m.template_key <> 'display_menu_a'
    for share of t;
  else
    select session_row.menu_table_id
      into v_table_id
    from public.table_visit_sessions as session_row
    join public.menu_tables as table_row
      on table_row.menu_site_id = session_row.menu_site_id
     and table_row.id = session_row.menu_table_id
    join public.menu_sites as site_row
      on site_row.id = session_row.menu_site_id
    where session_row.id = p_table_visit_session_id
      and session_row.menu_site_id = p_menu_site_id
      and session_row.revoked_at is null
      and session_row.expires_at > pg_catalog.now()
      and table_row.status = 'active'
      and site_row.status = 'published'
      and site_row.template_key <> 'display_menu_a'
      and site_row.settings #> '{table_order,orderEnabled}' = 'true'::jsonb
      and coalesce(site_row.settings #> '{table_order,postpayEnabled}', 'true'::jsonb) = 'true'::jsonb
    for update of session_row;
  end if;

  if not found then
    raise exception using errcode = '42501', message = 'ORDER_POINT_INACTIVE';
  end if;

  insert into public.menu_customer_orders (
    menu_site_id,
    menu_table_id,
    table_visit_session_id,
    client_request_id,
    request_text,
    notification_phone,
    staff_created_by,
    subtotal_amount,
    total_amount
  ) values (
    p_menu_site_id,
    v_table_id,
    p_table_visit_session_id,
    p_client_request_id,
    p_request_text,
    p_notification_phone,
    p_staff_user_id,
    0,
    0
  )
  returning * into v_order;

  for v_line, v_line_number in
    select line.value, line.ordinality
    from pg_catalog.jsonb_array_elements(p_lines) with ordinality as line(value, ordinality)
  loop
    if pg_catalog.jsonb_typeof(v_line) <> 'object'
      or pg_catalog.jsonb_typeof(v_line -> 'quantity') <> 'number'
      or coalesce(v_line ->> 'quantity', '') !~ '^[0-9]+$'
      or ((coalesce(v_line ->> 'menuItemId', '') = '') = (coalesce(v_line ->> 'menuCategoryId', '') = ''))
    then
      raise exception using errcode = '22023', message = 'Invalid order line.';
    end if;

    begin
      v_menu_item_id := (v_line ->> 'menuItemId')::uuid;
      v_menu_category_id := (v_line ->> 'menuCategoryId')::uuid;
      v_quantity := (v_line ->> 'quantity')::integer;
    exception
      when invalid_text_representation or numeric_value_out_of_range then
        raise exception using errcode = '22023', message = 'Invalid order line identity or quantity.';
    end;

    if v_quantity not between 1 and 20 then
      raise exception using errcode = '22023', message = 'Order line quantity must be between 1 and 20.';
    end if;

    v_total_units := v_total_units + v_quantity;
    if p_staff_table_id is not null and v_total_units > 50 then
      raise exception using errcode = '22023', message = 'Too many order units.';
    end if;

    v_option_json := coalesce(v_line -> 'optionValueIds', '[]'::jsonb);
    if pg_catalog.jsonb_typeof(v_option_json) <> 'array'
      or pg_catalog.jsonb_array_length(v_option_json) > 20
    then
      raise exception using errcode = '22023', message = 'Invalid order option selection.';
    end if;

    begin
      select
        coalesce(pg_catalog.array_agg(option_id.value::uuid order by option_id.ordinality), '{}'::uuid[]),
        count(*)::integer,
        count(distinct option_id.value)::integer
        into v_option_ids, v_option_count, v_distinct_option_count
      from pg_catalog.jsonb_array_elements_text(v_option_json) with ordinality as option_id(value, ordinality);
    exception
      when invalid_text_representation then
        raise exception using errcode = '22023', message = 'Invalid order option identity.';
    end;

    if v_option_count <> v_distinct_option_count then
      raise exception using errcode = '22023', message = 'Duplicate order options are not allowed.';
    end if;

    v_choice_json := coalesce(v_line -> 'optionChoiceIds', '[]'::jsonb);
    if pg_catalog.jsonb_typeof(v_choice_json) <> 'array'
      or pg_catalog.jsonb_array_length(v_choice_json) > 100
      or pg_catalog.jsonb_path_exists(v_choice_json, '$[*] ? (@.type() != "string" || !(@ like_regex "^[A-Za-z0-9][A-Za-z0-9_-]{0,35}$"))')
      or (select count(distinct choice_id.value) from pg_catalog.jsonb_array_elements_text(v_choice_json) as choice_id(value))
        <> pg_catalog.jsonb_array_length(v_choice_json)
    then
      raise exception using errcode = '22023', message = 'ORDER_CUSTOMIZATION_INVALID';
    end if;

    if coalesce(pg_catalog.jsonb_typeof(v_line -> 'productOption'), 'null') not in ('null', 'string')
      or coalesce(pg_catalog.jsonb_typeof(v_line -> 'lineRequest'), 'null') not in ('null', 'string')
    then
      raise exception using errcode = '22023', message = 'ORDER_CUSTOMIZATION_INVALID';
    end if;
    v_product_option := nullif(pg_catalog.btrim(v_line ->> 'productOption'), '');
    v_line_request := nullif(pg_catalog.btrim(v_line ->> 'lineRequest'), '');
    if pg_catalog.char_length(v_product_option) > 20 or pg_catalog.char_length(v_line_request) > 60
      or v_product_option ~ '[[:cntrl:]]' or v_line_request ~ '[[:cntrl:]]'
    then
      raise exception using errcode = '22023', message = 'ORDER_CUSTOMIZATION_INVALID';
    end if;

    v_price_column_id := null;
    v_price_value_id := null;
    v_price_column_label := null;
    if v_menu_category_id is not null then
      if v_option_count <> 0 then raise exception using errcode='22023',message='Course options are not available.'; end if;
      select category.name || ' · 코스', category.course_price,
        pg_catalog.jsonb_build_object('choices', '[]'::jsonb, 'allowRequest', category.allow_course_order_request,
          'groups', category.course_order_groups)
      into v_item_name, v_base_price, v_customization
      from public.menu_categories category join public.menu_sites site on site.id=category.menu_site_id
      where category.id=v_menu_category_id and category.menu_site_id=p_menu_site_id and category.visible=true
        and category.course_price_visible=true and category.course_price > 0
        and (category.menu_page_id is null or exists(select 1 from public.menu_pages p where p.id=category.menu_page_id and p.menu_site_id=p_menu_site_id and p.visible=true))
        ;
      if not found then raise exception using errcode='22023',message='This course is not orderable.'; end if;
    else
    select item.name, coalesce((
      select target.sale_price from public.menu_promotion_items target
      join public.menu_promotions promotion on promotion.id = target.promotion_id
      where target.menu_item_id = item.id and target.price_column_id is null and target.price_option_id is null and target.visible = true
        and promotion.menu_site_id = p_menu_site_id and promotion.type = 'time_sale'
        and public.is_menu_promotion_active_now(promotion.active,promotion.starts_at,promotion.ends_at,promotion.schedule_type,promotion.daily_start_time,promotion.daily_end_time,promotion.timezone)
        and target.sale_price > 0 and target.sale_price < item.price and nullif(btrim(item.price_label),'') is null
      order by promotion.starts_at,promotion.id limit 1
    ),item.price), item.order_customization, item.category_id
      into v_item_name, v_base_price, v_customization, v_item_category_id
    from public.menu_items as item
    where item.id = v_menu_item_id
      and item.menu_site_id = p_menu_site_id
      and item.visible = true
      and item.price_visible = true
      and item.price is not null and item.price >= 0
      and item.is_sold_out = false
      and (item.category_id is null or exists(select 1 from public.menu_categories c where c.id=item.category_id and c.menu_site_id=p_menu_site_id and c.visible=true and coalesce(c.course_price,0) <= 0))
      and (item.menu_page_id is null or exists(select 1 from public.menu_pages p where p.id=item.menu_page_id and p.menu_site_id=p_menu_site_id and p.visible=true));

    if not found then
      raise exception using errcode = '22023', message = 'A selected menu item is not orderable.';
    end if;

    end if;

    -- Staff orders use registered price columns whenever selectable prices exist.
    -- Customer orders preserve the current catalog policy for scoped options.
    -- Items with option groups also pick a registered price when one exists.
    -- 2026-12-29: a picked price column is also charged for items without groups.
    if v_customization ? 'priceColumnIds' or ((p_staff_table_id is not null
      or pg_catalog.jsonb_array_length(coalesce(v_customization -> 'groups', '[]'::jsonb)) > 0
      or exists (
        select 1 from public.menu_item_price_column_values picked
        where picked.menu_item_id = v_menu_item_id and picked.id = any(v_option_ids)
      )) and exists (
      select 1 from public.menu_item_price_column_values value
      join public.menu_category_price_columns column_row on column_row.id = value.price_column_id
      where value.menu_item_id = v_menu_item_id and column_row.category_id = v_item_category_id
        and column_row.menu_site_id = p_menu_site_id and column_row.visible and value.visible and value.price is not null
    )) then
      for v_variant in
        select value.id, column_row.id as column_id, column_row.label,
          coalesce((
            select target.sale_price
            from public.menu_promotion_items target
            join public.menu_promotions promotion on promotion.id = target.promotion_id
            where target.menu_item_id = v_menu_item_id
              and target.price_column_id = column_row.id and target.visible = true
              and promotion.menu_site_id = p_menu_site_id and promotion.type = 'time_sale'
              and public.is_menu_promotion_active_now(promotion.active,promotion.starts_at,promotion.ends_at,promotion.schedule_type,promotion.daily_start_time,promotion.daily_end_time,promotion.timezone)
              and target.sale_price > 0 and target.sale_price < value.price
            order by promotion.starts_at, promotion.id limit 1
          ), value.price) as price
        from public.menu_item_price_column_values value
        join public.menu_category_price_columns column_row on column_row.id = value.price_column_id
        where value.menu_item_id = v_menu_item_id and value.id = any(v_option_ids)
          and column_row.category_id = v_item_category_id and column_row.menu_site_id = p_menu_site_id
          and column_row.visible and value.visible and value.price is not null
      loop
        if v_price_value_id is not null then
          raise exception using errcode = '22023', message = 'ORDER_CUSTOMIZATION_INVALID';
        end if;
        v_price_value_id := v_variant.id;
        v_price_column_id := v_variant.column_id;
        v_price_column_label := v_variant.label;
        v_base_price := v_variant.price;
      end loop;
      if v_price_value_id is null then
        raise exception using errcode = '22023', message = 'ORDER_CUSTOMIZATION_INVALID';
      end if;
      v_option_ids := pg_catalog.array_remove(v_option_ids, v_price_value_id);
      v_option_count := v_option_count - 1;
      if not (v_customization -> 'priceColumnIds' ? v_price_column_id::text) then
        v_customization := null;
      end if;
    elsif v_menu_item_id is not null then
      -- Menus priced by their own price options (e.g. Dining Glass / Bottle,
      -- menu_item_price_options) are ordered for the picked option's price.
      -- With one priced option it is used as is; with several, one must be picked.
      select count(*)::integer into v_legacy_price_count
      from public.menu_item_price_options price_option
      where price_option.menu_item_id = v_menu_item_id and price_option.menu_site_id = p_menu_site_id
        and price_option.visible and price_option.price > 0;
      if v_legacy_price_count > 0 then
        for v_variant in
          select price_option.id, price_option.label,
            coalesce((
              select target.sale_price
              from public.menu_promotion_items target
              join public.menu_promotions promotion on promotion.id = target.promotion_id
              where target.menu_item_id = v_menu_item_id
                and target.price_option_id = price_option.id and target.visible = true
                and promotion.menu_site_id = p_menu_site_id and promotion.type = 'time_sale'
                and public.is_menu_promotion_active_now(promotion.active,promotion.starts_at,promotion.ends_at,promotion.schedule_type,promotion.daily_start_time,promotion.daily_end_time,promotion.timezone)
                and target.sale_price > 0 and target.sale_price < price_option.price
                and nullif(btrim(price_option.price_label),'') is null
              order by promotion.starts_at, promotion.id limit 1
            ), price_option.price) as price
          from public.menu_item_price_options price_option
          where price_option.menu_item_id = v_menu_item_id and price_option.menu_site_id = p_menu_site_id
            and price_option.visible and price_option.price > 0
            and (price_option.id = any(v_option_ids) or v_legacy_price_count = 1)
        loop
          if v_price_value_id is not null then
            raise exception using errcode = '22023', message = 'ORDER_CUSTOMIZATION_INVALID';
          end if;
          v_price_value_id := v_variant.id;
          v_price_column_label := v_variant.label;
          v_base_price := v_variant.price;
        end loop;
        if v_price_value_id is null then
          raise exception using errcode = '22023', message = 'ORDER_CUSTOMIZATION_INVALID';
        end if;
        if v_price_value_id = any(v_option_ids) then
          v_option_ids := pg_catalog.array_remove(v_option_ids, v_price_value_id);
          v_option_count := v_option_count - 1;
        end if;
      end if;
    end if;

    v_choices := coalesce(v_customization -> 'choices', '[]'::jsonb);
    if (v_product_option is not null and not (v_choices ? v_product_option))
      or (v_line_request is not null and v_customization -> 'allowRequest' is distinct from 'true'::jsonb)
      or (pg_catalog.jsonb_array_length(v_choices) > 0 and v_product_option is null
        and (coalesce(v_customization ? 'priceColumnIds', false) or v_line_request is null))
    then
      raise exception using errcode = '22023', message = 'ORDER_CUSTOMIZATION_INVALID';
    end if;

    select count(*)::integer, coalesce(sum(option_value.price_delta), 0)::integer
      into v_resolved_option_count, v_option_price
    from public.menu_order_option_values as option_value
    join public.menu_order_option_groups as option_group
      on option_group.menu_site_id = option_value.menu_site_id
     and option_group.id = option_value.option_group_id
    where option_value.id = any(v_option_ids)
      and option_value.menu_site_id = p_menu_site_id
      and option_value.status = 'active'
      and option_group.status = 'active'
      and option_group.menu_item_id = v_menu_item_id;

    if v_resolved_option_count <> v_option_count then
      raise exception using errcode = '22023', message = 'A selected order option is not available.';
    end if;

    -- Option groups saved with the item: every picked choice must belong to a
    -- group that applies to the selected price, within its required/max rule.
    v_choice_matched := 0;
    v_choice_price := 0;
    v_choice_rows := '[]'::jsonb;
    for v_group in
      select value from pg_catalog.jsonb_array_elements(coalesce(v_customization -> 'groups', '[]'::jsonb))
    loop
      if v_group ? 'priceColumnIds' and (v_price_column_id is null
        or not (v_group -> 'priceColumnIds' ? v_price_column_id::text)) then
        continue;
      end if;
      select count(*)::integer, coalesce(sum((choice.value ->> 'price')::integer), 0),
        coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
          'group', v_group ->> 'name', 'name', choice.value ->> 'name', 'price', (choice.value ->> 'price')::integer
        ) order by choice.ordinality), '[]'::jsonb)
        into v_group_selected, v_group_price, v_group_rows
      from pg_catalog.jsonb_array_elements(v_group -> 'choices') with ordinality as choice(value, ordinality)
      where v_choice_json ? (choice.value ->> 'id');
      v_choice_matched := v_choice_matched + v_group_selected;
      v_choice_price := v_choice_price + v_group_price;
      v_choice_rows := v_choice_rows || v_group_rows;
    end loop;
    if v_choice_matched <> pg_catalog.jsonb_array_length(v_choice_json) then
      raise exception using errcode = '22023', message = 'ORDER_CUSTOMIZATION_INVALID';
    end if;
    if exists (
      select 1
      from pg_catalog.jsonb_array_elements(coalesce(v_customization -> 'groups', '[]'::jsonb)) as option_group(value)
      cross join lateral (
        select count(*)::integer as selected_count
        from pg_catalog.jsonb_array_elements(option_group.value -> 'choices') as choice(value)
        where v_choice_json ? (choice.value ->> 'id')
      ) as selection
      where (not (option_group.value ? 'priceColumnIds')
          or (v_price_column_id is not null and option_group.value -> 'priceColumnIds' ? v_price_column_id::text))
        and (selection.selected_count > (option_group.value ->> 'max')::integer
          or (option_group.value -> 'required' = 'true'::jsonb and selection.selected_count < 1))
    ) then
      raise exception using errcode = '22023', message = 'ORDER_CUSTOMIZATION_INVALID';
    end if;
    if v_choice_price > 100000000 then
      raise exception using errcode = '22023', message = 'Order amount exceeds the allowed limit.';
    end if;
    v_option_price := v_option_price + v_choice_price::integer;

    if exists (
      select 1
      from public.menu_order_option_groups as option_group
      left join (
        select option_value.option_group_id, count(*)::integer as selected_count
        from public.menu_order_option_values as option_value
        where option_value.id = any(v_option_ids)
        group by option_value.option_group_id
      ) as selection on selection.option_group_id = option_group.id
      where option_group.menu_site_id = p_menu_site_id
        and option_group.menu_item_id = v_menu_item_id
        and option_group.status = 'active'
        and (
          (option_group.is_required and coalesce(selection.selected_count, 0) < option_group.min_selections)
          or (
            coalesce(selection.selected_count, 0) > 0
            and coalesce(selection.selected_count, 0) < option_group.min_selections
          )
          or coalesce(selection.selected_count, 0) > option_group.max_selections
        )
    ) then
      raise exception using errcode = '22023', message = 'Order option selection limits are not satisfied.';
    end if;

    v_unit_price := v_base_price + v_option_price;
    v_line_total := v_unit_price * v_quantity;
    v_subtotal := v_subtotal + v_line_total;

    insert into public.menu_customer_order_items (
      menu_site_id,
      order_id,
      menu_item_id,
      item_name_snapshot,
      base_price_snapshot,
      option_price_snapshot,
      unit_price_snapshot,
      quantity,
      line_total_snapshot,
      display_order
    ) values (
      p_menu_site_id,
      v_order.id,
      v_menu_item_id,
      v_item_name,
      v_base_price,
      v_option_price,
      v_unit_price,
      v_quantity,
      v_line_total,
      (v_line_number - 1)::integer
    )
    returning id into v_order_item_id;

    insert into public.menu_customer_order_item_options (
      menu_site_id,
      order_item_id,
      option_group_id,
      option_value_id,
      group_name_snapshot,
      value_name_snapshot,
      price_delta_snapshot,
      display_order
    )
    select
      p_menu_site_id,
      v_order_item_id,
      option_group.id,
      option_value.id,
      option_group.name,
      option_value.name,
      option_value.price_delta,
      (selected_option.ordinality - case when v_price_column_label is null then 1 else 0 end)::integer
    from pg_catalog.unnest(v_option_ids) with ordinality as selected_option(id, ordinality)
    join public.menu_order_option_values as option_value on option_value.id = selected_option.id
    join public.menu_order_option_groups as option_group on option_group.id = option_value.option_group_id;

    insert into public.menu_customer_order_item_options (
      menu_site_id, order_item_id, group_name_snapshot, value_name_snapshot, price_delta_snapshot, display_order
    )
    select p_menu_site_id, v_order_item_id, extra.label, extra.value, 0, extra.position
    from (values
      ('가격 옵션', v_price_column_label, 0),
      (v_customization ->> 'title', v_product_option, 20),
      ('요청사항', v_line_request, 199)
    ) as extra(label, value, position)
    where extra.value is not null;

    insert into public.menu_customer_order_item_options (
      menu_site_id, order_item_id, group_name_snapshot, value_name_snapshot, price_delta_snapshot, display_order
    )
    select p_menu_site_id, v_order_item_id, picked.value ->> 'group', picked.value ->> 'name',
      (picked.value ->> 'price')::integer, (21 + picked.ordinality)::integer
    from pg_catalog.jsonb_array_elements(v_choice_rows) with ordinality as picked(value, ordinality);
  end loop;

  if v_subtotal not between 0 and 100000000 then
    raise exception using errcode = '22023', message = 'Order amount exceeds the allowed limit.';
  end if;

  if p_expected_total is not null and p_expected_total <> v_subtotal then
    raise exception using errcode = '22023', message = 'ORDER_PRICE_CHANGED';
  end if;

  update public.menu_customer_orders
  set subtotal_amount = v_subtotal::integer,
      total_amount = v_subtotal::integer
  where id = v_order.id
  returning * into v_order;

  return query
    select
      v_order.id,
      v_order.order_number,
      v_order.status,
      v_order.payment_status,
      v_order.total_amount,
      false;
end;
$$;

commit;
