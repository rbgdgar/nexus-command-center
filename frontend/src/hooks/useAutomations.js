import { useState } from "react";
import { requestJson } from "../api/client.js";

// Automations: scheduled jobs and their run history.
// State and functions moved out of App() unchanged; App() reads them back by name.
export function useAutomations({ runPageLoad, loadSafety }) {
  const [automations, setAutomations] = useState([]);
  const [automationHistory, setAutomationHistory] = useState([]);

  async function loadAutomations() {
    const [jobsData, historyData] = await Promise.all([
      requestJson("/api/automations"),
      requestJson("/api/automations/history"),
    ]);
    setAutomations(jobsData.jobs || []);
    setAutomationHistory(historyData.history || []);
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

  return {
    automations, setAutomations, automationHistory, setAutomationHistory,
    loadAutomations, createAutomation, toggleAutomation, runAutomation,
  };
}
