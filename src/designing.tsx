import { createRoot } from "react-dom/client";
import { useRef, useState } from "react";
import { FisheyeInfiniteGrid } from "./components/ui/fisheye-infinite-grid";

const captions = [
  ["Air Max", "A monochrome product page pairing the Air Max silhouette with oversized type."],
  ["Dual Sense", "A controller takes centre stage against layered red typography."],
  ["Landing Page Design", "A blue presentation sheet brings several landing-page layouts into one composition."],
  ["City Study", "Cool blue architecture frames a figure walking through a shaft of golden light."],
  ["Flame Study", "Sweeping bands of orange and crimson circle an illustrated figure."],
  ["FoodMiel", "A dark restaurant landing page pairs overhead food photography with warm yellow accents."],
  ["Creasume", "A creator profile shown across desktop and mobile layouts in violet and midnight blue."],
  ["Creator Profile", "A profile card sits beside the headline “Your Influence Structured & Verified.”"],
  ["Black Hole", "A bright accretion disc bends around a dark centre against a black field."],
  ["Get Started", "A split-screen sign-up layout uses a teal panel beside a dark form."],
  ["Contact Us", "A contact form sits over soft pools of blue and violet light."],
  ["Landscape Study", "A circular instrument frames a mountain landscape above a bank of controls."],
] as const;

const originals = import.meta.glob<string>("../assets/img/spiral/*.png", { eager: true, import: "default" });
const previews = import.meta.glob<string>("../assets/img/designing-previews/*.webp", { eager: true, import: "default" });
const works = captions.map(([title, alt], i) => ({
  title, alt,
  image: previews[`../assets/img/designing-previews/${i + 1}.webp`],
  original: originals[`../assets/img/spiral/${i + 1}.png`],
}));

function Archive() {
  const [index, select] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const work = index === null ? null : works[index];
  return <>
    <FisheyeInfiniteGrid items={works} theme="dark" tileWidth={185} tileHeight={211} visibleColumns={6}
      lensStrength={0.32} hoverNudge={24} aria-label="Design archive. Drag or use arrow keys to pan. Tab to choose an artwork."
      onItemOpen={select} />
    {work && <dialog ref={node => {
      dialog.current = node;
      if (node && !node.open) node.showModal();
    }} aria-labelledby="work-title" onClose={() => select(null)}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <article className="detail">
        <button type="button" className="dismiss" aria-label="Close artwork details" onClick={() => dialog.current?.close()}>×</button>
        <img className="original" src={work.original} alt={work.alt} style={{backgroundImage: `url("${work.image}")`}} />
        <div className="caption"><h2 id="work-title">{work.title}</h2><p>{work.alt}</p></div>
      </article>
    </dialog>}
  </>;
}
createRoot(document.getElementById("gallery")!).render(<Archive />);
