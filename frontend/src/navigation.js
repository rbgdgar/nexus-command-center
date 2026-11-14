// Single source of truth for NEXUS pages, their URLs, and rail grouping.
// The first group is the daily loop; the rest are tools one step away.
export const NAV_GROUPS = [
  {
    label: "Daily",
    items: [
      { id: "briefing", path: "/", label: "Briefing" },
      { id: "command", path: "/chat", label: "Chat" },
      { id: "activity", path: "/activity", label: "Approvals & activity" },
      { id: "automations", path: "/automations", label: "Automations" },
      { id: "agents", path: "/agents", label: "Agents" },
    ],
  },
  {
    label: "Workspace",
    items: [
      { id: "projects", path: "/projects", label: "Projects" },
      { id: "memory", path: "/memory", label: "Memory" },
      { id: "contacts", path: "/contacts", label: "Contacts" },
      { id: "research", path: "/research", label: "Research" },
      { id: "media", path: "/media", label: "Media studio" },
      { id: "orchestration", path: "/orchestration", label: "Orchestration" },
      { id: "routing", path: "/routing", label: "Intent routing" },
    ],
  },
  {
    label: "System",
    items: [
      { id: "operations", path: "/operations", label: "Operations" },
      { id: "connections", path: "/connections", label: "Connections" },
      { id: "integrations", path: "/integrations", label: "Integrations" },
      { id: "runner", path: "/runner", label: "Local runner" },
      { id: "voice", path: "/voice", label: "Voice" },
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
