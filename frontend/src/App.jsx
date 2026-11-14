import "./App.css";
import { useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LABEL_BY_PAGE, NAV_GROUPS, PATH_BY_PAGE, pageForPath } from "./navigation.js";
import { useFeedback } from "./feedback.js";
import ApprovalsDrawer from "./components/ApprovalsDrawer.jsx";
import CommandPalette from "./components/CommandPalette.jsx";
import Icon from "./components/Icon.jsx";
import Logo from "./components/Logo.jsx";
import { ensureGuestSession, requestJson, streamJsonEvents, streamChat } from "./api/client.js";
import AccessGate from "./components/AccessGate.jsx";
import BriefingPage from "./pages/BriefingPage.jsx";
import ChatPage from "./pages/ChatPage.jsx";
import MemoryPage from "./pages/MemoryPage.jsx";
import ProjectsPage from "./pages/ProjectsPage.jsx";
import ActivityPage from "./pages/ActivityPage.jsx";
import IntegrationsPage from "./pages/IntegrationsPage.jsx";
import ProviderConnectionsPage from "./pages/ProviderConnectionsPage.jsx";
import AgentsPage from "./pages/AgentsPage.jsx";
import OrchestrationPage from "./pages/OrchestrationPage.jsx";
import VoiceSettings from "./pages/VoiceSettings.jsx";
import AutomationsPage from "./pages/AutomationsPage.jsx";
import MediaPage from "./pages/MediaPage.jsx";
import IntentRoutingPage from "./pages/IntentRoutingPage.jsx";
import ContactsPage from "./pages/ContactsPage.jsx";
import ResearchPage from "./pages/ResearchPage.jsx";
import OperationsPage from "./pages/OperationsPage.jsx";
import RunnerPage from "./pages/RunnerPage.jsx";

function dateGroup(conversation) {
  if (conversation.pinned) return "Pinned";
  const updated = new Date(conversation.updated_at);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const days = Math.floor((startOfToday - updated) / 86_400_000) + 1;
  if (updated >= startOfToday) return "Today";
  if (days <= 1) return "Yesterday";
  if (days <= 7) return "Previous 7 days";
  if (days <= 30) return "Previous 30 days";
  return "Older";
}

function setDocumentTitle(title) {
  window.document.title = title;
}

