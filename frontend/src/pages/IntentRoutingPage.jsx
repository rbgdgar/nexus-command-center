import { useState } from "react";

function IntentRoutingPage({ route, onPreview, onError }) {
  const [message, setMessage] = useState("Search current news about local AI");
  async function submit(event) { event.preventDefault(); try { await onPreview(message); } catch (error) { onError("Unable to preview route", error); } }
  const nodes = route?.nodes || ["message", "intent_classifier", "safety_policy", "destination"];
  return <><header className="header"><div><h1>Intent routing</h1><p className="description">Preview how NEXUS will classify a request before any action is taken.</p></div></header><form className="media-form" onSubmit={submit}><label className="field"><span>Request to classify</span><textarea value={message} maxLength="2000" onChange={(event) => setMessage(event.target.value)} /></label><button>Preview route</button></form><section className="media-jobs"><article><div>{nodes.map((node, index) => <span key={node}>{index ? " → " : ""}<strong>{node.replaceAll("_", " ")}</strong></span>)}</div>{route && <><p>{route.detail}</p><code>{route.risk_level} · {route.approval_required ? "approval required" : "automatic read-only"}</code></>}</article></section></>;
}

export default IntentRoutingPage;
