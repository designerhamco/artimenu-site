-- RED BUN (display_burger_a) and SLOW OVEN (display_bakery_a), 2027-01-03: two more Display designs.
-- A Display menu never takes orders. The order functions named only display_menu_a, so the same rule now covers all three.
-- Only that comparison inside each existing function changes; signatures, privileges, prices and customer data stay as they are.
-- Running it again changes nothing. Apply BEFORE deploying the code.
begin;
set local lock_timeout = '5s';

do $$
declare
  target record;
  updated text;
  remaining integer;
begin
  for target in
    select p.oid, p.oid::regprocedure as signature, pg_get_functiondef(p.oid) as definition
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private') and p.prokind = 'f'
      and p.prosrc ~ 'template_key (<>|is distinct from) ''display_menu_a'''
  loop
    updated := regexp_replace(target.definition, '([a-z_.]*template_key) <> ''display_menu_a''',
      '\1 not in (''display_menu_a'', ''display_burger_a'', ''display_bakery_a'')', 'g');
    updated := regexp_replace(updated, '([a-z_.]*template_key) is distinct from ''display_menu_a''',
      'coalesce(\1, '''') not in (''display_menu_a'', ''display_burger_a'', ''display_bakery_a'')', 'g');
    execute updated;
    raise notice 'Updated %', target.signature;
  end loop;

  select count(*) into remaining
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private') and p.prosrc ~ 'template_key (<>|is distinct from) ''display_menu_a''';
  if remaining > 0 then
    raise exception '% functions still name only display_menu_a', remaining;
  end if;
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private' and p.proname = 'write_postpay_order' and p.prosrc like '%display_burger_a%'
  ) then
    raise exception 'private.write_postpay_order does not exclude the new Display designs';
  end if;
end $$;

commit;
