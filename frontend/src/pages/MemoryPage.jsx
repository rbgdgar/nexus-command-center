function MemoryPage({ memories, form, setForm, onSave, onDelete }) {
  return (
    <>
      <header className="header">
        <div>
          <p className="eyebrow">LONG-TERM CONTEXT</p>
          <h2>Memory</h2>
          <p className="description">Inspect and manage durable NEXUS knowledge.</p>
        </div>
      </header>
      <form className="memory-form" onSubmit={onSave}>
        <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
          {['fact', 'preference', 'project', 'environment', 'architecture', 'note'].map((item) => <option key={item}>{item}</option>)}
        </select>
        <input required placeholder="Key" value={form.key} onChange={(event) => setForm({ ...form, key: event.target.value })} />
        <input required placeholder="Memory content" value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} />
        <input type="number" min="1" max="10" value={form.importance} onChange={(event) => setForm({ ...form, importance: Number(event.target.value) })} />
        <button type="submit">Remember</button>
      </form>
      <section className="memory-grid">
        {memories.map((memory) => (
          <article className="memory-card" key={memory.id}>
            <div><span>{memory.category}</span><strong>{memory.key}</strong></div>
            <p>{memory.content}</p>
            <footer>Importance {memory.importance} · {memory.source}<button onClick={() => onDelete(memory)}>Forget</button></footer>
          </article>
        ))}
        {memories.length === 0 && <p className="description">No long-term memories stored.</p>}
      </section>
    </>
  );
}

export default MemoryPage;
