-- Allow the AGED HANWOO Basic design (restaurant_aged_hanwoo_a) wherever the registered Basic designs are listed.
-- Only the template list inside each existing function changes; signatures, privileges, authorization,
-- prices and customer data stay as they are. Running it again changes nothing.
begin;

do $$
declare
  target regprocedure;
  definition text;
  updated text;
begin
  foreach target in array array[
    'public.enforce_menu_design_contract()'::regprocedure,
    'public.reserve_menu_plan_change(uuid,uuid,timestamptz,text,text,text,integer,text,text)'::regprocedure,
    'public.import_menu_site_content(uuid,uuid,text)'::regprocedure
  ] loop
    definition := pg_get_functiondef(target);
    if position('restaurant_aged_hanwoo_a' in definition) > 0 then continue; end if;
    updated := replace(definition, '''restaurant_onue_a''', '''restaurant_onue_a'',''restaurant_aged_hanwoo_a''');
    if updated = definition then
      raise exception 'Template list not found in %', target;
    end if;
    execute updated;
  end loop;
end $$;

commit;
