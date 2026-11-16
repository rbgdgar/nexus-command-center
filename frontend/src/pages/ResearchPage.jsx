import { useState } from "react";

function ResearchPage({ result, onSearch, onError }) {
  const [query, setQuery] = useState("");
  const [working, setWorking] = useState("");

  async function submit(event, kind) {
    event.preventDefault();
    if (query.trim().length < 2) return;
    setWorking(kind);
    try { await onSearch(kind, query.trim()); } catch (error) { onError("Research request failed", error); } finally { setWorking(""); }
  }

  return <>
    <header className="header"><div><h1>Research</h1><p className="description">Public-provider summaries only. NEXUS never follows result links, submits credentials, or stores your query.</p></div></header>
    <form className="form-row" onSubmit={(event) => void submit(event, event.nativeEvent.submitter?.value || "search")}><label className="field grow"><span>What to look up</span><input value={query} onChange={(event) => setQuery(event.target.value)} minLength="2" maxLength="200" required /></label><button className="btn primary" value="search" disabled={Boolean(working)}>{working === "search" ? "Searching..." : "Search the web"}</button><button className="btn" value="news" disabled={Boolean(working)}>{working === "news" ? "Loading..." : "Get news"}</button></form>
    {result && <section className="media-jobs"><h2 className="section-title">{result.provider} · {result.query}</h2>{result.results.length ? result.results.map((item) => <article key={item.url}><div><strong>{item.title}</strong><span>{item.source}</span></div><p>{item.snippet || item.summary}</p>{item.published_at && <code>{item.published_at}</code>}<a href={item.url} target="_blank" rel="noreferrer">Open source</a></article>) : <p className="description">No structured results returned.</p>}</section>}
  </>;
}

export default ResearchPage;
