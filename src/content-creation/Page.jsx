import { createRoot } from "react-dom/client";
import { useLayoutEffect, useRef } from "react";
import { Loader, useEntrance } from "./Entrance";
import { ReelWall } from "./ReelWall";
import { sky } from "./reels";

const stats = [
  { label: "Views", value: 270, suffix: "K+" },
  { label: "Followers", value: 288, suffix: "" },
  { label: "Reach", value: 11, suffix: "K+" },
];

function CreatorPage() {
  const entrance = useEntrance();
  const page = useRef(null), brandSlot = useRef(null);
  const counters = useRef([]);
  useLayoutEffect(() => {
    const node = page.current;
    const placeBrand = () => {
      const slot = brandSlot.current.getBoundingClientRect();
      const main = node.getBoundingClientRect();
      const x = main.left + node.clientWidth * 40 / 1440 - slot.left;
      node.style.setProperty("--brand-x", x + "px");
    };
    placeBrand();
    const resize = new ResizeObserver(placeBrand);
    resize.observe(node); resize.observe(brandSlot.current);
    const display = () => {
      const e = entrance.expansion.get();
      const skyIn = Math.max(0, Math.min(1, (entrance.formation.get() - .65) / .35));
      node.style.setProperty("--sky-wash", skyIn * (1 - e));
      node.style.setProperty("--opening", e);
      node.style.setProperty("--chrome", Math.min(1, e * 1.7));
      stats.forEach(({ value, suffix }, i) => {
        const start = i * .08;
        const progress = Math.max(0, (e - start) / (1 - start));
        const text = Math.floor(value * progress) + suffix;
        if (counters.current[i].textContent !== text) counters.current[i].textContent = text;
      });
    };
    display();
    const stopFormation = entrance.formation.on("change", display);
    const stopExpansion = entrance.expansion.on("change", display);
    return () => { resize.disconnect(); stopFormation(); stopExpansion(); };
  }, [entrance.formation, entrance.expansion]);
  return <main className="creator-page" data-ready={entrance.done} ref={page}>
    {!entrance.done && <img className="sky-wash" src={sky} alt="" aria-hidden="true"/>}
    <header className="creator-header">
      <a className="creator-back" href="./index.html#selected-work">Back to selected work ←</a>
      <span className="discipline">Lifestyle/Philosophy</span>
      <span className="brand-slot" ref={brandSlot}><span className="creator-brand">Becoming Divy</span></span>
    </header>
    <ReelWall {...entrance} pageRef={page}/>
    <div className="creator-bottom">
      <h1>Content Creation.</h1>
      <dl className="creator-stats" title="Portfolio snapshot · December 2026">
        {stats.map(({ label, value, suffix }, i) =>
          <div key={label} style={{ "--order": i }}>
            <dt>{label}</dt>
            <dd>
              <span className="stat-total">{value}{suffix}</span>
              <span aria-hidden="true" ref={el => { counters.current[i] = el; }} />
            </dd>
          </div>)}
      </dl>
      <small className="stats-date">Portfolio snapshot · Dec 2026</small>
    </div>
    {!entrance.done && <Loader percent={entrance.percent} formation={entrance.formation} skip={entrance.skip}/>}
  </main>;
}
createRoot(document.getElementById("creator")).render(<CreatorPage/>);
