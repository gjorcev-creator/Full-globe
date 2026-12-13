import { useEffect, useRef, useState } from "react";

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
  const citations = Array.isArray(sources) ? sources.flatMap((source) => {
    const url = articleUrl(source?.url);
    return url && typeof source.title === "string" ? [{ ...source, url }] : [];
  }) : [];
  return citations.length > 0 && (
    <ul className="analysis-citations" aria-label={`Sources for ${label}`}>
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
  const entries = Array.isArray(items) ? items.filter((item) => item && typeof item.title === "string") : [];
  return (
    <section className="profile-section">
      <h3>{title}</h3>
      {entries.length ? (
        <ul className="source-list">
          {entries.map((entry, index) => {
            const url = articleUrl(entry[linkField]);
            return (
              <li key={`${entry.title}-${index}`}>
                {typeof entry.source === "string" && <p className="source-publisher">{entry.source}</p>}
                {url ? <a href={url} target="_blank" rel="noreferrer">{entry.title} <span className="link-arrow" aria-hidden="true" /></a> : <strong>{entry.title}</strong>}
                {typeof entry.relevance === "string" && <p>{entry.relevance}</p>}
                {typeof entry.analysis?.summary === "string" && <div className="article-analysis">
                  <p><strong>AI summary</strong> {entry.analysis.summary}</p>
                  {entry.analysis.significance && <p><strong>Why it matters</strong> {entry.analysis.significance}</p>}
                  {entry.analysis.caveat && <p><strong>Limits of the reporting</strong> {entry.analysis.caveat}</p>}
                </div>}
              </li>
            );
          })}
        </ul>
      ) : <p className="muted">{empty}</p>}
    </section>
  );
}

function TradeDirection({ title, trade, partner }) {
  const reporters = trade?.reporters && [
    ["North Macedonia · State Statistical Office", trade.reporters.macedonia],
    [`${partner} · Official trade statistics`, trade.reporters.partner],
  ];
  return <div className="brief-record"><strong>{title}</strong>
    {reporters ? reporters.map(([reporter, ranking]) => (
      <div className="brief-record" key={reporter}>
        <p>{reporter}</p>
        {ranking?.products?.length ? <>
          <ol className="brief-products">{ranking.products.map((product) => <li key={product}>{product}</li>)}</ol>
          <Citations sources={ranking.sources} label={`${title} · ${reporter}`} />
        </> : <p className="muted">No verified product ranking is available for this source.</p>}
      </div>
    )) : trade?.products?.length ? <>
      <ol className="brief-products">{trade.products.map((product) => <li key={product}>{product}</li>)}</ol>
      <Citations sources={trade.sources} label={title} />
    </> : <p className="muted">No verified product ranking is available.</p>}
  </div>;
}

const DIASPORA_SOURCE_LABELS = {
  host: "Destination statistics",
  macedonian: "Macedonian official statistics",
  international: "International statistics"
};

function DiasporaRecord({ year, referenceDate, count, measure, sources, tier }) {
  const date = referenceDate ? new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(referenceDate)) : year;
  return <div className="brief-record">
    <p><strong>{count.toLocaleString()}</strong> · {date}</p>
    <p>{measure}</p>
    {tier && <p className="muted">{DIASPORA_SOURCE_LABELS[tier]}</p>}
    <Citations sources={sources} label={`Statistics for ${year}`} />
  </div>;
}

function BilateralSections({ brief, partner }) {
  const { meetings = [], trade, diaspora = [], diasporaContext, politicalPriorities = [] } = brief.reminder || {};
  const points = brief.talkingPoints || [];
  if (brief.status === "not_applicable") {
    return <>
      <Section title="Reminder" empty="Select a partner country to see bilateral information with North Macedonia." />
      <Section title="Talking points" empty="Talking points are shown in the partner’s profile." />
    </>;
  }

  return <>
    <section className="profile-section" aria-labelledby="bilateral-reminder-title">
      <h3 id="bilateral-reminder-title">Reminder · North Macedonia and {partner}</h3>
      <div className="brief-group">
        <h4>Political priorities</h4>
        {politicalPriorities.length ? <ol className="brief-points">
          {politicalPriorities.map(({ priority, title, text, sources }) => (
            <li className="brief-record" key={priority}>
              <h5>{title}</h5>
              <p>{text}</p>
              <Citations sources={sources} label={title} />
            </li>
          ))}
        </ol> : <p className="muted">No verified findings are available for these priorities.</p>}
      </div>
      <div className="brief-group">
        <h4>Direct bilateral meetings</h4>
        {meetings.length ? meetings.map(({ date, participants, discussion, sources }) => (
          <div className="brief-record" key={`${date}-${participants}`}>
            <time dateTime={date}>{date}</time>
            <p><strong>{participants}</strong></p>
            <p>{discussion}</p>
            <Citations sources={sources} label={`Meeting on ${date}`} />
          </div>
        )) : <p className="muted">No verified meeting details are available for the past two years.</p>}
      </div>
      <div className="brief-group">
        <h4>Trade with North Macedonia {trade && <span>· {trade.year}</span>}</h4>
        <TradeDirection title={`Top exports from North Macedonia to ${partner}`} trade={trade?.exports} partner={partner} />
        <TradeDirection title={`Top imports from ${partner} into North Macedonia`} trade={trade?.imports} partner={partner} />
      </div>
      <div className="brief-group">
        <h4>Diaspora from Macedonia</h4>
        {diaspora.length ? diaspora.map((entry) => (
          <DiasporaRecord key={`${entry.year}-${entry.measure}`} {...entry} />
        )) : <>
          <p className="muted">No verified count for people from North Macedonia is available.</p>
          {diasporaContext && <>
            <h5>General migration context</h5>
            <p className="muted">These figures cover migrants from all origins.</p>
            {diasporaContext.figures?.map((entry) => <DiasporaRecord key={`${entry.year}-${entry.measure}`} {...entry} />)}
            <Citations sources={diasporaContext.sources} label="General migration datasets" />
          </>}
        </>}
      </div>
    </section>
    <section className="profile-section" aria-labelledby="bilateral-talking-title">
      <h3 id="bilateral-talking-title">Talking points · North Macedonia and {partner}</h3>
      {points.length ? <ol className="brief-points">
        {points.map(({ title, rationale, mkInstitution, counterpartInstitution, sources }) => (
          <li className="brief-record" key={title}>
            <h4>{title}</h4>
            <p>{rationale}</p>
            <p className="muted">Suggested counterparts: {mkInstitution} · {counterpartInstitution}</p>
            <Citations sources={sources} label={title} />
          </li>
        ))}
      </ol> : <p className="muted">No sourced talking points are available for this profile.</p>}
    </section>
  </>;
}

