import { act, renderHook, cleanup } from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { useMobileFloatingState } from "./use-mobile-floating-state";
import { saveConsent, rejectNonEssential } from "@/lib/cookieConsent";

let intersect: IntersectionObserverCallback;
let viewportHeight = 780;
const viewport = new EventTarget();
describe("mobile floating control rules", () => {
  beforeEach(() => {
    window.localStorage.clear();
    viewportHeight = 780;
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback: IntersectionObserverCallback) { intersect = callback; }
      observe() {} unobserve() {} disconnect() {}
    });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 780 });
    Object.defineProperty(viewport, "height", { configurable: true, get: () => viewportHeight });
    Object.defineProperty(viewport, "scale", { configurable: true, value: 1 });
    Object.defineProperty(window, "visualViewport", { configurable: true, value: viewport });
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
  it("collapses for cookies and expands after a cookie choice", () => {
    const { result } = renderHook(useMobileFloatingState);
    expect(result.current.compact).toBe(true);
    act(() => saveConsent(rejectNonEssential()));
    expect(result.current.compact).toBe(false);
  });
  it("collapses while booking is visible and expands out of view", () => {
    saveConsent(rejectNonEssential());
    const { result } = renderHook(useMobileFloatingState);
    const target = document.createElement("section");
    const entry = { target, boundingClientRect: target.getBoundingClientRect(), intersectionRect: target.getBoundingClientRect(), rootBounds: null, intersectionRatio: 1, time: 0 };
    act(() => intersect([{ ...entry, isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(result.current.compact).toBe(true);
    act(() => intersect([{ ...entry, isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(result.current.compact).toBe(false);
  });
  it("collapses for a keyboard-sized viewport reduction and expands when closed", () => {
    saveConsent(rejectNonEssential());
    const { result } = renderHook(useMobileFloatingState);
    act(() => { viewportHeight = 440; viewport.dispatchEvent(new Event("resize")); });
    expect(result.current.compact).toBe(true);
    act(() => { viewportHeight = 780; viewport.dispatchEvent(new Event("resize")); });
    expect(result.current.compact).toBe(false);
  });
  it("does not collapse desktop controls even without cookie consent", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    const { result } = renderHook(useMobileFloatingState);
    expect(result.current.compact).toBe(false);
  });
});
