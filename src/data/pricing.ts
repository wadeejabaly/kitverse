import type { AdultSize, KidsSize, ProductSet, Sleeve, Size, Version } from "./types";
import priceList from "./price-list.json";
import { tieredTotal } from "@/lib/pricing/tiers";
import { pairedActive, pairedCount, type PairedPrice } from "@/lib/pricing/paired";

/**
 * Every number below comes from the bot's price list (src/data/price-list.json, exported from the
 * database by scripts/export-store-catalog.ts), so the website and the Instagram bot always quote
 * the same prices. The server re-prices every order with src/lib/pricing/engine.ts.
 */
type PL = { groups: { id: string; price: number }[]; addons: { id: string; price: number; price_tiers?: number[]; paired_price?: PairedPrice; compare_at?: number }[]; delivery: { zones: { id: string; fee: number; name_ar: string }[] }; payment?: { paypal_fee_pct?: number } };
const pl = priceList as unknown as PL;
const groupPrice = (id: string) => pl.groups.find((g) => g.id === id)?.price ?? 0;
const addonPrice = (id: string) => pl.addons.find((a) => a.id === id)?.price ?? 0;
const addonTiers = (id: string) => pl.addons.find((a) => a.id === id)?.price_tiers;
const zoneFee = (id: string) => pl.delivery.zones.find((z) => z.id === id)?.fee ?? 0;
const zoneLabel = (id: string) => pl.delivery.zones.find((z) => z.id === id)?.name_ar ?? "";

/**
 * KitVerse pricing — single source of truth (owner-confirmed 2026-09-02).
 * The UI displays what this file computes; the server recomputes with it on
 * every write. A price sent by the client is NEVER trusted.
 *
 * Ladder (ILS, VAT-inclusive), flat by product type — the old current-season
 * vs previous-season split, and the compare-at that went with it, are gone:
 *   Fan                                 95
 *   Player                             110
 *   Retro (2023 and earlier, any cut)  135
 * Size 3XL adds +9, 4XL adds +12.
 *
 * "Retro" is not a version the shopper picks — it is what any jersey from
 * 2023 or earlier IS, whatever its fan/player cut. priceFor() derives that
 * from the product's `season`, NOT from the catalogue's `kind` field
 * (national/current/previous), which stays a browsing/display category and no
 * longer drives price at all.
 *
 * Add-ons dropped with the same owner decision: name & number 20 (was 39),
 * badge patch 12 (was 19). The badge patch itself was later replaced by the
 * official-patch choice (owner decision 2026-10-23) at ₪11.99 — this file's
 * first fractional price, see round2() below.
 */

export const SIZES: AdultSize[] = ["S", "M", "L", "XL", "XXL", "3XL", "4XL"];

/**
 * Kids kit sizes with the supplier's chart (owner 2026-11-15): letter, age (years) and height (cm).
 * The kids size calculator (KidsSizeHelper) and the size guide read this one table.
 */
/**
 * `halfWaist` (cm, relaxed-stretched, the shorts' elastic) is the supplier's "1/2 Waistline" (yupoo "KIDS Jersey
 * Size Chart", read 2026-11-15; the same chart has length, 1/2 bust and shorts length as here).
 * `weight` (kg, owner request 2026-11-15: "the calculator based on height and weight") is NOT from the
 * supplier's chart - it is the usual kids-clothing weight for each height band, an estimate to change
 * here if the supplier sends real numbers.
 */
