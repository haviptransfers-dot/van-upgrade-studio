import "../i18n";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { loadChat } = vi.hoisted(() => ({ loadChat: vi.fn() }));
vi.mock("./ChatBot", () => {
  loadChat();
  return { default: ({ initiallyOpen }: { initiallyOpen: boolean }) => <div role="dialog" aria-label="Chat">{initiallyOpen ? "Open" : "Closed"}</div> };
});
import ClickToChat from "./ClickToChat";
import { CONSENT_EVENT, saveConsent, acceptAll } from "@/lib/cookieConsent";

describe("delayed click-only chat and Iris teaser", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    loadChat.mockClear();
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });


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
    render(<ClickToChat />);
    act(() => vi.advanceTimersByTime(7000));
    expect(screen.getByRole("button", { name: "Close Iris introduction", hidden: true })).toHaveAttribute("tabindex", "-1");
    expect(window.sessionStorage.getItem("irisTeaser")).toBeNull();
    expect(loadChat).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Chat with us" }));
    vi.useRealTimers();
    expect(await screen.findByRole("dialog", { name: "Chat" })).toHaveTextContent("Open");
  });

});
