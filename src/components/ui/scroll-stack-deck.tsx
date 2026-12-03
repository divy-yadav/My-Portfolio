// Adapted from the useLayouts Scroll Stack Deck registry component.
import { useEffect, useRef, type CSSProperties } from "react";
import { motion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import developmentArt from "../../../assets/img/selectedworkdesign/01_development.png";
import designingArt from "../../../assets/img/selectedworkdesign/02_designing.png";
import contentArt from "../../../assets/img/selectedworkdesign/03_content_creation.png";
import writingArt from "../../../assets/img/selectedworkdesign/04_writing.png";
import fifthFolderArt from "../../../assets/img/selectedworkdesign/05_entrepreneurship.png";
import "./scroll-stack-deck.css";

// Coordinates and type sizes are in the original 929 × 407 card frame.
const projects = [
  {
    title: "Development", tab: "WEB", color: "#480006", image: developmentArt,
    theme: "LOGIC / SYSTEM / INNOVATION", subjects: "WEB / SOFTWARE / APPLICATIONS / AI",
    tagline: "TURNING LOGIC INTO POSSIBILITIES.", taglineX: 35,
    size: 116.64, x: 29, lines: [["DEVELOP", 198, -0.83], ["MENT.", 313, -2.94]],
  },
  {
    title: "Designing", tab: "DESIGN", color: "#70000F", image: designingArt,
    theme: "FORM / FUNCTION / FEELING", subjects: "GRAPHICS / BRANDING / UI & UX / VISUAL IDENTITY",
    tagline: "GIVING IMAGINATION A VISUAL LANGUAGE.", taglineX: 35,
    size: 116.64, x: 29, lines: [["DESIGN", 198, -0.15], ["ING.", 313, 0]],
  },
  {
    title: "Content Creation", tab: "CREATOR", color: "#AD0825", image: contentArt,
    theme: "CAPTURE / CREATE / CONNECT", subjects: "FILM / EDITING / SOCIAL MEDIA / STORYTELLING",
    tagline: "TURNING LIFE INTO SOMETHING WORTH REMEMBERING.", taglineX: 28,
    size: 108.83, x: 17, lines: [["CONTENT", 194, 0], ["CREATION.", 301, -0.94]],
  },
  {
    title: "Writing", tab: "WRITING", color: "#CB1528", image: writingArt,
    theme: "THOUGHTS / WORDS / FEELINGS", subjects: "POETRY / LITERATURE / BOOKS / CREATIVE WRITING",
    tagline: "FINDING WORDS FOR THE UNSPOKEN.", taglineX: 28,
    size: 127.43, x: 31, lines: [["WRITING.", 257, 0]],
  },
  {
    title: "Video Editing", tab: "EDITING", color: "#E52B32", image: fifthFolderArt,
    theme: "CUT / SEQUENCE / REFINE", subjects: "FILM / REELS / SOUND / COLOUR",
    tagline: "FINDING THE RHYTHM IN THE CUT.", taglineX: 28,
    size: 106.23, x: 25, lines: [["VIDEO", 194, 0], ["EDITING.", 298, -1.56]],
  },
] as const;

function buildCardKeyframes(index: number, totalCards: number) {
  const steps: number[] = [];
  const yValues: number[] = [];
  const scaleValues: number[] = [];
  const numTransitions = Math.max(totalCards - 1, 1);

  for (let step = 0; step <= numTransitions; step++) {
    const progress = step / numTransitions;
    steps.push(progress);

    if (step < index) {
      yValues.push(900);
      scaleValues.push(1);
    } else if (step === index) {
      yValues.push(0);
      scaleValues.push(1);
    } else {
      const stackDepth = step - index;
      yValues.push(-stackDepth * 48);
      scaleValues.push(1 - stackDepth * 0.038);
    }
  }

  if (index === 0) {
    return {
      steps,
      y: yValues,
      scale: scaleValues,
    };
  }

  const entryStart = (index - 1) / numTransitions;
  const entryEnd = index / numTransitions;
  const fullSteps: number[] = [];
  const fullY: number[] = [];
  const fullScale: number[] = [];

  for (let i = 0; i < steps.length; i++) {
    if (steps[i] < entryStart) {
      fullSteps.push(steps[i]);
      fullY.push(900);
      fullScale.push(1);
    }
  }

  fullSteps.push(entryStart);
  fullY.push(900);
  fullScale.push(1);

  for (let i = 0; i < steps.length; i++) {
    if (steps[i] >= entryEnd) {
      fullSteps.push(steps[i]);
      fullY.push(yValues[i]);
      fullScale.push(scaleValues[i]);
    }
  }

  return {
    steps: fullSteps,
    y: fullY,
    scale: fullScale,
  };
}

function AnimatedCard({ index, progress }: { index: number; progress: MotionValue<number> }) {
  const project = projects[index];
  const frames = buildCardKeyframes(index, projects.length);
  const y = useTransform(progress, frames.steps, frames.y);
  const scale = useTransform(progress, frames.steps, frames.scale);
  const number = String(index + 1).padStart(2, "0");

  return (
    <motion.article className="work-folder" aria-labelledby={`work-card-${index}`} style={{ y, scale, zIndex: index + 1 }}>
      <svg className="work-folder-face" viewBox="0 0 929 407" role="img" aria-labelledby={`work-card-${index} work-card-desc-${index}`}>
        <title id={`work-card-${index}`}>{number} · {project.title}</title>
        <desc id={`work-card-desc-${index}`}>{project.tagline} {project.theme}. {project.subjects}.</desc>
        <path fill={project.color} d="M0 7Q0 0 7 0H128Q135 0 135 7V31H922Q929 31 929 38V400Q929 407 922 407H7Q0 407 0 400Z" />
        <path className="work-folder-rules" d="M0 30.5H135 M22 68.5H903 M22 371.5H903" />
        <image href={project.image} x="593" y="65" width="308" height="308" />
        <g className="work-folder-meta">
          <text x="7" y="19" fontSize={index >= 2 ? 11.12 : undefined}>{number} • {project.tab}</text>
          <text x="22" y="58">FIG. 0{number} / {project.title.toUpperCase()}</text>
          <text x="905" y="58" textAnchor="end">{project.theme}</text>
        </g>
        <text className="work-folder-heading" fontSize={project.size}>
          {project.lines.map(([word, baseline, tracking]) => <tspan key={word} x={project.x} y={baseline} letterSpacing={tracking}>{word}</tspan>)}
        </text>
        <text className="work-folder-tagline" x={project.taglineX} y={index < 2 ? 348 : 349}>{project.tagline}</text>
        <g className="work-folder-footer">
          <text x="23" y="389">{project.subjects}</text>
          <text x="896" y="390" textAnchor="end">EXPLORE COLLECTION ↗</text>
        </g>
      </svg>
      {project.title === "Development" && (
        <a className="work-folder-link" href="./development.html" aria-label="Explore the Development collection" />
      )}
      {project.title === "Designing" && (
        <a className="work-folder-link" href="./designing.html" aria-label="Explore the Designing collection" />
      )}
      {project.title === "Content Creation" && (
        <a className="work-folder-link" href="./content-creation.html" aria-label="Explore the Content Creation collection" />
      )}
      {project.title === "Writing" && (
        <a className="work-folder-link" href="./writing.html" aria-label="Explore the Writing collection" />
      )}
      {project.title === "Video Editing" && (
        <a className="work-folder-link" href="./video-editing.html" aria-label="Explore the Video Editing collection" />
      )}
    </motion.article>
  );
}

export default function ScrollStackDeck() {
  const track = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.15, restDelta: 0.0001 });
  useEffect(() => {
    const deck = track.current;
    if (!deck) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let arrived = false;
    let heldGestures = 0;
    let lastWheel = -Infinity;
    let touchY = 0;
    let firstTouchMove = true;

    function handleForward(event: Event, delta: number, newGesture: boolean) {
      if (reduced.matches || !event.cancelable) return;
      const bounds = deck!.getBoundingClientRect();
      const remaining = bounds.bottom - deck!.firstElementChild!.getBoundingClientRect().height;
      if (delta < 0 || remaining > 2) {
        arrived = false;
        heldGestures = 0;
      }
      if (delta <= 0 || bounds.top > 0 || remaining < -2) return;
      if (!arrived) {
        if (delta < remaining - 1) return;
        window.scrollBy({ top: remaining, behavior: "instant" });
        arrived = true;
        if (remaining <= 1 && newGesture) heldGestures = 1;
      } else if (newGesture) {
        heldGestures++;
      }
      if (heldGestures <= 2) event.preventDefault();
    }
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const now = performance.now();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
      handleForward(event, event.deltaY * unit, now - lastWheel > 160);
      lastWheel = now;
    }
    function touchStart(event: TouchEvent) {
      touchY = event.touches[0].clientY;
      firstTouchMove = true;
    }
    function touchMove(event: TouchEvent) {
      if (event.touches.length !== 1) return;
      const y = event.touches[0].clientY;
      const delta = touchY - y;
      if (!delta) return;
      handleForward(event, delta, firstTouchMove);
      firstTouchMove = false;
      touchY = y;
    }
    window.addEventListener("wheel", wheel, { passive: false });
    deck.addEventListener("touchstart", touchStart, { passive: true });
    deck.addEventListener("touchmove", touchMove, { passive: false });
    return () => {
      window.removeEventListener("wheel", wheel);
      deck.removeEventListener("touchstart", touchStart);
      deck.removeEventListener("touchmove", touchMove);
    };
  }, []);
  return (
    <div className="work-deck-track" ref={track} style={{ "--card-count": projects.length } as CSSProperties}>
      <div className="work-deck-stage">
        <div className="work-deck-cards">
          {projects.map((project, index) => <AnimatedCard key={project.image} index={index} progress={progress} />)}
        </div>
      </div>
    </div>
  );
}
