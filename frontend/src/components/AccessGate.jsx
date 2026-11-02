function AccessGate({ onSubmit, error }) {
  return (
    <main className="access-gate">
      <section>
        <div className="logo">N</div>
        <p className="eyebrow">PRIVATE COMMAND CENTER</p>
        <h1>Access NEXUS</h1>
        <p className="description">Enter the personal access token stored in your cloud secret.</p>
        <form onSubmit={onSubmit}>
          <input name="access_token" type="password" autoComplete="current-password" required autoFocus placeholder="Access token" />
          <button type="submit">Unlock</button>
        </form>
        {error && <p className="access-error" role="alert">{error}</p>}
      </section>
    </main>
  );
}

export default AccessGate;
