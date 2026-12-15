import { useLayoutEffect, type RefObject } from "react";
import { isPageStacked } from "../../platform/media.ts";
import { UNCOVERED, useAppStore } from "../../state/store.ts";

export function useCoveredView(intro: RefObject<HTMLElement | null>) {
  const setCoveredView = useAppStore((state) => state.setCoveredView);
  useLayoutEffect(() => {
    const element = intro.current;
    if (element === null) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      const header = document.querySelector("header")?.getBoundingClientRect();
      const top = header === undefined ? 0 : header.bottom / window.innerHeight;
      setCoveredView(
        isPageStacked()
          ? { ...UNCOVERED, top, bottom: (window.innerHeight - rect.top) / window.innerHeight }
          : { ...UNCOVERED, top, left: rect.right / window.innerWidth },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      setCoveredView(UNCOVERED);
    };
  }, [intro, setCoveredView]);
}