export const KIDS_SIZE_CHART: { size: KidsSize; letter: string; age: [number, number]; height: [number, number]; weight: [number, number]; length: number; halfBust: number; shortsLength: number; halfWaist: [number, number] }[] = [
  { size: "16", letter: "XXS", age: [3, 4], height: [95, 105], weight: [14, 17], length: 44, halfBust: 35, shortsLength: 32, halfWaist: [20, 37] },
  { size: "18", letter: "XS", age: [4, 5], height: [105, 115], weight: [17, 20], length: 47, halfBust: 37, shortsLength: 34, halfWaist: [21, 39] },
  { size: "20", letter: "S", age: [5, 6], height: [115, 125], weight: [20, 24], length: 50, halfBust: 39, shortsLength: 36, halfWaist: [22, 41] },
  { size: "22", letter: "M", age: [7, 8], height: [125, 135], weight: [24, 29], length: 53, halfBust: 41, shortsLength: 38, halfWaist: [23, 42] },
  { size: "24", letter: "L", age: [8, 9], height: [135, 145], weight: [29, 35], length: 56, halfBust: 43, shortsLength: 39, halfWaist: [24, 44] },
  { size: "26", letter: "XL", age: [10, 11], height: [145, 155], weight: [35, 42], length: 59, halfBust: 45, shortsLength: 40, halfWaist: [25, 47] },
  { size: "28", letter: "2XL", age: [12, 13], height: [155, 165], weight: [42, 50], length: 62, halfBust: 47, shortsLength: 43, halfWaist: [26, 50] },
];
export const KIDS_SIZES: KidsSize[] = KIDS_SIZE_CHART.map((r) => r.size);
/** Every size a cart line may carry (adult shirts/kits + kids kits) - the checkout wire check. */
export const ALL_SIZES: Size[] = [...SIZES, ...KIDS_SIZES];

/**
 * Kids size from height (cm), the chart's own measure: the row whose height range holds it; between two
 * rows (or on a boundary) the bigger one, so a growing child isn't squeezed. Outside the chart: null.
 */
export function kidsSizeForHeight(heightCm: number): KidsSize | null {
  if (!Number.isFinite(heightCm) || heightCm < KIDS_SIZE_CHART[0].height[0] - 5 || heightCm > KIDS_SIZE_CHART.at(-1)!.height[1] + 5) return null;
  for (const r of KIDS_SIZE_CHART) if (heightCm < r.height[1]) return r.size;
  return KIDS_SIZE_CHART.at(-1)!.size;
}

/** Kids size from weight (kg): the row whose weight range holds it, the bigger one on a boundary; outside the chart: null. */
export function kidsSizeForWeight(weightKg: number): KidsSize | null {
  if (!Number.isFinite(weightKg) || weightKg < KIDS_SIZE_CHART[0].weight[0] - 3 || weightKg > KIDS_SIZE_CHART.at(-1)!.weight[1] + 6) return null;
  for (const r of KIDS_SIZE_CHART) if (weightKg < r.weight[1]) return r.size;
  return KIDS_SIZE_CHART.at(-1)!.size;
}

/**
 * The calculator (owner request 2026-11-15): height and weight. With both, the BIGGER of the two sizes -
 * a kit that is a little roomy fits, a tight one doesn't. With one, that one. Null when neither fits the chart.
 */
export function kidsSizeFor(heightCm: number | null, weightKg: number | null): KidsSize | null {
  const h = heightCm != null ? kidsSizeForHeight(heightCm) : null;
  const w = weightKg != null ? kidsSizeForWeight(weightKg) : null;
  if (h && w) return KIDS_SIZES.indexOf(h) >= KIDS_SIZES.indexOf(w) ? h : w;
  return h ?? w;
}

/** Kids size from age (years) when the height isn't known: the first row whose age range reaches it. */
export function kidsSizeForAge(age: number): KidsSize | null {
  if (!Number.isFinite(age) || age < 2 || age > 14) return null;
  for (const r of KIDS_SIZE_CHART) if (age <= r.age[1]) return r.size;
  return KIDS_SIZE_CHART.at(-1)!.size;
}
export const VERSIONS: Version[] = ["fan", "player"];
export const SLEEVES: Sleeve[] = ["short", "long"];

const SIZE_SURCHARGE: Partial<Record<Size, number>> = { "3XL": addonPrice("size_3xl"), "4XL": addonPrice("size_4xl") };

/** What this size adds to the base price. 0 for every size below 3XL. */
export function sizeSurcharge(size: Size): number {
  return SIZE_SURCHARGE[size] ?? 0;
}

/** A jersey from this year or earlier is Retro, whatever kind/version it was.
 *  Owner correction 2026-10-22: cutoff moved from 2022 to 2023 — 2024 and
 *  newer seasons are always Fan/Player, never Retro. */
