import { useEffect, useRef, useState } from "react";
import { LanguagePicker, useLocale } from "./language";

const SECTIONS = [
  ["overview", "Overview"],
  ["sources", "News & sources"],
  ["analysis", "Analysis"],
];

const ANALYSIS_NOTICES = {
  partial: "Some sections have limited source coverage.",
  unavailable: "Live analysis is temporarily unavailable. Try again later.",
  insufficient_sources: "There are not enough current sources to publish a brief."
};

function Section({ title, content, empty, sources }) {
  const value = typeof content === "string" ? content.trim() : "";
  const available = value && !/^No .+ (available|data)\.?$|^Reserved for manual input\.?$|^Cross-check confidence unavailable\.?$/i.test(value);

  return (
    <section className="profile-section">
      <h3>{title}</h3>
      <p className={available ? undefined : "muted"}>{available ? value : empty}</p>
      {available && <Citations sources={sources} label={title} />}
    </section>
  );
}

function Citations({ sources, label }) {
  const { t } = useLocale();
  const citations = Array.isArray(sources) ? sources.flatMap((source) => {
    const url = articleUrl(source?.url);
    return url && typeof source.title === "string" ? [{ ...source, url }] : [];
  }) : [];
  return citations.length > 0 && (
    <ul className="analysis-citations" aria-label={t("Sources for {label}", { label })}>
      {citations.map(({ title, url }) => (
        <li key={url}><a href={url} target="_blank" rel="noreferrer">{title}</a></li>
      ))}
    </ul>
  );
}

function articleUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function SourceList({ title, items, linkField, empty }) {
  const { t, language } = useLocale();
  const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
  const entries = Array.isArray(items) ? items.filter((item) => item && typeof item.title === "string") : [];
  return (
    <section className="profile-section">
      <h3>{title}</h3>
      {entries.length ? (
        <ul className="source-list">
          {entries.map((entry, index) => {
            const url = articleUrl(entry[linkField]);
            const calendarDate = typeof entry.publishedAt === "string" ? entry.publishedAt.slice(0, 10) : "";
            const publicationDate = Date.parse(calendarDate);
            const displayDate = Number.isFinite(publicationDate) && (language === "mk" ? calendarDate.split("-").reverse().join(".") : dateFormat.format(publicationDate));
            return (
              <li key={`${entry.title}-${index}`}>
                {typeof entry.source === "string" && <p className="source-publisher">{entry.source}
                  {displayDate && <> · <time dateTime={entry.publishedAt}>{displayDate}</time></>}
                </p>}
                {url ? <a href={url} target="_blank" rel="noreferrer">{entry.title} <span className="link-arrow" aria-hidden="true" /></a> : <strong>{entry.title}</strong>}
                {typeof entry.relevance === "string" && <p>{entry.relevance}</p>}
                {typeof entry.analysis?.summary === "string" && <div className="article-analysis">
                  <p><strong>{t("Summary")}</strong> {entry.analysis.summary}</p>
                  {entry.analysis.significance && <p><strong>{t("Why it matters")}</strong> {entry.analysis.significance}</p>}
                  {entry.analysis.caveat && <p><strong>{t("Limits of the reporting")}</strong> {entry.analysis.caveat}</p>}
                </div>}
              </li>
            );
          })}
        </ul>
      ) : <p className="muted">{empty}</p>}
    </section>
  );
}

function articleKey(link) {
  try {
    const url = new URL(link);
    url.hostname = url.hostname.replace(/^www\./, "");
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^(?:utm_.+|fbclid|gclid|cmpid|at_medium|at_campaign)$/i.test(key)) url.searchParams.delete(key);
    }
    url.searchParams.sort();
    return url.href.replace(/\/$/, "");
  } catch {
    return null;
  }
}

function ProfileNews({ previewNews, fullNews }) {
  const { t } = useLocale();
  const analyses = new Map(fullNews?.filter((entry) => entry.analysis && articleKey(entry.link))
    .map((entry) => [articleKey(entry.link), entry.analysis]));
  const news = (previewNews?.items || []).map((entry) => ({ ...entry, analysis: analyses.get(articleKey(entry.link)) }));
  const loading = !previewNews || previewNews.pending;
  return <>
    {loading && <p className="analysis-notice" role="status">{t("Loading recent news…")}</p>}
    {previewNews?.translationStatus === "unavailable" && <p className="analysis-notice">{t("Some content is shown in its original language because translation is unavailable.")}</p>}
    {[
      ["international", "International news", "No recent international news was found."],
      ["local", "Local news in English", "No recent local English-language news was found."],
    ].map(([scope, title, empty]) => {
      const articles = news.filter((entry) => entry.scope === scope);
      return (!loading || articles.length > 0) &&
        <SourceList key={scope} title={t(title)} items={articles} linkField="link" empty={t(empty)} />;
    })}
  </>;
}

