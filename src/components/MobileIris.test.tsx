import "../i18n";
import { useEffect, useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { saveConsent, rejectNonEssential } from "@/lib/cookieConsent";

vi.mock("@/hooks/use-after-first-paint", () => ({ useAfterFirstPaint: () => true }));
vi.mock("./ChatBot", () => ({ default: ({ initiallyOpen, openRequest, onOpenChange }: { initiallyOpen: boolean; openRequest: number; onOpenChange: (open: boolean) => void }) => {
  const [open, setOpen] = useState(initiallyOpen);
  useEffect(() => { if (openRequest) setOpen(true); }, [openRequest]);
  useEffect(() => { onOpenChange(open); }, [open, onOpenChange]);
  return open ? <div role="dialog" aria-label="Iris test chat"><button onClick={() => setOpen(false)}>Close test chat</button></div> : null;
} }));
import ClickToChat from "./ClickToChat";

let observers: { callback: IntersectionObserverCallback; targets: Set<Element> }[];
function intersection(target: Element, visible: boolean, bottom = -1) {
  act(() => observers.filter(observer => observer.targets.has(target)).forEach(observer => observer.callback([
    { target, isIntersecting: visible, intersectionRatio: visible ? 1 : 0, boundingClientRect: { bottom } } as IntersectionObserverEntry,
  ], {} as IntersectionObserver)));
}
const launcher = () => screen.getByTestId("iris-launcher");
const anchor = () => document.querySelector(".iris-scroll-anchor")!;
function start(title = true) { render(title ? <div className="home-iris-heading"><ClickToChat /></div> : <ClickToChat />); }

beforeEach(() => {
  observers = [];
  localStorage.clear(); sessionStorage.clear();
  saveConsent(rejectNonEssential());
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", class {
    state: typeof observers[number];
    constructor(callback: IntersectionObserverCallback) { this.state = { callback, targets: new Set() }; observers.push(this.state); }
    observe(target: Element) { this.state.targets.add(target); }
    unobserve(target: Element) { this.state.targets.delete(target); }
    disconnect() { this.state.targets.clear(); }
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("mobile Iris observer handover", () => {
  it("keeps the title circle, follows only above the viewport, and returns without duplication", () => {
    start();
    expect(launcher()).toHaveAttribute("aria-hidden", "false");
    intersection(anchor(), false, 900); // Below the screen is not scrolling past it.
    expect(launcher()).toHaveAttribute("data-following", "false");
    intersection(anchor(), false);
    expect(launcher()).toHaveClass("iris-following");
    expect(launcher()).toHaveAttribute("aria-hidden", "false");
    intersection(anchor(), true, 150);
    expect(launcher()).not.toHaveClass("iris-following");
    expect(screen.getAllByTestId("iris-launcher")).toHaveLength(1);
  });
  it("uses a 300px marker on pages without title Iris", () => {
    start(false);
    const marker = document.querySelector('span[style*="height: 300px"]')!;
    expect(marker).not.toBeNull();
    expect(launcher()).toHaveAttribute("aria-hidden", "true");
    intersection(marker, true, 1);
    expect(launcher()).toHaveAttribute("aria-hidden", "true");
    intersection(marker, false, 0);
    expect(launcher()).toHaveAttribute("aria-hidden", "false");
  });
  it("hides floating Iris until cookie consent is dismissed", () => {
    localStorage.clear(); start(); intersection(anchor(), false);
    expect(launcher()).toHaveAttribute("aria-hidden", "true");
    act(() => saveConsent(rejectNonEssential()));
    expect(launcher()).toHaveAttribute("aria-hidden", "false");
  });
  it("keeps following over the Prices & Routes list, hiding only for the booking form", () => {
    const section = document.createElement("section"); section.id = "calculator";
    const form = document.createElement("form"); form.name = "booking"; section.appendChild(form); document.body.appendChild(section);
    start(); intersection(anchor(), false);
    expect(observers.some(observer => observer.targets.has(section))).toBe(false);
    intersection(form, true);
    expect(launcher()).toHaveAttribute("aria-hidden", "true");
    intersection(form, false); // The form has scrolled away; the price list is still on screen.
    expect(launcher()).toHaveAttribute("aria-hidden", "false");
    section.remove();
  });
  it("hides for a separate booking form", () => {
    const form = document.createElement("form"); form.name = "booking"; document.body.appendChild(form);
    start(); intersection(anchor(), false); intersection(form, true);
    expect(launcher()).toHaveAttribute("aria-hidden", "true");
    intersection(form, false);
    expect(launcher()).toHaveAttribute("aria-hidden", "false"); form.remove();
  });
  it("hides when the mobile keyboard reduces the visual viewport", () => {
    const viewport = new EventTarget() as EventTarget & { height: number; scale: number };
    viewport.height = window.innerHeight; viewport.scale = 1;
    vi.stubGlobal("visualViewport", viewport);
    start(); intersection(anchor(), false);
    act(() => { viewport.height -= 200; viewport.dispatchEvent(new Event("resize")); });
    expect(launcher()).toHaveAttribute("aria-hidden", "true");
    act(() => { viewport.height = window.innerHeight; viewport.dispatchEvent(new Event("resize")); });
    expect(launcher()).toHaveAttribute("aria-hidden", "false");
  });
  it("also hides when the keyboard shrinks the layout and visual viewport together", () => {
    const viewport = new EventTarget() as EventTarget & { height: number; scale: number };
    const height = window.innerHeight;
    viewport.height = height; viewport.scale = 1;
    vi.stubGlobal("visualViewport", viewport);
    start(); intersection(anchor(), false);
    act(() => { vi.stubGlobal("innerHeight", height - 240); viewport.height = height - 240; viewport.dispatchEvent(new Event("resize")); });
    expect(launcher()).toHaveAttribute("aria-hidden", "true");
    act(() => { vi.stubGlobal("innerHeight", height); viewport.height = height; viewport.dispatchEvent(new Event("resize")); });
    expect(launcher()).toHaveAttribute("aria-hidden", "false");
  });
  it("never opens on scroll, hides while chatting and reopens the same chat on tap", async () => {
    start(); intersection(anchor(), false);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Close Iris introduction", hidden: true })).toHaveAttribute("tabindex", "-1");
    fireEvent.click(launcher());
    expect(await screen.findByRole("dialog", { name: "Iris test chat" })).toBeVisible();
    expect(launcher()).toHaveAttribute("aria-hidden", "true");
    fireEvent.click(screen.getByRole("button", { name: "Close test chat" }));
    expect(launcher()).toHaveAttribute("aria-hidden", "false");
    fireEvent.click(launcher());
    expect(await screen.findByRole("dialog", { name: "Iris test chat" })).toBeVisible();
  });
});