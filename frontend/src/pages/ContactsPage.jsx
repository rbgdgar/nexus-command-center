import { formatStamp } from "../format.js";
import { useState } from "react";
import { requestJson } from "../api/client.js";
import { useFeedback } from "../feedback.js";
import StatePill from "../components/StatePill.jsx";

function ContactsPage({ data, onRefresh, onError }) {
  const { confirm } = useFeedback();
  const [selected, setSelected] = useState("");
  const [preview, setPreview] = useState(null);

  async function addContact(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const values = Object.fromEntries(form);
      values.consented_at = new Date(values.consented_at).toISOString();
      if (values.consent_expires_at) values.consent_expires_at = new Date(values.consent_expires_at).toISOString();
      await requestJson("/api/contacts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      event.currentTarget.reset(); await onRefresh();
    } catch (error) { onError("Unable to save contact", error); }
  }
  async function compose(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const subject = String(form.get("subject") || "");
      const body = String(form.get("body") || "");
      const result = await requestJson(`/api/contacts/${selected}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subject, body, confirmed: false }) });
      setPreview({ ...result, draft: { subject, body } });
    } catch (error) { onError("Unable to prepare email", error); }
  }
  async function requestApproval() {
    if (!preview?.draft || !selected) return;
    try {
      await requestJson(`/api/contacts/${selected}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...preview.draft, confirmed: true }) });
      setPreview(null); await onRefresh();
    } catch (error) { onError("Unable to request delivery approval", error); }
  }
  async function optOut() {
    if (!selected) return;
    if (!(await confirm({ title: "Opt this contact out?", message: "Future sends to this contact will be blocked.", confirmLabel: "Opt out", danger: true }))) return;
    try { await requestJson(`/api/contacts/${selected}/opt-out`, { method: "POST" }); setSelected(""); await onRefresh(); } catch (error) { onError("Unable to opt out contact", error); }
  }
  return <>
    <header className="header"><div><h1>Contacts and email</h1><p className="description">Only documented opt-in contacts can receive a plain-text email, and every send needs final approval.</p></div></header>
    {!data.smtp_configured && <p className="app-status error">SMTP is not configured. Add protected NEXUS_SMTP_HOST and NEXUS_SMTP_FROM_ADDRESS settings before approving a delivery.</p>}
    <section className="media-grid"><form className="media-form" onSubmit={addContact}><h2>Add consented contact</h2><label className="field"><span>Name</span><input name="name" required maxLength="100" /></label><label className="field"><span>Email</span><input name="email" type="email" required maxLength="254" /></label><label className="field"><span>Consent source</span><input name="consent_source" required maxLength="200" placeholder="Signed form" /></label><label className="field"><span>Permitted subject</span><input name="consent_subject" required maxLength="300" /></label><label className="field"><span>Consent given on</span><input name="consented_at" type="datetime-local" required /></label><label className="field"><span>Consent expires (optional)</span><input name="consent_expires_at" type="datetime-local" /></label><button>Add opted-in contact</button></form><form className="media-form" onSubmit={(event) => void compose(event)}><h2>Prepare email</h2><label className="field"><span>Contact</span><select value={selected} required onChange={(event) => { setSelected(event.target.value); setPreview(null); }}><option value="" disabled>Select consented contact</option>{data.contacts.filter((contact) => contact.consent_state === "opted_in").map((contact) => <option key={contact.id} value={contact.id}>{contact.name} · {contact.email}</option>)}</select></label><label className="field"><span>Subject</span><input name="subject" required maxLength="160" /></label><label className="field"><span>Message, plain text</span><textarea name="body" required maxLength="5000" /></label><button disabled={!selected}>Preview send</button>{selected && <button type="button" className="danger-link" onClick={() => void optOut()}>Opt out selected contact</button>}</form></section>
    {preview && <section className="media-jobs"><article><div><strong>Confirmation required</strong><span>{preview.provider}</span></div><p>To {preview.contact.name} · {preview.contact.email}</p><p>{preview.subject} · {preview.body_characters} characters</p><code>Consent: {preview.consent.source} · {preview.consent.subject}</code><button onClick={() => void requestApproval()}>Request final approval</button></article></section>}
    <h2 className="section-title">Delivery history</h2><section className="media-jobs">{data.messages.map((message) => <article key={message.id}><div><strong>{message.subject}</strong><StatePill state={message.state} /></div><code>{formatStamp(message.created_at)} · {message.body_characters} characters</code></article>)}{!data.messages.length && <p className="empty-state">No email has been sent yet. Add a consented contact, prepare a message, then approve the send.</p>}</section>
  </>;
}

export default ContactsPage;