function TradeDirection({ title, trade, partner }) {
  const { t } = useLocale();
  const reporters = trade?.reporters && [
    [t("North Macedonia · State Statistical Office"), trade.reporters.macedonia],
    [t("{partner} · Official trade statistics", { partner }), trade.reporters.partner],
  ];
  return <div className="brief-record"><strong>{title}</strong>
    {reporters ? reporters.map(([reporter, ranking]) => (
      <div className="brief-record" key={reporter}>
        <p>{reporter}</p>
        {ranking?.products?.length ? <>
          <ol className="brief-products">{ranking.products.map((product) => <li key={product}>{product}</li>)}</ol>
          <Citations sources={ranking.sources} label={`${title} · ${reporter}`} />
        </> : <p className="muted">{t("No verified product ranking is available for this source.")}</p>}
      </div>
    )) : trade?.products?.length ? <>
      <ol className="brief-products">{trade.products.map((product) => <li key={product}>{product}</li>)}</ol>
      <Citations sources={trade.sources} label={title} />
    </> : <p className="muted">{t("No verified product ranking is available.")}</p>}
  </div>;
}

const DIASPORA_SOURCE_LABELS = {
  host: "Destination statistics",
  macedonian: "Macedonian official statistics",
  international: "International statistics"
};

function DiasporaRecord({ year, referenceDate, count, measure, sources, tier }) {
  const { t, language } = useLocale();
  const date = referenceDate ? new Intl.DateTimeFormat(language === "mk" ? "mk-MK" : "en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(referenceDate)) : year;
  return <div className="brief-record">
    <p><strong>{count.toLocaleString(language === "mk" ? "mk-MK" : "en-US")}</strong> · {date}</p>
    <p>{measure}</p>
    {tier && <p className="muted">{t(DIASPORA_SOURCE_LABELS[tier])}</p>}
    <Citations sources={sources} label={t("Statistics for {year}", { year })} />
  </div>;
}

function BilateralSections({ brief, partner }) {
  const { t } = useLocale();
  const { meetings = [], trade, diaspora = [], diasporaContext, politicalPriorities = [] } = brief.reminder || {};
  const points = brief.talkingPoints || [];
  if (brief.status === "not_applicable") {
    return <>
      <Section title={t("Reminder")} empty={t("Select a partner country to see bilateral information with North Macedonia.")} />
      <Section title={t("Talking points")} empty={t("Talking points are shown in the partner’s profile.")} />
    </>;
  }

  return <>
    <section className="profile-section" aria-labelledby="bilateral-reminder-title">
      <h3 id="bilateral-reminder-title">{t("Reminder · North Macedonia and {partner}", { partner })}</h3>
      <div className="brief-group">
        <h4>{t("Political priorities")}</h4>
        {politicalPriorities.length ? <ol className="brief-points">
          {politicalPriorities.map(({ priority, title, text, sources }) => (
            <li className="brief-record" key={priority}>
              <h5>{title}</h5>
              <p>{text}</p>
              <Citations sources={sources} label={title} />
            </li>
          ))}
        </ol> : <p className="muted">{t("No verified findings are available for these priorities.")}</p>}
      </div>
      <div className="brief-group">
        <h4>{t("Direct bilateral meetings")}</h4>
        {meetings.length ? meetings.map(({ date, participants, discussion, sources }) => (
          <div className="brief-record" key={`${date}-${participants}`}>
            <time dateTime={date}>{date}</time>
            <p><strong>{participants}</strong></p>
            <p>{discussion}</p>
            <Citations sources={sources} label={t("Meeting on {date}", { date })} />
          </div>
        )) : <p className="muted">{t("No verified meeting details are available for the past two years.")}</p>}
      </div>
      <div className="brief-group">
        <h4>{t("Trade with North Macedonia")} {trade && <span>· {trade.year}</span>}</h4>
        <TradeDirection title={t("Top exports from North Macedonia to {partner}", { partner })} trade={trade?.exports} partner={partner} />
        <TradeDirection title={t("Top imports from {partner} into North Macedonia", { partner })} trade={trade?.imports} partner={partner} />
      </div>
      <div className="brief-group">
        <h4>{t("Diaspora from Macedonia")}</h4>
        {diaspora.length ? diaspora.map((entry) => (
          <DiasporaRecord key={`${entry.year}-${entry.measure}`} {...entry} />
        )) : <>
          <p className="muted">{t("No verified count for people from North Macedonia is available.")}</p>
          {diasporaContext && <>
            <h5>{t("General migration context")}</h5>
            <p className="muted">{t("These figures cover migrants from all origins.")}</p>
            {diasporaContext.figures?.map((entry) => <DiasporaRecord key={`${entry.year}-${entry.measure}`} {...entry} />)}
            <Citations sources={diasporaContext.sources} label={t("General migration datasets")} />
          </>}
        </>}
      </div>
    </section>
    <section className="profile-section" aria-labelledby="bilateral-talking-title">
      <h3 id="bilateral-talking-title">{t("Talking points · North Macedonia and {partner}", { partner })}</h3>
      {points.length ? <ol className="brief-points">
        {points.map(({ title, rationale, mkInstitution, counterpartInstitution, sources }) => (
          <li className="brief-record" key={title}>
            <h4>{title}</h4>
            <p>{rationale}</p>
            <p className="muted">{t("Suggested counterparts")} · {mkInstitution} · {counterpartInstitution}</p>
            <Citations sources={sources} label={title} />
          </li>
        ))}
      </ol> : <p className="muted">{t("No sourced talking points are available for this profile.")}</p>}
    </section>
  </>;
}

export default function CountryDrawer({ country, name, profile, previewNews, onClose, onRetry }) {
  const { t } = useLocale();
  const [section, setSection] = useState("overview");
  const titleRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    setSection("overview");
  }, [country]);

  const data = profile.body;
  const displayedLinks = new Set(previewNews?.items?.map((entry) => articleKey(entry.link)));
  const otherArticleAnalyses = data?.news?.filter((entry) => entry.analysis && !displayedLinks.has(articleKey(entry.link))) || [];
  const references = data?.analysisSources;
  const showsSavedAnalysis = data?.refreshPending || Object.keys(data?.retainedAnalysis || {}).length > 0;
  const notice = data?.analysisIssue === "provider_quota"
    ? t("Analysis is paused because the provider quota has been reached. Available reporting is shown under News & sources.")
    : Object.hasOwn(ANALYSIS_NOTICES, data?.analysisStatus) ? t(ANALYSIS_NOTICES[data.analysisStatus]) : undefined;
  return (
    <aside className="profile" aria-labelledby="profile-title" onKeyDown={(event) => {
      if (event.key === "Escape") onClose();
    }}>
      <header className="profile-header">
        <div>
          <p className="eyebrow">{t("Country profile")}</p>
          <h2 id="profile-title" ref={titleRef} tabIndex={-1}>{name}</h2>
        </div>
        <div className="profile-actions">
          <LanguagePicker />
          <button className="icon-button" type="button" aria-label={t("Close country profile")} onClick={onClose}>×</button>
        </div>
      </header>

      {(profile.status !== "error" || data) && (
        <nav className="profile-nav" aria-label={t("Country profile sections")}>
          {SECTIONS.map(([id, label]) => (
            <button type="button" aria-pressed={section === id} key={id} onClick={() => {
              setSection(id);
              if (contentRef.current) contentRef.current.scrollTop = 0;
            }}>{t(label)}</button>
          ))}
        </nav>
      )}

      <div className="profile-body" ref={contentRef} aria-busy={profile.status === "loading"}>
        {profile.status === "loading" && (
          <div role="status" className="profile-feedback"><span className="spinner" aria-hidden="true" /> {t(data ? "Loading the full analysis…" : "Loading country profile…")}</div>
        )}
        {profile.status === "error" && (
          <div className="profile-feedback" role="status">
            <p>{t(data ? "The full analysis couldn’t load." : "We couldn’t load this country’s profile.")}</p>
            <button className="retry" type="button" onClick={onRetry}>{t("Try again")}</button>
          </div>
        )}
        {notice && section !== "overview" && <p className="analysis-notice" role="status">{notice}</p>}
        {data?.translationStatus === "unavailable" && <p className="analysis-notice" role="status">{t("Some content is shown in its original language because translation is unavailable.")}</p>}
        {showsSavedAnalysis && <p className="analysis-notice">{t("This profile includes previously published analysis. Check source dates for the latest confirmed information.")}</p>}
        {data && section === "overview" && (!data.preview || data.general) &&
          <Section title={t("Summary")} content={data.general} sources={references?.general} empty={t("A country summary is unavailable.")} />}
        {section === "sources" && <>
          <ProfileNews previewNews={previewNews} fullNews={data?.preview ? undefined : data?.news} />
          {data && !data.preview &&
            <SourceList title={t("Official sources")} items={data.officialSources} linkField="url" empty={t("No official sources are available for this profile.")} />}
        </>}
        {data && !data.preview && section === "analysis" && <>
          <Section title={t("Relations with the EU")} content={data.eu} sources={references?.eu} empty={t("EU analysis is unavailable.")} />
          <Section title={t("Relations with the United States")} content={data.usa} sources={references?.usa} empty={t("US analysis is unavailable.")} />
          <Section title={t("Relations with North Macedonia")} content={data.mk} sources={references?.mk} empty={t("North Macedonia analysis is unavailable.")} />
          <Section title={t("Media analysis")} content={data.mediaAnalysis} sources={references?.mediaAnalysis} empty={t("Media analysis is unavailable.")} />
          {otherArticleAnalyses.length > 0 &&
            <SourceList title={t("Article analyses")} items={otherArticleAnalyses} linkField="link" empty={t("No news is available for this profile.")} />}
          <Section title={t("Confidence note")} content={data.confidenceNote} sources={references?.confidenceNote} empty={t("No confidence assessment is available.")} />
          {data.bilateralBrief ? <BilateralSections brief={data.bilateralBrief} partner={name} /> : <>
            <Section title={t("Reminder")} content={data.reminder} empty={t("No reminder has been added.")} />
            <Section title={t("Talking points")} content={data.talkingPoints} empty={t("No talking points have been added.")} />
          </>}
        </>}
      </div>
    </aside>
  );
}
