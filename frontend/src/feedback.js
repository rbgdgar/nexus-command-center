import { createContext, useContext } from "react";

// confirm({ title, message, confirmLabel, danger }) -> Promise<boolean>
// prompt({ title, label, defaultValue, maxLength }) -> Promise<string | null>
// toast(message, { tone, action: { label, onClick } })
export const FeedbackContext = createContext(null);

export function useFeedback() {
  const value = useContext(FeedbackContext);
  if (!value) throw new Error("useFeedback must be used inside FeedbackProvider");
  return value;
}
