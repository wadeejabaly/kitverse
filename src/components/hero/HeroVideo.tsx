import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getProduct } from "@/data/catalog";
import { priceFor } from "@/data/pricing";
import { Price } from "@/components/shared/Money";
import { InlineScript } from "@/components/shared/InlineScript";
import { titleFor } from "@/lib/product";
import { enabledPaymentMethods } from "@/lib/payment-methods";
import { CashIcon } from "@/components/shared/CashIcon";
import { SHOWCASE_JERSEYS } from "@/data/showcase";
import { HeroChromeOffset } from "./HeroChromeOffset";
import { JerseyShowcase, type ShowcaseItem } from "./JerseyShowcase";
import { INTRO_RETRY_KEY, INTRO_SEEN_KEY } from "./intro";
import { BfCountdown } from "./BfCountdown";
import { SALE, saleAmount, saleTheme } from "@/lib/sale";
import { Snowfall } from "./Snowfall";

/**
 * THE VIDEO HERO — the home page hero (owner request 2026-11-11).
 *
 * A 6.6 s film (public/home/hero/intro.mp4: the crest, the fabric, the number,
 * the floodlights) plays full screen on a visitor's first home page view (then
 * not again for 30 days or until they clear their browser cache, see
 * ./intro.ts), with nothing else on screen and
 * scrolling locked. It ends on
 * its last frame — the empty podium under the spotlight — and then the site
 * comes in: the header and banner drop in, the copy slides in from the side,
 * the showcase shirt pops up onto the podium and its arrows slide in.
 *
 * Two cuts of the same film: landscape (intro.mp4, 16:9) and portrait
 * (intro-portrait.mp4, 9:16, owner's vertical version 2026-11-12) for every
 * portrait screen; each device downloads only its own, with its own poster
 * and last-frame still (podium.webp / podium-portrait.webp). Both are the
 * owner's 10 s, 36 fps originals sped up (owner request 2026-11-11): the
 * frames where the motion paused were dropped (picked by frame-to-frame
 * difference) and the rest play at 50 fps (1.39x; 60 fps felt rushed).
 * Landscape had real freezes mid-film (31 frames dropped, 6.6 s); portrait
 * only stops at the very end, so only that tail went (8 frames, 7.1 s) -
 * thinning its slow-but-moving stretches the same way made it feel faster
 * than the landscape cut (owner, 2026-11-12). Their LAST frames are
 * untouched: the showcase is aligned to them.
 *
 * Every later view (and reduced motion, Save-Data, slow connections, no JS,
 * soft navigations) is the end state straight away: the same last frame as a
 * still (podium.webp), the shirt on the podium, no film and no download.
 *
 * Alignment: .kv-vhero-stage is always the playing film's own frame box
 * (landscape: covers the hero on desktop, a podium-centred strip on landscape
 * phones; portrait: covers the whole first screen), and the film, the still
 * and the showcase all fill it, so the shirt is positioned in the frame's
 * pixels (SHOWCASE_STAGE / SHOWCASE_STAGE_PORTRAIT in src/data/showcase.ts)
 * and stays on the podium at every size. In the landscape film the podium is
 * left of centre and its right third is empty, so the copy sits on the right
 * in every locale (the film has the crest's lettering in it, so it can't be
 * mirrored for RTL like the old plate); on portrait screens the scene fills
 * the first screen and the copy follows below it.
 *
 * The intro is state on this element (data-intro="playing" -> "done"), set by
 * the inline scripts below during HTML parsing so nothing flashes before
 * hydration; globals.css ("THE VIDEO HERO") hides the header, banner, cookie
 * card and this hero's own UI while it plays, via :has(). The layout's
 * INTRO_PENDING_SCRIPT (./intro.ts) raises the flag on <html> even earlier,
 * before the header is parsed.
 */
