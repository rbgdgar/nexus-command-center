import { formatStamp } from "../format.js";
import { useState } from "react";
import { requestJson } from "../api/client.js";
import { useFeedback } from "../feedback.js";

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
    <header className="header"><div><h2>Contacts and email</h2><p className="description">Only documented opt-in contacts can receive a plain-text email, and every send needs final approval.</p></div></header>
    {!data.smtp_configured && <p className="app-status error">SMTP is not configured. Add protected NEXUS_SMTP_HOST and NEXUS_SMTP_FROM_ADDRESS settings before approving a delivery.</p>}
    <section className="media-grid"><form className="media-form" onSubmit={addContact}><h3>Add consented contact</h3><input name="name" required maxLength="100" placeholder="Name" /><input name="email" type="email" required maxLength="254" placeholder="Email" /><input name="consent_source" required maxLength="200" placeholder="Consent source (for example: signed form)" /><input name="consent_subject" required maxLength="300" placeholder="Permitted subject" /><label className="field"><span>Consent given on</span><input name="consented_at" type="datetime-local" required /></label><label className="field"><span>Consent expires (optional)</span><input name="consent_expires_at" type="datetime-local" /></label><button>Add opted-in contact</button></form><form className="media-form" onSubmit={(event) => void compose(event)}><h3>Prepare email</h3><select value={selected} required onChange={(event) => { setSelected(event.target.value); setPreview(null); }}><option value="" disabled>Select consented contact</option>{data.contacts.filter((contact) => contact.consent_state === "opted_in").map((contact) => <option key={contact.id} value={contact.id}>{contact.name} · {contact.email}</option>)}</select><input name="subject" required maxLength="160" placeholder="Subject" /><textarea name="body" required maxLength="5000" placeholder="Plain-text message" /><button disabled={!selected}>Preview send</button>{selected && <button type="button" className="danger-link" onClick={() => void optOut()}>Opt out selected contact</button>}</form></section>
    {preview && <section className="media-jobs"><article><div><strong>Confirmation required</strong><span>{preview.provider}</span></div><p>To {preview.contact.name} · {preview.contact.email}</p><p>{preview.subject} · {preview.body_characters} characters</p><code>Consent: {preview.consent.source} · {preview.consent.subject}</code><button onClick={() => void requestApproval()}>Request final approval</button></article></section>}
    <h3 className="section-title">Delivery history</h3><section className="media-jobs">{data.messages.map((message) => <article key={message.id}><div><strong>{message.subject}</strong><span>{message.state}</span></div><code>{formatStamp(message.created_at)} · {message.body_characters} characters</code></article>)}{!data.messages.length && <p className="empty-state">No email has been sent yet. Add a consented contact, prepare a message, then approve the send.</p>}</section>
  </>;
}

export default ContactsPage;
