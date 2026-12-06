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
  const citations = Array.isArray(sources) ? sources.flatMap((source) => {
    const url = articleUrl(source?.url);
    return url && typeof source.title === "string" ? [{ ...source, url }] : [];
  }) : [];

  return (
    <section className="profile-section">
      <h3>{title}</h3>
      <p className={available ? undefined : "muted"}>{available ? value : empty}</p>
      {available && citations.length > 0 && (
        <ul className="analysis-citations" aria-label={`Sources for ${title}`}>
          {citations.map(({ title: sourceTitle, url }) => (
            <li key={url}><a href={url} target="_blank" rel="noreferrer">{sourceTitle}</a></li>
          ))}
        </ul>
      )}
    </section>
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
        {notice && <p className="analysis-notice" role="status">{notice}</p>}
        {data && section === "overview" && <>
          <Section title="General overview" content={data.general} sources={references?.general} empty="A country overview is unavailable." />
          <Section title="Relations with the EU" content={data.eu} sources={references?.eu} empty="EU analysis is unavailable." />
          <Section title="Relations with the United States" content={data.usa} sources={references?.usa} empty="US analysis is unavailable." />
          <Section title="Relations with North Macedonia" content={data.mk} sources={references?.mk} empty="North Macedonia analysis is unavailable." />
        </>}
        {data && section === "sources" && <>
          <SourceList title="Geopolitical news" items={data.news} linkField="link" empty="No news is available for this profile." />
          <SourceList title="Official sources" items={data.officialSources} linkField="url" empty="No official sources are available for this profile." />
        </>}
        {data && section === "analysis" && <>
          <Section title="Media analysis" content={data.mediaAnalysis} sources={references?.mediaAnalysis} empty="Media analysis is unavailable." />
          <Section title="Confidence note" content={data.confidenceNote} sources={references?.confidenceNote} empty="No confidence assessment is available." />
          <Section title="Reminder" content={data.reminder} empty="No reminder has been added." />
          <Section title="Talking points" content={data.talkingPoints} empty="No talking points have been added." />
        </>}
      </div>
    </aside>
  );
}