export default function CountryDrawer({ name, profile, onClose, onRetry }) {
  const [section, setSection] = useState("overview");
  const titleRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    setSection("overview");
  }, [name]);

  const data = profile.body;
  const references = data?.analysisSources;
  const showsSavedAnalysis = data?.refreshPending || Object.keys(data?.retainedAnalysis || {}).length > 0;
  const notice = data?.analysisIssue === "provider_quota"
    ? "AI analysis is paused because the provider quota has been reached. Available reporting is shown under News & sources."
    : Object.hasOwn(ANALYSIS_NOTICES, data?.analysisStatus) ? ANALYSIS_NOTICES[data.analysisStatus] : undefined;
  return (
    <aside className="profile" aria-labelledby="profile-title" onKeyDown={(event) => {
      if (event.key === "Escape") onClose();
    }}>
      <header className="profile-header">
        <div>
          <p className="eyebrow">Country profile</p>
          <h2 id="profile-title" ref={titleRef} tabIndex={-1}>{name}</h2>
        </div>
        <button className="icon-button" type="button" aria-label="Close country profile" onClick={onClose}>×</button>
      </header>

      {profile.status === "ready" && (
        <nav className="profile-nav" aria-label="Country profile sections">
          {SECTIONS.map(([id, label]) => (
            <button type="button" aria-pressed={section === id} key={id} onClick={() => {
              setSection(id);
              if (contentRef.current) contentRef.current.scrollTop = 0;
            }}>{label}</button>
          ))}
        </nav>
      )}

      <div className="profile-body" ref={contentRef} aria-busy={profile.status === "loading"}>
        {profile.status === "loading" && (
          <div role="status" className="profile-feedback"><span className="spinner" aria-hidden="true" /> Loading country profile…</div>
        )}
        {profile.status === "error" && (
          <div className="profile-feedback" role="status">
            <p>We couldn’t load this country’s profile.</p>
            <button className="retry" type="button" onClick={onRetry}>Try again</button>
          </div>
        )}
        {notice && section !== "overview" && <p className="analysis-notice" role="status">{notice}</p>}
        {showsSavedAnalysis && <p className="analysis-notice">This profile includes previously published analysis. Check source dates for the latest confirmed information.</p>}
        {data && section === "overview" &&
          <Section title="Summary" content={data.general} sources={references?.general} empty="A country summary is unavailable." />}
        {data && section === "sources" && <>
          <SourceList title="Geopolitical news" items={data.news} linkField="link" empty="No news is available for this profile." />
          <SourceList title="Official sources" items={data.officialSources} linkField="url" empty="No official sources are available for this profile." />
        </>}
        {data && section === "analysis" && <>
          <Section title="Relations with the EU" content={data.eu} sources={references?.eu} empty="EU analysis is unavailable." />
          <Section title="Relations with the United States" content={data.usa} sources={references?.usa} empty="US analysis is unavailable." />
          <Section title="Relations with North Macedonia" content={data.mk} sources={references?.mk} empty="North Macedonia analysis is unavailable." />
          <Section title="Media analysis" content={data.mediaAnalysis} sources={references?.mediaAnalysis} empty="Media analysis is unavailable." />
          <Section title="Confidence note" content={data.confidenceNote} sources={references?.confidenceNote} empty="No confidence assessment is available." />
          {data.bilateralBrief ? <BilateralSections brief={data.bilateralBrief} partner={name} /> : <>
            <Section title="Reminder" content={data.reminder} empty="No reminder has been added." />
            <Section title="Talking points" content={data.talkingPoints} empty="No talking points have been added." />
          </>}
        </>}
      </div>
    </aside>
  );
}
