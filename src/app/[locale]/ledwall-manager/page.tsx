import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { Eyebrow, Note } from "@/components/landing/Note";
import { Photo } from "@/components/landing/Photo";
import { PixelWall } from "@/components/landing/PixelWall";
import { ProductNav } from "@/components/landing/ProductNav";
import { TestPattern } from "@/components/landing/TestPattern";
import { Timeline } from "@/components/landing/Timeline";
import s from "@/components/landing/landing.module.css";

export async function generateMetadata(props: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: "Ledwall" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      canonical: `/${locale}/ledwall-manager`,
      languages: {
        it: "/it/ledwall-manager",
        en: "/en/ledwall-manager",
        "x-default": "/en/ledwall-manager",
      },
    },
  };
}

export default async function LedwallPage(props: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  return <Landing />;
}

const b = { b: (chunks: React.ReactNode) => <b>{chunks}</b> };

function Landing() {
  const t = useTranslations("Ledwall");

  return (
    <div className={`regia ${s.page}`}>
      <ProductNav
        product="LEDwall Manager"
        label={t("navLabel")}
        cta={t("cta")}
        ctaHref="#prova"
        items={[
          { href: "#stage", label: t("navStage") },
          { href: "#timeline", label: t("navTimeline") },
          { href: "#sorgenti", label: t("navSources") },
          { href: "#sponsor", label: t("navSponsor") },
          { href: "#companion", label: t("navCompanion") },
          { href: "#requisiti", label: t("navSpecs") },
        ]}
      />

      {/* ----------------------------- hero ----------------------------- */}
      <section className={`${s.hero} ${s.gridBg}`}>
        <TestPattern />
        <div className={`wrap ${s.heroInner}`}>
          <Eyebrow>{t("heroEyebrow")}</Eyebrow>
          <h1 className={s.heroTitle}>{t("heroTitle")}</h1>
          <p className={`${s.lede} ${s.heroLede}`}>{t("heroLede")}</p>

          <div className={s.actions}>
            <a className={`${s.btn} ${s.btnPrimary}`} href="#prova">
              {t("cta")}
            </a>
            <a className={`${s.btn} ${s.btnSecondary}`} href="#timeline">
              {t("heroCtaSecondary")}
            </a>
          </div>

          <div className={s.stats}>
            {(["1", "2", "3"] as const).map((n) => (
              <div key={n} className={s.stat}>
                <b className={s.statValue}>{t(`stat${n}`)}</b>
                <span className={s.statLabel}>{t(`stat${n}Label`)}</span>
              </div>
            ))}
          </div>

          <div className={s.transport}>
            <button className={s.go} type="button">
              GO
            </button>
            <span className={s.timecode}>00:04:12.08</span>
            <span className={s.state}>
              <span className={s.dot} style={{ background: "var(--standby)" }} />
              {t("transportWaiting")} <b>{t("transportCue")}</b>
            </span>
            <span className={`${s.state} ${s.statePush}`}>
              <span className={s.dot} style={{ background: "var(--live)" }} />
              {t("transportOnAir")}
            </span>
          </div>
        </div>
      </section>

      {/* -------------------------- stage e mappa ------------------------ */}
      <section id="stage" className={`${s.band} ${s.section}`}>
        <div className={`wrap ${s.split}`}>
          <div>
            <Eyebrow>{t("stageEyebrow")}</Eyebrow>
            <h2 className={s.title}>{t("stageTitle")}</h2>
            <p className={s.lede}>{t("stageLede")}</p>
            <div className={s.notes}>
              <Note>{t.rich("stageNote1", b)}</Note>
              <Note>{t.rich("stageNote2", b)}</Note>
              <Note>{t.rich("stageNote3", b)}</Note>
              <Note>{t.rich("stageNote4", b)}</Note>
            </div>
          </div>
          <PixelWall
            outputLabel={(n) => t("wallOutput", { n })}
            resolution="256 × 384"
            missingNote={t("wallMissing")}
            specs={t("wallSpecs")}
          />
        </div>

        <div className="wrap" style={{ marginTop: "var(--s-16)" }}>
          <div className={s.split}>
            <Photo name="pixel-map" alt={t("photoPixelAlt")} caption={t("photoPixelCaption")} />
            <Photo name="ledwall-cubo" alt={t("photoWallAlt")} caption={t("photoWallCaption")} />
          </div>
        </div>
      </section>

      {/* ---------------------------- timeline --------------------------- */}
      <section id="timeline" className={`${s.band} ${s.section}`}>
        <div className="wrap">
          <Eyebrow>{t("timelineEyebrow")}</Eyebrow>
          <h2 className={s.title}>{t("timelineTitle")}</h2>
          <p className={s.lede}>{t("timelineLede")}</p>

          <Timeline
            cues={[
              { left: 12, label: t("cuePause"), color: "var(--standby-fill)" },
              { left: 46, label: t("cueJump"), color: "var(--q-blue)" },
              { left: 78, label: t("cueLoop"), color: "var(--live-fill)" },
            ]}
            tracks={[
              {
                name: t("trackWall"),
                kind: t("trackWallKind"),
                clips: [
                  { left: 2, width: 26, label: "intro-arena.mp4", color: "var(--q-blue)" },
                  {
                    left: 30,
                    width: 44,
                    label: "starting-five.mov",
                    color: "var(--q-blue)",
                    keyframes: [14, 38, 72],
                  },
                  { left: 76, width: 22, label: "sponsor-loop.mp4", color: "var(--q-blue)" },
                ],
              },
              {
                name: t("trackBand"),
                kind: t("trackBandKind"),
                clips: [
                  { left: 12, width: 62, label: "scoreboard.html", color: "var(--q-green)" },
                  { left: 76, width: 22, label: "countdown", color: "var(--q-amber)" },
                ],
              },
              {
                name: t("trackAudio"),
                kind: t("trackAudioKind"),
                clips: [
                  {
                    left: 2,
                    width: 72,
                    label: "walk-in.wav",
                    color: "var(--q-coral)",
                    wave: true,
                    keyframes: [56, 68],
                  },
                ],
              },
            ]}
          />

          <div className={s.cols3}>
            <Note>{t.rich("timelineNote1", b)}</Note>
            <Note>{t.rich("timelineNote2", b)}</Note>
            <Note>{t.rich("timelineNote3", b)}</Note>
          </div>
        </div>
      </section>

      {/* ---------------------------- sorgenti --------------------------- */}
      <section id="sorgenti" className={`${s.band} ${s.section}`}>
        <div className="wrap">
          <Eyebrow>{t("sourcesEyebrow")}</Eyebrow>
          <h2 className={s.title}>{t("sourcesTitle")}</h2>
          <p className={s.lede}>{t("sourcesLede")}</p>

          <div className={s.chips}>
            {[
              { name: "NDI", text: t("sourceNdi") },
              { name: "SRT", text: t("sourceSrt") },
              { name: "RTSP", text: t("sourceRtsp") },
              { name: t("sourceCaptureName"), text: t("sourceCapture") },
            ].map((src) => (
              <div key={src.name} className={s.chip}>
                <div className={s.chipTop}>
                  <span className={s.dot} style={{ background: "var(--live)" }} />
                  <b className={s.mono}>{src.name}</b>
                </div>
                <p className={s.chipText}>{src.text}</p>
              </div>
            ))}
          </div>

          <p className={`${s.lede} ${s.footnote}`}>{t("sourcesFoot")}</p>

          <div style={{ marginTop: "var(--s-12)" }}>
            <Photo name="regia" alt={t("photoRegiaAlt")} caption={t("photoRegiaCaption")} />
          </div>
        </div>
      </section>

      {/* ----------------------------- sponsor --------------------------- */}
      <section id="sponsor" className={`${s.band} ${s.section}`}>
        <div className={`wrap ${s.splitFlip}`}>
          <div className={s.tableBox}>
            <table className={s.table}>
              <caption>{t("sponsorTableCaption")}</caption>
              <thead>
                <tr>
                  <th>{t("sponsorCompany")}</th>
                  <th>{t("sponsorSector")}</th>
                  <th className={s.num}>{t("sponsorToday")}</th>
                  <th className={s.num}>{t("sponsorTotal")}</th>
                  <th className={s.num}>{t("sponsorOnScreen")}</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Bersani Impianti", t("sectorBuilding"), 8, 214, "06:24"],
                  ["Caffè Mattei", t("sectorFood"), 8, 209, "06:24"],
                  ["Autofficina Po", t("sectorAutomotive"), 6, 158, "04:48"],
                  ["Farmacia Centrale", t("sectorHealth"), 6, 151, "04:48"],
                  ["Studio Lari", t("sectorServices"), 4, 96, "03:12"],
                ].map(([name, sector, today, total, onScreen]) => (
                  <tr key={String(name)}>
                    <td>{name}</td>
                    <td>{sector}</td>
                    <td className={s.num}>{today}</td>
                    <td className={s.num}>{total}</td>
                    <td className={s.num}>{onScreen}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <Eyebrow>{t("sponsorEyebrow")}</Eyebrow>
            <h2 className={s.title}>{t("sponsorTitle")}</h2>
            <p className={s.lede}>{t("sponsorLede")}</p>
            <div className={s.notes}>
              <Note>{t.rich("sponsorNote1", b)}</Note>
              <Note>{t.rich("sponsorNote2", b)}</Note>
              <Note>{t.rich("sponsorNote3", b)}</Note>
            </div>
          </div>
        </div>

        <div className="wrap" style={{ marginTop: "var(--s-16)" }}>
          <Photo
            name="sponsor-cubo"
            alt={t("photoSponsorAlt")}
            caption={t("photoSponsorCaption")}
          />
        </div>
      </section>

      {/* ---------------------------- companion -------------------------- */}
      <section id="companion" className={`${s.band} ${s.section}`}>
        <div className={`wrap ${s.split}`}>
          <div>
            <Eyebrow>{t("companionEyebrow")}</Eyebrow>
            <h2 className={s.title}>{t("companionTitle")}</h2>
            <p className={s.lede}>{t("companionLede")}</p>
            <div className={s.notes}>
              <Note>{t.rich("companionNote", b)}</Note>
            </div>
          </div>
          <div>
            <pre className={s.code}>
              <span className={s.codeKey}>POST</span> /api/timelines/<b>intervallo</b>/go
              {"\n"}Authorization: Bearer <b>&lt;token&gt;</b>
              {"\n\n"}
              <span className={s.codeKey}>{"{"}</span> &quot;restart&quot;: false,
              &quot;previewOnly&quot;: false <span className={s.codeKey}>{"}"}</span>
              {"\n\n"}
              <span className={s.codeKey}>GET</span> /api/state
              {"            "}
              <span className={s.codeDim}>↓ websocket</span>
              {"\n"}
              <span className={s.codeKey}>{"{"}</span> &quot;timeline&quot;:
              &quot;intervallo&quot;,
              {"\n  "}&quot;state&quot;: &quot;waiting-go&quot;,
              {"\n  "}&quot;cue&quot;: <b>&quot;Ingresso squadre&quot;</b>,
              {"\n  "}&quot;remaining&quot;: &quot;00:00:18.04&quot;{" "}
              <span className={s.codeKey}>{"}"}</span>
            </pre>
          </div>
        </div>
      </section>

      {/* -------------------------- durante lo show ---------------------- */}
      <section className={`${s.band} ${s.section}`}>
        <div className="wrap">
          <Eyebrow>{t("showEyebrow")}</Eyebrow>
          <h2 className={s.title}>{t("showTitle")}</h2>
          <div className={s.cols3}>
            <Note>{t.rich("showNote1", b)}</Note>
            <Note>{t.rich("showNote2", b)}</Note>
            <Note>{t.rich("showNote3", b)}</Note>
          </div>
        </div>
      </section>

      {/* ---------------------------- requisiti -------------------------- */}
      <section id="requisiti" className={`${s.band} ${s.section}`}>
        <div className="wrap">
          <Eyebrow>{t("specsEyebrow")}</Eyebrow>
          <h2 className={s.title}>{t("specsTitle")}</h2>
          <dl className={s.specs}>
            {[
              [t("specSystem"), "Windows 10 2004+"],
              [t("specGraphics"), "Direct3D 11.1"],
              [t("specOutputs"), t("specOutputsValue")],
              [t("specDecode"), "D3D11VA · FFmpeg"],
              [t("specControl"), "REST · WebSocket :7460"],
              [t("specLanguages"), "Italiano · English"],
            ].map(([label, value]) => (
              <div key={label} className={s.spec}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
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
