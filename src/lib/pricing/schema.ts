import { z } from "zod";

/** Shape of `price_list_versions.data` (edited in the admin, published as a new version). Amounts in whole ILS. */
const Audience = z.enum(["adult", "women", "kids"]);

export const PriceGroup = z.object({
  id: z.string(),
  name_en: z.string(),
  name_ar: z.string(),
  price: z.number().nonnegative(),
  match: z.object({
    version: z.enum(["fan", "player"]).optional(),
    sleeve: z.enum(["short", "long"]).optional(),
    era: z.enum(["current", "retro"]).optional(),
    audience: z.array(Audience).optional(),
    kit_with_shorts: z.boolean().optional(),
    /** Owner request 2026-11-15: the club-bundle price groups (a shirt bought as part of a /bundles bundle). */
    bundle: z.boolean().optional(),
  }),
  source: z.string().optional(),
});

export const Addon = z.object({
  id: z.string(),
  name_en: z.string(),
  name_ar: z.string(),
  price: z.number().nonnegative(),
  per: z.enum(["shirt", "patch", "order"]),
  team_id: z.string().optional(),   // team-specific add-ons (gift boxes)
  /** Price of one unit bought inside a complete fan bundle (owner request 2026-11-15: keychain 15, scarf 45). */
  bundle_price: z.number().nonnegative().optional(),
  /** Display only: the crossed-out "was" price next to `price` (jackets 289 -> 220, owner 2026-12-20). Never charged. */
  compare_at: z.number().nonnegative().optional(),
  /**
   * Tiered per-unit pricing (owner decision 2026-10-26, the patch picker
   * ask): when set, the Nth unit of this addon on one line costs
   * `price_tiers[N-1]` (the last entry repeats for any further unit beyond
   * the array's length) instead of the flat `price` × count. Today this is
   * only the `patch` addon - 12.99 / 9.99 / 6.99 for the 1st / 2nd / 3rd
   * patch on the same shirt - but it is a generic field so any other
   * per-unit addon could use it later. `price` stays authoritative when this
   * is absent, and equal to `price_tiers[0]` when present, so any reader
   * that only knows about `price` still shows a sane single-unit figure.
   */
  price_tiers: z.array(z.number().nonnegative()).min(1).optional(),
  /**
   * Cheaper when bought with a shirt (owner request 2026-11-10, the scarf):
   * up to `per_shirt` units per shirt in the order cost `price` instead of the
   * add-on's own price, between `starts_at` and `ends_at` (ISO; the end is
   * exclusive). See src/lib/pricing/paired.ts.
   */
  paired_price: z.object({
    price: z.number().nonnegative(),
    per_shirt: z.number().positive(),
    starts_at: z.string().nullable().optional(),
    ends_at: z.string().nullable().optional(),
  }).optional(),
});

/**
 * Quantity bundle: once `min_qty` eligible shirts are in the cart, every eligible
 * shirt costs `unit_price[sleeve]` (3 short = 300, 3 long = 330, mixed = 300 + 10 per long,
 * each extra shirt 100 / 110). Add-ons and delivery are never included.
 */
export const Offer = z.object({
  id: z.string(),
  name_ar: z.string(),
  name_en: z.string(),
  active: z.boolean(),
  min_qty: z.number().int().positive(),
  eligible: z.object({
    version: z.enum(["fan", "player"]).optional(),
    era: z.enum(["current", "retro"]).optional(),
    audience: z.array(Audience).optional(),
  }),
  unit_price: z.object({ short: z.number().nonnegative(), long: z.number().nonnegative().optional() }),
  starts_at: z.string().nullable().optional(),
  ends_at: z.string().nullable().optional(),
});
export type Offer = z.infer<typeof Offer>;

export const DeliveryZone = z.object({
  id: z.string(),
  name_ar: z.string(),
  fee: z.number().nonnegative(),
  days: z.string(),
});

export const PriceListData = z.object({
  currency: z.literal("ILS"),
  groups: z.array(PriceGroup).min(1),
  addons: z.array(Addon),
  offers: z.array(Offer),
  delivery: z.object({ zones: z.array(DeliveryZone).min(1), days_excluded: z.string().optional() }).passthrough(),
  payment: z.object({
    cash_on_delivery: z.boolean(),
    paypal: z.boolean(),
    /** % added to the total when the customer pays with PayPal (owner 2026-11-15: 5). Edited in admin Pricing. */
    paypal_fee_pct: z.number().min(0).max(20).optional(),
    deposit: z.object({ enabled: z.boolean() }).passthrough(),
  }),
}).passthrough();

export type PriceListData = z.infer<typeof PriceListData>;
export type PriceGroup = z.infer<typeof PriceGroup>;
