// One stroke-based icon set (24px grid, 1.6 stroke) so every control shares a weight.
const PATHS = {
  plus: "M12 5v14M5 12h14",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM20 20l-4.8-4.8",
  menu: "M4 7h16M4 12h16M4 17h10",
  mic: "M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3ZM6 11a6 6 0 0 0 12 0M12 17v3",
  stop: "M7.5 7.5h9v9h-9z",
  send: "M12 19V5M6 11l6-6 6 6",
  pin: "M9 4h6l-1 5 3 3v2H7v-2l3-3-1-5ZM12 14v6",
  pinned: "M9 4h6l-1 5 3 3v2H7v-2l3-3-1-5ZM12 14v6",
  rename: "M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4",
  archive: "M4 5h16v4H4zM5.5 9v10h13V9M10 13h4",
  restore: "M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5",
  trash: "M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13",
  close: "M6 6l12 12M18 6 6 18",
  chevron: "M9 6l6 6-6 6",
  caret: "M7 10l5 5 5-5",
  sidebar: "M4 5h16v14H4zM9.5 5v14",
  shield: "M12 3.5 5 6.5v5c0 4.4 3 7.8 7 9 4-1.2 7-4.6 7-9v-5l-7-3Z",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4",
  moon: "M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z",
  system: "M4 5h16v11H4zM9 20h6M12 16v4",
};

function Icon({ name, size = 18, className = "", filled = false }) {
  return (
    <svg
      className={className ? `icon ${className}` : "icon"}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name] || ""} />
    </svg>
  );
}

export default Icon;
