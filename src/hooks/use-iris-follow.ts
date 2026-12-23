import { useEffect, useState, type RefObject } from "react";

// Observe a stationary anchor, never the launcher that changes to fixed position.
export function useIrisFollow(mobile: boolean, ready: boolean, anchor: RefObject<HTMLSpanElement>) {
  const [following, setFollowing] = useState(false);
  const [byTitle, setByTitle] = useState(false);
  useEffect(() => {
    if (!mobile || !ready || !anchor.current) return;
    const title = anchor.current.closest(".home-iris-heading");
    setByTitle(Boolean(title));
    let marker: HTMLSpanElement | undefined;
    const target = title ? anchor.current : (marker = document.createElement("span"));
    if (marker) {
      marker.setAttribute("aria-hidden", "true");
      marker.style.cssText = "position:absolute;top:0;left:0;width:1px;height:300px;pointer-events:none;visibility:hidden";
      document.body.appendChild(marker);
    }
    const observer = new IntersectionObserver(entries => {
      const entry = entries[0];
      setFollowing(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(target);
    return () => { observer.disconnect(); marker?.remove(); };
  }, [mobile, ready, anchor]);
  return { following, byTitle };
}