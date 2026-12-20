import { describe, expect, it } from "vitest";
import { getAccessory } from "./accessories";
import { isAnyOption, isValidOption, needsOption } from "./accessory-options";
import { accessoryCompareAt } from "./pricing";

describe("accessory options (phone model / jacket size)", () => {
  it("a jacket needs one of its own sizes", () => {
    const j = getAccessory("jacket-spain-2026-27-away-anthem");
    expect(needsOption(j)).toBe(true);
    expect(isValidOption(j, "M")).toBe(true);
    expect(isValidOption(j, "3XL")).toBe(false);
    expect(isValidOption(j, "iPhone 15")).toBe(false);
  });
  it("a phone case still needs a phone model from its list; a keychain needs nothing", () => {
    const c = getAccessory("phone-case-messi-celebration-black");
    expect(isValidOption(c, "iPhone 15")).toBe(true);
    expect(isValidOption(c, "M")).toBe(false);
    expect(needsOption({ category: "keychain" })).toBe(false);
  });
  it("the cart keeps sizes and phone models, nothing else", () => {
    expect(isAnyOption("XL")).toBe(true);
    expect(isAnyOption("Galaxy A16")).toBe(true);
    expect(isAnyOption("<script>")).toBe(false);
  });
  it("no crossed-out price without a compare_at above the price", () => {
    expect(accessoryCompareAt("keychain")).toBeNull();
  });
});
