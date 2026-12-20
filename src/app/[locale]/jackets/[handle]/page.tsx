import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PRERENDER_LOCALES } from "@/i18n/config";
import {
  accessoriesByCategory,
  accessoryTeam,
  accessoryVariant,
  getAccessory,
  isInStock,
} from "@/data/accessories";
import { AccessoryForm } from "@/components/product/AccessoryForm";
import { accessoryLabel } from "@/components/shop/accessoryLabel";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { Wrap } from "@/components/shared/PageLede";
import { alternatesFor, localeUrl } from "@/lib/site";

/** One jacket (owner request 2026-12-20). The size is picked in the buy box. */
export function generateStaticParams() {
  return PRERENDER_LOCALES.flatMap((locale) =>
    accessoriesByCategory("jacket").map((a) => ({
      locale,
      handle: a.handle,
    })),
  );
}

function jacket(handle: string) {
  const a = getAccessory(handle);
  return a && a.visible && a.category === "jacket" ? a : null;
}


export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; handle: string }>;
}): Promise<Metadata> {
  const { locale, handle } = await params;
  const a = jacket(handle);
  if (!a) return {};
  const t = await getTranslations({ locale, namespace: "accessories" });
  const title = accessoryLabel(t, a, locale);
  const description = t("jacketMetaDescription", {
    team: accessoryTeam(a, locale),
    variant: accessoryVariant(a, locale) ?? "",
  });
  return {
    title,
    description,
    alternates: alternatesFor(locale, `/jackets/${handle}`),
    openGraph: {
      title,
      description,
      images: [{ url: a.image, width: 800, height: 800, alt: title }],
      type: "website",
    },
  };
}

export default async function JacketPage({
  params,
}: {
  params: Promise<{ locale: string; handle: string }>;
}) {
  const { locale, handle } = await params;
  setRequestLocale(locale);
  const a = jacket(handle);
  if (!a) notFound();
  const t = await getTranslations("accessories");
  const tCommon = await getTranslations("common");
  const team = accessoryTeam(a, locale);
  const title = accessoryLabel(t, a, locale);
  const inStock = isInStock(a);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: title,
    image: localeUrl(locale, a.image),
    description: t("jacketMetaDescription", {
      team,
      variant: accessoryVariant(a, locale) ?? "",
    }),
    sku: a.handle,
    offers: {
      "@type": "Offer",
      priceCurrency: "ILS",
      price: String(a.price),
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: localeUrl(locale, `/jackets/${handle}`),
    },
  };

  return (
    <Wrap>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Breadcrumbs
        tone="light"
        className="pt-6"
        items={[
          { label: t("jacketsLabel"), href: "/jackets" },
          { label: title },
        ]}
      />
      <section className="grid items-start gap-10 pt-8 pb-16 wide:grid-cols-2 wide:gap-14">
        <div className="wide:sticky wide:top-24">
          <div className="kv-panel overflow-hidden">
            <Image
              src={a.image}
              alt={title}
              width={800}
              height={800}
              priority
              sizes="(max-width: 900px) 100vw, 50vw"
              className="h-auto w-full"
            />
          </div>
          {a.gallery?.length ? (
            <div className="mt-3 grid grid-cols-2 gap-3">
              {a.gallery.map((src) => (
                <div key={src} className="kv-panel overflow-hidden">
                  <Image
                    src={src}
                    alt=""
                    width={400}
                    height={400}
                    sizes="(max-width: 900px) 50vw, 25vw"
                    className="h-auto w-full"
                  />
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div>
          <span className="kv-chip">{team}</span>
          <h1 className="mt-4 mb-3 text-[clamp(1.7rem,3vw,2.4rem)] leading-tight font-extrabold">
            {title}
          </h1>
          <p className="mb-5 max-w-[46ch] text-ink-soft">
            {t("jacketBody")}
          </p>
          {inStock ? (
            <AccessoryForm
              handle={a.handle}
              price={a.price}
              sizes={a.sizes}
              compareAt={a.compareAt}
            />
          ) : (
            <p className="mono-eyebrow border border-rule px-4 py-3 text-ink-soft">
              {tCommon("outOfStock")}
            </p>
          )}
        </div>
      </section>
    </Wrap>
  );
}
