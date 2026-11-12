import Logo from "./Logo.jsx";
function AccessGate({ onSubmit, error }) {
  return (
    <main className="access-gate">
      <section>
        <Logo size={44} />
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
