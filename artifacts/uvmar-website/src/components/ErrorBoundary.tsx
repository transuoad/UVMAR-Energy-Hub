import { Component, type ReactNode } from "react";
import { reportError } from "@/lib/error-reporting";

export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { reportError("render"); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-6 px-6 text-center" role="alert">
        <h1 className="text-3xl font-bold">This page could not be displayed</h1>
        <p>Please reload the page. You can also contact us at <a className="underline" href="mailto:info@uvmar.in">info@uvmar.in</a>.</p>
        <button className="border px-6 py-3" onClick={() => window.location.reload()}>Reload page</button>
        <a className="underline" href={import.meta.env.BASE_URL}>Return to home</a>
      </main>
    );
  }
}
