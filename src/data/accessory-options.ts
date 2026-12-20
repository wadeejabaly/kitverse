import { isPhoneModel, needsPhoneModel } from "./phone-models";
import type { Accessory } from "./types";

/**
 * The one choice an accessory line can carry, stored in `model` on the cart line and in
 * order_accessories.model: the phone model for a phone case (owner 2026-11-16), the size for a
 * jacket (owner 2026-12-20). Browser-safe: the buy box, the cart and the server all check it here.
 */
export const JACKET_SIZES = ["S", "M", "L", "XL", "XXL"] as const;

/** Does this accessory need a choice before it can go in the cart? */
export function needsOption(a: Pick<Accessory, "category" | "sizes"> | undefined): boolean {
  return !!a && (needsPhoneModel(a.category) || (a.sizes?.length ?? 0) > 0);
}

/** Is `value` a choice this accessory offers? */
export function isValidOption(a: Pick<Accessory, "category" | "sizes" | "phoneModels"> | undefined, value: unknown): value is string {
  if (!a || typeof value !== "string") return false;
  if (needsPhoneModel(a.category)) return isPhoneModel(value, a.phoneModels);
  return !!a.sizes?.includes(value);
}

/** Cart sanity check before the accessory is known: any phone model or jacket size. */
export function isAnyOption(value: unknown): value is string {
  return isPhoneModel(value) || (typeof value === "string" && (JACKET_SIZES as readonly string[]).includes(value));
}
