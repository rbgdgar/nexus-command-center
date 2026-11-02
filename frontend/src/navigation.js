// Single source of truth for NEXUS pages, their URLs, and sidebar grouping.
export const NAV_GROUPS = [
  {
    label: "Chat",
    items: [{ id: "command", path: "/", label: "Command Center" }],
  },
  {
    label: "Workspace",
    items: [
      { id: "projects", path: "/projects", label: "Projects" },
      { id: "memory", path: "/memory", label: "Memory" },
      { id: "media", path: "/media", label: "Media Studio" },
      { id: "research", path: "/research", label: "Research" },
      { id: "contacts", path: "/contacts", label: "Contacts" },
    ],
  },
  {
    label: "Agents",
    items: [
      { id: "agents", path: "/agents", label: "Agents" },
      { id: "orchestration", path: "/orchestration", label: "Orchestration" },
      { id: "routing", path: "/routing", label: "Intent routing" },
      { id: "automations", path: "/automations", label: "Automations" },
      { id: "runner", path: "/runner", label: "Local Runner" },
    ],
  },
  {
    label: "System",
    items: [
      { id: "operations", path: "/operations", label: "Operations" },
      { id: "activity", path: "/activity", label: "Activity / Audit" },
      { id: "integrations", path: "/integrations", label: "Integrations" },
      { id: "connections", path: "/connections", label: "Provider Connections" },
      { id: "voice", path: "/voice", label: "Voice Settings" },
    ],
  },
];

const PAGES = NAV_GROUPS.flatMap((group) => group.items);

export const PATH_BY_PAGE = Object.fromEntries(PAGES.map((page) => [page.id, page.path]));
export const LABEL_BY_PAGE = Object.fromEntries(PAGES.map((page) => [page.id, page.label]));
const PAGE_BY_PATH = Object.fromEntries(PAGES.map((page) => [page.path, page.id]));

export function pageForPath(pathname) {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return PAGE_BY_PATH[normalized] ?? null;
}
