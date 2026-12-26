import Image from "next/image";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Star } from "@/components/Logo";
import { Photo } from "@/components/landing/Photo";
import type { Locale } from "@/i18n/routing";

export default async function HomePage(props: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  return <Home />;
}

function Home() {
  const t = useTranslations("Home");

  return (
    <>
      {/* L'apertura è in regia: è il mondo del prodotto. */}
      <section className="regia relative overflow-hidden bg-surface py-24 text-ink">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 [background-image:linear-gradient(to_right,var(--grid-line)_1px,transparent_1px),linear-gradient(to_bottom,var(--grid-line)_1px,transparent_1px)] [background-size:var(--cell)_var(--cell)] [mask-image:radial-gradient(85%_110%_at_88%_8%,#000_18%,transparent_72%)]"
        />
        <div className="wrap relative">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-ink-2">
            <Star />
            {t("eyebrow")}
          </p>
          <h1 className="mt-4 max-w-[17ch] text-[clamp(2.5rem,7vw,5rem)] leading-[1.02] tracking-[-0.03em]">
            {t("title")}
          </h1>
          <p className="measure mt-6 text-[21px] leading-[30px] text-ink-2">{t("lede")}</p>

          <div className="mt-16 grid gap-4 md:grid-cols-2">
            <ProductCard
              href="/ledwall-manager"
              rail="var(--q-blue)"
              photo="card-ledwall"
              photoAlt={t("ledwallPhotoAlt")}
              title={t("ledwallTitle")}
              text={t("ledwallText")}
              cta={t("discover")}
            />
            <ProductCard
              href="/basket-scoreboard"
              rail="var(--q-amber)"
              photo="card-scoreboard"
              photoAlt={t("scoreboardPhotoAlt")}
              title={t("scoreboardTitle")}
              text={t("scoreboardText")}
              cta={t("discover")}
            />
          </div>

          <div className="mt-16">
            <Photo
              name="home-arena"
              alt={t("photoArenaAlt")}
              caption={t("photoArenaCaption")}
              width={1600}
              height={900}
            />
          </div>
        </div>
      </section>

      {/* Lo shop è in sala: qui si compra, e si legge. */}
      <section className="bg-surface py-24">
        <div className="wrap grid gap-16 md:grid-cols-[minmax(0,7fr)_minmax(0,9fr)]">
          <div>
            <h2>{t("shopTitle")}</h2>
            <p className="measure mt-4 text-[18px] leading-[28px] text-ink-2">{t("shopText")}</p>
            <Link
              href="/shop"
              className="mt-8 inline-flex h-11 items-center rounded-sm bg-accent px-6 font-medium text-white no-underline hover:bg-accent-hover"
            >
              {t("shopCta")}
            </Link>
          </div>
          <div>
            <Photo
              name="home-team"
              alt={t("photoTeamAlt")}
              caption={t("photoTeamCaption")}
            />
            <div className="mt-6 rounded-md border border-line bg-panel p-6">
              <h3 className="text-[21px] leading-[30px]">{t("madeInTitle")}</h3>
              <p className="mt-3 text-[15px] leading-6 text-ink-2">{t("madeInText")}</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function ProductCard({
  href,
  rail,
  photo,
  photoAlt,
  title,
  text,
  cta,
}: {
  href: "/ledwall-manager" | "/basket-scoreboard";
  rail: string;
  photo: string;
  photoAlt: string;
  title: string;
  text: string;
  cta: string;
}) {
  return (
    <article className="relative overflow-hidden rounded-md border border-line bg-card transition-colors hover:border-line-strong">
      {/* Il binario di stato: qui dice "prodotto", ed è l'unico segno di colore. */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 z-10 w-[3px]"
        style={{ background: rail }}
      />
      <Image
        src={`/foto/${photo}-1600.webp`}
        alt={photoAlt}
        width={1600}
        height={900}
        sizes="(max-width: 900px) 100vw, 600px"
        className="block h-auto w-full"
      />
      <div className="p-6 pl-[27px]">
      <h2 className="text-[28px] leading-[34px]">{title}</h2>
      <p className="mt-3 text-[15px] leading-6 text-ink-2">{text}</p>
      <Link href={href} className="mt-4 inline-block text-sm font-medium">
        {cta} →
      </Link>
      </div>
    </article>
  );
}