export const RETRO_CUTOFF_YEAR = 2023;

/** The first four-digit year in a season string like "2026/27", "2022/23". */
export function seasonYear(season: string): number {
  const match = season.match(/\d{4}/);
  return match ? Number(match[0]) : Number.POSITIVE_INFINITY;
}

/**
 * True for any product whose season is RETRO_CUTOFF_YEAR or earlier.
 *
 * An unparseable season reads as Infinity above and is therefore NOT retro —
 * deliberate: the retro price is the highest of the three, so a malformed
 * season falls back to the ordinary Fan/Player ladder rather than silently
 * charging a shopper 135 for a current shirt.
 */
export function isRetroSeason(season: string): boolean {
  return seasonYear(season) <= RETRO_CUTOFF_YEAR;
}

const FAN_PRICE = groupPrice("fan");
const PLAYER_PRICE = groupPrice("player");
const RETRO_PRICE = groupPrice("retro");

/**
 * Long-sleeve prices (owner decision 2026-10-26: offered on every shirt, not
 * gated behind a kids/adult/NBA-style "not live yet" dimension — see
 * ProductForm's Sleeve fieldset). Each is the admin-edited `*_long` price
 * group (`fan_long`/`player_long`/`retro_long` in the price list), never a
 * literal +10 computed here: the owner can reprice short and long sleeve
 * independently in admin Pricing, same as every other figure in this file.
 */
const FAN_LONG_PRICE = groupPrice("fan_long");
const PLAYER_LONG_PRICE = groupPrice("player_long");
const RETRO_LONG_PRICE = groupPrice("retro_long");

/** Full kits (shirt + shorts, owner request 2026-11-15) - the `adult_kit` / `adult_kit_player` / `kids_kit` groups in admin Pricing. */
const ADULT_KIT_PRICE = groupPrice("adult_kit");
const ADULT_KIT_PLAYER_PRICE = groupPrice("adult_kit_player") || ADULT_KIT_PRICE;
const ADULT_KIT_RETRO_PRICE = groupPrice("adult_kit_retro") || ADULT_KIT_PRICE;
const KIDS_KIT_PRICE = groupPrice("kids_kit");
/** Long-sleeve kits (owner request 2026-12-09: "long sleeve shirt for 10 more shekels, adults and children") - their own `*_long` groups in admin Pricing; without one, the short-sleeve kit price. */
const ADULT_KIT_LONG_PRICE = groupPrice("adult_kit_long") || ADULT_KIT_PRICE;
const ADULT_KIT_PLAYER_LONG_PRICE = groupPrice("adult_kit_player_long") || ADULT_KIT_PLAYER_PRICE;
const ADULT_KIT_RETRO_LONG_PRICE = groupPrice("adult_kit_retro_long") || ADULT_KIT_RETRO_PRICE;
const KIDS_KIT_LONG_PRICE = groupPrice("kids_kit_long") || KIDS_KIT_PRICE;

/** Club bundles keep their own price (owner request 2026-11-15: "keep them as 330") - the `bundle_player` / `bundle_player_long` groups in admin Pricing; without them a bundle shirt costs the normal player price. */
const BUNDLE_PLAYER_PRICE = groupPrice("bundle_player") || PLAYER_PRICE;
const BUNDLE_PLAYER_LONG_PRICE = groupPrice("bundle_player_long") || PLAYER_LONG_PRICE;
const BUNDLE_FAN_PRICE = groupPrice("bundle_fan") || FAN_PRICE;
const BUNDLE_FAN_LONG_PRICE = groupPrice("bundle_fan_long") || FAN_LONG_PRICE;

/**
 * Base price + size surcharge for a jersey identified by its season, the
 * shopper's fan/player choice, and sleeve length. Retro seasons ignore
 * `version` — there is one Retro price (short or long), not a Retro-Fan and
 * a Retro-Player.
 */
