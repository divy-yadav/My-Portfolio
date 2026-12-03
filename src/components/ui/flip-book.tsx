// Adapted from the MIT-licensed VenusUI flip-book registry component.
// https://venusui.com/r/flip-book.json
import { useState, useSyncExternalStore, type ReactNode } from "react";

const phone = window.matchMedia("(max-width: 680px)");
function observePhone(change: () => void) {
  phone.addEventListener("change", change);
  return () => phone.removeEventListener("change", change);
}

export function FlipBook({ pages, label }: { pages: ReactNode[]; label: string }) {
  const leaves = Math.ceil(pages.length / 2);
  const singlePage = useSyncExternalStore(observePhone, () => phone.matches);
  const [page, setPage] = useState(0);
  const turned = Math.ceil(page / 2);
  const go = (delta: number) => setPage(current => {
    const next = singlePage ? current + delta : 2 * (Math.ceil(current / 2) + delta) - 1;
    return Math.max(0, Math.min(pages.length - 1, next));
  });
  const leftPage = turned > 0 ? 2 * turned - 1 : null;
  const rightPage = turned < leaves ? 2 * turned : null;
  const shift = turned === 0 ? "-25%" : turned === leaves ? "25%" : "0%";
  const status = page === 0 ? "Front cover" : page === pages.length - 1 ? "Back cover" : singlePage ? `Page ${page + 1}` :
    `Pages ${2 * turned}–${2 * turned + 1}`;

  return <div className={singlePage ? "flip-book single-page-book" : "flip-book"}>
    <div className="book-stage" role="group" aria-roledescription="book"
      aria-label={label + ". Use the left and right arrow keys to turn pages."} tabIndex={0}
      onKeyDown={event => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        go(event.key === "ArrowRight" ? 1 : -1);
      }}>
      {singlePage ? <div key={page} className={page === 0 ? "mobile-leaf closed" : "mobile-leaf"}
        onClick={() => go(1)}>{pages[page]}</div> :
      <div className="book-spine" style={{ transform: `translateX(${shift})` }}>
        {Array.from({ length: leaves }, (_, i) => {
          const isTurned = i < turned;
          return <div className="book-leaf" key={i} onClick={() => go(isTurned ? -1 : 1)}
            style={{
              transform: `rotateY(${isTurned ? -180 : 0}deg)`,
              zIndex: isTurned ? i + 1 : leaves - i,
              pointerEvents: i === turned || i === turned - 1 ? "auto" : "none",
            }}>
            <div className="book-face front" inert={rightPage !== 2*i} aria-hidden={rightPage !== 2*i}>{pages[2*i]}</div>
            <div className="book-face back" inert={leftPage !== 2*i+1} aria-hidden={leftPage !== 2*i+1}>{pages[2*i+1]}</div>
          </div>;
        })}
      </div>}
    </div>
    <div className="book-controls">
      {turned > 0 && <button type="button" aria-label="Previous page" onClick={() => go(-1)}>←</button>}
      <button type="button" onClick={() => turned === 0 ? go(1) : setPage(0)}>
        {turned === 0 ? "Click to open" : "Close book"}
      </button>
      {turned > 0 && turned < leaves && <button type="button" aria-label="Next page" onClick={() => go(1)}>→</button>}
    </div>
    <span className="book-status" role="status">{status}</span>
  </div>;
}
