import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import Contact from "../src/pages/Contact";
import ErrorBoundary from "../src/components/ErrorBoundary";
import { getContactChallenge, submitContact, reportClientError } from "@workspace/api-client-react";

vi.mock("@workspace/api-client-react", () => ({
  getContactChallenge: vi.fn(),
  submitContact: vi.fn(),
  reportClientError: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, initial: _i, whileInView: _w, viewport: _v, transition: _t, animate: _a, ...props }: any) => <div {...props}>{children}</div>,
  },
}));
// These tests exercise delivery state and retained user inputs, not the separate
// purpose-option/selector-reset regression task.
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: any) => <select value={value} onChange={(event) => onValueChange(event.target.value)}>{children}</select>,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value }: { value: string }) => <option value={value}>{value}</option>,
  SelectTrigger: () => null,
  SelectValue: () => null,
}));

afterEach(cleanup);
beforeEach(() => {
  vi.mocked(getContactChallenge).mockReset().mockResolvedValue({ question: "What is 2 plus 3?", token: "test-token" });
  vi.mocked(submitContact).mockReset();
});

async function fillForm(container: HTMLElement) {
  await screen.findByText("Verification: What is 2 plus 3?");
  fireEvent.change(screen.getByLabelText("Full Name"), { target: { value: "Test Visitor" } });
  fireEvent.change(screen.getByLabelText("Email Address"), { target: { value: "visitor@example.com" } });
  fireEvent.change(screen.getByLabelText("Contact Number"), { target: { value: "+91 90000 00000" } });
  fireEvent.change(container.querySelector("textarea")!, { target: { value: "Please arrange a rooftop consultation." } });
  const selects = container.querySelectorAll("select");
  fireEvent.change(selects[0], { target: { value: "quote" } });
  fireEvent.change(selects[1], { target: { value: "rooftop" } });
  fireEvent.change(screen.getByLabelText(/Verification:/), { target: { value: "5" } });
}

describe("enquiry delivery feedback", () => {
  it("reports success only after API acceptance and sends the verification payload", async () => {
    vi.mocked(submitContact).mockResolvedValue({ status: "accepted" });
    const { container } = render(<Contact />);
    await fillForm(container);
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("accepted by our mail service"));
    expect(submitContact).toHaveBeenCalledWith(expect.objectContaining({
      name: "Test Visitor", website: "", challengeToken: "test-token", challengeAnswer: "5",
    }));
    expect((screen.getByLabelText("Full Name") as HTMLInputElement).value).toBe("");
  });
  it("keeps the enquiry and gives direct email instructions if sending fails", async () => {
    vi.mocked(submitContact).mockRejectedValue(new Error("Unavailable"));
    const { container } = render(<Contact />);
    await fillForm(container);
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("not sent"));
    expect((screen.getByLabelText("Full Name") as HTMLInputElement).value).toBe("Test Visitor");
    expect(getContactChallenge).toHaveBeenCalledTimes(2);
  });
  it("does not submit when verification is unavailable", async () => {
    vi.mocked(getContactChallenge).mockRejectedValue(new Error("Offline"));
    render(<Contact />);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Verification is unavailable"));
    expect((screen.getByRole("button", { name: "Submit Inquiry" }) as HTMLButtonElement).disabled).toBe(true);
    expect(submitContact).not.toHaveBeenCalled();
  });
});

it("recovers from render failures without exposing error details", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  function Broken(): ReactNode { throw new Error("Internal diagnostic"); }
  render(<ErrorBoundary><Broken /></ErrorBoundary>);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("could not be displayed");
  expect(screen.queryByText("Internal diagnostic")).toBeNull();
  expect(reportClientError).toHaveBeenCalledWith({ kind: "render" });
});
