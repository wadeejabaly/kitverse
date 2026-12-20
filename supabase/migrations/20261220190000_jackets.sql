-- Jackets (owner request 2026-12-20): a fourth accessory category, sold by size. Additive only.
-- order_accessories.model keeps the shopper's choice for the line: the phone model for a phone case,
-- the size (S..XXL) for a jacket.
alter table public.order_accessories drop constraint if exists order_accessories_category_check;
alter table public.order_accessories add constraint order_accessories_category_check check (category in ('keychain', 'scarf', 'phone_case', 'jacket'));