function App() {
  const [system, setSystem] = useState(null);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [theme, setTheme] = useState(() => {
    try {
      return window.localStorage.getItem("nexus_theme") === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.dataset.theme = "dark";
    else delete root.dataset.theme;
  }, [theme]);
  // The moment the operator last left NEXUS, so the Briefing can say what happened since.
  const [lastSeen] = useState(() => {
    try {
      const stored = window.localStorage.getItem("nexus_last_seen");
      const parsed = stored ? new Date(stored) : null;
      return parsed && !Number.isNaN(parsed.getTime()) ? parsed : null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    const mark = () => {
      try { window.localStorage.setItem("nexus_last_seen", new Date().toISOString()); } catch { /* storage unavailable */ }
    };
    const onVisibility = () => { if (document.visibilityState === "hidden") mark(); };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", mark);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", mark);
    };
  }, []);
  const [selectedConversationIds, setSelectedConversationIds] = useState(() => new Set());
  const [conversationSearch, setConversationSearch] = useState("");
  const [conversationView, setConversationView] = useState("active");
  const [conversationSort, setConversationSort] = useState(() => {
    const stored = window.localStorage.getItem("nexus_conversation_sort");
    return ["recent", "created", "title"].includes(stored) ? stored : "recent";
  });
  const location = useLocation();
  const navigate = useNavigate();
  const routedPage = pageForPath(location.pathname);

  const queryClient = useQueryClient();
  const { confirm, prompt, toast } = useFeedback();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [approvalsOpen, setApprovalsOpen] = useState(false);
  const [publicMode, setPublicMode] = useState(false);
  const publicModeRef = useRef(false);
  const [publicLimits, setPublicLimits] = useState(null);
  // The public service is chat only, so its home route shows the chat.
  const activePage = publicMode ? "command" : (routedPage ?? "briefing");
  const [conversationsOpen, setConversationsOpen] = useState(false);
  const [spend, setSpend] = useState(null);
  const [usage, setUsage] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [memories, setMemories] = useState([]);
  const [projects, setProjects] = useState([]);
  const [indexing, setIndexing] = useState(false);
  const [approvals, setApprovals] = useState([]);
  const [audit, setAudit] = useState([]);
  const [integrations, setIntegrations] = useState({ mcp: [], github: {} });
  const [providerConnections, setProviderConnections] = useState({ providers: [], persistent_available: false, write_enabled: false });
  const [modelCatalog, setModelCatalog] = useState({ models: [] });
  const [operations, setOperations] = useState({ services: [], models: [], state: "attention" });
  const [selectedModel, setSelectedModel] = useState("");
  const [mediaProviders, setMediaProviders] = useState([]);
  const [mediaJobs, setMediaJobs] = useState([]);
  const [runnerData, setRunnerData] = useState({ nodes: [], jobs: [], tools: [] });
  const [runnerPairing, setRunnerPairing] = useState(null);
  const [agentStatus, setAgentStatus] = useState({ agents: [], infrastructure: {} });
  const [orchestrationPlan, setOrchestrationPlan] = useState(null);
  const [orchestrationEvents, setOrchestrationEvents] = useState([]);
  const [research, setResearch] = useState(null);
  const [intentRoute, setIntentRoute] = useState(null);
  const [contactData, setContactData] = useState({ contacts: [], messages: [], smtp_configured: false });
  const [recording, setRecording] = useState(false);
  const [voicePlayback, setVoicePlayback] = useState(false);
  const [automations, setAutomations] = useState([]);
  const [automationHistory, setAutomationHistory] = useState([]);
  const recorderRef = useRef(null);
  const chatAbortRef = useRef(null);
  const chunksRef = useRef([]);
  const cancelRecordingRef = useRef(false);
  const [memoryForm, setMemoryForm] = useState({
    category: "fact", key: "", content: "", importance: 5,
  });

  const [loading, setLoading] = useState(false);
  const [backendOnline, setBackendOnline] = useState(false);
  const [networkOnline, setNetworkOnline] = useState(() => navigator.onLine);
  const [initialLoading, setInitialLoading] = useState(true);
  const [pageLoading, setPageLoading] = useState("");
  const [appError, setAppError] = useState("");
  const [authRequired, setAuthRequired] = useState(null);
  const [accessToken, setAccessToken] = useState(
    () => window.sessionStorage.getItem("nexus_access_token") || ""
  );
  const pendingApprovals = useQuery({
    queryKey: ["approvals", "pending"],
    queryFn: () => requestJson("/api/approvals?state=pending"),
    enabled: authRequired !== null && !publicMode && (!authRequired || Boolean(accessToken)),
    refetchInterval: 15_000,
  });
  const pendingApprovalCount = pendingApprovals.data?.approvals?.length ?? 0;
  const [authError, setAuthError] = useState("");

  function showError(context, error) {
    const detail = error instanceof Error ? error.message : String(error);
    setAppError(`${context}: ${detail}`);
  }

  async function loadSystem() {
    try {
      const data = await requestJson("/api/system");
      setSystem(data);
      setBackendOnline(true);
    } catch (error) {
      setBackendOnline(false);
      throw error;
    }
  }

  async function loadConversations() {
    const data = await requestJson("/api/conversations?include_archived=true&include_deleted=true");
    setConversations(data.conversations || []);
  }

  async function loadConversation(id) {
    await runPageLoad("Loading conversation", async () => {
      const data = await requestJson(`/api/conversations/${id}`);
      setSidebarOpen(false);
      setConversationsOpen(false);
      setConversationId(id);
      setMessages(data.messages || []);
    });
  }

  async function loadMemories() {
    const data = await requestJson("/api/memories");
    setMemories(data.memories || []);
  }

  async function loadProjects() {
    const data = await requestJson("/api/projects");
    setProjects(data.projects || []);
  }

  async function indexProject() {
    setIndexing(true);
    setAppError("");
    try {
      await requestJson("/api/projects/index", { method: "POST" });
      await loadSafety();
      await loadProjects();
    } catch (error) {
      showError("Unable to request project indexing", error);
    } finally {
      setIndexing(false);
    }
  }

  async function loadSafety() {
    const [approvalData, auditData] = await Promise.all([
      requestJson("/api/approvals?state=pending"),
      requestJson("/api/audit"),
    ]);
    setApprovals(approvalData.approvals || []);
    setAudit(auditData.records || []);
  }

  async function loadIntegrations() {
    setIntegrations(await requestJson("/api/integrations"));
  }

  async function loadProviderConnections() {
    setProviderConnections(await requestJson("/api/provider-connections"));
  }

  async function connectProvider(event, provider) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    await runPageLoad(`Verifying ${provider} connection`, async () => {
      await requestJson(`/api/provider-connections/${encodeURIComponent(provider)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: form.get("api_key"),
          model: form.get("model") || undefined,
          base_url: form.get("base_url") || undefined,
        }),
      });
      formElement.reset();
      await Promise.all([loadProviderConnections(), loadModels(), loadMedia(), loadOperations()]);
    });
  }

  async function disconnectProvider(provider) {
    if (!(await confirm({ title: `Disconnect ${provider}?`, message: "The UI-managed credential will be forgotten.", confirmLabel: "Disconnect", danger: true }))) return;
    await runPageLoad(`Disconnecting ${provider}`, async () => {
      await requestJson(`/api/provider-connections/${encodeURIComponent(provider)}`, { method: "DELETE" });
      await Promise.all([loadProviderConnections(), loadModels(), loadMedia(), loadOperations()]);
    });
  }

  async function refreshMcp(name) {
    await runPageLoad(`Refreshing ${name} MCP`, async () => {
      await requestJson(`/api/integrations/mcp/${encodeURIComponent(name)}/refresh`, { method: "POST" });
      await loadIntegrations();
    });
  }

  async function loadAgents() {
    setAgentStatus(await requestJson("/api/agents"));
  }

  async function runSpecialist(slug, message) {
    const [provider, ...modelParts] = selectedModel.split(":");
    return requestJson(`/api/agents/${encodeURIComponent(slug)}/run`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, provider: provider || undefined, model: modelParts.join(":") || undefined }),
    });
  }

  async function previewOrchestration(objective, specialists) {
    const [provider, ...modelParts] = selectedModel.split(":");
    const plan = await requestJson("/api/orchestration/plans", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ objective, specialists, provider: provider || undefined, model: modelParts.join(":") || undefined }),
    });
    setOrchestrationPlan(plan);
    const history = await requestJson(`/api/orchestration/plans/${plan.id}/events`);
    setOrchestrationEvents(history.events || []);
    return plan;
  }

  async function refreshOrchestration() {
    if (!orchestrationPlan?.id) return null;
    const [plan, history] = await Promise.all([
      requestJson(`/api/orchestration/plans/${orchestrationPlan.id}`),
      requestJson(`/api/orchestration/plans/${orchestrationPlan.id}/events`),
    ]);
    setOrchestrationPlan(plan);
    setOrchestrationEvents(history.events || []);
    return plan;
  }

  async function executeOrchestration() {
    if (!orchestrationPlan?.id) return null;
    const plan = await requestJson(`/api/orchestration/plans/${orchestrationPlan.id}/start`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmed: true }),
    });
    setOrchestrationPlan(plan);
    const lastEventId = orchestrationEvents.at(-1)?.id || 0;
    await streamJsonEvents(
      `/api/orchestration/plans/${plan.id}/events/stream?after_id=${lastEventId}`,
      (event) => setOrchestrationEvents((current) => current.some((item) => item.id === event.id) ? current : [...current, event]),
    );
    const completed = await requestJson(`/api/orchestration/plans/${plan.id}`);
    setOrchestrationPlan(completed);
    return completed;
  }

  async function cancelOrchestration() {
    if (!orchestrationPlan?.id) return null;
    const plan = await requestJson(`/api/orchestration/plans/${orchestrationPlan.id}/cancel`, {
      method: "POST",
    });
    setOrchestrationPlan(plan);
    const history = await requestJson(`/api/orchestration/plans/${plan.id}/events`);
    setOrchestrationEvents(history.events || []);
    return plan;
  }

  async function loadModels() {
    const catalog = await requestJson("/api/models");
    setModelCatalog(catalog);
    setSelectedModel((current) => current || `${catalog.default_provider}:${catalog.default_model}`);
  }

  async function loadOperations() {
    setOperations(await requestJson("/api/operations"));
  }

  async function loadMedia() {
    const [providersData, jobsData] = await Promise.all([
      requestJson("/api/media/providers"),
      requestJson("/api/media/jobs"),
    ]);
    setMediaProviders(providersData.providers || []);
    setMediaJobs(jobsData.jobs || []);
  }

  async function loadRunner() {
    setRunnerData(await requestJson("/api/runner"));
  }

  async function runResearch(kind, query) {
    const result = await requestJson(`/api/research/${kind}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, limit: 8 }),
    });
    setResearch(result);
  }
  async function previewIntent(message) { setIntentRoute(await requestJson("/api/intent-routing/preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message }) })); }

  async function loadContacts() {
    setContactData(await requestJson("/api/contacts"));
  }

  async function pairRunner(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    await runPageLoad("Pairing local runner", async () => {
      const result = await requestJson("/api/runner/nodes", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.get("name") }),
      });
      setRunnerPairing(result);
      formElement.reset();
      await loadRunner();
    });
  }

  async function createRunnerJob(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await runPageLoad("Queueing local runner job", async () => {
      let args = {};
      if (form.get("tool") === "speak_text") {
        args = {
          text: String(form.get("speech_text") || "").trim(),
          rate: Number(form.get("speech_rate") || 170),
          volume: Number(form.get("speech_volume") || 1),
        };
        const voiceIndex = String(form.get("voice_index") || "").trim();
        if (voiceIndex) args.voice_index = Number(voiceIndex);
      } else if (form.get("tool") === "media_control") {
        args = {
          action: String(form.get("media_action") || ""),
          repeat: Number(form.get("media_repeat") || 1),
        };
      } else if (form.get("tool") === "launch_app") {
        args = { app_id: String(form.get("app_id") || "").trim() };
      } else if (form.get("tool") === "capture_screenshot") {
        args = {};
      } else {
        try { args = JSON.parse(form.get("arguments") || "{}"); } catch { throw new Error("Arguments must be valid JSON"); }
      }
      await requestJson("/api/runner/jobs", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ node_id: form.get("node_id"), tool: form.get("tool"), arguments: args }),
      });
      await Promise.all([loadRunner(), loadSafety()]);
    });
  }

  async function disableRunner(node) {
    if (!(await confirm({ title: `Disable runner "${node.name}"?`, message: "Its token will stop working immediately.", confirmLabel: "Disable runner", danger: true }))) return;
    await runPageLoad("Disabling local runner", async () => {
      await requestJson(`/api/runner/nodes/${node.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: false }),
      });
      await loadRunner();
    });
  }

  async function loadSpend() {
    setSpend(await requestJson("/api/usage/spend"));
  }

  async function loadBriefing() {
    await Promise.all([loadSafety(), loadAutomations(), loadSpend(), loadOperations(), loadRunner()]);
    await queryClient.invalidateQueries({ queryKey: ["approvals"] });
  }

  async function loadAutomations() {
    const [jobsData, historyData] = await Promise.all([
      requestJson("/api/automations"),
      requestJson("/api/automations/history"),
    ]);
    setAutomations(jobsData.jobs || []);
    setAutomationHistory(historyData.history || []);
  }

  async function runPageLoad(label, task) {
    setPageLoading(label);
    setAppError("");
    try {
      await task();
    } catch (error) {
      showError(label, error);
    } finally {
      setPageLoading("");
    }
  }

  const pageLoaders = {
    briefing: loadBriefing,
    projects: loadProjects,
    agents: loadAgents,
    orchestration: loadAgents,
    contacts: loadContacts,
    memory: loadMemories,
    activity: loadSafety,
    integrations: loadIntegrations,
    connections: loadProviderConnections,
    automations: loadAutomations,
    media: loadMedia,
    runner: loadRunner,
    operations: loadOperations,
  };

  function loadPage(page) {
    const loader = pageLoaders[page];
    if (loader) void runPageLoad(`Loading ${LABEL_BY_PAGE[page] || page}`, loader);
  }

  function openPage(page) {
    if (page === activePage) loadPage(page);
    else navigate(PATH_BY_PAGE[page]);
  }

  useEffect(() => {
    function onKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((current) => !current);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const visitedPathRef = useRef(location.pathname);
  useEffect(() => {
    setDocumentTitle(`${LABEL_BY_PAGE[activePage] || "NEXUS"} · NEXUS`);
    if (visitedPathRef.current === location.pathname) return;
    visitedPathRef.current = location.pathname;
    loadPage(activePage);
    // loadPage is recreated each render; the route is the only trigger.
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadUsage() {
    setUsage(await requestJson("/api/public/usage"));
  }

  async function refreshPublic() {
    setInitialLoading(true);
    setAppError("");
    try {
      await ensureGuestSession();
      try {
        await loadConversations();
      } catch {
        await ensureGuestSession({ renew: true });
        await loadConversations();
      }
      await Promise.allSettled([loadModels(), loadUsage()]);
      setBackendOnline(true);
    } catch (error) {
      setBackendOnline(false);
      showError("Unable to start the public chat", error);
    } finally {
      setInitialLoading(false);
    }
  }

  async function refreshAll() {
    if (publicMode) return refreshPublic();
    setInitialLoading(true);
    setAppError("");
    const results = await Promise.allSettled([
      loadSystem(), loadConversations(), loadMemories(), loadProjects(),
      loadSafety(), loadIntegrations(), loadProviderConnections(), loadAgents(), loadAutomations(), loadModels(), loadMedia(), loadRunner(), loadOperations(),
      loadContacts(), loadSpend(),
    ]);
    const failures = results.filter((result) => result.status === "rejected");
    if (failures.length) {
      const firstError = failures[0].reason;
      showError(`Unable to load ${failures.length} NEXUS data source${failures.length === 1 ? "" : "s"}`, firstError);
    }
    setInitialLoading(false);
  }

  async function bootstrap() {
    try {
      const config = await requestJson("/api/config");
      if (config.public_mode) {
        publicModeRef.current = true;
        setPublicMode(true);
        setPublicLimits(config.public_limits);
        setAuthRequired(false);
        await refreshPublic();
        return;
      }
      setAuthRequired(config.authentication_required);
      if (config.authentication_required && !window.sessionStorage.getItem("nexus_access_token")) {
        setInitialLoading(false);
        return;
      }
      await refreshAll();
    } catch (error) {
      showError("Unable to load NEXUS configuration", error);
      setInitialLoading(false);
    }
  }

  async function signIn(event) {
    event.preventDefault();
    const token = new FormData(event.currentTarget).get("access_token")?.toString().trim();
    if (!token) return;
    window.sessionStorage.setItem("nexus_access_token", token);
    setAuthError("");
    try {
      const data = await requestJson("/api/system");
      setSystem(data);
      setBackendOnline(true);
      setAccessToken(token);
      await refreshAll();
    } catch (error) {
      window.sessionStorage.removeItem("nexus_access_token");
      setAuthError(error.message);
    }
  }

  function signOut() {
    window.sessionStorage.removeItem("nexus_access_token");
    setAccessToken("");
    setBackendOnline(false);
    setMessages([]);
  }

  async function createAutomation(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    await runPageLoad("Creating automation", async () => {
      await requestJson("/api/automations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form)),
      });
      formElement.reset();
      await loadAutomations();
    });
  }

  async function toggleAutomation(job) {
    await runPageLoad("Updating automation", async () => {
      await requestJson(`/api/automations/${job.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !job.enabled }),
      });
      await loadAutomations();
    });
  }

  async function runAutomation(job) {
    await runPageLoad("Running automation", async () => {
      await requestJson(`/api/automations/${job.id}/run`, { method: "POST" });
      await Promise.all([loadAutomations(), loadSafety()]);
    });
  }

  async function decideApproval(id, approved, passphrase = "") {
    await runPageLoad("Resolving approval", async () => {
      const headers = { "Content-Type": "application/json" };
      if (approved && passphrase) headers["X-NEXUS-Approval"] = passphrase;
      await requestJson(`/api/approvals/${id}`, {
        method: "POST",
        headers,
        body: JSON.stringify({ approved }),
      });
      await Promise.all([loadSafety(), loadProjects()]);
      await queryClient.invalidateQueries({ queryKey: ["approvals"] });
      toast(approved ? "Approved. The action is running." : "Rejected. Nothing ran.", { tone: approved ? "success" : "" });
    });
  }

  async function saveMemory(event) {
    event.preventDefault();
    await runPageLoad("Saving memory", async () => {
      await requestJson("/api/memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(memoryForm),
      });
      setMemoryForm({ category: "fact", key: "", content: "", importance: 5 });
      await loadMemories();
    });
  }

  async function deleteMemory(memory) {
    if (!(await confirm({ title: `Forget memory "${memory.key}"?`, message: "This cannot be undone.", confirmLabel: "Forget", danger: true }))) return;
    await runPageLoad("Forgetting memory", async () => {
      await requestJson(`/api/memories/${memory.id}`, { method: "DELETE" });
      await loadMemories();
    });
  }

  function clearConversationSelection() {
    setSelectedConversationIds(new Set());
  }

  function toggleConversationSelection(conversationId) {
    setSelectedConversationIds((current) => {
      const next = new Set(current);
      if (next.has(conversationId)) {
        next.delete(conversationId);
      } else {
        next.add(conversationId);
      }
      return next;
    });
  }

  function selectVisibleConversations() {
    setSelectedConversationIds(new Set(visibleConversations.map((conversation) => conversation.id)));
  }

  function newConversation() {
    setSidebarOpen(false);
    setConversationsOpen(false);
    clearConversationSelection();
    setConversationId(null);
    setMessages([]);
    setMessage("");
  }

  function cycleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    try {
      if (next === "light") window.localStorage.removeItem("nexus_theme");
      else window.localStorage.setItem("nexus_theme", next);
    } catch {
      // Storage can be unavailable in private windows; the choice still applies this session.
    }
  }

  function switchConversationView(view) {
    clearConversationSelection();
    setConversationView(view);
  }

  async function deleteConversation(conversation) {
    await runPageLoad("Deleting conversation", async () => {
      await requestJson(`/api/conversations/${encodeURIComponent(conversation.id)}`, { method: "DELETE" });
      await loadConversations();
      clearConversationSelection();
      if (conversation.id === conversationId) newConversation();
    });
    toast(`Moved "${conversation.title}" to Recently deleted`, {
      action: {
        label: "Undo",
        onClick: () => void runPageLoad("Restoring conversation", async () => {
          await requestJson(`/api/conversations/${encodeURIComponent(conversation.id)}/restore`, { method: "POST" });
          await loadConversations();
        }),
      },
    });
  }

  async function restoreDeletedConversation(conversation) {
    await runPageLoad("Restoring conversation", async () => {
      const data = await requestJson(`/api/conversations/${encodeURIComponent(conversation.id)}/restore`, { method: "POST" });
      setConversations((current) => current.map((item) => (
        item.id === conversation.id ? data.conversation : item
      )));
      clearConversationSelection();
    });
  }

  async function purgeConversation(conversation) {
    if (!(await confirm({ title: `Permanently purge "${conversation.title}"?`, message: "All of its messages will be deleted. This cannot be undone.", confirmLabel: "Purge", danger: true }))) return;
    await runPageLoad("Purging conversation", async () => {
      await requestJson(`/api/conversations/${encodeURIComponent(conversation.id)}/purge`, { method: "DELETE" });
      setConversations((current) => current.filter((item) => item.id !== conversation.id));
      clearConversationSelection();
    });
  }

  function updateConversationSort(event) {
    const sort = event.target.value;
    setConversationSort(sort);
    window.localStorage.setItem("nexus_conversation_sort", sort);
  }

  async function updateConversation(conversation, changes) {
    await runPageLoad("Updating conversation", async () => {
      const data = await requestJson(`/api/conversations/${encodeURIComponent(conversation.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      setConversations((current) => current.map((item) => (
        item.id === conversation.id ? data.conversation : item
      )));
      if (changes.archived && conversation.id === conversationId) newConversation();
    });
  }

  async function patchConversationWithoutLoading(conversation, changes) {
    return requestJson(`/api/conversations/${encodeURIComponent(conversation.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
  }

  async function restoreConversationWithoutLoading(conversation) {
    return requestJson(`/api/conversations/${encodeURIComponent(conversation.id)}/restore`, { method: "POST" });
  }

  async function trashConversationWithoutLoading(conversation) {
    return requestJson(`/api/conversations/${encodeURIComponent(conversation.id)}`, { method: "DELETE" });
  }

  async function purgeConversationWithoutLoading(conversation) {
    return requestJson(`/api/conversations/${encodeURIComponent(conversation.id)}/purge`, { method: "DELETE" });
  }

  async function bulkConversationAction(label, conversations, action) {
    if (conversations.length === 0) return;
    const affectsCurrentConversation = conversations.some((conversation) => conversation.id === conversationId);
    await runPageLoad(label, async () => {
      for (const conversation of conversations) {
        await action(conversation);
      }
      await loadConversations();
      clearConversationSelection();
      if (affectsCurrentConversation) newConversation();
    });
  }

  async function bulkArchiveConversations(conversations) {
    if (!(await confirm({ title: `Archive ${conversations.length} conversation${conversations.length === 1 ? "" : "s"}?`, confirmLabel: "Archive" }))) return;
    await bulkConversationAction("Archiving conversations", conversations, (conversation) => patchConversationWithoutLoading(conversation, { archived: true }));
  }

  async function bulkRestoreConversations(conversations) {
    await bulkConversationAction("Restoring conversations", conversations, (conversation) => (
      conversation.deleted_at
        ? restoreConversationWithoutLoading(conversation)
        : patchConversationWithoutLoading(conversation, { archived: false })
    ));
  }

  async function bulkDeleteConversations(conversations) {
    if (!(await confirm({ title: `Move ${conversations.length} conversation${conversations.length === 1 ? "" : "s"} to Recently deleted?`, message: "They can be restored for 30 days.", confirmLabel: "Move to Recently deleted" }))) return;
    await bulkConversationAction("Deleting conversations", conversations, trashConversationWithoutLoading);
  }

  async function bulkPurgeConversations(conversations) {
    if (!(await confirm({ title: `Permanently purge ${conversations.length} conversation${conversations.length === 1 ? "" : "s"}?`, message: "This cannot be undone.", confirmLabel: "Purge", danger: true }))) return;
    await bulkConversationAction("Purging conversations", conversations, purgeConversationWithoutLoading);
  }

  async function renameConversation(conversation) {
    const title = (await prompt({ title: "Rename conversation", label: "Title", defaultValue: conversation.title, maxLength: 100 }))?.trim();
    if (!title || title === conversation.title) return;
    void updateConversation(conversation, { title });
  }

  async function sendMessage(transcribedMessage = null, { fresh = false } = {}) {
    const text = typeof transcribedMessage === "string" ? transcribedMessage : message;
    if (!text.trim() || loading) return;
    const targetConversationId = fresh ? null : conversationId;

    const stamp = Date.now();
    const pendingId = `pending-${stamp}`;
    const streamId = `stream-${stamp}`;
    setMessages((current) => [
      ...(fresh ? [] : current),
      { id: pendingId, role: "user", content: text },
      { id: streamId, role: "assistant", content: "", streaming: true, tools: [] },
    ]);
    setMessage("");
    setLoading(true);
    setAppError("");

    const updateStream = (change) => setMessages((current) => current.map(
      (item) => item.id === streamId ? { ...item, ...change(item) } : item,
    ));
    const controller = new AbortController();
    chatAbortRef.current = controller;
    let finished = false;

    try {
      const [provider, ...modelParts] = selectedModel.split(":");
      await streamChat({
        message: text,
        conversation_id: targetConversationId,
        provider: provider || undefined,
        model: modelParts.join(":") || undefined,
      }, {
        signal: controller.signal,
        onEvent: (event, data) => {
          if (event === "start") {
            setConversationId(data.conversation_id);
          } else if (event === "delta") {
            updateStream((item) => ({ content: item.content + data.text }));
          } else if (event === "tool") {
            updateStream((item) => ({ tools: [...item.tools, { name: data.name, state: data.state }] }));
          } else if (event === "done") {
            finished = true;
            setConversationId(data.conversation_id);
            setMessages((current) => [
              ...current.filter((item) => item.id !== pendingId && item.id !== streamId),
              data.user_message,
              { ...data.assistant_message, model: `${data.provider} • ${data.model}` },
            ]);
            if (voicePlayback && "speechSynthesis" in window) {
              window.speechSynthesis.speak(new SpeechSynthesisUtterance(data.response));
            }
          } else if (event === "error") {
            throw new Error(data.detail);
          }
        },
      });
      if (!finished) throw new Error("The response stream ended early");
      await loadConversations();
      if (publicModeRef.current) void loadUsage().catch(() => {});
    } catch (error) {
      if (error.name === "AbortError") {
        updateStream((item) => ({
          streaming: false,
          stopped: true,
          content: item.content || "Generation stopped.",
        }));
      } else {
        updateStream(() => ({
          streaming: false,
          content: `Unable to complete the request: ${error.message}`,
        }));
        showError("Chat request failed", error);
      }
    } finally {
      chatAbortRef.current = null;
      setLoading(false);
    }
  }

  // From the Briefing: open the chat and send the request as a new conversation.
  function askFromBriefing(text) {
    setConversationId(null);
    clearConversationSelection();
    navigate(PATH_BY_PAGE.command);
    void sendMessage(text, { fresh: true });
  }

  function stopGenerating() {
    chatAbortRef.current?.abort();
  }

  function replaceChatMessage(updated) {
    setMessages((current) => current.map((item) => item.id === updated.id ? updated : item));
  }

  async function deleteChatMessage(item) {
    if (!conversationId || !item.id) return;
    if (!(await confirm({ title: "Delete this chat message?", message: "This cannot be undone.", confirmLabel: "Delete", danger: true }))) return;
    await runPageLoad("Deleting chat message", async () => {
      await requestJson(`/api/conversations/${encodeURIComponent(conversationId)}/messages/${item.id}`, { method: "DELETE" });
      setMessages((current) => current.filter((messageItem) => messageItem.id !== item.id));
    });
  }

  async function pinChatMessage(item) {
    if (!conversationId || !item.id) return;
    await runPageLoad("Pinning chat message", async () => {
      const result = await requestJson(`/api/conversations/${encodeURIComponent(conversationId)}/messages/${item.id}/pin`, { method: "POST" });
      replaceChatMessage(result.message);
      await loadMemories();
    });
  }

  async function addChatMessageToProject(item) {
    const project = projects[0];
    if (!conversationId || !item.id || !project) throw new Error("No approved project is available");
    await runPageLoad("Adding chat message to project", async () => {
      const result = await requestJson(`/api/conversations/${encodeURIComponent(conversationId)}/messages/${item.id}/project`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project_id: project.id }),
      });
      replaceChatMessage(result.message);
      await loadProjects();
    });
  }

  async function integrateChatMessage(item, integration) {
    if (!conversationId || !item.id) throw new Error("Save the conversation before integrating this message");
    const result = await requestJson(`/api/conversations/${encodeURIComponent(conversationId)}/messages/${item.id}/integrate`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(integration),
    });
    if (result.state === "completed") {
      replaceChatMessage(result.source_message);
      setMessages((current) => [
        ...current,
        { ...result.message, model: `${result.provider} • ${result.model}` },
      ]);
      await loadConversations();
    }
    return result;
  }

  async function startRecording() {
    setAppError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      cancelRecordingRef.current = false;
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => chunksRef.current.push(event.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        if (cancelRecordingRef.current) return;
        try {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
          const form = new FormData();
          form.append("audio", blob, "recording.webm");
          const data = await requestJson("/api/voice/transcribe", { method: "POST", body: form });
          setMessage(data.transcript);
          await sendMessage(data.transcript);
        } catch (error) {
          showError("Voice transcription failed", error);
        }
      };
      recorder.start();
      setRecording(true);
    } catch (error) {
      showError("Microphone access failed", error);
    }
  }

  function stopRecording(cancel = false) {
    cancelRecordingRef.current = cancel;
    recorderRef.current?.stop();
  }

  function handleKeyDown(event) {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      sendMessage();
    }
  }

  useEffect(() => {
    const initialRefresh = window.setTimeout(() => void bootstrap(), 0);

    // Operator health polling; the public service has no /api/system endpoint.
    const interval = setInterval(
      () => { if (!publicModeRef.current) void loadSystem().catch(() => {}); },
      5000
    );

    return () => {
      window.clearTimeout(initialRefresh);
      clearInterval(interval);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- run once on mount

  const normalizedConversationSearch = conversationSearch.trim().toLowerCase();
  const visibleConversations = conversations
    .filter((conversation) => {
      const matchesView = conversationView === "deleted"
        ? Boolean(conversation.deleted_at)
        : conversationView === "archived"
          ? Boolean(conversation.archived_at) && !conversation.deleted_at
          : !conversation.archived_at && !conversation.deleted_at;
      return matchesView && (
        !normalizedConversationSearch
        || conversation.title.toLowerCase().includes(normalizedConversationSearch)
      );
    })
    .sort((left, right) => {
      if (conversationView === "active" && left.pinned !== right.pinned) {
        return left.pinned ? -1 : 1;
      }
      if (conversationSort === "title") return left.title.localeCompare(right.title);
      if (conversationSort === "created") return right.created_at.localeCompare(left.created_at);
      return right.updated_at.localeCompare(left.updated_at);
    });
  const selectedVisibleConversations = visibleConversations.filter((conversation) => selectedConversationIds.has(conversation.id));

  useEffect(() => {
    const online = () => setNetworkOnline(true);
    const offline = () => setNetworkOnline(false);
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
    };
  }, []);

  function renderNavLink(item) {
    return (
      <a
        key={item.id}
        href={item.path}
        className={activePage === item.id ? "nav-link active" : "nav-link"}
        aria-current={activePage === item.id ? "page" : undefined}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
          event.preventDefault();
          openPage(item.id);
        }}
      >
        <span>{item.label}</span>
        {item.id === "activity" && pendingApprovalCount > 0 && (
          <span className="nav-badge" aria-label={`${pendingApprovalCount} pending approvals`}>{pendingApprovalCount}</span>
        )}
      </a>
    );
  }

  if (routedPage === null || (publicMode && routedPage !== "briefing")) {
    return <Navigate to="/" replace />;
  }

  if (authRequired && !accessToken) {
    return <AccessGate onSubmit={signIn} error={authError} />;
  }

  const chatPanel = (
    <aside className={conversationsOpen ? "conversations open" : "conversations"} aria-label="Conversations">
      <div className="conversations-head">
        <h3>Conversations</h3>
        <button type="button" className="btn small primary" onClick={newConversation}>
          <Icon name="plus" size={14} /><span>New</span>
        </button>
        <button type="button" className="icon-button conversations-close" onClick={() => setConversationsOpen(false)} aria-label="Close conversations"><Icon name="close" /></button>
      </div>
        <div className="conversation-list">

          <div className="conversation-filters">
            <input
              type="search"
              value={conversationSearch}
              onChange={(event) => setConversationSearch(event.target.value)}
              placeholder="Search chats"
              aria-label="Search conversations"
            />
            <select
              value={conversationSort}
              onChange={updateConversationSort}
              aria-label="Sort conversations"
            >
              <option value="recent">Recent</option>
              <option value="created">Created</option>
              <option value="title">Title</option>
            </select>
          </div>

          <div className="conversation-view-tabs" aria-label="Conversation view">
            {[
              ["active", "Active"],
              ["archived", "Archive"],
              ["deleted", "Deleted"],
            ].map(([value, label]) => (
              <button
                key={value}
                className={conversationView === value ? "active" : ""}
                onClick={() => switchConversationView(value)}
                aria-pressed={conversationView === value}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            className={selectMode ? "select-toggle active" : "select-toggle"}
            onClick={() => { setSelectMode((current) => !current); clearConversationSelection(); }}
            aria-pressed={selectMode}
          >
            {selectMode ? "Done selecting" : "Select chats"}
          </button>

          {selectMode && <div className="conversation-toolbar">
            <span>
              {selectedVisibleConversations.length > 0
                ? `${selectedVisibleConversations.length} selected`
                : `${visibleConversations.length} visible`}
            </span>
            <div className="conversation-toolbar-actions">
              <button onClick={selectVisibleConversations} disabled={visibleConversations.length === 0}>
                Select all
              </button>
              <button onClick={clearConversationSelection} disabled={selectedConversationIds.size === 0}>
                Clear
              </button>
              {conversationView === "deleted" ? (
                <>
                  <button
                    onClick={() => void bulkRestoreConversations(selectedVisibleConversations)}
                    disabled={selectedVisibleConversations.length === 0}
                  >
                    Restore selected
                  </button>
                  <button
                    onClick={() => void bulkPurgeConversations(selectedVisibleConversations)}
                    disabled={selectedVisibleConversations.length === 0}
                  >
                    Purge selected
                  </button>
                </>
              ) : conversationView === "archived" ? (
                <>
                  <button
                    onClick={() => void bulkRestoreConversations(selectedVisibleConversations)}
                    disabled={selectedVisibleConversations.length === 0}
                  >
                    Restore selected
                  </button>
                  <button
                    onClick={() => void bulkDeleteConversations(selectedVisibleConversations)}
                    disabled={selectedVisibleConversations.length === 0}
                  >
                    Delete selected
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => void bulkArchiveConversations(selectedVisibleConversations)}
                    disabled={selectedVisibleConversations.length === 0}
                  >
                    Archive selected
                  </button>
                  <button
                    onClick={() => void bulkDeleteConversations(selectedVisibleConversations)}
                    disabled={selectedVisibleConversations.length === 0}
                  >
                    Delete selected
                  </button>
                </>
              )}
            </div>
          </div>}

          {visibleConversations.length === 0 && (
            <p className="empty-sidebar">
              {conversationView === "deleted"
                ? "No recently deleted conversations."
                : conversationView === "archived"
                  ? "No archived conversations."
                  : "No matching conversations."}
            </p>
          )}

          {visibleConversations.map((conversation, index) => (
            <div key={conversation.id} className="conversation-group">
            {conversationSort === "recent" && conversationView === "active"
              && dateGroup(conversation) !== (index > 0 ? dateGroup(visibleConversations[index - 1]) : null) && (
              <p className="conversation-date-label" data-group={dateGroup(conversation)}><span>{dateGroup(conversation)}</span></p>
            )}
            <div
              className={
                conversation.id === conversationId
                  ? selectedConversationIds.has(conversation.id)
                    ? "conversation-row active-conversation selected-conversation"
                    : "conversation-row active-conversation"
                  : selectedConversationIds.has(conversation.id)
                    ? "conversation-row selected-conversation"
                    : "conversation-row"
              }
            >
              {selectMode && <input
                className="conversation-select"
                type="checkbox"
                checked={selectedConversationIds.has(conversation.id)}
                onChange={() => toggleConversationSelection(conversation.id)}
                aria-label={`Select conversation ${conversation.title}`}
              />}

              <button
                className="conversation-item"
                onClick={() => !conversation.deleted_at && loadConversation(conversation.id)}
                title={conversation.title}
                disabled={Boolean(conversation.deleted_at)}
              >
                {conversation.title}
              </button>
              <div className="conversation-actions">
                {conversation.deleted_at ? (
                  <>
                    <button
                      className="conversation-action"
                      onClick={() => void restoreDeletedConversation(conversation)}
                      aria-label={`Restore conversation ${conversation.title}`}
                      title="Restore conversation"
                    ><Icon name="restore" size={15} /></button>
                    <button
                      className="conversation-delete"
                      onClick={() => void purgeConversation(conversation)}
                      aria-label={`Permanently purge conversation ${conversation.title}`}
                      title="Permanently purge"
                    ><Icon name="trash" size={15} /></button>
                  </>
                ) : (
                  <>
                    <button
                      className={conversation.pinned ? "conversation-action pinned" : "conversation-action"}
                      onClick={() => void updateConversation(conversation, { pinned: !conversation.pinned })}
                      aria-label={`${conversation.pinned ? "Unpin" : "Pin"} conversation ${conversation.title}`}
                      title={conversation.pinned ? "Unpin conversation" : "Pin conversation"}
                    ><Icon name="pin" size={15} filled={Boolean(conversation.pinned)} /></button>
                    <button
                      className="conversation-action"
                      onClick={() => renameConversation(conversation)}
                      aria-label={`Rename conversation ${conversation.title}`}
                      title="Rename conversation"
                    ><Icon name="rename" size={15} /></button>
                    <button
                      className="conversation-action"
                      onClick={() => void updateConversation(conversation, { archived: !conversation.archived_at })}
                      aria-label={`${conversation.archived_at ? "Restore" : "Archive"} conversation ${conversation.title}`}
                      title={conversation.archived_at ? "Restore conversation" : "Archive conversation"}
                    ><Icon name={conversation.archived_at ? "restore" : "archive"} size={15} /></button>
                    <button
                      className="conversation-delete"
                      onClick={() => void deleteConversation(conversation)}
                      aria-label={`Delete conversation ${conversation.title}`}
                      title="Move to recently deleted"
                    ><Icon name="trash" size={15} /></button>
                  </>
                )}
              </div>
            </div>
            </div>
          ))}
        </div>
    </aside>
  );

  return (
    <div className={publicMode ? "app public" : "app"}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      {(sidebarOpen || conversationsOpen) && <div className="scrim" onClick={() => { setSidebarOpen(false); setConversationsOpen(false); }} aria-hidden="true" />}
      {!publicMode && (
        <aside className={sidebarOpen ? "rail open" : "rail"}>
          <div className="brand">
            <Logo />
            <div className="brand-name">
              <strong>NEXUS</strong>
              <span>Business operations</span>
            </div>
          </div>
          <nav aria-label="NEXUS sections">
            {NAV_GROUPS.map((group, index) => (
              <div className="nav-group" key={group.label}>
                {index > 0 && <p className="nav-group-label">{group.label}</p>}
                {group.items.map((item) => renderNavLink(item))}
              </div>
            ))}
          </nav>
          <div className="rail-foot">
            <span className="rail-status" role="status">
              <span className={backendOnline ? "state state-ok" : "state state-bad"}><i aria-hidden="true" />{backendOnline ? "Connected" : "Offline"}</span>
            </span>
            <button
              type="button"
              className="icon-button"
              onClick={cycleTheme}
              aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
              title={theme === "light" ? "Dark theme" : "Light theme"}
            >
              <Icon name={theme === "light" ? "moon" : "sun"} size={16} />
            </button>
            {authRequired && <button className="link-button" onClick={signOut}>Sign out</button>}
          </div>
        </aside>
      )}

      <div className="workspace">
        <header className="topbar">
          {!publicMode && <button className="icon-button menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Icon name="menu" /></button>}
          {publicMode && (
            <div className="brand">
              <Logo />
              <div className="brand-name"><strong>NEXUS</strong><span>Free AI chat</span></div>
            </div>
          )}
          <button className="command-search" onClick={() => setPaletteOpen(true)} aria-keyshortcuts="Control+K">
            <Icon name="search" size={16} />
            <span>Go to a page, conversation or action</span><kbd>Ctrl K</kbd>
          </button>
          {!publicMode && (
            <button
              className={pendingApprovalCount ? "btn attention" : "btn"}
              onClick={() => setApprovalsOpen(true)}
              aria-label={`Approvals, ${pendingApprovalCount} waiting`}
            >
              <Icon name="shield" size={16} />
              <span>Approvals</span>
              <span className="count">{pendingApprovalCount}</span>
            </button>
          )}
          {publicMode && (
            <button type="button" className="icon-button" onClick={cycleTheme} aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}>
              <Icon name={theme === "light" ? "moon" : "sun"} size={16} />
            </button>
          )}
          <button className="btn primary" onClick={() => { newConversation(); openPage("command"); }}>
            <Icon name="plus" size={16} /><span>New chat</span>
          </button>
        </header>

        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          commands={[
            { id: "new-chat", group: "Action", label: "New chat", run: () => { newConversation(); openPage("command"); } },
            ...(publicMode ? [] : [{ id: "approvals", group: "Action", label: "Review what needs sign-off", hint: pendingApprovalCount ? `${pendingApprovalCount} waiting` : "", run: () => setApprovalsOpen(true) }]),
            { id: "theme", group: "Action", label: theme === "light" ? "Switch to dark theme" : "Switch to light theme", run: cycleTheme },
            ...(publicMode ? [] : NAV_GROUPS).flatMap((group) => group.items.map((item) => ({
              id: `page-${item.id}`, group: "Page", label: item.label, run: () => openPage(item.id),
            }))),
            ...conversations.filter((item) => !item.deleted_at).slice(0, 50).map((item) => ({
              id: `conversation-${item.id}`, group: "Conversation", label: item.title,
              run: () => { openPage("command"); void loadConversation(item.id); },
            })),
          ]}
        />
        <ApprovalsDrawer
          open={approvalsOpen}
          onClose={() => setApprovalsOpen(false)}
          approvals={pendingApprovals.data?.approvals || []}
          loading={pendingApprovals.isLoading}
          onDecide={decideApproval}
          onOpenActivity={() => openPage("activity")}
        />

        <main className={activePage === "command" ? "main main-chat" : "main"} id="main-content" tabIndex={-1}>
          {!networkOnline && <section className="app-status error" aria-live="polite">This device is offline. NEXUS reconnects on its own when the network returns.</section>}
          {(pageLoading || appError) && (
            <section className={appError ? "app-status error" : "app-status loading"} aria-live="polite">
              <span>{appError || `${pageLoading}…`}</span>
              {appError && <button className="btn small" onClick={() => void refreshAll()}>Retry</button>}
              {appError && <button className="btn small" onClick={() => setAppError("")}>Dismiss</button>}
            </section>
          )}
          {activePage === "briefing" ? (
            <BriefingPage
              approvals={pendingApprovals.data?.approvals || approvals}
              approvalsLoading={pendingApprovals.isLoading}
              audit={audit}
              automations={automations}
              automationHistory={automationHistory}
              spend={spend}
              operations={operations}
              runner={runnerData}
              lastSeen={lastSeen}
              loading={initialLoading}
              onDecide={decideApproval}
              onOpen={openPage}
              onAsk={askFromBriefing}
            />
          ) : activePage === "memory" ? (
          <MemoryPage
            memories={memories}
            form={memoryForm}
            setForm={setMemoryForm}
            onSave={saveMemory}
            onDelete={deleteMemory}
          />
        ) : activePage === "projects" ? (
          <ProjectsPage projects={projects} indexing={indexing} onIndex={indexProject} />
        ) : activePage === "activity" ? (
          <ActivityPage approvals={approvals} audit={audit} onDecide={decideApproval} />
        ) : activePage === "integrations" ? (
          <IntegrationsPage integrations={integrations} onRefreshMcp={refreshMcp} />
        ) : activePage === "connections" ? (
          <ProviderConnectionsPage data={providerConnections} onConnect={connectProvider} onDisconnect={disconnectProvider} />
        ) : activePage === "agents" ? (
          <AgentsPage status={agentStatus} onRun={runSpecialist} onError={showError} />
        ) : activePage === "orchestration" ? (
          <OrchestrationPage
            agents={agentStatus.agents || []}
            plan={orchestrationPlan}
            events={orchestrationEvents}
            models={modelCatalog.models || []}
            selectedModel={selectedModel}
            setSelectedModel={setSelectedModel}
            onPreview={previewOrchestration}
            onRefresh={refreshOrchestration}
            onExecute={executeOrchestration}
            onCancel={cancelOrchestration}
            onOpenActivity={() => openPage("activity")}
            onError={showError}
          />
        ) : activePage === "research" ? (
          <ResearchPage result={research} onSearch={runResearch} onError={showError} />
        ) : activePage === "routing" ? (
          <IntentRoutingPage route={intentRoute} onPreview={previewIntent} onError={showError} />
        ) : activePage === "contacts" ? (
          <ContactsPage data={contactData} onRefresh={loadContacts} onError={showError} />
        ) : activePage === "voice" ? (
          <VoiceSettings playback={voicePlayback} setPlayback={setVoicePlayback} />
        ) : activePage === "automations" ? (
          <AutomationsPage jobs={automations} history={automationHistory} onCreate={createAutomation} onToggle={toggleAutomation} onRun={runAutomation} />
        ) : activePage === "media" ? (
          <MediaPage providers={mediaProviders} jobs={mediaJobs} models={modelCatalog.models || []} onRefresh={loadMedia} onError={showError} />
        ) : activePage === "runner" ? (
          <RunnerPage data={runnerData} pairing={runnerPairing} onPair={pairRunner} onCreateJob={createRunnerJob} onDisable={disableRunner} onRefresh={loadRunner} />
        ) : activePage === "operations" ? (
          <OperationsPage data={operations} system={system} onRefresh={loadOperations} />
        ) : (
            <div className="chat-layout">
              {chatPanel}
              <ChatPage
                messages={messages}
                models={modelCatalog.models || []}
                selectedModel={selectedModel}
                setSelectedModel={setSelectedModel}
                projects={projects}
                message={message}
                setMessage={setMessage}
                onSend={(text) => sendMessage(text)}
                onStop={stopGenerating}
                onKeyDown={handleKeyDown}
                loading={loading}
                recording={recording}
                onRecord={startRecording}
                onStopRecording={() => stopRecording(false)}
                onCancelRecording={() => stopRecording(true)}
                onDelete={deleteChatMessage}
                onPin={pinChatMessage}
                onProject={addChatMessageToProject}
                onIntegrate={integrateChatMessage}
                publicMode={publicMode}
                usage={usage}
                limits={publicLimits}
                onOpenSidebar={() => setConversationsOpen(true)}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