export async function HeroVideo({ locale, blackFriday = false }: { locale: string; blackFriday?: boolean }) {
  const t = await getTranslations("home.hero");
  // Christmas (owner 2026-12-20) reuses the Black Friday hero with its own pictures, colours and texts
  const xmas = blackFriday && saleTheme() === "xmas";
  const tb = await getTranslations(xmas ? "home.xmas" : "home.bf");
  const saleDir = xmas ? "/home/xmas" : "/home/bf";
  // Black Friday version (owner request 2026-11-15): same hero, same shirts on the same podium, but the
  // red Black Friday scene (public/home/bf/, Higgsfield restyles of podium.webp / podium-portrait.webp,
  // so SHOWCASE_STAGE still lands every shirt on the podium), no film, and the sale copy + countdown.
  // The home page picks it while the sale runs (src/lib/sale.ts) and drops back to this hero after.
  const bf = blackFriday && SALE ? SALE : null;
  const cash = enabledPaymentMethods().cash;

  // The interactive showcase (src/data/showcase.ts): each shirt's name and
  // link come from the catalogue; a shirt that is off the site links to /shop.
  // Demo items (the unbranded 360° test shirt) never reach production.
  const showcase: ShowcaseItem[] = SHOWCASE_JERSEYS.filter(
    (jersey) => !jersey.demo || process.env.VERCEL_ENV !== "production",
  ).map((jersey) => {
    const product = jersey.handle ? getProduct(jersey.handle) : undefined;
    return {
      id: jersey.id,
      views: jersey.views,
      title: product ? titleFor(product, locale) : jersey.name,
      href: product?.visible ? `/product/${product.handle}` : "/shop",
    };
  });

  // "From" prices exactly as the cards state them: smallest size, non-retro.
  const fanFrom = priceFor("2026/27", "S", "fan");
  const playerFrom = priceFor("2026/27", "S", "player");

  return (
    <section id="kv-vhero" className={bf ? (xmas ? "kv-vhero kv-vhero--bf kv-vhero--xmas" : "kv-vhero kv-vhero--bf") : "kv-vhero"} suppressHydrationWarning>
      <InlineScript html={START_SCRIPT} />
      <HeroChromeOffset />

      <div className="kv-vhero-stagewrap">
        <div className="kv-vhero-stage">
          {/* The film's last frame: the hero whenever the film isn't playing, including after it ends. */}
          {/* The film's last frame (podium.webp / podium-portrait.webp): the hero
              whenever the film isn't playing, including after it ends. Plain
              files, not the image optimizer: they are already small, cached a
              week (next.config.ts), and Chrome counts them as the page's main
              content (the optimizer's revalidated responses report 0 bytes,
              which Chrome's LCP skips - measured live 2026-11-12). */}
          <picture>
            <source media="(orientation: portrait)" srcSet={bf ? `${saleDir}/podium-portrait.webp` : "/home/hero/podium-portrait.webp"} width={1080} height={1920} />
            <img src={bf ? `${saleDir}/podium.webp` : "/home/hero/podium.webp"} alt="" width={1920} height={1080} fetchPriority="high" decoding="async" className="kv-vhero-still" />
          </picture>
          {bf ? null : (
            <>
          {/* The film's first frame, shown while it loads (lazy + hidden, so a
              view without the film never downloads it). The film is drawn over
              it once it has a frame; this is what the page's main content is
              on an intro view. */}
          <picture>
            <source media="(orientation: portrait)" srcSet="/home/hero/intro-portrait-poster.webp" width={720} height={1280} />
            <img src="/home/hero/intro-poster.webp" alt="" width={1280} height={720} loading="lazy" decoding="async" className="kv-vhero-poster" />
          </picture>
          <video
            className="kv-vhero-video"
            muted
            playsInline
            preload="none"
            disablePictureInPicture
            disableRemotePlayback
            aria-hidden
            tabIndex={-1}
            suppressHydrationWarning
          />
          <span aria-hidden className="kv-vhero-flash" />
            </>
          )}
          <JerseyShowcase
            items={showcase}
            priority
            labels={{
              prev: t("showcasePrev"),
              next: t("showcaseNext"),
              rotate: t("showcaseRotate"),
              open: t("showcaseOpen"),
            }}
          />
        </div>
      </div>
      <div aria-hidden className="kv-vhero-shade" />
      {xmas ? <Snowfall /> : null}

      <div className="kv-vhero-copy">
        <div className="kv-vhero-copy-inner">
          <div className="kv-vhero-col">
            <span
              className="kv-vhero-in mono-eyebrow kv-flood-eyebrow kv-flood-eyebrow-rule"
              style={{ "--i": 0 } as React.CSSProperties}
            >
              {bf ? tb("eyebrow") : t("eyebrow")}
            </span>
            {bf ? (
              <>
                {xmas ? (
                  // Christmas: the title is real text (all three languages), gold on the green scene
                  <h1 className="kv-xmas-title kv-vhero-in" style={{ "--i": 1 } as React.CSSProperties}>
                    <span aria-hidden className="kv-xmas-star">✦</span>
                    {tb("title")}
                  </h1>
                ) : (
                  <h1 className="kv-bf-title kv-vhero-in" style={{ "--i": 1 } as React.CSSProperties}>
                    <img src="/home/bf/lockup.webp" alt={tb("title")} width={960} height={478} decoding="async" className="kv-bf-lockup" />
                  </h1>
                )}
                <p className="kv-bf-discount kv-vhero-in" style={{ "--i": 1 } as React.CSSProperties}>
                  <span>{tb("discount", { amount: `\u2066${saleAmount(bf)}\u2069` })}</span>
                </p>
                {bf.minOrder > 0 ? (
                  <p className="kv-bf-min kv-vhero-in" style={{ "--i": 2 } as React.CSSProperties}>
                    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5 shrink-0">
                      <path d="M3 4h2l2.4 10.2a1.5 1.5 0 0 0 1.5 1.1h8.6a1.5 1.5 0 0 0 1.4-1l2.1-6.3H6.2" strokeLinecap="round" strokeLinejoin="round" />
                      <circle cx="9.5" cy="19" r="1.3" />
                      <circle cx="17" cy="19" r="1.3" />
                    </svg>
                    <span>{tb("minLine", { min: `\u2066₪${bf.minOrder}\u2069` })}</span>
                  </p>
                ) : (
                  // owner 2026-11-15: "make it on any amount" - no minimum, the pill says what it's on
                  <p className="kv-bf-min kv-vhero-in" style={{ "--i": 2 } as React.CSSProperties}>
                    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5 shrink-0">
                      <path d="M3 4h2l2.4 10.2a1.5 1.5 0 0 0 1.5 1.1h8.6a1.5 1.5 0 0 0 1.4-1l2.1-6.3H6.2" strokeLinecap="round" strokeLinejoin="round" />
                      <circle cx="9.5" cy="19" r="1.3" />
                      <circle cx="17" cy="19" r="1.3" />
                    </svg>
                    <span>{tb("allLine")}</span>
                  </p>
                )}
              </>
            ) : (
              // Three authored lines: white, white, electric blue. Each rises out
              // of its own clip box, transform only, since this is the LCP text.
              <h1 className="kv-stadium-display mt-4 mb-5">
                {(["titleA", "titleB", "titleC"] as const).map((key, index) => (
                  <span key={key} className="line-mask">
                    <span
                      className={index === 2 ? "kv-stadium-accent" : undefined}
                      style={
                        { "--kv-delay": `${index * 90}ms` } as React.CSSProperties
                      }
                    >
                      {t(key)}
                      {index < 2 ? " " : null}
                    </span>
                  </span>
                ))}
              </h1>
            )}
            <p
              className={bf ? "kv-vhero-in kv-stadium-sub kv-bf-sub mb-6 max-w-[44ch]" : "kv-vhero-in kv-stadium-sub mb-8 max-w-[40ch]"}
              style={{ "--i": 2 } as React.CSSProperties}
            >
              {bf ? tb("sub") : t("sub")}
            </p>

            <div
              className="kv-vhero-in mb-8 flex flex-wrap items-center gap-x-8 gap-y-5"
              style={{ "--i": 3 } as React.CSSProperties}
            >
              <Link href="/shop" className="kv-stadium-cta">
                {t("cta")}
                <span aria-hidden className="btn-flood-arrow">
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <path
                      d="M5 12h14M13 6l6 6-6 6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </Link>
              <Link href="/shop/national-teams" className="kv-stadium-link">
                {t("ctaSecondary")}
                <span aria-hidden className="btn-flood-arrow">
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <path
                      d="M5 12h14M13 6l6 6-6 6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </Link>
            </div>

            {/* Cash on delivery (owner request 2026-11-12): said right under the
              CTAs, only when checkout really offers it. */}
            {cash ? (
              <p
                className="kv-vhero-in kv-stadium-cash mb-8"
                style={{ "--i": 3 } as React.CSSProperties}
              >
                <CashIcon className="h-5 w-5 shrink-0" />
                {t("cashLine")}
              </p>
            ) : null}

            {bf && SALE ? (
              <div className="kv-vhero-in mb-8" style={{ "--i": 4 } as React.CSSProperties}>
                {/* owner 2026-11-23: counts down to the END of the sale (was a decorative 20 Nov target) */}
                <BfCountdown
                  to={SALE.endsAt}
                  label={tb("countdownLabel")}
                  units={{ days: tb("days"), hours: tb("hours"), minutes: tb("minutes"), seconds: tb("seconds") }}
                />
              </div>
            ) : null}

            {/* The price row: hairline above, three gold glyphs, each with a
              small label over a large blue price (Retro is an invitation,
              not a price). Hand-drawn inline SVGs, nothing to license. */}
            <div
              className="kv-vhero-in kv-stadium-meta"
              style={{ "--i": 4 } as React.CSSProperties}
            >
              <div className="kv-stadium-meta-item">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                >
                  <path
                    d="M8 4 4 7l2.2 2.5L8 8v12h8V8l1.8 1.5L20 7l-4-3-2 1.5h-4L8 4Z"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="flex flex-col">
                  <span className="kv-stadium-meta-label">
                    {t("fanLabel")} {t("from")}
                  </span>
                  <Price value={fanFrom} className="kv-stadium-meta-price" />
                </span>
              </div>
              <div className="kv-stadium-meta-item">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                >
                  <path
                    d="M12 21 3 9.5 6.5 4h11L21 9.5 12 21Z"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M3 9.5h18M8.5 4 7 9.5l5 11.5 5-11.5L15.5 4M7 9.5 12 4l5 5.5"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="flex flex-col">
                  <span className="kv-stadium-meta-label">
                    {t("playerLabel")} {t("from")}
                  </span>
                  <Price value={playerFrom} className="kv-stadium-meta-price" />
                </span>
              </div>
              <Link href="/shop/retro" className="kv-stadium-meta-item">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                >
                  <path
                    d="M3 8l4.5 3.5L12 5l4.5 6.5L21 8l-2 10H5L3 8Z"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="kv-stadium-meta-strong">
                  {t("retroLabel")}
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <InlineScript html={PLAY_SCRIPT} />
    </section>
  );
}

