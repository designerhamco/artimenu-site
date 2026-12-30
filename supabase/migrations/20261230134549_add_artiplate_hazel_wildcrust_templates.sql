-- Allow the ARTIPLATE, MAISON HAZEL and WILD CRUST Dining designs wherever the registered Dining designs are listed.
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
    'public.import_menu_site_content(uuid,uuid,text)'::regprocedure,
    'public.list_menu_call_items(uuid,boolean)'::regprocedure
  ] loop
    definition := pg_get_functiondef(target);
    if position('dining_artiplate_a' in definition) > 0 then continue; end if;
    updated := regexp_replace(definition, '''dining_aube_table_a'',( ?)''dining_aube_table_b''', '''dining_aube_table_a'',\1''dining_aube_table_b'',\1''dining_artiplate_a'',\1''dining_maison_hazel_a'',\1''dining_wild_crust_a''', 'g');
    if updated = definition then
      raise exception 'Template list not found in %', target;
    end if;
    execute updated;
  end loop;
end $$;

commit;
