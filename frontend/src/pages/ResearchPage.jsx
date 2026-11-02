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
    <header className="header"><div><p className="eyebrow">READ-ONLY EXTERNAL RESEARCH</p><h2>Structured Search & News</h2><p className="description">Public-provider summaries only. NEXUS never follows result links, submits credentials, or stores your query.</p></div></header>
    <section className="media-grid"><form className="media-form" onSubmit={(event) => void submit(event, "search")}><h3>Web search</h3><input value={query} onChange={(event) => setQuery(event.target.value)} minLength="2" maxLength="200" required placeholder="Research query" /><button disabled={Boolean(working)}>{working === "search" ? "Searching..." : "Search"}</button></form><form className="media-form" onSubmit={(event) => void submit(event, "news")}><h3>News search</h3><input value={query} onChange={(event) => setQuery(event.target.value)} minLength="2" maxLength="200" required placeholder="Research query" /><button disabled={Boolean(working)}>{working === "news" ? "Loading..." : "Get news"}</button></form></section>
    {result && <section className="media-jobs"><h3 className="section-title">{result.provider} · {result.query}</h3>{result.results.length ? result.results.map((item) => <article key={item.url}><div><strong>{item.title}</strong><span>{item.source}</span></div><p>{item.snippet || item.summary}</p>{item.published_at && <code>{item.published_at}</code>}<a href={item.url} target="_blank" rel="noreferrer">Open source</a></article>) : <p className="description">No structured results returned.</p>}</section>}
  </>;
}

export default ResearchPage;
