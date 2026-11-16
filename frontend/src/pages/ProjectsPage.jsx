import { formatStamp } from "../format.js";
import StatePill from "../components/StatePill.jsx";
function ProjectsPage({ projects, indexing, onIndex }) {
  return (
    <>
      <header className="header">
        <div>
          <h1>Projects</h1>
          <p className="description">Approved repositories available for local retrieval.</p>
        </div>
        <button className="page-action" onClick={onIndex} disabled={indexing}>
          {indexing ? "Indexing..." : "Re-index"}
        </button>
      </header>
      <section className="project-grid">
        {projects.map((project) => (
          <article className="project-card" key={project.id}>
            <div className="project-title"><strong>{project.name}</strong><StatePill state={project.status} /></div>
            <code>{project.root_path}</code>
            <div className="project-stats"><span>{project.indexed_file_count} indexed files</span><span>{project.last_indexed_at ? `Indexed ${formatStamp(project.last_indexed_at)}` : "Never indexed"}</span></div>
          </article>
        ))}
      </section>
    </>
  );
}

export default ProjectsPage;
