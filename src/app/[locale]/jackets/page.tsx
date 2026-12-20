import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { accessoriesByCategory } from "@/data/accessories";
import { AccessoryGrid } from "@/components/shop/AccessoryCard";
import { PageLede, Wrap } from "@/components/shared/PageLede";
import { alternatesFor } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "accessories" });
  return { title: t("jacketsLabel"), description: t("jacketsIntro"), alternates: alternatesFor(locale, "/jackets") };
}

/** Jackets (owner request 2026-12-20) - a category of its own in the header; the items live in accessories.json (category "jacket"). */
export default async function JacketsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("accessories");
  const jackets = accessoriesByCategory("jacket");

  return (
    <Wrap>
      <PageLede
        eyebrow={t("jacketsEyebrow")}
        title={t("jacketsLabel")}
        intro={t("jacketsIntro")}
        crumbs={[{ label: t("jacketsLabel") }]}
        art="/home/cat-accessories.webp"
      />
      <section className="pt-8 pb-[clamp(72px,10vw,120px)]">
        <div className="mb-6 border-b border-rule pb-4">
          <span className="mono-eyebrow text-ink-soft">{t("count", { count: jackets.length, countText: String(jackets.length) })}</span>
        </div>
        <AccessoryGrid accessories={jackets} locale={locale} priorityCount={4} reveal />
      </section>
    </Wrap>
  );
}
