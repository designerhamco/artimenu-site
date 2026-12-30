-- Guests read only the menu_sites columns the public menu draws with.
-- id, status and user_id stay readable because row policies of the menu content tables compare them.
revoke select on table public.menu_sites from anon;
grant select (
  id, user_id, name, slug, template_key, template_category, status, description,
  logo_url, cover_image_url, intro_image_url, brand_color,
  business_name, business_address, business_phone,
  restaurant_name, restaurant_category, restaurant_type, restaurant_address, restaurant_phone,
  intro_title, intro_description, brand_description,
  menu_cover_label, menu_cover_title, menu_cover_description,
  about_description, opening_hours, map_url, page_settings
) on table public.menu_sites to anon;
