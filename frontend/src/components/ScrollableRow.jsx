import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

export function ScrollableRow({ children, className }) {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  function updateScrollState() {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }

  useEffect(() => {
    updateScrollState();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateScrollState);
    window.addEventListener("resize", updateScrollState);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [children]);

  function scrollByAmount(dir) {
    scrollRef.current?.scrollBy({ left: dir * 180, behavior: "smooth" });
  }

  return (
    <div className="scroll-row-wrap">
      {canScrollLeft && (
        <>
          <div className="scroll-row-fade scroll-row-fade--left" />
          <button
            type="button"
            className="scroll-row-btn scroll-row-btn--left"
            onClick={() => scrollByAmount(-1)}
            aria-label="Scroll left"
          >
            <Icon name="chevronLeft" size={14} />
          </button>
        </>
      )}

      <div className={`scroll-row ${className || ""}`} ref={scrollRef}>
        {children}
      </div>

      {canScrollRight && (
        <>
          <div className="scroll-row-fade scroll-row-fade--right" />
          <button
            type="button"
            className="scroll-row-btn scroll-row-btn--right"
            onClick={() => scrollByAmount(1)}
            aria-label="Scroll right"
          >
            <Icon name="chevronRight" size={14} />
          </button>
        </>
      )}
    </div>
  );
}