export function priceFor(season: string, size: Size, version: Version, sleeve: Sleeve = "short", set?: ProductSet, bundle = false): number {
  const long = sleeve === "long";
  // kits: short or long sleeve (owner 2026-12-09); kids kits are one price (fan), adult kits fan/player + the 3XL/4XL surcharge
  if (set === "kids_kit") return long ? KIDS_KIT_LONG_PRICE : KIDS_KIT_PRICE;
  if (set === "kit") {
    // retro kits have one price (no fan/player split); current kits: fan or player
    const kit = isRetroSeason(season)
      ? (long ? ADULT_KIT_RETRO_LONG_PRICE : ADULT_KIT_RETRO_PRICE)
      : version === "player"
        ? (long ? ADULT_KIT_PLAYER_LONG_PRICE : ADULT_KIT_PLAYER_PRICE)
        : (long ? ADULT_KIT_LONG_PRICE : ADULT_KIT_PRICE);
    return kit + sizeSurcharge(size);
  }
  if (bundle && !isRetroSeason(season)) {
    const b = version === "player" ? (long ? BUNDLE_PLAYER_LONG_PRICE : BUNDLE_PLAYER_PRICE) : long ? BUNDLE_FAN_LONG_PRICE : BUNDLE_FAN_PRICE;
    return b + sizeSurcharge(size);
  }
  const base = isRetroSeason(season)
    ? (long ? RETRO_LONG_PRICE : RETRO_PRICE)
    : version === "player"
      ? (long ? PLAYER_LONG_PRICE : PLAYER_PRICE)
      : (long ? FAN_LONG_PRICE : FAN_PRICE);
  return base + sizeSurcharge(size);
}

/**
 * Round to the nearest cent. Every ILS figure this file produces by adding or
 * multiplying money passes through this — not because the ladder itself has
 * fractions (it doesn't: Fan/Player/Retro and the surcharges are all whole
 * shekels), but because two add-ons now are NOT whole shekels (ADDONS.patch
 * and GIFT_BOX_PRICE, both ₪x.99), and floating-point multiplication of a
 * value like 11.99 drifts (11.99 * 3 is not exactly 35.97 in IEEE 754).
 * Rounding after every sum/product keeps every displayed and charged figure
 * exact to the cent instead of accumulating drift across a multi-line cart.
 */
/**
 * Owner request 2026-11-15: totals are always rounded UP to a whole shekel at checkout, the same
 * rule as the server engine (roundUpToShekel in src/lib/pricing/engine.ts). Cent-safe: 323.00 stays
 * 323 even when float math made it 323.0000001.
 */
