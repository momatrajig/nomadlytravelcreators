-- Meal plan words and fees paid at the hotel, read at prebook (lib/meals). Nullable: older rows were never read,
-- and the pages fall back to the general city tax line for them.
alter table quotes add column if not exists meal_text text, add column if not exists fees_at_hotel jsonb;
alter table bookings add column if not exists meal_text text, add column if not exists fees_at_hotel jsonb;
-- board now also holds UNK (meals not confirmed) next to RO, SC, BB, HB, FB, AI. It is text, no constraint to change.
