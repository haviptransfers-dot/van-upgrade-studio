import "../i18n";
import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { loadChat } = vi.hoisted(() => ({ loadChat: vi.fn() }));
vi.mock("./ChatBot", () => {
  loadChat();
  return { default: ({ initiallyOpen }: { initiallyOpen: boolean }) => {
    const [open, setOpen] = useState(initiallyOpen);
    return open ? <div role="dialog" aria-label="Chat">Open<button onClick={() => setOpen(false)}>Close chat</button></div> : <button onClick={() => setOpen(true)}>Reopen chat</button>;
  } };
});
import ClickToChat from "./ClickToChat";
import { CONSENT_EVENT, saveConsent, acceptAll } from "@/lib/cookieConsent";

describe("delayed click-only chat and Iris teaser", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    loadChat.mockClear();
    window.history.replaceState({}, "", "/");
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); window.history.replaceState({}, "", "/"); });


  it("stays hidden during the initial three-second delay without requiring consent", () => {
    vi.useFakeTimers();
    render(<ClickToChat />);
    expect(screen.queryByRole("button", { name: "Chat with us" })).toBeNull();
    act(() => vi.advanceTimersByTime(2999));
    expect(screen.queryByRole("button", { name: "Chat with us" })).toBeNull();
    expect(loadChat).not.toHaveBeenCalled();
  });

  it("appears without a cookie choice, then imports chat only on click and opens the panel", async () => {
    vi.useFakeTimers();
    render(<ClickToChat />);
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByRole("button", { name: "Chat with us" })).toBeVisible();
    expect(loadChat).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Chat with us" }));
    vi.useRealTimers();
    expect(await screen.findByRole("dialog", { name: "Chat" })).toHaveTextContent("Open");
    expect(loadChat).toHaveBeenCalledTimes(1);
  });

  it("keeps desktop launchers, teaser and activated chat outside the hero stacking context", async () => {
    vi.useFakeTimers();
    render(<div className="home-iris-heading"><ClickToChat /></div>);
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByTestId("iris-launcher").parentElement).toBe(document.body);
    expect(document.querySelector(".iris-teaser")?.parentElement).toBe(document.body);
    fireEvent.click(screen.getByRole("button", { name: "Chat with us" }));
    vi.useRealTimers();
    expect(await screen.findByRole("dialog", { name: "Chat" })).toBeVisible();
    expect(document.querySelector(".iris-chat-host")?.parentElement).toBe(document.body);
  });
  it("waits four seconds, hides behind the cookie banner, and shows once per session", () => {
    vi.useFakeTimers();
    render(<ClickToChat />);
    act(() => vi.advanceTimersByTime(3000));
    act(() => vi.advanceTimersByTime(4000));
    const close = screen.getByRole("button", { name: "Close Iris introduction", hidden: true });
    expect(close).toHaveAttribute("tabindex", "-1");
    expect(window.sessionStorage.getItem("irisTeaser")).toBeNull();
    act(() => {
      saveConsent(acceptAll());
      window.dispatchEvent(new Event(CONSENT_EVENT));
      vi.advanceTimersByTime(1);
    });
    expect(close).toHaveAttribute("tabindex", "0");
    expect(window.sessionStorage.getItem("irisTeaser")).toBe("1");
    fireEvent.click(close);
    expect(close).toHaveAttribute("tabindex", "-1");
    act(() => vi.advanceTimersByTime(12000));
    expect(window.sessionStorage.getItem("irisTeaser")).toBe("1");
  });
  it("never automatically shows the introduction on mobile, but opens Iris on tap", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
    saveConsent(acceptAll());
    render(<div className="home-iris-heading"><ClickToChat /></div>);
    act(() => vi.advanceTimersByTime(7000));
    expect(screen.getByRole("button", { name: "Close Iris introduction", hidden: true })).toHaveAttribute("tabindex", "-1");
    expect(window.sessionStorage.getItem("irisTeaser")).toBeNull();
    expect(loadChat).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Chat with us" }));
    vi.useRealTimers();
    expect(await screen.findByRole("dialog", { name: "Chat" })).toHaveTextContent("Open");
  });

  describe.each([false])("homepage URL trigger (mobile=%s)", (mobile) => {
    it.each(["/", "/el/", "/de/", "/es/", "/fr/", "/it/", "/he/", "/ar/"])("opens once on load at %s and stays closed after dismissal", async (path) => {
      vi.stubGlobal("matchMedia", () => ({ matches: mobile, addEventListener() {}, removeEventListener() {} }));
      vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
      window.history.replaceState({}, "", `${path}?chat=iris`);
      const { rerender } = render(<ClickToChat />);
      expect(await screen.findByRole("dialog", { name: "Chat" })).toHaveTextContent("Open");
      fireEvent.click(screen.getByRole("button", { name: /^Close chat$/ }));
      act(() => {
        saveConsent(acceptAll());
        window.dispatchEvent(new Event(CONSENT_EVENT));
        window.dispatchEvent(new Event("scroll"));
      });
      rerender(<ClickToChat />);
      expect(screen.queryByRole("dialog", { name: "Chat" })).toBeNull();
      expect(screen.getByRole("button", { name: "Reopen chat" })).toBeVisible();
    });
  });

  it.each(["/", "/el/", "/de/", "/es/", "/fr/", "/it/", "/he/", "/ar/"])("mobile opens only on tap, even with a chat URL at %s", path => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
    window.history.replaceState({}, "", `${path}?chat=iris`);
    render(<div className="home-iris-heading"><ClickToChat /></div>);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("iris-launcher")).toHaveAttribute("aria-hidden", "false");
  });

  it.each(["/?chat=other", "/?other=iris", "/rafina-port-transfer/?chat=iris", "/el/lavrio-port-transfer/?chat=iris"])("does not auto-open for %s", (url) => {
    vi.useFakeTimers();
    window.history.replaceState({}, "", url);
    render(<ClickToChat />);
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByRole("dialog", { name: "Chat" })).toBeNull();
    expect(screen.getByRole("button", { name: "Chat with us" })).toBeVisible();
  });

});