export function roundUpShekel(value: number): number {
  return Math.ceil(Math.round(value * 100) / 100 - 1e-9);
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Add-ons (owner decisions 2026-09-02, 2026-10-23 and 2026-10-26). `patch`
 * is now TIERED by how many patches are on the same shirt, not a flat price
 * per patch: `ADDONS.patch` stays the single-patch figure (what the 1st one
 * costs) for anything that only needs one number, and `ADDONS.patchTiers`
 * carries the full ladder — 1st/2nd/3rd — for `patchesTotal()` below. Every
 * patch id costs the same regardless of WHICH one it is; only the COUNT on
 * the shirt changes the price.
 */
export const ADDONS = { nameNumber: addonPrice("name_number"), patch: addonPrice("patch") } as const;

/** % added to the total when paying with PayPal (owner 2026-11-15; admin Pricing -> Payment). The server adds it (engine). */
export const PAYPAL_FEE_PCT = pl.payment?.paypal_fee_pct ?? 0;

const PATCH_TIERS = addonTiers("patch");

/** What `count` patches on one shirt cost in total (tier 1 + tier 2 + …), rounded to the cent. */
export function patchesTotal(count: number): number {
  return round2(tieredTotal(PATCH_TIERS, ADDONS.patch, count));
}

/** What the Nth patch (1-based) on one shirt adds - for the "1st / 2nd / 3rd" hint. */
export const patchPrice = (n: number) => round2(patchesTotal(n) - patchesTotal(n - 1));

/* ------------------------------------------------------------- delivery -- */

/**
 * Owner decision 2026-10-25: the shopper never picks a region — they just type
 * their city (CustomerSchema.city in src/lib/checkout.ts), and the server
 * matches it against the same town → zone list the Instagram bot already uses
 * (src/lib/localities.ts, backed by the `localities` table) to work out the
 * fee. Two tiers only: "north" (through Kfar Qara) and "rest" (everywhere
 * else, the West Bank included) — shown separately so a northern customer
 * never thinks everyone pays the higher fee.
 *
 * This file only has the two FIGURES, for display before the city is known
 * (the checkout summary, the /shipping page). The actual city → tier lookup
 * needs the database and happens server-side — see /api/checkout/resolve-city
 * and resolveTown() in src/lib/localities.ts.
 */
export type ShippingTier = "north" | "rest";

export const SHIPPING_ILS_BY_TIER: Record<ShippingTier, number> = {
  north: zoneFee("north"),
  // center/negev/jerusalem/jer_ws_eilat are now priced identically — any one of them reads the shared "rest" fee.
  rest: zoneFee("center"),
};

/** The zone's own Arabic label (e.g. "الشمال" / "باقي المناطق"; owner 2026-11-22: no "up to Kafr Qara" - it confused customers) — matches exactly
 *  what POST /api/checkout/resolve-city returns as `label` for a server-resolved town, so the
 *  CityCombobox's instant local pick (src/components/checkout/CityCombobox.tsx) shows the same
 *  text as a server round trip would, no round trip needed. */
export const SHIPPING_LABEL_BY_TIER: Record<ShippingTier, string> = {
  north: zoneLabel("north"),
  rest: zoneLabel("center"),
};

/**
 * One cart line, already priced. `unitPrice` is `priceFor(...)` plus any
 * addons selected for that line (name & number, official patch); `lineTotal`
 * is `unitPrice * qty`. Building a PricedLine from a raw CartItem + its
 * Product is the caller's job (the cart reads the product's `season` from the
 * catalog, calls `priceFor`, and adds ADDONS.* for whichever options the
 * line has selected) — pricing.ts only owns the money math, not cart state.
 */
export interface PricedLine {
  unitPrice: number;
  qty: number;
  lineTotal: number;
}

/** Convenience builder for a PricedLine — pure, no catalog/cart coupling. */
export function priceLine(
  season: string,
  size: Size,
  version: Version,
  qty: number,
  addons: { nameNumber?: boolean; patchCount?: number; sleeve?: Sleeve; set?: ProductSet; bundle?: boolean } = {},
): PricedLine {
  const unitPrice = round2(
    priceFor(season, size, version, addons.sleeve ?? "short", addons.set, addons.bundle) +
      (addons.nameNumber ? ADDONS.nameNumber : 0) +
      patchesTotal(addons.patchCount ?? 0),
  );
  return { unitPrice, qty, lineTotal: round2(unitPrice * qty) };
}

/**
 * Cart totals. `shipping` is supplied by the caller rather than read from a
 * constant, because there is no longer one rate to read: the cart page shows
 * "calculated once we know your city" because it does not yet know the
 * shopper's city, and checkout resolves it (POST /api/checkout/resolve-city)
 * once they've typed one. Defaulting to 0 is what lets the cart page total a
 * basket honestly without inventing a rate.
 *
 * `giftBoxQty` (owner decision 2026-10-23) is the CHECKOUT-only gift-box
 * add-on — it does not exist on the cart page, only at checkout, which is why
 * it defaults to 0 and every pre-checkout call site is unaffected. It is a
 * per-ORDER quantity, not a per-shirt line: one box can hold more than one
 * shirt, so the shopper picks how many boxes they want, not whether each
 * shirt gets one.
 */
export function cartTotals(
  items: PricedLine[],
  shipping = 0,
  giftBoxQty = 0,
): {
  subtotal: number;
  shipping: number;
  giftBox: number;
  total: number;
} {
  const subtotal = round2(items.reduce((sum, line) => sum + line.lineTotal, 0));
  const appliedShipping = items.length > 0 ? shipping : 0;
  const giftBox = items.length > 0 ? giftBoxTotalFor(giftBoxQty) : 0;
  return {
    subtotal,
    shipping: appliedShipping,
    giftBox,
    total: round2(subtotal + appliedShipping + giftBox),
  };
}

/* ------------------------------------------------------------ gift box -- */

/**
 * The gift-box add-on (owner decision 2026-10-23): a box for the shirts in
 * the order, offered at checkout only. It is priced PER ORDER, not per shirt
 * — "one per order, but they can get as many as they like, the box fits more
 * than 1 shirt" — so the shopper picks a quantity of boxes (0 = none), and
 * each box is ₪34.99 exactly: the owner's explicit choice, overriding this
 * file's usual whole-shekel convention and the first fractional price on the
 * site (the official patch, ADDONS.patch, followed the same decision).
 */
export const GIFT_BOX_PRICE = addonPrice("gift_box");

/** A generous but finite ceiling — mirrors the per-line MAX_QTY (10). */
export const GIFT_BOX_MAX_QTY = 10;

export function giftBoxTotalFor(qty: number): number {
  const clamped = Math.min(GIFT_BOX_MAX_QTY, Math.max(0, Math.floor(qty)));
  return round2(GIFT_BOX_PRICE * clamped);
}

/* --------------------------------------------------------- accessories -- */

/**
 * Accessories are really sold online (owner request 2026-11-10): each
 * category is a per-order add-on in the price list ('keychain', 'scarf'),
 * edited in admin Pricing, and the server prices them with the same engine
 * as everything else. These mirror that for display only.
 */
export function accessoryListPrice(category: string): number | null {
  const a = pl.addons.find((x) => x.id === category);
  return a ? a.price : null;
}

/** The crossed-out "was" price for an accessory category (jackets 289, owner 2026-12-20), when the price list has one above the price. */
export function accessoryCompareAt(category: string): number | null {
  const a = pl.addons.find((x) => x.id === category);
  return a?.compare_at && a.compare_at > a.price ? a.compare_at : null;
}

/** An accessory's price inside a fan bundle (owner request 2026-11-15: keychain 15, scarf 45), else its list price. */
export function accessoryBundlePrice(category: string): number | null {
  const a = pl.addons.find((x) => x.id === category) as { price: number; bundle_price?: number } | undefined;
  return a ? (a.bundle_price ?? a.price) : null;
}

/** The "cheaper with a shirt" deal on an accessory category, when one is on right now (scarf ₪40 with a shirt, 2026-11-10). */
export function accessoryDeal(category: string, now: Date = new Date()): { price: number; perShirt: number; endsAt: string | null } | null {
  const a = pl.addons.find((x) => x.id === category);
  if (!a?.paired_price || !pairedActive(a.paired_price, now)) return null;
  return { price: a.paired_price.price, perShirt: a.paired_price.per_shirt, endsAt: a.paired_price.ends_at ?? null };
}

/**
 * What the deal takes off an order with `qty` units of `category` and
 * `shirts` shirts (ILS, >= 0) - exactly what the server engine will charge
 * less, so the checkout total and the order total agree.
 */
export function accessoryDealSaving(category: string, qty: number, shirts: number, now: Date = new Date()): number {
  const a = pl.addons.find((x) => x.id === category);
  if (!a?.paired_price) return 0;
  const cheap = pairedCount(a.paired_price, qty, shirts, now);
  return round2(cheap * Math.max(0, a.price - a.paired_price.price));
}

/** Every accessory deal that applies to a basket right now: [{ category, qty (units at the deal price), saving (ILS) }]. */
export function accessoryDeals(
  accessories: { category: string; qty: number }[],
  shirts: number,
  now: Date = new Date(),
): { category: string; qty: number; saving: number }[] {
  const qtyBy = new Map<string, number>();
  for (const a of accessories) qtyBy.set(a.category, (qtyBy.get(a.category) ?? 0) + a.qty);
  const out: { category: string; qty: number; saving: number }[] = [];
  for (const [category, qty] of qtyBy) {
    const saving = accessoryDealSaving(category, qty, shirts, now);
    if (saving > 0) {
      const a = pl.addons.find((x) => x.id === category)!;
      out.push({ category, qty: pairedCount(a.paired_price, qty, shirts, now), saving });
    }
  }
  return out;
}
