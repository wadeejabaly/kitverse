"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCart, MAX_QTY } from "@/components/cart/CartProvider";
import { Figure, Price } from "@/components/shared/Money";
import { AddToCartButton } from "@/components/product/AddToCartButton";
import { phoneModelGroups } from "@/data/phone-models";

/**
 * The accessory buy box — the keychain-shaped sibling of <ProductForm/>.
 * Deliberately much shorter: an accessory has one flat price and at most one
 * choice (a phone case's phone model, a jacket's size), plus how many. Same confirmation pattern as the jersey form (a self-clearing
 * "Added ✓" message with a link to the cart) so the two buy boxes feel like
 * one system even though this one has far less in it.
 */
export function AccessoryForm({
  handle,
  price,
  phoneModels,
  sizes,
  compareAt,
}: {
  handle: string;
  price: number;
  /** Phone cases (owner 2026-11-16): the case's phone-model list; the shopper must pick one before adding. */
  phoneModels?: string;
  /** Jackets (owner 2026-12-20): the sizes on offer; the shopper must pick one before adding. */
  sizes?: string[];
  /** The crossed-out "was" price (jackets 289). */
  compareAt?: number;
}) {
  const modelGroups = phoneModelGroups(phoneModels);
  const phoneModel = modelGroups.length > 0;
  const t = useTranslations("accessories");
  const { add } = useCart();

  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [model, setModel] = useState("");
  const [missing, setMissing] = useState(false);
  const [size, setSize] = useState("");
  const sized = !phoneModel && (sizes?.length ?? 0) > 0;

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 6000);
    return () => window.clearTimeout(timer);
  }, [added]);

  function onAdd() {
    if ((phoneModel && !model) || (sized && !size)) {
      setMissing(true);
      return false;
    }
    add({ kind: "accessory", handle, qty, ...(phoneModel ? { model } : sized ? { model: size } : {}) });
    setAdded(true);
    return true;
  }

  return (
    <div>
      <p className="mb-7 flex items-baseline gap-3 text-xl text-accent">
        <Price value={price} />
        {compareAt && compareAt > price ? (
          <>
            <s className="text-base text-ink-soft" aria-label={t("wasPrice")}>
              <Price value={compareAt} />
            </s>
            <span className="rounded-[6px] bg-[#e5121b] px-2 py-0.5 text-[12px] font-bold text-white">
              {t("saveAmount", { amount: String(Math.round(compareAt - price)) })}
            </span>
          </>
        ) : null}
      </p>

      {sized ? (
        <div className="mb-7">
          <p id="accessory-size-label" className="mono-eyebrow mb-2.5 block text-ink-soft">
            {t("size")}
          </p>
          <div role="group" aria-labelledby="accessory-size-label" className="flex flex-wrap gap-2" dir="ltr">
            {sizes!.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={size === option}
                onClick={() => {
                  setSize(option);
                  setMissing(false);
                }}
                className="kv-opt latin"
              >
                {option}
              </button>
            ))}
          </div>
          {missing && !size ? <p className="mt-2 text-sm text-[#d33]">{t("sizeMissing")}</p> : null}
        </div>
      ) : null}

      {phoneModel ? (
        <div className="mb-7">
          <label htmlFor="accessory-model" className="mono-eyebrow mb-2.5 block text-ink-soft">
            {t("phoneModel")}
          </label>
          <select
            id="accessory-model"
            dir="ltr"
            value={model}
            aria-invalid={missing && !model}
            onChange={(event) => {
              setModel(event.target.value);
              setMissing(false);
            }}
            className={`w-full max-w-sm border bg-field px-3 py-2.5 text-sm text-ink ${missing && !model ? "border-[#d33]" : "border-rule"}`}
          >
            <option value="">{t("phoneModelPick")}</option>
            {modelGroups.map((group) => (
              <optgroup key={group.brand} label={group.brand === "iPhone" ? "iPhone" : "Samsung Galaxy"}>
                {group.models.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {missing && !model ? <p className="mt-2 text-sm text-[#d33]">{t("phoneModelMissing")}</p> : null}
          <p className="mt-2 text-xs text-ink-soft">{t("phoneModelNote")}</p>
        </div>
      ) : null}

      <div className="mb-7">
        <label htmlFor="accessory-qty" className="mono-eyebrow mb-2.5 block text-ink-soft">
          {t("quantity")}
        </label>
        <select
          id="accessory-qty"
          dir="ltr"
          value={qty}
          onChange={(event) => setQty(Number(event.target.value))}
          className="tabular w-24 border border-rule bg-field px-3 py-2.5 text-sm text-ink"
        >
          {Array.from({ length: MAX_QTY }, (_, index) => index + 1).map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>

      <AddToCartButton onAdd={onAdd} className="w-full wide:w-auto" />

      <p aria-live="polite" className="mt-3 min-h-6 text-sm text-ink-soft">
        {added ? (
          <>
            {t("added")}{" "}
            <Link href="/cart" className="text-ink underline underline-offset-4">
              {t("viewCart")}
            </Link>
          </>
        ) : null}
      </p>

      {qty > 1 ? (
        <p className="mt-1 text-xs text-ink-soft">
          <Figure>{qty}</Figure> × <Price value={price} /> = <Price value={price * qty} />
        </p>
      ) : null}
    </div>
  );
}