/**
 * Runs as the section opens, before any of it is parsed:
 * - measures the banner + header ([data-kv-chrome]) so the hero can sit
 *   underneath them (--kv-chrome-h, kept current by a ResizeObserver);
 * - takes the intro flag over from <html> (set by INTRO_PENDING_SCRIPT) onto
 *   this section: data-intro="playing".
 */
const START_SCRIPT = `(function(){var s=document.currentScript&&document.currentScript.parentElement;if(!s)return;var r=document.documentElement;
var c=document.querySelectorAll('[data-kv-chrome]');function m(){if(!s.isConnected)return;var t=0;for(var i=0;i<c.length;i++)t+=c[i].offsetHeight;s.style.setProperty('--kv-chrome-h',t+'px')}m();
if(window.ResizeObserver){var o=new ResizeObserver(m);for(var i=0;i<c.length;i++)o.observe(c[i])}
if(r.hasAttribute('data-kv-intro')){r.removeAttribute('data-kv-intro');s.setAttribute('data-intro','playing');try{window.scrollTo(0,0)}catch(e){}}})()`;

/**
 * Runs once the section is parsed. It waits for INTRO_PENDING_SCRIPT's
 * decision (window.__kvIntro: is the 30-day cache marker missing?) - a
 * returning visitor's answer comes from the cache in a few ms, then the hero
 * simply drops back to its end state. While the film loads, its first frame
 * shows as a plain image (data-film). If the browser refuses to autoplay
 * (iPhone Low Power Mode blocks it in every iOS browser), INTRO_RETRY_KEY
 * makes the next visit try again. Then it hands over to the site (data-intro="done") on the still of its
 * last frame, never on the video element: a browser that dropped the film's
 * final frames (a busy phone, a background tab) can be left showing one a
 * few frames early, with the podium a little off the shirt. The film stays up
 * only until the still has loaded, if it somehow hasn't. Every way it can go
 * wrong ends the intro early on the still instead of trapping the visitor
 * (measured 2026-11-12: on a 1.6 Mbps phone the old 3.5 s-per-stall rule let
 * the film limp on for 23 s): autoplay refused (iOS Low Power Mode), no first
 * frame within 3 s, 2 s of buffering in total, not finished by its own length
 * + 2.5 s, a load error, or 15 s in all. Escape skips it.
 */
