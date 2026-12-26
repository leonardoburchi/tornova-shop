import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { BoardPacks } from "@/components/landing/BoardPacks";
import { LiveScoreboard } from "@/components/landing/LiveScoreboard";
import { Eyebrow, Note } from "@/components/landing/Note";
import { Photo } from "@/components/landing/Photo";
import { ProductNav } from "@/components/landing/ProductNav";
import s from "@/components/landing/landing.module.css";

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Scoreboard" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      canonical: `/${locale}/basket-scoreboard`,
      languages: {
        it: "/it/basket-scoreboard",
        en: "/en/basket-scoreboard",
        "x-default": "/en/basket-scoreboard",
      },
    },
  };
}

export default async function ScoreboardPage(props: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  return <Landing />;
}

const b = { b: (chunks: React.ReactNode) => <b>{chunks}</b> };

function Landing() {
  const t = useTranslations("Scoreboard");

  return (
    <div className={`regia ${s.page}`}>
      <ProductNav
        product="Basket Scoreboard"
        label={t("navLabel")}
        cta={t("cta")}
        ctaHref="#prova"
        items={[
          { href: "#tabelloni", label: t("navBoards") },
          { href: "#console", label: t("navConsoles") },
          { href: "#campo", label: t("navCourt") },
          { href: "#regia", label: t("navProduction") },
          { href: "#piani", label: t("navPlans") },
        ]}
      />

      {/* ----------------------------- hero ----------------------------- */}
      <section className={`${s.hero} ${s.gridBg} ${s.gridBgCentre}`}>
        <div className={`wrap ${s.heroInner}`}>
          <p className={s.eyebrow}>
            {t("heroEyebrow")}
            <span className={s.eyebrowMuted}>{t("heroFormerly")}</span>
          </p>
          <h1 className={s.heroTitle}>{t("heroTitle")}</h1>
          <p className={`${s.lede} ${s.heroLede}`}>{t("heroLede")}</p>

          <div className={s.actions}>
            <a className={`${s.btn} ${s.btnPrimary}`} href="#prova">
              {t("cta")}
            </a>
            <a className={`${s.btn} ${s.btnSecondary}`} href="#tabelloni">
              {t("heroCtaSecondary")}
            </a>
          </div>

          <LiveScoreboard
            label={t("boardAria")}
            period={t("period")}
            fouls={t("fouls")}
            timeouts={t("timeouts")}
            shot={t("shot")}
            home="Virtus"
            guest="Olimpia"
            homePoints={78}
            guestPoints={65}
            foot={
              <>
                <span className={s.state}>
                  <span className={s.dot} style={{ background: "var(--live)" }} />
                  {t("footConsole")}
                </span>
                <span>·</span>
                <span>{t("footBoard")}</span>
                <span>·</span>
                <span>:9198 ws</span>
                <span>·</span>
                <span>{t("footExport")}</span>
              </>
            }
          />
        </div>
      </section>

      {/* --------------------- la foto del lavoro vero -------------------- */}
      <section className={`${s.band} ${s.section}`}>
        <div className="wrap">
          <Photo
            name="scoreboard-cubo"
            alt={t("photoBoardAlt")}
            caption={t("photoBoardCaption")}
            priority
          />
        </div>
      </section>

      {/* ---------------------------- tabelloni -------------------------- */}
      <section id="tabelloni" className={`${s.band} ${s.section}`}>
        <div className="wrap">
          <Eyebrow>{t("boardsEyebrow")}</Eyebrow>
          <h2 className={s.title}>{t("boardsTitle")}</h2>
          <p className={s.lede}>{t("boardsLede")}</p>

          <BoardPacks
            packs={[
              {
                name: "Classic Arena",
                entitlement: "BOARD_CLASSIC_ARENA",
                text: t("packClassic"),
                theme: "classic",
              },
              {
                name: "Neon Future",
                entitlement: "BOARD_NEON_FUTURE",
                text: t("packNeon"),
                theme: "neon",
              },
              {
                name: "Street Playground",
                entitlement: "BOARD_STREET_PLAYGROUND",
                text: t("packStreet"),
                theme: "street",
              },
              {
                name: "Christmas Frost",
                entitlement: "BOARD_CHRISTMAS_FROST",
                text: t("packFrost"),
                theme: "frost",
              },
            ]}
          />

          <div className={s.cols3}>
            <Note>{t.rich("boardsNote1", b)}</Note>
            <Note>{t.rich("boardsNote2", b)}</Note>
            <Note>{t.rich("boardsNote3", b)}</Note>
          </div>

          <div style={{ marginTop: "var(--s-12)" }}>
            <Photo
              name="scoreboard-roster"
              alt={t("photoRosterAlt")}
              caption={t("photoRosterCaption")}
            />
          </div>
        </div>
      </section>

      {/* ----------------------------- console --------------------------- */}
      <section id="console" className={`${s.band} ${s.section}`}>
        <div className="wrap">
          <Eyebrow>{t("consolesEyebrow")}</Eyebrow>
          <h2 className={s.title}>{t("consolesTitle")}</h2>
          <p className={s.lede}>{t("consolesLede")}</p>

          <div className={s.chips}>
            {[
              { name: "Favero Console-700", proto: "RS-232 · TCP", text: t("consoleFavero"), dot: "var(--live)" },
              { name: "Bertelè", proto: "RS-232 · TCP", text: t("consoleBertele"), dot: "var(--live)" },
              { name: "Elvas", proto: "RS-232 · TCP", text: t("consoleElvas"), dot: "var(--live)" },
              {
                name: t("consoleUsbName"),
                proto: t("consoleUsbProto"),
                text: t("consoleUsb"),
                dot: "var(--standby)",
              },
            ].map((c) => (
              <div key={c.name} className={s.chip}>
                <div className={s.chipTop}>
                  <span className={s.dot} style={{ background: c.dot }} />
                  <b>{c.name}</b>
                </div>
                <p className={s.chipProto}>{c.proto}</p>
                <p className={s.chipText}>{c.text}</p>
              </div>
            ))}
          </div>

          <div style={{ marginTop: "var(--s-12)" }}>
            <Photo
              name="tavolo-console"
              alt={t("photoConsoleAlt")}
              caption={t("photoConsoleCaption")}
            />
          </div>
        </div>
      </section>

      {/* ------------------------ intorno al campo ----------------------- */}
      <section id="campo" className={`${s.band} ${s.section}`}>
        <div className={`wrap ${s.split}`}>
          <div>
            <Eyebrow>{t("courtEyebrow")}</Eyebrow>
            <h2 className={s.title}>{t("courtTitle")}</h2>
            <p className={s.lede}>{t("courtLede")}</p>
            <div className={s.notes}>
              <Note>{t.rich("courtNote1", b)}</Note>
              <Note>{t.rich("courtNote2", b)}</Note>
              <Note>{t.rich("courtNote3", b)}</Note>
            </div>
          </div>

          <div>
            <div className={s.tableBox}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>{t("eventCol")}</th>
                    <th>{t("firesCol")}</th>
                    <th className={s.num}>{t("delayCol")}</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    [t("eventPeriodEnd"), t("firesSiren1"), "0 ms"],
                    [t("eventShotEnd"), t("firesSiren2"), "0 ms"],
                    [t("eventThree"), t("firesLamp1"), "120 ms"],
                    [t("eventSub"), t("firesLamp2"), "0 ms"],
                    [t("eventFreeThrow"), t("firesTrigger"), "60 ms"],
                  ].map(([event, fires, delay]) => (
                    <tr key={event}>
                      <td>{event}</td>
                      <td>{fires}</td>
                      <td className={s.num}>{delay}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={`${s.lede} ${s.footnote}`}>{t("courtTableNote")}</p>
          </div>
        </div>
      </section>

      {/* ------------------------ regia e streaming ---------------------- */}
      <section id="regia" className={`${s.band} ${s.section}`}>
        <div className="wrap">
          <Eyebrow>{t("productionEyebrow")}</Eyebrow>
          <h2 className={s.title}>{t("productionTitle")}</h2>
          <p className={s.lede}>{t("productionLede")}</p>

          <div className={`${s.tableBox} ${s.tableBoxSpaced}`}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>{t("portCol")}</th>
                  <th>{t("servesCol")}</th>
                  <th>{t("usedByCol")}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={s.mono}>9196</td>
                  <td>{t("port9196")}</td>
                  <td>{t("port9196By")}</td>
                </tr>
                <tr>
                  <td className={s.mono}>9198</td>
                  <td>{t("port9198")}</td>
                  <td>{t("port9198By")}</td>
                </tr>
                <tr>
                  <td className={s.mono}>9200</td>
                  <td>{t("port9200")}</td>
                  <td>OBS · vMix</td>
                </tr>
                <tr>
                  <td className={s.mono}>9201</td>
                  <td>{t("port9201")}</td>
                  <td>{t("port9201By")}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className={s.cols3}>
            <Note>{t.rich("productionNote1", b)}</Note>
            <Note>{t.rich("productionNote2", b)}</Note>
            <Note>{t.rich("productionNote3", b)}</Note>
          </div>
        </div>
      </section>

      {/* ------------------------------ tavolo --------------------------- */}
      <section className={`${s.band} ${s.section}`}>
        <div className={`wrap ${s.splitFlip}`}>
          <div>
            <Eyebrow>{t("tableEyebrow")}</Eyebrow>
            <h2 className={s.title}>{t("tableTitle")}</h2>
            <p className={s.lede}>{t("tableLede")}</p>
            <div className={s.notes}>
              <Note>{t.rich("tableNote1", b)}</Note>
              <Note>{t.rich("tableNote2", b)}</Note>
            </div>
          </div>
          <div>
            <dl className={s.specs} style={{ marginTop: 0 }}>
              {[
                [t("screen1"), t("screen1Value")],
                [t("screen2"), t("screen2Value")],
                [t("screen3"), "shot clock"],
                [t("browser"), t("browserValue")],
              ].map(([label, value]) => (
                <div key={label} className={s.spec}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div style={{ marginTop: "var(--s-8)" }}>
              <Photo
                name="controllo-remoto"
                alt={t("photoRemoteAlt")}
                caption={t("photoRemoteCaption")}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------- piani --------------------------- */}
      <section id="piani" className={`${s.band} ${s.section}`}>
        <div className="wrap">
          <Eyebrow>{t("plansEyebrow")}</Eyebrow>
          <h2 className={s.title}>{t("plansTitle")}</h2>
          <p className={s.lede}>{t("plansLede")}</p>

          <div className={s.chips}>
            {[
              { code: "BASIC_GAME_MANAGEMENT", name: t("planBasic"), text: t("planBasicText"), rail: "var(--q-blue)" },
              { code: "ADVANCED_GAME_MANAGEMENT", name: t("planAdvanced"), text: t("planAdvancedText"), rail: "var(--q-amber)" },
              { code: "REAL_TIME_DATA_EXPORT", name: t("planExport"), text: t("planExportText"), rail: "var(--q-green)" },
              { code: "REMOTE_CONTROL", name: t("planRemote"), text: t("planRemoteText"), rail: "var(--q-coral)" },
            ].map((plan) => (
              <div
                key={plan.code}
                className={s.chip}
                style={{ borderLeft: `3px solid ${plan.rail}` }}
              >
                <code className={s.chipProto}>{plan.code}</code>
                <b>{plan.name}</b>
                <p className={s.chipText}>{plan.text}</p>
              </div>
            ))}
          </div>

          <p className={`${s.lede} ${s.footnote}`}>{t("plansFoot")}</p>
        </div>
      </section>

      {/* ----------------------------- chiusura -------------------------- */}
      <section id="prova" className={`${s.band} ${s.section} ${s.close}`}>
        <div className="wrap">
          <h2 className={s.title}>{t("closeTitle")}</h2>
          <p className={s.lede}>{t("closeLede")}</p>
          <div className={s.actions}>
            <a className={`${s.btn} ${s.btnPrimary}`} href="#">
              {t("closeCta")}
            </a>
            <a className={`${s.btn} ${s.btnSecondary}`} href="#">
              {t("closeCtaSecondary")}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
