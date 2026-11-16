import { sentence } from "../format.js";

function MemoryPage({ memories, form, setForm, onSave, onDelete }) {
  return (
    <>
      <header className="header">
        <div>
          <h1>Memory</h1>
          <p className="description">Inspect and manage durable NEXUS knowledge.</p>
        </div>
      </header>
      <form className="form-row" onSubmit={onSave}>
        <label className="field"><span>Kind</span><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
          {['fact', 'preference', 'project', 'environment', 'architecture', 'note'].map((item) => <option key={item} value={item}>{sentence(item)}</option>)}
        </select></label>
        <label className="field"><span>Key</span><input required value={form.key} onChange={(event) => setForm({ ...form, key: event.target.value })} /></label>
        <label className="field grow"><span>What to remember</span><input required value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} /></label>
        <label className="field"><span>Importance, 1 to 10</span><input type="number" min="1" max="10" value={form.importance} onChange={(event) => setForm({ ...form, importance: Number(event.target.value) })} /></label>
        <button type="submit" className="btn primary">Remember</button>
      </form>
      <section className="memory-grid">
        {memories.map((memory) => (
          <article className="memory-card" key={memory.id}>
            <div><span>{memory.category}</span><strong>{memory.key}</strong></div>
            <p>{memory.content}</p>
            <footer>Importance {memory.importance} · {memory.source}<button onClick={() => onDelete(memory)}>Forget</button></footer>
          </article>
        ))}
        {memories.length === 0 && <p className="empty-state">Nothing remembered yet. Save a fact or preference above, or pin a chat message, and NEXUS will use it in later conversations.</p>}
      </section>
    </>
  );
}

export default MemoryPage;