const PLAY_SCRIPT = `(function(){var s=document.getElementById('kv-vhero');if(!s||s.getAttribute('data-intro')!=='playing')return;
var v=s.querySelector('video'),im=s.querySelector('.kv-vhero-still');var done=false,started=false,stall=0,t0=0,cap=0,safety=0,waitFrom=0,waited=0;
function mem(k,val){try{val===null?localStorage.removeItem(k):localStorage.setItem(k,val)}catch(e){}}
function finish(natural){if(done)return;done=true;clearTimeout(t0);clearTimeout(stall);clearTimeout(cap);clearTimeout(safety);removeEventListener('keydown',key);
try{v.pause()}catch(e){}
if(!natural){try{v.removeAttribute('src');v.load()}catch(e){}}
if(natural){mem(${JSON.stringify(INTRO_RETRY_KEY)},null);if(im&&!im.complete){v.setAttribute('data-played','');im.addEventListener('load',function(){v.removeAttribute('data-played')})}}
s.removeAttribute('data-film');s.setAttribute('data-intro','done');mem(${JSON.stringify(INTRO_SEEN_KEY)},String(Date.now()))}
function key(e){if(e.key==='Escape')finish(false)}
function skip(){s.removeAttribute('data-intro')}
function start(){if(!v||!v.play){finish(false);return}
s.setAttribute('data-film','');addEventListener('keydown',key);
v.addEventListener('ended',function(){finish(true)});
v.addEventListener('playing',function(){clearTimeout(t0);clearTimeout(stall);if(waitFrom){waited+=Date.now()-waitFrom;waitFrom=0}
if(!started){started=true;cap=setTimeout(function(){finish(false)},((v.duration||7.1)*1000)+2500)}});
v.addEventListener('waiting',function(){if(!started||done)return;waitFrom=Date.now();clearTimeout(stall);stall=setTimeout(function(){finish(false)},Math.max(0,2000-waited))});
v.addEventListener('error',function(){finish(false)},true);
t0=setTimeout(function(){if(!started)finish(false)},3000);safety=setTimeout(function(){finish(false)},15000);
var tall=window.matchMedia&&matchMedia('(orientation: portrait)').matches;
v.muted=true;v.defaultMuted=true;v.preload='auto';v.src=tall?'/home/hero/intro-portrait.mp4':'/home/hero/intro.mp4';
try{var p=v.play();if(p&&p.catch)p.catch(function(err){if(err&&err.name==='NotAllowedError')mem(${JSON.stringify(INTRO_RETRY_KEY)},'1');finish(false)})}catch(e){finish(false)}}
var decided=window.__kvIntro;if(!decided||!decided.then){skip();return}
decided.then(function(play){if(play)start();else skip()},skip)})()`;
