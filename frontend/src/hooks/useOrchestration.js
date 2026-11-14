import { useState } from "react";
import { requestJson, streamJsonEvents } from "../api/client.js";

// Orchestration plans: preview, refresh, execute with a live event stream, and cancel.
// State and functions moved out of App() unchanged; App() reads them back by name.
export function useOrchestration({ selectedModel }) {
  const [orchestrationPlan, setOrchestrationPlan] = useState(null);
  const [orchestrationEvents, setOrchestrationEvents] = useState([]);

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

  return {
    orchestrationPlan, setOrchestrationPlan, orchestrationEvents, setOrchestrationEvents,
    previewOrchestration, refreshOrchestration, executeOrchestration, cancelOrchestration,
  };
}
