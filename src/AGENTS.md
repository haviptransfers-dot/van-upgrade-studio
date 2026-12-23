- Strip U+0000 from every prerendered page body in static-entry.tsx; React 18's streaming encoder can insert them between multibyte Greek/Hebrew/Arabic characters, and they are never real content.

- Observe a stationary mobile Iris anchor for scroll handover; reuse the existing chat instance and add non-Index launchers only below 768px to preserve desktop and click-only loading.
