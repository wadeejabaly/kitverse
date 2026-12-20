import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import promo from "@/data/promo.json";
import { PromoSwitch } from "@/components/shared/PromoSwitch";
import { enabledPaymentMethods } from "@/lib/payment-methods";
import { CashIcon } from "./CashIcon";
import { StripCountdown } from "./StripCountdown";
import { saleTheme } from "@/lib/sale";

/**
 * Site-wide strip for the first-order welcome code (owner request
 * 2026-11-10: "remove the promotion from the website and make it 30 shekels
 * off your first order from 300 ILS" — the old "3 player shirts for 300"
 * strip is gone and its `bundle_3` offer is switched off in the price list).
 *
 * Everything shown comes from src/data/promo.json, which
 * scripts/export-store-catalog.ts writes on every build from the newest
 * ACTIVE first-order-only code in admin Discounts — so the amount, minimum
 * and code on the strip are always the code the checkout will actually
 * accept, and pausing the code in admin removes the strip on the next build.
 * The rule itself (first order per phone, minimum order) is enforced only at
 * checkout, in src/lib/orders/web.ts.
 *
 * Above it, on every page, a bright notice bar (owner request 2026-12-01): local delivery only
 * (the country + the West Bank, nothing abroad) and cash on delivery only - the cash part shown
 * whenever checkout really offers cash (same test as checkout, src/lib/payment-methods.ts).
 *
 * Dated sale codes (owner request 2026-11-12, Black Friday): promo.json's `sale` is a code for everyone
 * with start + end dates; between them the navy sale strip replaces the welcome offer, chosen by the
 * shopper's clock in PromoSwitch so it starts and stops on time without a deploy.
 */
type Code = { code: string; kind: "percent" | "fixed"; value: number; minOrder: number };
type Sale = Code & { startsAt: string; endsAt: string; appliesTo?: "order" | "shirts" };
const data = promo as { welcome?: Code; sale?: Sale };
const welcome = data.welcome;
const sale = data.sale;
/** The static page is built once; which strip it starts with is decided as of the build. */
const builtAt = Date.now();

const strong = (chunks: React.ReactNode) => (
  <strong dir="ltr" className="latin tracking-wide">
    {chunks}
  </strong>
);

export async function PromoBanner() {
  const cash = enabledPaymentMethods().cash;
  const t = await getTranslations("promo");
  const locale = await getLocale();
  const amountOf = (c: Code) => (c.kind === "fixed" ? `₪${c.value}` : `${c.value}%`);

  // the "Shop now" link text is dropped on phones so the strip stays short; the whole strip is the link
  const cta = (
    <>
      <span className="mx-2 hidden opacity-70 sm:inline">·</span>
      <span className="hidden underline underline-offset-2 sm:inline">{t("cta")}</span>
    </>
  );

  // Owner request 2026-12-01 ("very important information"): a bright bar on every page saying
  // delivery is local only (the country + the West Bank, no shipping abroad - the country is
  // deliberately not named, owner's wish) and payment is cash on delivery only. It replaces the
  // cash note that used to lead the welcome strip.
  const notice = (
    <div
      data-kv-chrome
      role="note"
      className="relative z-40 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 bg-[#ffc327] px-4 py-2 text-center text-[13px] font-bold leading-snug text-[#0b1226] sm:text-sm"
    >
      <span className="inline-flex items-center gap-1.5">
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-[1.2em] w-[1.2em] shrink-0">
          <path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7z" />
          <circle cx="6.5" cy="17.5" r="1.7" />
          <circle cx="17" cy="17.5" r="1.7" />
        </svg>
        {t("shipLocal")}
      </span>
      {cash ? (
        <span className="inline-flex items-center gap-1.5">
          <CashIcon className="h-[1.2em] w-[1.2em] shrink-0" />
          {t("cashOnly")}
        </span>
      ) : null}
    </div>
  );

  const welcomeStrip = welcome ? (
    <Link
      href="/shop"
      // data-kv-chrome: measured and hidden by the home page video hero (HeroVideo.tsx).
      // relative z-40: painted above that hero, which slides up underneath it.
      data-kv-chrome
      className="relative z-40 block border-b border-rule bg-accent px-4 py-2.5 text-center text-sm font-medium text-accent-ink transition-opacity hover:opacity-90"
    >
      {welcome.minOrder > 0
        ? t.rich("welcome", { amount: amountOf(welcome), min: `₪${welcome.minOrder}`, code: welcome.code, c: strong })
        : t.rich("welcomeNoMin", { amount: amountOf(welcome), code: welcome.code, c: strong })}
      {cta}
    </Link>
  ) : null;

  if (!sale) return (
    <>
      {notice}
      {welcomeStrip}
    </>
  );

  // Black Friday strip (owner request 2026-11-15, the owner's mockup): black bar, red "BLACK FRIDAY"
  // marks at both ends (from sm up), the offer in the middle. The code itself is applied
  // automatically at checkout while the sale runs (CheckoutView), so the strip doesn't ask for it.
  // Christmas (owner 2026-12-20): same strip, green + gold, "MERRY CHRISTMAS" marks with a snowflake
  const xmas = saleTheme(sale) === "xmas";
  const bfMark = (
    <span aria-hidden className="kv-bf-strip-mark">
      <span className="kv-bf-strip-pct">{xmas ? "❄" : "%"}</span>
      <span className="latin kv-bf-strip-word">
        {xmas ? <>MERRY <span>CHRISTMAS</span></> : <>BLACK <span>FRIDAY</span></>}
      </span>
    </span>
  );
  const saleText =
    sale.minOrder > 0
      ? sale.appliesTo === "order" ? "saleStripOrders" : "saleStrip"
      : "saleStripAll";
  const saleStrip = (
    <Link href="/shop" data-kv-chrome className={xmas ? "kv-bf-strip kv-xmas-strip relative z-40 block" : "kv-bf-strip relative z-40 block"}>
      <span className="kv-bf-strip-inner">
        {bfMark}
        <span className="kv-bf-strip-text">
          <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0 text-[#ff3b3b]">
            <path d="M3 12V4h8l9 9-8 8-9-9Z" strokeLinejoin="round" />
            <circle cx="7.5" cy="8.5" r="1.4" />
          </svg>
          <span>
            {t.rich(saleText, { amount: `\u2066${amountOf(sale)}\u2069`, min: `\u2066₪${sale.minOrder}\u2069`, s: (c) => <span className="mx-1.5 opacity-50">{c}</span>, code: sale.code, c: (c) => <strong dir="ltr" className="latin tracking-wide kv-bf-strip-code">{c}</strong> })}
          </span>
          {/* owner 2026-11-23: time left until the sale ends */}
          <StripCountdown to={sale.endsAt} label={t("endsIn")} lang={locale} />
        </span>
        {bfMark}
      </span>
    </Link>
  );

  return (
    <>
      {notice}
      <PromoSwitch
      welcome={welcomeStrip}
      sale={saleStrip}
      startsAt={sale.startsAt}
      endsAt={sale.endsAt}
        saleAtBuild={builtAt >= Date.parse(sale.startsAt) && builtAt < Date.parse(sale.endsAt)}
      />
    </>
  );
}
