import { useState } from "react";
import { requestJson } from "../api/client.js";

// Long-term memories and the form that adds one.
// State and functions moved out of App() unchanged; App() reads them back by name.
export function useMemories({ runPageLoad, confirm }) {
  const [memories, setMemories] = useState([]);
  const [memoryForm, setMemoryForm] = useState({
    category: "fact", key: "", content: "", importance: 5,
  });

  async function loadMemories() {
    const data = await requestJson("/api/memories");
    setMemories(data.memories || []);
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

  return {
    memories, setMemories, memoryForm, setMemoryForm,
    loadMemories, saveMemory, deleteMemory,
  };
}
