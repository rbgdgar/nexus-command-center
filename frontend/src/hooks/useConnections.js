import { useState } from "react";
import { requestJson } from "../api/client.js";

// Provider connections and integrations (GitHub, MCP servers).
// State and functions moved out of App() unchanged; App() reads them back by name.
export function useConnections({ runPageLoad, confirm, loadModels, loadMedia, loadOperations }) {
  const [integrations, setIntegrations] = useState({ mcp: [], github: {} });
  const [providerConnections, setProviderConnections] = useState({ providers: [], persistent_available: false, write_enabled: false });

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

  return {
    integrations, setIntegrations, providerConnections, setProviderConnections,
    loadIntegrations, loadProviderConnections, connectProvider, disconnectProvider,
    refreshMcp,
  };
}
