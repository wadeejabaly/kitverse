import { getLeagues, localName } from "@/data/catalog";
import type { Product } from "@/data/types";
import type { PickableShirt } from "@/components/bundle/CustomBundleForm";
import { bundleTeam } from "./team-name";

type T = (key: string) => string;

/** Shirts as the bundle shirt picker shows and searches them (names in the reader's language). */
export function toPickable(products: Product[], locale: string, tp: T): PickableShirt[] {
  const leagues = getLeagues();
  const title = (p: Product) => (locale === "ar" ? p.titleAr : locale === "he" ? p.titleHe || p.title : p.title);
  return products.map((p) => {
    const league = leagues.find((l) => l.slug === p.league);
    const teamName = bundleTeam(p, locale);
    return {
      handle: p.handle, season: p.season, league: p.league, team: p.team, kind: p.kind, image: p.image, imageLong: p.imagesLongSleeve?.[0],
      title: title(p), kitLabel: `${teamName} · ${tp(`kit.${p.kit}`)}`,
      teamName, leagueName: league ? localName(league, locale) : null,
      search: [p.team, p.teamAr, p.teamHe, p.title, p.titleAr, p.titleHe, p.season].filter(Boolean).join(" ").toLowerCase(),
    };
  }).sort((a, b) => a.teamName.localeCompare(b.teamName, locale) || a.title.localeCompare(b.title, locale));
}
