import { useState } from "react";
import { requestJson } from "../api/client.js";

// Local runner: paired machines, pairing credentials, and queued jobs.
// State and functions moved out of App() unchanged; App() reads them back by name.
export function useRunner({ runPageLoad, confirm, loadSafety }) {
  const [runnerData, setRunnerData] = useState({ nodes: [], jobs: [], tools: [] });
  const [runnerPairing, setRunnerPairing] = useState(null);

  async function loadRunner() {
    setRunnerData(await requestJson("/api/runner"));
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

  return {
    runnerData, setRunnerData, runnerPairing, setRunnerPairing,
    loadRunner, pairRunner, createRunnerJob, disableRunner,
  };
}
