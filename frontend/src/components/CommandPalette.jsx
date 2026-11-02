import { useEffect, useMemo, useRef, useState } from "react";

// commands: [{ id, label, group, hint?, run }]
function CommandPalette({ open, onClose, commands }) {
  const dialogRef = useRef(null);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const results = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = commands.filter((command) => {
      const haystack = `${command.group} ${command.label}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
    return matches.slice(0, 40);
  }, [commands, query]);

  function close() {
    setQuery("");
    setCursor(0);
    onClose();
  }

  function run(command) {
    close();
    command.run();
  }

  function onKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setCursor((current) => Math.min(current + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setCursor((current) => Math.max(current - 1, 0));
    } else if (event.key === "Enter" && results[cursor]) {
      event.preventDefault();
      run(results[cursor]);
    }
  }

  const activeId = results[cursor] ? `palette-${results[cursor].id}` : undefined;

  return (
    <dialog
      ref={dialogRef}
      className="command-palette"
      aria-label="Command palette"
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === dialogRef.current) close(); }}
    >
      {open && (
        <div className="command-palette-body">
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-list"
            aria-activedescendant={activeId}
            placeholder="Go to a page, conversation, or action…"
            value={query}
            onChange={(event) => { setQuery(event.target.value); setCursor(0); }}
            onKeyDown={onKeyDown}
          />
          <ul id="command-palette-list" role="listbox">
            {results.map((command, index) => (
              <li
                key={command.id}
                id={`palette-${command.id}`}
                role="option"
                aria-selected={index === cursor}
                className={index === cursor ? "active" : ""}
                onMouseEnter={() => setCursor(index)}
                onClick={() => run(command)}
              >
                <span className="command-group">{command.group}</span>
                <span className="command-label">{command.label}</span>
                {command.hint && <span className="command-hint">{command.hint}</span>}
              </li>
            ))}
            {results.length === 0 && <li className="command-empty">No matches</li>}
          </ul>
          <p className="command-footer">↑↓ to move · Enter to open · Esc to close</p>
        </div>
      )}
    </dialog>
  );
}

export default CommandPalette;
