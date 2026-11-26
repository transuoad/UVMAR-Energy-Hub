import { reportClientError } from "@workspace/api-client-react";

let reports = 0;
export function reportError(kind: "render" | "runtime" | "promise") {
  // Anonymous categories only: never send stacks, messages, form fields or URLs.
  if (reports++ >= 3) return;
  void reportClientError({ kind }).catch(() => { /* Reporting must not break recovery. */ });
}

export function installErrorReporting() {
  window.addEventListener("error", () => reportError("runtime"));
  window.addEventListener("unhandledrejection", () => reportError("promise"));
}
