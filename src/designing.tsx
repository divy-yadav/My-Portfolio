import { createRoot } from "react-dom/client";
import { useRef, useState } from "react";
import { FisheyeInfiniteGrid } from "./components/ui/fisheye-infinite-grid";
const originals = import.meta.glob<string>("../designing section/*.{png,jpg,jpeg}", {
  eager: true, import: "default", query: "?url",
});

const works = [
  ["Nike Air Max.png","Air Max 90","Oversized lettering gives the shoe a sense of scale. Keeping the palette monochrome brings out the texture of the upper."],
  ["FOUNDING 1.jpeg","Become a Founding Creator","A creator in sunglasses is surrounded by hands holding phones and cameras."],
  ["Tanjiro Water Breathing.jpg","The Water Arc","Blue water curls around Tanjiro’s sword against a crimson background."],
  ["oxford static 26.png","The Best Thinkers","Three students sit at a panel beneath a question about thinking alike."],
  ["6.png","Meet, Eat & Enjoy","A dark restaurant homepage pairs overhead food photography with yellow accents."],
  ["Curious Mind Red Collage Portrait.png","A Curious Mind","Crimson shapes cut across a monochrome portrait of a man in a suit."],
  ["1.png","A New Profession","Binoculars with blue star-shaped reflections sit beneath the announcement of a new profession."],
  ["9.png","Black Hole","A luminous accretion disc bends around a dark centre."],
  ["Blue Bold Modern Fashion Coming Soon Poster (1).png","Gandhi","A sepia portrait rises above a crowd in a warm-toned commemorative poster."],
  ["7.png","Verified, Structured, Discoverable","A violet creator-profile interface appears across a phone and desktop layout."],
  ["Tanjiro Sun Breathing.png","Ring of Fire","A swordsman turns inside concentric sweeps of orange and crimson flame."],
  ["NO4.png","More Than a Creator","A vintage television frames a creator beneath blue display lettering."],
  ["oxford static 27.png","When Perspectives Collide","A cluster of photographs illustrates a school poster about learning from different perspectives."],
  ["Dual Sense.png","Dual Sense","A red and black controller floats above repeated lettering on a product page."],
  ["Book Cover.jpg","Unheard but Felt","A lone figure sits on a ledge against concentric rings of yellow and grey."],
  ["3.png","Building Credibility","A hand holds stacked blocks with Infrastructure picked out in blue."],
  ["Epic Dussehra Archer Poster.png","The Dussehra Archer","An archer’s silhouette stands against a golden sky beneath a festive greeting."],
  ["FOUNDING 2.png","Creasume in Print","Large blue Creasume lettering anchors a magazine-style portrait cover."],
  ["Cyberpunk.png","City of Light","A figure walks through a shaft of golden light between blue buildings."],
  ["Mist Breathing.png","Blade in the Mist","A swordsman with teal-tipped hair looks back beneath a diagonal blade."],
  ["8.png","Influence, Structured","A violet profile card accompanies a headline about verifying a creator’s influence."],
  ["oxford static 28.png","A Young Mind","Four students in conversation illustrate a white and blue poster about new perspectives."],
  ["Creator_ Cinematic Studio Poster.png","Creator in Fragments","Cut-paper shapes frame a seated portrait in red, cream and black."],
  ["2.png","Behind the Camera","The camera and microphone make content creation immediately recognizable. Torn blue paper connects this piece to the rest of the campaign."],
  ["ChatGPT Image Aug 26, 2026, 02_10_17 PM.png","Let Brands Find You","A pointing hand crosses blue stripes beneath the campaign headline."],
  ["Giyu Tomioka.jpg","Giyu’s Patchwork Haori","Burgundy and geometric fabric meet in a portrait of Giyu Tomioka."],
  ["Landing Page.png","Landing Page Studies","Overlapping interface mockups illustrate a blue presentation about landing-page design."],
  ["NO1.png","The Founding Creator","Blue lines radiate from a figure in a top hat on a Creasume poster."],
  ["oxford static 29.png","Beyond the Same Answer","Uniformed students stand beside white type about understanding different perspectives."],
  ["Retro TV-Head Poster with Bold Red Typography.png","Off the Air","A suited figure with a television for a head stands against oversized red lettering."],
  ["4.png","The Director’s Chair","A director’s chair sits beside “We’re Building It” and a Coming Soon stamp."],
  ["Tanjiro Sun + Water Breathing.png","Fire Meets the Water Dragon","Tanjiro swings through orange flames as a blue water dragon rises behind him."],
  ["Group 1707480594.png","The Creator Archive","A classical bust sits against an angled dark interface with blue accents."],
  ["NO3.png","In the Frame","A portrait cropped into blue panels sits beneath “Let Brands Find You.”"],
  ["ChatGPT Image Sep 14, 2026, 02_14_41 PM.png","A Festive Offering","A golden devotional figure sits against a deep red and gold festival backdrop."],
  ["FOUNDING 4.png","Calling All the Creators","A smiling creator points towards the viewer beneath tall blue campaign lettering."],
].map(([file, title, alt]) => ({ title, alt, image: "./generated/gallery/" + encodeURIComponent(file) + ".webp", original: originals[`../designing section/${file}`] }));

function Archive() {
  const [index, select] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const work = index === null ? null : works[index];
  return <>
    <FisheyeInfiniteGrid items={works} theme="dark" tileWidth={260} tileHeight={297}
      lensStrength={0.32} hoverNudge={24} aria-label="Design archive. Drag or use arrow keys to pan. Tab to choose an artwork."
      onItemOpen={select} />
    {work && <dialog ref={node => {
      dialog.current = node;
      if (node && !node.open) node.showModal();
    }} aria-labelledby="work-title" onClose={() => select(null)}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <article className="detail">
        <button type="button" className="dismiss" aria-label="Close artwork details" onClick={() => dialog.current?.close()}>×</button>
        <img className="original" src={work.original} alt={work.alt} />
        <div className="caption"><h2 id="work-title">{work.title}</h2><p>{work.alt}</p></div>
      </article>
    </dialog>}
  </>;
}
createRoot(document.getElementById("gallery")!).render(<Archive />);
