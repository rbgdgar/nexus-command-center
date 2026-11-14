import { useState } from "react";
import { requestJson } from "../api/client.js";

// Conversation list: loading, filtering, selection, and single or bulk changes.
// State and functions moved out of App() unchanged; App() reads them back by name.
export function useConversations({ runPageLoad, confirm, prompt, toast, conversationId, newConversation }) {
  const [conversations, setConversations] = useState([]);
  const [selectedConversationIds, setSelectedConversationIds] = useState(() => new Set());
  const [conversationSearch, setConversationSearch] = useState("");
  const [conversationView, setConversationView] = useState("active");
  const [conversationSort, setConversationSort] = useState(() => {
    const stored = window.localStorage.getItem("nexus_conversation_sort");
    return ["recent", "created", "title"].includes(stored) ? stored : "recent";
  });
  const [selectMode, setSelectMode] = useState(false);

  async function loadConversations() {
    const data = await requestJson("/api/conversations?include_archived=true&include_deleted=true");
    setConversations(data.conversations || []);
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

  return {
    conversations, setConversations, selectedConversationIds, setSelectedConversationIds,
    conversationSearch, setConversationSearch, conversationView, setConversationView,
    conversationSort, setConversationSort, selectMode, setSelectMode,
    loadConversations, clearConversationSelection, toggleConversationSelection, selectVisibleConversations,
    switchConversationView, deleteConversation, restoreDeletedConversation, purgeConversation,
    updateConversationSort, updateConversation, patchConversationWithoutLoading, restoreConversationWithoutLoading,
    trashConversationWithoutLoading, purgeConversationWithoutLoading, bulkConversationAction, bulkArchiveConversations,
    bulkRestoreConversations, bulkDeleteConversations, bulkPurgeConversations, renameConversation,
    visibleConversations, selectedVisibleConversations,
  };
}
