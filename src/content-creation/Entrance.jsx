import { useCallback, useEffect, useRef, useState } from "react";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";
import { entranceAssets } from "./reels";

export function useEntrance() {
  const reduce = useReducedMotion();
  const formation = useMotionValue(reduce ? 1 : 0);
  const expansion = useMotionValue(reduce ? 1 : 0);
  const [done, setDone] = useState(Boolean(reduce));
  const [dealt, setDealt] = useState(false);
  const loaded = useRef(new Set());
  const [count, setCount] = useState(0);
  const animations = useRef([]);
  const skip = useCallback(() => {
    animations.current.forEach(a => a.stop());
    formation.set(1); expansion.set(1); setDone(true);
  }, [formation, expansion]);
  const report = useCallback((url, success = true) => {
    if (!entranceAssets.has(url) || loaded.current.has(url)) return;
    if (!success) { skip(); return; }
    loaded.current.add(url);
    setCount(loaded.current.size);
  }, [skip]);
  useEffect(() => {
    if (reduce) { skip(); return; }
    const deal = animate(formation, 1, { duration: 2.6, ease: "linear", onComplete: () => setDealt(true) });
    animations.current.push(deal);
    return () => deal.stop();
  }, [reduce, formation, skip]);
  useEffect(() => {
    if (!dealt || done || count !== entranceAssets.size) return;
    const reveal = animate(expansion, 1, {
      duration: 1.9, ease: [0.5, 0, 0.15, 1], onComplete: () => setDone(true),
    });
    animations.current.push(reveal);
    return () => reveal.stop();
  }, [dealt, done, count, expansion]);
  useEffect(() => {
    if (done) return;
    const escape = e => { if (e.key === "Escape" || e.key === "Tab") skip(); };
    const lock = e => { if (!e.ctrlKey && e.cancelable) e.preventDefault(); };
    window.addEventListener("keydown", escape, true);
    window.addEventListener("wheel", lock, { passive: false });
    window.addEventListener("touchmove", lock, { passive: false });
    return () => {
      window.removeEventListener("keydown", escape, true);
      window.removeEventListener("wheel", lock);
      window.removeEventListener("touchmove", lock);
    };
  }, [done, skip]);
  return { formation, expansion, done, report, skip, percent: Math.round(100 * count / entranceAssets.size) };
}

export function Loader({ percent, formation, skip }) {
  const label = useRef(null);
  useEffect(() => {
    const text = "Loading Reels";
    return formation.on("change", p => {
      const frame = Math.floor(p * 24);
      const symbols = "L0AD1NGRE35";
      label.current.textContent = Array.from(text, (c, i) =>
        c === " " || i < (frame - 2) ? c : symbols[(i + frame) % symbols.length]).join("");
    });
  }, [formation]);
  return <aside className="reel-loader" aria-label="Loading reels">
    <button type="button" onClick={skip}>Skip intro ↗</button>
    <div className="reel-count" aria-hidden="true">
      <small ref={label}>Loading Reels</small>
      <div className="digits">{String(percent).padStart(3, "0").split("").map((d, i) =>
        <span key={i}><b style={{ transform: "translateY(-" + Number(d) * 10 + "%)" }}>
          {Array.from({ length: 10 }, (_, n) => <i key={n}>{n}</i>)}
        </b></span>)}</div>
    </div>
    <span className="sr" role="progressbar" aria-label="Reel media loaded" aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent}/>
  </aside>;
}
